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

const Proposal = require('../src/models/Proposal');
const shareRouter = require('../src/routes/share');

const app = express();
app.use(express.json());
app.use('/api/share', shareRouter);

const TOKEN = 'b'.repeat(64);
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
});

describe('GET /api/share/:token', () => {
  test('opens a valid link and hides private fields', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal());
    const res = await request(app).get(`/api/share/${TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Proposal for Ali Khan');
    expect(res.body.price.total).toBe(650);
    expect(res.body).not.toHaveProperty('quoteId');
    expect(res.body).not.toHaveProperty('shareToken');
  });

  test('rejects an expired link', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal({ expiresAt: new Date(Date.now() - HOUR) }));
    const res = await request(app).get(`/api/share/${TOKEN}`);
    expect(res.status).toBe(410);
  });

  test('rejects a tampered link', async () => {
    Proposal.findOne.mockResolvedValue(null);
    const res = await request(app).get(`/api/share/${'b'.repeat(63)}c`);
    expect(res.status).toBe(404);
  });

  test('rejects a badly formed token without asking the database', async () => {
    const res = await request(app).get('/api/share/abc');
    expect(res.status).toBe(404);
    expect(Proposal.findOne).not.toHaveBeenCalled();
  });

  test('rejects a proposal whose stored token is different', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal({ shareToken: 'c'.repeat(64) }));
    const res = await request(app).get(`/api/share/${TOKEN}`);
    expect(res.status).toBe(404);
  });
});

describe('accept and decline', () => {
  test('accept records the name, time and IP address', async () => {
    const proposal = makeProposal();
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'Ali Khan' });
    expect(res.status).toBe(200);
    expect(proposal.save).toHaveBeenCalledTimes(1);
    expect(proposal.status).toBe('accepted');
    expect(proposal.acknowledgement.decision).toBe('accepted');
    expect(proposal.acknowledgement.name).toBe('Ali Khan');
    expect(proposal.acknowledgement.at).toBeInstanceOf(Date);
    expect(proposal.acknowledgement.ip).toBeTruthy();
  });

  test('decline sets the status to declined', async () => {
    const proposal = makeProposal();
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app).post(`/api/share/${TOKEN}/decline`).send({ name: 'Ali Khan' });
    expect(res.status).toBe(200);
    expect(proposal.status).toBe('declined');
  });

  test('rejects a name that is too short', async () => {
    const proposal = makeProposal();
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'A' });
    expect(res.status).toBe(400);
    expect(proposal.save).not.toHaveBeenCalled();
  });

  test('rejects an answer on an expired link', async () => {
    const proposal = makeProposal({ expiresAt: new Date(Date.now() - HOUR) });
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'Ali Khan' });
    expect(res.status).toBe(410);
    expect(proposal.save).not.toHaveBeenCalled();
  });

  test('rejects a second answer', async () => {
    const proposal = makeProposal({ status: 'accepted' });
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app).post(`/api/share/${TOKEN}/accept`).send({ name: 'Ali Khan' });
    expect(res.status).toBe(409);
    expect(proposal.save).not.toHaveBeenCalled();
  });
});

describe('comments', () => {
  test('adds a comment', async () => {
    const proposal = makeProposal();
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app)
      .post(`/api/share/${TOKEN}/comment`)
      .send({ name: 'Ali Khan', text: 'Can we start next week?' });
    expect(res.status).toBe(200);
    expect(proposal.comments).toHaveLength(1);
    expect(proposal.save).toHaveBeenCalledTimes(1);
  });

  test('rejects an empty comment', async () => {
    const proposal = makeProposal();
    Proposal.findOne.mockResolvedValue(proposal);
    const res = await request(app)
      .post(`/api/share/${TOKEN}/comment`)
      .send({ name: 'Ali Khan', text: '   ' });
    expect(res.status).toBe(400);
    expect(proposal.save).not.toHaveBeenCalled();
  });

  test('rejects a comment on an expired link', async () => {
    Proposal.findOne.mockResolvedValue(makeProposal({ expiresAt: new Date(Date.now() - HOUR) }));
    const res = await request(app)
      .post(`/api/share/${TOKEN}/comment`)
      .send({ name: 'Ali Khan', text: 'Hello' });
    expect(res.status).toBe(410);
  });
});