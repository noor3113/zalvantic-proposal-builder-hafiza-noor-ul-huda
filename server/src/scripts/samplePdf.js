require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { renderProposalHtml, htmlToPdf } = require('../services/pdf');

const longText = 'This is sample text to fill the page and test a long layout. '.repeat(30);

const proposal = {
  title: 'Sample proposal for Ali Khan',
  sections: [
    { key: 'intro', title: 'Introduction', body: longText },
    { key: 'scope', title: 'Scope of work', body: longText + '\n' + longText },
    { key: 'timeline', title: 'Timeline', body: longText },
    { key: 'terms', title: 'Terms', body: longText },
    { key: 'pricing', title: 'Pricing', body: 'The price below comes from your quote.' },
  ],
};
const price = { subtotal: 650, rushFee: 162.5, total: 747.5, currency: 'EUR' };

async function main() {
  const html = renderProposalHtml(proposal, price);
  const pdf = await htmlToPdf(html);
  const out = path.join(__dirname, '..', '..', 'sample-proposal.pdf');
  fs.writeFileSync(out, pdf);
  console.log('PDF written to', out);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});