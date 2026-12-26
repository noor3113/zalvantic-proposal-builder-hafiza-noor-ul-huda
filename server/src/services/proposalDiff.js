// Simple diff between two versions of a proposal.
// A version looks like { title, sections: [{ key, title, body }] }

function diffSections(oldSections = [], newSections = []) {
  const oldByKey = new Map(oldSections.map((s) => [s.key, s]));
  const newKeys = new Set(newSections.map((s) => s.key));
  const changes = [];

  for (const s of newSections) {
    const before = oldByKey.get(s.key);
    if (!before) {
      changes.push({ type: 'added', key: s.key, title: s.title, after: s.body });
    } else if (before.title !== s.title || before.body !== s.body) {
      changes.push({
        type: 'changed',
        key: s.key,
        title: s.title,
        beforeTitle: before.title,
        before: before.body,
        after: s.body,
      });
    }
  }
  for (const s of oldSections) {
    if (!newKeys.has(s.key)) {
      changes.push({ type: 'removed', key: s.key, title: s.title, before: s.body });
    }
  }
  return changes;
}

function diffProposals(a = {}, b = {}) {
  const oldSections = a.sections || [];
  const newSections = b.sections || [];
  const oldKeys = oldSections.map((s) => s.key);
  const newKeys = newSections.map((s) => s.key);

  // Order only matters for the sections that exist in both versions
  const commonOld = oldKeys.filter((k) => newKeys.includes(k));
  const commonNew = newKeys.filter((k) => oldKeys.includes(k));

  return {
    titleChanged: a.title !== b.title,
    titleBefore: a.title,
    titleAfter: b.title,
    orderChanged: commonOld.join('|') !== commonNew.join('|'),
    sections: diffSections(oldSections, newSections),
  };
}

function hasChanges(diff) {
  return diff.titleChanged || diff.orderChanged || diff.sections.length > 0;
}

module.exports = { diffProposals, hasChanges };