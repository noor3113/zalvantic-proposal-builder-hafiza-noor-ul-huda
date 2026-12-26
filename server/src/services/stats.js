function round1(n) {
  return Math.round((n + Number.EPSILON) * 10) / 10;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// rows: one item per proposal, like { status: 'accepted', totalUSD: 650 }
function computeStats(rows = []) {
  const sentRows = rows.filter((r) => r.status !== 'draft');
  const sent = sentRows.length;
  const accepted = sentRows.filter((r) => r.status === 'accepted').length;
  const declined = sentRows.filter((r) => r.status === 'declined').length;

  const values = sentRows
    .filter((r) => typeof r.totalUSD === 'number')
    .map((r) => r.totalUSD);
  const averageValueUSD = values.length
    ? round2(values.reduce((a, b) => a + b, 0) / values.length)
    : 0;

  return {
    total: rows.length,
    drafts: rows.length - sent,
    sent,
    accepted,
    declined,
    waiting: sent - accepted - declined,
    conversionRate: sent ? round1((accepted / sent) * 100) : 0,
    averageValueUSD,
  };
}

module.exports = { computeStats };