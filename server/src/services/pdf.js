const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const TEMPLATE_PATH = path.join(__dirname, '..', '..', 'templates', 'proposal.html');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function findChrome() {
  const found = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Chrome was not found. Set CHROME_PATH in .env');
  return found;
}

// Text typed by the admin must never be treated as HTML
function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function paragraphs(text) {
  return String(text ?? '')
    .split(/\n+/)
    .filter((line) => line.trim())
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

function priceTable(price) {
  if (!price) return '';
  const rows = [`<tr><td>Subtotal</td><td>${price.subtotal} USD</td></tr>`];
  if (price.rushFee > 0) {
    rows.push(`<tr><td>Rush fee</td><td>${price.rushFee} USD</td></tr>`);
  }
  rows.push(
    `<tr class="total"><td>Total</td><td>${price.total} ${escapeHtml(price.currency)}</td></tr>`
  );
  return `<table class="price">${rows.join('')}</table>`;
}

function renderProposalHtml(proposal, price) {
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const sections = proposal.sections
    .map(
      (s) =>
        `<div class="section"><h2>${escapeHtml(s.title)}</h2>${paragraphs(s.body)}${
          s.key === 'pricing' ? priceTable(price) : ''
        }</div>`
    )
    .join('');
  const values = {
    title: escapeHtml(proposal.title),
    date: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    sections,
  };
  return template.replace(/{{(title|date|sections)}}/g, (m, key) => values[key]);
}

async function htmlToPdf(html) {
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
        args: process.env.CHROME_NO_SANDBOX === 'true' ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setContent(html, { waitUntil: 'load' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' },
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%; font-size:9px; color:#5c7068; text-align:center;">Zalvantic | Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

module.exports = { renderProposalHtml, htmlToPdf };