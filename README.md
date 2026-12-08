# zalvantic-proposal-builder-hafiza-noor-ul-huda

## Run locally

Requirements: Node.js, a MongoDB Atlas database, and Google Chrome (or Edge) for the PDF export.

### 1. Server

```
cd server
npm install
```

Copy `.env.example` to `.env` and fill in the values, then:

```
node src/scripts/createAdmin.js
node src/scripts/seed.js
node src/scripts/seedTemplates.js
node index.js
```

### 2. Client

```
cd client
npm install
npm run dev
```

Open http://localhost:5173 and log in with the admin account.

## Week 2: Quote form

Admin can start a quote, fill it in 3 steps (client details, packages and add-ons, options), review it and submit it. Every step is validated with Zod on the client and again on the server. A quote is saved as a draft after each step, so it can be resumed later from the quotes list.

Server routes (admin only): `POST /api/quotes`, `GET /api/quotes`, `GET /api/quotes/:id`, `PUT /api/quotes/:id/steps/:n`, `POST /api/quotes/:id/submit`.

Note: this project uses JavaScript (not TypeScript). The price calculation was added in Week 3.

## Week 3: Pricing

All pricing lives in one function, `calculateQuote`, in `server/src/services/pricing.js`. It adds up packages and add-ons, adds a rush fee, applies a discount (capped at 20%) and converts the currency with a stored rate. The details and a worked example are in `docs/pricing-rules.md`.

Run the tests with `npm test` inside the `server` folder. There are 27 table-driven tests, including edge cases such as a discount above the cap, bad input and rounding.

The server prices a quote with `GET /api/quotes/:id/price`, and stores the total when the quote is submitted. The React app only shows the numbers it gets from the server.

## Week 4: Proposal editor

The admin can create a proposal from a submitted quote and a template. Templates are added with `node src/scripts/seedTemplates.js`. A proposal has sections (introduction, scope, timeline, terms and pricing). In the editor the admin can change the title, edit the text of each section, and add, remove and move sections. A live preview on the right updates while typing, and the pricing section shows the price table from the server. Saving is checked with Zod on the server, and only a draft can be edited.

Server routes (admin only): `GET /api/templates`, `GET /api/proposals`, `POST /api/proposals`, `GET /api/proposals/:id`, `PUT /api/proposals/:id`. More details are in `docs/proposal-editor.md`.

## Week 5: PDF

A saved proposal can be downloaded as a PDF with the Download PDF button in the editor. The server fills an HTML template (`server/templates/proposal.html`, in the Zalvantic colours) and turns it into a multi-page A4 PDF with `puppeteer-core`, using the Chrome or Edge that is already installed. Every page has a footer with the page number. If Chrome is not found, set `CHROME_PATH` in `server/.env`. The live preview in the editor uses the same colours and layout as the PDF. More details are in `docs/pdf.md`.

Server route (admin only): `GET /api/proposals/:id/pdf`.

## Learning log

- Week 1: I connected Express to MongoDB Atlas. The first connection failed because of a DNS problem, and it worked after I set Google DNS in the server code. I learned that passwords go in `.env` and never in the repo.
- Week 2: I learned to validate a form step with Zod on both the client and the server. Long PowerShell test commands got cut when pasted, so I used short commands with variables instead. Saving `currentStep` on the server is what makes resuming a draft work.
- Week 3: I learned to write business rules as one tested function and to use table-driven tests with Jest. Doing the calculation by hand first helped me check the expected numbers. I also learned to read the server terminal for the real error when the screen only says "Server error".
- Week 4: I learned that a template is copied into each proposal, so editing a proposal never changes the template. A live preview is the same data shown twice, once in the form and once as the final layout. I also put a file in the wrong folder (server instead of client), and learned to check where a file really is from the terminal.
- Week 5: I learned how to turn an HTML page into a PDF with puppeteer-core and the Chrome that is already installed, which avoids a big download. Print settings such as margins, page breaks and a page number footer decide how a multi-page PDF looks. I also learned to escape the text the admin types before putting it into HTML, so it cannot add HTML to the PDF.