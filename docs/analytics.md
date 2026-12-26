# Versions, dashboard and notifications

## Versions

- Every time the admin saves a real change to a draft proposal, the old content is saved as a read-only version (model `ProposalVersion`) and the version number goes up by one.
- Saving without a change does not make a new version.
- `GET /api/proposals/:id/versions` lists the versions, the current one first.
- `GET /api/proposals/:id/versions/:n` shows one version. Old versions can only be read.
- `GET /api/proposals/:id/diff?from=1&to=3` shows the difference between two versions.

## Diff

The diff is made by `diffProposals` in `server/src/services/proposalDiff.js`. It reports a changed title, sections that were added, removed or changed, and sections that were moved. It has 8 tests.

## Dashboard

The numbers come from `computeStats` in `server/src/services/stats.js` and from `GET /api/stats`.

| Number | Meaning |
|---|---|
| Sent | proposals that are not drafts (sent, accepted or declined) |
| Accepted | proposals that the client accepted |
| Conversion rate | accepted divided by sent, in percent, with one decimal |
| Average value | the average price in USD of the sent proposals |

`computeStats` has 7 tests, and the numbers on the screen were checked by hand against the data.

## Email notifications

- When a client accepts, declines or comments, the team gets an email through nodemailer (`server/src/services/notify.js`).
- The address is `TEAM_EMAIL`, or `ADMIN_EMAIL` if it is empty.
- If the SMTP settings in `.env` are empty, nothing is sent and the email is printed in the server console.
- A problem with the email never stops the answer of the client.