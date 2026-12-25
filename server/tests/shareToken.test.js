const { generateToken, expiryFromNow, checkShare } = require('../src/services/shareToken');

const NOW = new Date('2026-12-14T10:00:00Z');
const TOKEN = 'a'.repeat(64);
const doc = (over = {}) => ({
  shareToken: TOKEN,
  expiresAt: new Date('2026-12-15T10:00:00Z'),
  ...over,
});

describe('generateToken', () => {
  test('is 64 hex characters', () => {
    expect(generateToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  test('is different every time', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => generateToken()));
    expect(tokens.size).toBe(200);
  });
});

describe('expiryFromNow', () => {
  test.each([
    ['default is 7 days', undefined, '2026-12-21T10:00:00.000Z'],
    ['1 day', 1, '2026-12-15T10:00:00.000Z'],
    ['30 days', 30, '2027-01-13T10:00:00.000Z'],
  ])('%s', (name, days, expected) => {
    expect(expiryFromNow(days, NOW).toISOString()).toBe(expected);
  });
});

describe('checkShare', () => {
  test.each([
    ['valid link', doc(), TOKEN, 'ok'],
    ['expired one hour ago', doc({ expiresAt: new Date(NOW.getTime() - 3600000) }), TOKEN, 'expired'],
    ['expires exactly now', doc({ expiresAt: NOW }), TOKEN, 'expired'],
    ['no expiry date', doc({ expiresAt: undefined }), TOKEN, 'expired'],
    ['one character changed', doc(), 'a'.repeat(63) + 'b', 'invalid'],
    ['token too short', doc(), 'a'.repeat(63), 'invalid'],
    ['token too long', doc(), 'a'.repeat(65), 'invalid'],
    ['capital letters', doc(), 'A'.repeat(64), 'invalid'],
    ['non-hex characters', doc(), 'g'.repeat(64), 'invalid'],
    ['empty token', doc(), '', 'invalid'],
    ['token is a number', doc(), 123, 'invalid'],
    ['token is missing', doc(), undefined, 'invalid'],
    ['no proposal', null, TOKEN, 'invalid'],
    ['proposal has no share token', doc({ shareToken: undefined }), TOKEN, 'invalid'],
  ])('%s', (name, proposal, token, expected) => {
    expect(checkShare(proposal, token, NOW)).toBe(expected);
  });
});