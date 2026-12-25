const express = require('express');
const mongoose = require('mongoose');
const Proposal = require('../models/Proposal');
const ProposalVersion = require('../models/ProposalVersion');
const Template = require('../models/Template');
const Quote = require('../models/Quote');
const { createProposal, updateProposal } = require('../validation/proposal');
const { priceForQuote } = require('../services/proposalPrice');
const { renderProposalHtml, htmlToPdf } = require('../services/pdf');
const { generateToken, expiryFromNow } = require('../services/shareToken');
const { diffProposals, hasChanges } = require('../services/proposalDiff');

const router = express.Router();

function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ error: 'Server error' });
}

function validationFailed(res, error) {
  return res.status(400).json({
    error: 'Validation failed',
    issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  });
}

function badId(res) {
  return res.status(400).json({ error: 'Invalid id' });
}

function plainContent(p) {
  return {
    title: p.title,
    sections: p.sections.map((s) => ({ key: s.key, title: s.title, body: s.body })),
  };
}

// The newest version lives in the proposal itself, the older ones in ProposalVersion
async function loadVersion(proposal, n) {
  if (n === proposal.version) return plainContent(proposal);
  const old = await ProposalVersion.findOne({ proposalId: proposal._id, version: n });
  return old ? plainContent(old) : null;
}

// List proposals
router.get('/', async (req, res) => {
  try {
    res.json(await Proposal.find().sort({ updatedAt: -1 }));
  } catch (err) {
    serverError(res, err);
  }
});

// Create a proposal from a template, for a submitted quote
router.post('/', async (req, res) => {
  const parsed = createProposal.safeParse(req.body);
  if (!parsed.success) return validationFailed(res, parsed.error);

  try {
    const quote = await Quote.findById(parsed.data.quoteId);
    if (!quote) return res.status(404).json({ error: 'Quote not found' });
    if (quote.status !== 'submitted') {
      return res.status(400).json({ error: 'Submit the quote first' });
    }
    const template = await Template.findById(parsed.data.templateId);
    if (!template) return res.status(404).json({ error: 'Template not found' });

    const proposal = await Proposal.create({
      quoteId: quote._id,
      title: `Proposal for ${quote.clientName || 'client'}`,
      sections: template.sections.map((s) => ({
        key: s.key,
        title: s.title,
        body: s.body,
      })),
    });
    res.status(201).json(proposal);
  } catch (err) {
    serverError(res, err);
  }
});

// Download the saved proposal as a PDF
router.get('/:id/pdf', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });

    const price = await priceForQuote(proposal.quoteId);
    const pdf = await htmlToPdf(renderProposalHtml(proposal, price));

    const filename =
      proposal.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() ||
      'proposal';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}.pdf"`,
    });
    res.send(pdf);
  } catch (err) {
    serverError(res, err);
  }
});

// Create (or renew) a share link
router.post('/:id/share', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  const days = Number(req.body?.days ?? 7);
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    return res.status(400).json({ error: 'days must be a whole number from 1 to 30' });
  }
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    if (proposal.status === 'accepted' || proposal.status === 'declined') {
      return res.status(409).json({ error: 'This proposal has already been answered' });
    }
    proposal.shareToken = generateToken();
    proposal.expiresAt = expiryFromNow(days);
    proposal.status = 'sent';
    await proposal.save();
    res.json({
      shareToken: proposal.shareToken,
      expiresAt: proposal.expiresAt,
      status: proposal.status,
    });
  } catch (err) {
    serverError(res, err);
  }
});

// Version history: the current version first, then the older ones
router.get('/:id/versions', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    const older = await ProposalVersion.find({ proposalId: proposal._id }).sort({ version: -1 });
    res.json([
      { version: proposal.version, title: proposal.title, savedAt: proposal.updatedAt, current: true },
      ...older.map((v) => ({
        version: v.version,
        title: v.title,
        savedAt: v.savedAt,
        current: false,
      })),
    ]);
  } catch (err) {
    serverError(res, err);
  }
});

// Read one version. Old versions are read only.
router.get('/:id/versions/:n', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  const n = Number(req.params.n);
  if (!Number.isInteger(n) || n < 1) {
    return res.status(400).json({ error: 'The version must be a whole number' });
  }
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    const content = await loadVersion(proposal, n);
    if (!content) return res.status(404).json({ error: 'Version not found' });
    res.json({ version: n, current: n === proposal.version, readOnly: n !== proposal.version, ...content });
  } catch (err) {
    serverError(res, err);
  }
});

// Difference between two versions: /diff?from=1&to=3
router.get('/:id/diff', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  const from = Number(req.query.from);
  const to = Number(req.query.to);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < 1) {
    return res.status(400).json({ error: 'from and to must be version numbers' });
  }
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    const a = await loadVersion(proposal, from);
    const b = await loadVersion(proposal, to);
    if (!a || !b) return res.status(404).json({ error: 'Version not found' });
    res.json({ from, to, diff: diffProposals(a, b) });
  } catch (err) {
    serverError(res, err);
  }
});

// Get one proposal
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    res.json(proposal);
  } catch (err) {
    serverError(res, err);
  }
});

// Edit title and sections. Every real change makes a new version.
router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
  const parsed = updateProposal.safeParse(req.body);
  if (!parsed.success) return validationFailed(res, parsed.error);

  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ error: 'Not found' });
    if (proposal.status !== 'draft') {
      return res.status(409).json({ error: 'Only a draft can be edited' });
    }

    const before = plainContent(proposal);
    const after = { title: parsed.data.title, sections: parsed.data.sections };

    if (hasChanges(diffProposals(before, after))) {
      // Keep the old content as a read-only version, then move to the next number
      await ProposalVersion.create({
        proposalId: proposal._id,
        version: proposal.version,
        title: before.title,
        sections: before.sections,
      });
      proposal.version += 1;
    }

    proposal.title = after.title;
    proposal.sections = after.sections;
    await proposal.save();
    res.json(proposal);
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;