const crypto = require('crypto');

const DEFAULT_DAYS = 7;

// 32 random bytes = 64 hex characters. It can not be guessed.
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

function expiryFromNow(days = DEFAULT_DAYS, now = new Date()) {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

// Returns 'ok', 'expired' or 'invalid'
function checkShare(proposal, token, now = new Date()) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return 'invalid';
  if (!proposal || typeof proposal.shareToken !== 'string') return 'invalid';

  const stored = Buffer.from(proposal.shareToken);
  const given = Buffer.from(token);
  if (stored.length !== given.length || !crypto.timingSafeEqual(stored, given)) {
    return 'invalid';
  }
  if (!proposal.expiresAt || new Date(proposal.expiresAt) <= now) return 'expired';
  return 'ok';
}

module.exports = { generateToken, expiryFromNow, checkShare, DEFAULT_DAYS };