import { useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

export default function SharePanel({ proposalId, token, onUnauthorized }) {
  const [days, setDays] = useState(7);
  const [link, setLink] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function createLink() {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(`${API}/proposals/${proposalId}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ days: Number(days) }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create the link');
      setLink(`${window.location.origin}/share/${data.shareToken}`);
      setExpiresAt(data.expiresAt);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage('Link copied.');
    } catch {
      setMessage('Select the link and copy it by hand.');
    }
  }

  return (
    <div style={{ border: '1px solid #555', padding: 10, margin: '8px 0 16px', display: 'grid', gap: 8 }}>
      <b>Share with the client</b>
      <label>
        Link works for{' '}
        <input
          type="number"
          min="1"
          max="30"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          style={{ width: 60 }}
        />{' '}
        days
      </label>
      <button type="button" disabled={busy} onClick={createLink}>
        {link ? 'Create a new link (the old one stops working)' : 'Create share link'}
      </button>
      {link && (
        <>
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copy}>Copy link</button>
          <small>
            Expires on {new Date(expiresAt).toLocaleString()}. After you share it, the proposal can not be edited.
          </small>
        </>
      )}
      {message && <small>{message}</small>}
    </div>
  );
}