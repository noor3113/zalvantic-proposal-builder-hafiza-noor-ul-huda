const express = require('express');
const Proposal = require('../models/Proposal');
const { checkShare } = require('../services/shareToken');
const { priceForQuote } = require('../services/proposalPrice');
const { buildMessage, notifyTeam } = require('../services/notify');
const { respond: respondSchema, comment: commentSchema } = require('../validation/respond');

const router = express.Router();

function issuesOf(error) {
  return error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

// Email the team. It never breaks the answer to the client.
function tellTeam(event, proposal, detail) {
  const { subject, text } = buildMessage(event, proposal, detail);
  notifyTeam(subject, text).catch(() => {});
}

// Finds the proposal for a link. If the link can not be used, it sends the
// error itself and returns null.
async function openLink(req, res) {
  const { token } = req.params;
  if (!/^[0-9a-f]{64}$/.test(token)) {
    res.status(404).json({ error: 'This link was not found' });
    return null;
  }
  const proposal = await Proposal.findOne({ shareToken: token });
  const state = checkShare(proposal, token);
  if (state === 'invalid') {
    res.status(404).json({ error: 'This link was not found' });
    return null;
  }
  if (state === 'expired') {
    res.status(410).json({ error: 'This link has expired. Please ask for a new one.' });
    return null;
  }
  return proposal;
}

// Only what the client needs. No ids, no IP address.
function publicView(p, price) {
  return {
    title: p.title,
    sections: p.sections.map((s) => ({ key: s.key, title: s.title, body: s.body })),
    status: p.status,
    expiresAt: p.expiresAt,
    price,
    comments: (p.comments || []).map((c) => ({ name: c.name, text: c.text, at: c.at })),
    response: p.acknowledgement
      ? {
          decision: p.acknowledgement.decision,
          name: p.acknowledgement.name,
          at: p.acknowledgement.at,
        }
      : null,
  };
}

function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ error: 'Server error' });
}

router.get('/:token', async (req, res) => {
  try {
    const proposal = await openLink(req, res);
    if (!proposal) return;
    const price = await priceForQuote(proposal.quoteId);
    res.json(publicView(proposal, price));
  } catch (err) {
    serverError(res, err);
  }
});

async function respond(req, res, decision) {
  try {
    const proposal = await openLink(req, res);
    if (!proposal) return;
    const parsed = respondSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', issues: issuesOf(parsed.error) });
    }
    if (proposal.status !== 'sent') {
      return res.status(409).json({ error: 'This proposal has already been answered' });
    }
    // This is an acknowledgement, not a legal e-signature
    proposal.acknowledgement = {
      decision,
      name: parsed.data.name,
      at: new Date(),
      ip: req.ip,
    };
    proposal.status = decision;
    await proposal.save();
    tellTeam(decision, proposal, { name: parsed.data.name });
    res.json({ status: proposal.status });
  } catch (err) {
    serverError(res, err);
  }
}

router.post('/:token/accept', (req, res) => respond(req, res, 'accepted'));
router.post('/:token/decline', (req, res) => respond(req, res, 'declined'));

router.post('/:token/comment', async (req, res) => {
  try {
    const proposal = await openLink(req, res);
    if (!proposal) return;
    const parsed = commentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', issues: issuesOf(parsed.error) });
    }
    if (proposal.status !== 'sent') {
      return res.status(409).json({ error: 'This proposal has already been answered' });
    }
    proposal.comments.push({ name: parsed.data.name, text: parsed.data.text, at: new Date() });
    await proposal.save();
    tellTeam('comment', proposal, { name: parsed.data.name, text: parsed.data.text });
    res.json({ ok: true });
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;