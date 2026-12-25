const Quote = require('../models/Quote');
const { calculateQuote } = require('./pricing');

// Price of the quote behind a proposal. The calculation itself is in pricing.js
async function priceForQuote(quoteId) {
  try {
    const quote = await Quote.findById(quoteId)
      .populate('items.package')
      .populate('items.addOns');
    if (!quote || !quote.items.length || quote.items.some((i) => !i.package)) {
      return null;
    }
    return calculateQuote({
      items: quote.items.map((i) => ({
        basePrice: i.package.basePrice,
        addOns: i.addOns.filter(Boolean).map((a) => a.price),
      })),
      rush: quote.rush,
      currency: quote.currency,
    });
  } catch (err) {
    console.error(err);
    return null;
  }
}

module.exports = { priceForQuote };