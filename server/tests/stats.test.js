const { computeStats } = require('../src/services/stats');

describe('computeStats', () => {
  test('no proposals', () => {
    expect(computeStats([])).toEqual({
      total: 0,
      drafts: 0,
      sent: 0,
      accepted: 0,
      declined: 0,
      waiting: 0,
      conversionRate: 0,
      averageValueUSD: 0,
    });
  });

  test('only drafts', () => {
    const s = computeStats([{ status: 'draft' }, { status: 'draft' }]);
    expect(s).toMatchObject({ total: 2, drafts: 2, sent: 0, conversionRate: 0, averageValueUSD: 0 });
  });

  test('a mix of proposals, checked by hand', () => {
    // sent 4: values 100 + 200 + 300 + 400 = 1000, average 250. 2 accepted of 4 is 50 percent.
    const s = computeStats([
      { status: 'draft' },
      { status: 'sent', totalUSD: 100 },
      { status: 'accepted', totalUSD: 200 },
      { status: 'accepted', totalUSD: 300 },
      { status: 'declined', totalUSD: 400 },
    ]);
    expect(s).toEqual({
      total: 5,
      drafts: 1,
      sent: 4,
      accepted: 2,
      declined: 1,
      waiting: 1,
      conversionRate: 50,
      averageValueUSD: 250,
    });
  });

  test('rounding: 1 of 3 is 33.3 percent and 301 / 3 is 100.33', () => {
    const s = computeStats([
      { status: 'accepted', totalUSD: 100 },
      { status: 'sent', totalUSD: 100 },
      { status: 'declined', totalUSD: 101 },
    ]);
    expect(s.conversionRate).toBe(33.3);
    expect(s.averageValueUSD).toBe(100.33);
  });

  test('a proposal without a price is left out of the average', () => {
    const s = computeStats([{ status: 'sent', totalUSD: 100 }, { status: 'sent' }]);
    expect(s.sent).toBe(2);
    expect(s.averageValueUSD).toBe(100);
  });

  test('every proposal accepted is 100 percent', () => {
    const s = computeStats([
      { status: 'accepted', totalUSD: 50 },
      { status: 'accepted', totalUSD: 150 },
    ]);
    expect(s.conversionRate).toBe(100);
    expect(s.waiting).toBe(0);
  });

  test('a declined proposal is not counted as accepted', () => {
    const s = computeStats([{ status: 'declined', totalUSD: 80 }]);
    expect(s).toMatchObject({ sent: 1, accepted: 0, declined: 1, conversionRate: 0 });
  });
});