import { useEffect, useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

const page = {
  background: '#f5f8f4',
  minHeight: '100vh',
  padding: '24px 12px',
  color: '#12261f',
  fontFamily: 'Arial, Helvetica, sans-serif',
  textAlign: 'left',
};
const card = {
  maxWidth: 760,
  margin: '0 auto',
  background: '#fff',
  padding: 24,
  borderRadius: 8,
};
const box = {
  border: '1px solid #cddfd5',
  borderRadius: 6,
  padding: 14,
  margin: '16px 0',
  display: 'grid',
  gap: 8,
};
const cell = { border: '1px solid #cddfd5', padding: 8 };

function Brand() {
  return (
    <div style={{ background: '#005a40', color: '#fff', padding: '12px 16px', borderRadius: 6 }}>
      <div style={{ fontWeight: 'bold', letterSpacing: 1, fontSize: 18 }}>ZALVANTIC</div>
      <div style={{ fontSize: 11, color: '#bee1d0' }}>Building what's next</div>
    </div>
  );
}

export default function SharePage({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await fetch(`${API}/share/${token}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || 'This link can not be opened');
        return;
      }
      setData(body);
    } catch {
      setError('Could not reach the server');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function send(path, payload, okText) {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(`${API}/share/${token}/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const extra = body.issues ? ': ' + body.issues.map((i) => i.message).join(', ') : '';
        throw new Error((body.error || 'Request failed') + extra);
      }
      setMessage(okText);
      if (path === 'comment') setComment('');
      await load();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div style={page}>
        <div style={card}>
          <Brand />
          <h2>This link can not be opened</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={page}>
        <div style={card}>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={page}>
      <div style={card}>
        <Brand />
        <h1 style={{ color: '#005a40', fontSize: 28, margin: '18px 0 12px' }}>{data.title}</h1>

        {data.sections.map((s) => (
          <div key={s.key} style={{ marginBottom: 14 }}>
            <h3 style={{ color: '#007a57', borderBottom: '2px solid #dee9e3', paddingBottom: 4, margin: '0 0 8px' }}>
              {s.title}
            </h3>
            <p style={{ whiteSpace: 'pre-wrap', margin: '0 0 8px' }}>{s.body}</p>
            {s.key === 'pricing' && data.price && (
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={cell}>Subtotal</td>
                    <td style={cell}>{data.price.subtotal} USD</td>
                  </tr>
                  {data.price.rushFee > 0 && (
                    <tr>
                      <td style={cell}>Rush fee</td>
                      <td style={cell}>{data.price.rushFee} USD</td>
                    </tr>
                  )}
                  <tr style={{ background: '#dee9e3', fontWeight: 'bold' }}>
                    <td style={cell}>Total</td>
                    <td style={cell}>{data.price.total} {data.price.currency}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        ))}

        <p style={{ color: '#5c7068', fontSize: 13 }}>
          This link works until {new Date(data.expiresAt).toLocaleString()}.
        </p>

        {data.response ? (
          <div style={box}>
            <b>
              {data.response.decision === 'accepted' ? 'Accepted' : 'Declined'} by {data.response.name}
            </b>
            <span>on {new Date(data.response.at).toLocaleString()}</span>
          </div>
        ) : (
          data.status === 'sent' && (
            <div style={box}>
              <h3 style={{ margin: 0 }}>Your answer</h3>
              <label style={{ display: 'grid', gap: 4 }}>
                Your full name
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button disabled={busy} onClick={() => send('accept', { name }, 'Thank you. You accepted this proposal.')}>
                  Accept proposal
                </button>
                <button disabled={busy} onClick={() => send('decline', { name }, 'You declined this proposal.')}>
                  Decline proposal
                </button>
              </div>
              <small>
                This is an acknowledgement that you have read the proposal. It is not a legal e-signature.
              </small>
            </div>
          )
        )}

        <div style={box}>
          <h3 style={{ margin: 0 }}>Comments</h3>
          {data.comments.length === 0 && <span>No comments yet.</span>}
          {data.comments.map((c, i) => (
            <div key={i}>
              <b>{c.name}</b> <small>{new Date(c.at).toLocaleString()}</small>
              <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
            </div>
          ))}
          {data.status === 'sent' && (
            <>
              <textarea
                rows={3}
                placeholder="Write a comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button
                disabled={busy}
                onClick={() => send('comment', { name, text: comment }, 'Comment sent.')}
              >
                Send comment
              </button>
              <small>Type your name in the box above before sending a comment.</small>
            </>
          )}
        </div>

        {message && <p style={{ color: '#005a40', fontWeight: 'bold' }}>{message}</p>}
      </div>
    </div>
  );
}