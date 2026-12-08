# PDF export

## How it works

- The editor has a Download PDF button. It asks the server for `GET /api/proposals/:id/pdf`.
- The server takes the saved proposal and its price, and fills the HTML template `server/templates/proposal.html`.
- `puppeteer-core` opens the HTML in the Chrome (or Edge) that is already installed and prints it to an A4 PDF.
- The PDF is made from the saved proposal, so the admin has to save before downloading.

## Layout

- The Zalvantic green header, green headings and a price table in the pricing section.
- Margins of 18 mm to 20 mm, and a footer with `Page X of Y` on every page.
- A section is not split across two pages, unless it is longer than one page.
- The live preview in the editor uses the same colours and structure.

## Safety

- Text typed by the admin is escaped before it goes into the HTML, so it can not add HTML or scripts to the PDF.
- JavaScript is switched off in the browser that prints the PDF.

## Chrome

- The server looks for Chrome or Edge in the usual places. If it is somewhere else, set `CHROME_PATH` in `server/.env`.