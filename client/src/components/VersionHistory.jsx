import { useEffect, useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

function DiffView({ diff }) {
  const nothing = !diff.titleChanged && !diff.orderChanged && diff.sections.length === 0;
  const before = { background: 'rgba(220, 53, 69, 0.25)', padding: 6, whiteSpace: 'pre-wrap' };
  const after = { background: 'rgba(40, 167, 69, 0.25)', padding: 6, whiteSpace: 'pre-wrap' };
  const label = { added: 'Added', removed: 'Removed', changed: 'Changed' };

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <b>Version {diff.from} compared with version {diff.to}</b>
      {nothing && <span>No difference.</span>}
      {diff.titleChanged && (
        <div>Title: "{diff.titleBefore}" changed to "{diff.titleAfter}"</div>
      )}
      {diff.orderChanged && <div>The order of the sections changed.</div>}
      {diff.sections.map((c) => (
        <div key={`${c.type}-${c.key}`} style={{ display: 'grid', gap: 4 }}>
          <b>{label[c.type]}: {c.title}</b>
          {c.type !== 'added' && <div style={before}>Before: {c.before}</div>}
          {c.type !== 'removed' && <div style={after}>After: {c.after}</div>}
        </div>
      ))}
    </div>
  );
}

export default function VersionHistory({ proposalId, version, token, onUnauthorized }) {
  const [versions, setVersions] = useState([]);
  const [shown, setShown] = useState(null);
  const [diff, setDiff] = useState(null);
  const [message, setMessage] = useState('');

  async function get(path) {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      onUnauthorized();
      throw new Error('Session expired');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Request failed');
    return body;
  }

  useEffect(() => {
    setShown(null);
    setDiff(null);
    setMessage('');
    get(`/proposals/${proposalId}/versions`)
      .then(setVersions)
      .catch((e) => setMessage(e.message));
  }, [proposalId, version]);

  async function show(n) {
    setDiff(null);
    try {
      setShown(await get(`/proposals/${proposalId}/versions/${n}`));
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function compare(n) {
    setShown(null);
    try {
      const result = await get(`/proposals/${proposalId}/diff?from=${n}&to=${version}`);
      setDiff({ from: n, to: version, ...result.diff });
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <div style={{ border: '1px solid #555', padding: 10, margin: '8px 0 16px', display: 'grid', gap: 8 }}>
      <b>Version history</b>
      {versions.length <= 1 && <span>No older versions yet. A new version is made when you save a change.</span>}
      {versions.map((v) => (
        <div key={v.version} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>
            Version {v.version}{v.current ? ' (current)' : ''}, {new Date(v.savedAt).toLocaleString()}
          </span>
          {!v.current && (
            <>
              <button type="button" onClick={() => show(v.version)}>View</button>
              <button type="button" onClick={() => compare(v.version)}>Compare with current</button>
            </>
          )}
        </div>
      ))}

      {shown && (
        <div style={{ background: '#fff', color: '#12261f', padding: 12, borderRadius: 6 }}>
          <b>Version {shown.version} (read only)</b>
          <h3 style={{ margin: '8px 0' }}>{shown.title}</h3>
          {shown.sections.map((s) => (
            <div key={s.key}>
              <b>{s.title}</b>
              <p style={{ whiteSpace: 'pre-wrap', margin: '2px 0 8px' }}>{s.body}</p>
            </div>
          ))}
        </div>
      )}

      {diff && <DiffView diff={diff} />}
      {message && <small style={{ color: 'crimson' }}>{message}</small>}
    </div>
  );
}