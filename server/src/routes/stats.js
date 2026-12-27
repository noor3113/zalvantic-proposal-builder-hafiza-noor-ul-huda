const express = require('express');
const Proposal = require('../models/Proposal');
const { priceForQuote } = require('../services/proposalPrice');
const { computeStats } = require('../services/stats');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const proposals = await Proposal.find({}, 'status quoteId');
    const rows = await Promise.all(
      proposals.map(async (p) => {
        if (p.status === 'draft') return { status: p.status };
        const price = await priceForQuote(p.quoteId);
        return { status: p.status, totalUSD: price ? price.totalUSD : undefined };
      })
    );
    res.json(computeStats(rows));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;