const request = require('supertest');
const express = require('express');

jest.mock('../src/models/Proposal', () => ({ findOne: jest.fn() }));
jest.mock('../src/services/proposalPrice', () => ({
  priceForQuote: jest.fn().mockResolvedValue({
    subtotal: 650,
    rushFee: 0,
    total: 650,
    currency: 'USD',
  }),
}));
jest.mock('../src/services/notify', () => ({
  buildMessage: jest.requireActual('../src/services/notify').buildMessage,
  notifyTeam: jest.fn().mockResolvedValue({ sent: true }),
}));

const Proposal = require('../src/models/Proposal');
const { notifyTeam } = require('../src/services/notify');
const shareRouter = require('../src/routes/share');

const app = express();
app.use(express.json());
app.use('/api/share', shareRouter);

const TOKEN = 'd'.repeat(64);
const HOUR = 60 * 60 * 1000;

function makeProposal(overrides = {}) {
  return {
    title: 'Proposal for Ali Khan',
    sections: [{ key: 'intro', title: 'Introduction', body: 'Hello' }],
    status: 'sent',
    shareToken: TOKEN,
    expiresAt: new Date(Date.now() + HOUR),
    quoteId: 'quote-1',
    comments: [],
    acknowledgement: undefined,
    save: jest.fn().mockResolvedValue(),
    ...overrides,
  };
}

beforeEach(() => {
  Proposal.findOne.mockReset();
  notifyTeam.mockClear();
});

describe('the team is told when the client answers', () => {
  test('accept sends one email', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal());
    await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'Ali Khan' });
    expect(notifyTeam).toHaveBeenCalledTimes(1);
    expect(notifyTeam.mock.calls[0][0]).toContain('accepted');
  });

  test('decline sends one email', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal());
    await request(app).post(`/api/share/${TOKEN}/decline`).send({ name: 'Ali Khan' });
    expect(notifyTeam).toHaveBeenCalledTimes(1);
    expect(notifyTeam.mock.calls[0][0]).toContain('declined');
  });

  test('a comment sends one email', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal());
    await request(app)
      .post(`/api/share/${TOKEN}/comment`)
      .send({ name: 'Ali Khan', text: 'Can we start Monday?' });
    expect(notifyTeam).toHaveBeenCalledTimes(1);
    expect(notifyTeam.mock.calls[0][0]).toContain('comment');
  });

  test('no email when the name is too short', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal());
    await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'A' });
    expect(notifyTeam).not.toHaveBeenCalled();
  });

  test('no email on an expired link', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal({ expiresAt: new Date(Date.now() - HOUR) }));
    await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'Ali Khan' });
    expect(notifyTeam).not.toHaveBeenCalled();
  });
});