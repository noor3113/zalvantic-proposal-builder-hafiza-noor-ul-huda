# zalvantic-proposal-builder-hafiza-noor-ul-huda

Create quotes and proposals, share them with clients, and track their response.

**Demo video:** https://youtu.be/RBoNsAYS8-c

**Live demo:** Deployed on Back4app (free plan, temporary URL). See the video for the full live flow.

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

## Week 6: Share and respond

In the editor, the admin can create a share link for a proposal. The link has a random token of 64 characters, which can not be guessed, and an expiry date (1 to 30 days, 7 by default). The client opens the link without logging in, sees the proposal and its price, and can accept, decline or comment. Accepting or declining saves the typed name, the time and the IP address. The page says clearly that this is an acknowledgement, not a legal e-signature. An expired link is rejected (410), and a link that is wrong or has been changed is rejected (404). A new link replaces the old one, and a proposal that has been shared can not be edited any more.

Server routes: `POST /api/proposals/:id/share` (admin only), and the public routes `GET /api/share/:token`, `POST /api/share/:token/accept`, `POST /api/share/:token/decline` and `POST /api/share/:token/comment`.

There are 32 new tests for the token and the public routes (59 tests in total with the pricing tests). They prove that expired and tampered links are rejected. More details are in `docs/sharing.md`.

## Week 7: Versions and dashboard

Every time the admin saves a real change to a proposal, the old content is kept as a read-only version and the version number goes up. Nothing happens if nothing changed. In the editor, the Version history panel lists the versions, shows an old version, and compares it with the current one (title, added, removed, changed and moved sections).

The Dashboard tab shows the proposals that were sent, accepted, declined and still waiting, the conversion rate (accepted divided by sent) and the average value in USD, with a bar chart made with Chart.js. The numbers are calculated on the server by `computeStats`, which has its own tests.

When a client accepts, declines or comments on a shared proposal, the team gets an email, sent with nodemailer to `TEAM_EMAIL` (or `ADMIN_EMAIL`). If no SMTP settings are in `server/.env`, nothing is sent and the email is only printed in the server console.

Server routes (admin only): `GET /api/proposals/:id/versions`, `GET /api/proposals/:id/versions/:n`, `GET /api/proposals/:id/diff?from=1&to=2` and `GET /api/stats`. More details are in `docs/analytics.md`.

## Week 8: Tests, CI and deployment

A Playwright end-to-end test covers creating a quote and a proposal, sharing it and accepting it. Run it with `npx playwright test` inside the `client` folder, after setting `E2E_EMAIL` and `E2E_PASSWORD`. GitHub Actions runs the server tests and this test on pushes to `main` and the week branches. The server now has 86 Jest tests.

The app is packaged with the `Dockerfile`, where the server also serves the built client, and was deployed on Back4app Containers. The free URL is temporary. Email notifications need working SMTP settings.

## Architecture

- `client/` is the React (Vite) app: the admin screens and the public client page at `/share/<token>`.
- `server/` is Express with MongoDB (Mongoose). Routes are in `src/routes`, business rules in `src/services` and Zod validation in `src/validation`.
- The price is calculated in one tested function on the server.
- Admin data is protected with a JWT token. Client share links use a long random token with an expiry date.
- The PDF is made with puppeteer-core. Tests use Jest, Supertest and Playwright. The Dockerfile builds one image for the API and the client.

## Pull requests

- Week 1: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/1
- Week 2: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/2
- Week 3: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/3
- Week 4: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/4
- Week 5: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/5
- Week 6: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/6
- Week 7: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/7
- Week 8: https://github.com/noor3113/zalvantic-proposal-builder-hafiza-noor-ul-huda/pull/8

## Learning log

- Week 1: I connected Express to MongoDB Atlas. The first connection failed because of a DNS problem, and it worked after I set Google DNS in the server code. I learned that passwords go in `.env` and never in the repo.
- Week 2: I learned to validate a form step with Zod on both the client and the server. Long PowerShell test commands got cut when pasted, so I used short commands with variables instead. Saving `currentStep` on the server is what makes resuming a draft work.
- Week 3: I learned to write business rules as one tested function and to use table-driven tests with Jest. Doing the calculation by hand first helped me check the expected numbers. I also learned to read the server terminal for the real error when the screen only says "Server error".
- Week 4: I learned that a template is copied into each proposal, so editing a proposal never changes the template. A live preview is the same data shown twice, once in the form and once as the final layout. I also put a file in the wrong folder (server instead of client), and learned to check where a file really is from the terminal.
- Week 5: I learned how to turn an HTML page into a PDF with puppeteer-core and the Chrome that is already installed, which avoids a big download. Print settings such as margins, page breaks and a page number footer decide how a multi-page PDF looks. I also learned to escape the text the admin types before putting it into HTML, so it cannot add HTML to the PDF.
- Week 6: I learned that a share link needs a long random token from `crypto.randomBytes`, never a database id, and that it needs an expiry date. I tested the bad cases (expired, changed, wrong length) as carefully as the good one. I also committed to `main` by mistake, and learned to check the branch name in `git status` before every commit and how to move commits to the right branch.
- Week 7: I learned to keep every old version of a document as its own read-only record instead of overwriting it, and to write the diff as a plain function so it can be tested. The dashboard numbers come from one tested function, and I checked them by hand against the data. For emails, I learned to keep the sending in one small service that never breaks the main request when the mail fails.
- Week 8: I learned to test the whole flow in a real browser and to run the tests automatically with GitHub Actions. I found that some Week 7 files had never been committed, so I now check `git status` after every push. I also learned that free hosting has limits, such as card checks and temporary links.