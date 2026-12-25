# Share links and client responses

## Share link

- The admin clicks Create share link in the proposal editor and chooses how many days the link works (1 to 30, 7 by default).
- The server makes a token with `crypto.randomBytes(32)`. It has 64 hex characters, so it can not be guessed. A database id is never used in a link.
- The token and the expiry date are saved on the proposal, and the status becomes sent.
- A new link replaces the old one, so the old link stops working.
- A proposal that has been shared can not be edited, and a proposal that has been accepted or declined can not get a new link.

## What the client sees

- The client opens `/share/<token>` without logging in.
- The page shows the title, the sections and the price table. It does not show ids or the IP address.
- The client can accept, decline or write a comment.

## Acknowledgement

- Accepting or declining saves the typed name, the time and the IP address.
- The page says that this is an acknowledgement, not a legal e-signature.
- A proposal can be answered only once.

## Rejected links

| Case | Answer |
|---|---|
| Token is not 64 hex characters | 404 |
| Token is not found or has been changed | 404 |
| Link has expired | 410 |

The server checks the token without asking the database when the format is wrong, and compares the stored token with `crypto.timingSafeEqual`.

## Tests

- `server/tests/shareToken.test.js` tests the token, the expiry and the link check (expired, one character changed, too short, too long, missing and more).
- `server/tests/share.test.js` tests the public routes: a valid link, an expired link, a tampered link, accept, decline, comments, a second answer and bad input.