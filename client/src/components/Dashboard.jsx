import { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';

const API = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

const tile = {
  border: '1px solid #555',
  borderRadius: 6,
  padding: 12,
  minWidth: 150,
  display: 'grid',
  gap: 4,
};

export default function Dashboard({ token, onUnauthorized }) {
  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState('');
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API}/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || 'Could not load the numbers');
        setStats(body);
      } catch (e) {
        setMessage(e.message);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!stats || !canvasRef.current) return undefined;
    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: ['Sent', 'Accepted', 'Declined', 'Waiting'],
        datasets: [
          {
            label: 'Proposals',
            data: [stats.sent, stats.accepted, stats.declined, stats.waiting],
            backgroundColor: ['#007a57', '#2fd39b', '#c0392b', '#999999'],
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [stats]);

  if (message) return <p style={{ color: 'crimson' }}>{message}</p>;
  if (!stats) return <p>Loading...</p>;

  return (
    <div>
      <h2>Dashboard</h2>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={tile}><small>Proposals sent</small><b style={{ fontSize: 28 }}>{stats.sent}</b></div>
        <div style={tile}><small>Accepted</small><b style={{ fontSize: 28 }}>{stats.accepted}</b></div>
        <div style={tile}><small>Conversion rate</small><b style={{ fontSize: 28 }}>{stats.conversionRate}%</b></div>
        <div style={tile}><small>Average value</small><b style={{ fontSize: 28 }}>{stats.averageValueUSD} USD</b></div>
      </div>
      <p>
        Drafts: {stats.drafts}, declined: {stats.declined}, waiting for an answer: {stats.waiting}.
        Conversion rate is accepted divided by sent.
      </p>
      <div style={{ position: 'relative', height: 280, maxWidth: 520 }}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}