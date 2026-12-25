const { diffProposals, hasChanges } = require('../src/services/proposalDiff');

const s = (key, title, body) => ({ key, title, body });
const intro = s('intro', 'Introduction', 'Hello');
const scope = s('scope', 'Scope', 'Work');
const base = { title: 'Proposal', sections: [intro, scope] };
const make = (sections, title = 'Proposal') => ({ title, sections });

describe('diffProposals', () => {
  test('no change', () => {
    const d = diffProposals(base, make([intro, scope]));
    expect(d.titleChanged).toBe(false);
    expect(d.orderChanged).toBe(false);
    expect(d.sections).toEqual([]);
    expect(hasChanges(d)).toBe(false);
  });

  test('text of a section changed', () => {
    const d = diffProposals(base, make([s('intro', 'Introduction', 'Hi there'), scope]));
    expect(d.sections).toEqual([
      {
        type: 'changed',
        key: 'intro',
        title: 'Introduction',
        beforeTitle: 'Introduction',
        before: 'Hello',
        after: 'Hi there',
      },
    ]);
    expect(hasChanges(d)).toBe(true);
  });

  test('title of a section changed', () => {
    const d = diffProposals(base, make([intro, s('scope', 'Our scope', 'Work')]));
    expect(d.sections).toEqual([
      {
        type: 'changed',
        key: 'scope',
        title: 'Our scope',
        beforeTitle: 'Scope',
        before: 'Work',
        after: 'Work',
      },
    ]);
  });

  test('section added', () => {
    const d = diffProposals(base, make([intro, scope, s('terms', 'Terms', 'Pay')]));
    expect(d.sections).toEqual([{ type: 'added', key: 'terms', title: 'Terms', after: 'Pay' }]);
    expect(d.orderChanged).toBe(false);
  });

  test('section removed', () => {
    const d = diffProposals(base, make([intro]));
    expect(d.sections).toEqual([{ type: 'removed', key: 'scope', title: 'Scope', before: 'Work' }]);
    expect(d.orderChanged).toBe(false);
  });

  test('proposal title changed', () => {
    const d = diffProposals(base, make([intro, scope], 'New name'));
    expect(d.titleChanged).toBe(true);
    expect(d.titleBefore).toBe('Proposal');
    expect(d.titleAfter).toBe('New name');
    expect(d.sections).toEqual([]);
    expect(hasChanges(d)).toBe(true);
  });

  test('sections moved', () => {
    const d = diffProposals(base, make([scope, intro]));
    expect(d.orderChanged).toBe(true);
    expect(d.sections).toEqual([]);
    expect(hasChanges(d)).toBe(true);
  });

  test('from an empty proposal every section is added', () => {
    const d = diffProposals({ title: 'Proposal', sections: [] }, base);
    expect(d.sections.map((x) => x.type)).toEqual(['added', 'added']);
  });
});