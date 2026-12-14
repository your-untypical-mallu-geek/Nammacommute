import { useEffect, useState } from 'react';
import axios from 'axios';

const STATIONS = [
  'Indiranagar',
  'MG Road',
  'Majestic',
  'Jayanagar',
  'Whitefield (Kadugodi)'
];

export default function App() {
  const [rides, setRides] = useState([]);
  const [feeders, setFeeders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [joinNames, setJoinNames] = useState({});
  const [form, setForm] = useState({
    metroStation: STATIONS[0],
    exitGate: 'Gate B',
    destination: '',
    totalFare: 60,
    riderName: ''
  });

  const loadAll = async () => {
    try {
      setError('');
      const [ridesRes, feedersRes] = await Promise.all([
        axios.get('/api/rides'),
        axios.get('/api/feeders')
      ]);
      setRides(Array.isArray(ridesRes.data) ? ridesRes.data : []);
      setFeeders(Array.isArray(feedersRes.data) ? feedersRes.data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load live commute data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.destination.trim() || !form.riderName.trim()) return;
    try {
      setSubmitting(true);
      setError('');
      await axios.post('/api/rides', {
        ...form,
        destination: form.destination.trim(),
        riderName: form.riderName.trim(),
        totalFare: Number(form.totalFare)
      });
      setForm((prev) => ({ ...prev, destination: '' }));
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not post auto split.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (id) => {
    const riderName = (joinNames[id] || '').trim();
    if (!riderName) {
      setError('Enter your name on the ride card before joining.');
      return;
    }
    try {
      setError('');
      await axios.patch(`/api/rides/${id}/join`, { riderName });
      setJoinNames((prev) => ({ ...prev, [id]: '' }));
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not join ride.');
    }
  };

  return (
    <div
      style={{
        maxWidth: '760px',
        margin: '0 auto',
        padding: '24px 16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#111827'
      }}
    >
      <header
        style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 55%, #f59e0b 100%)',
          color: '#ffffff',
          padding: '20px',
          borderRadius: '14px',
          marginBottom: '20px'
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.75rem' }}>NammaCommute Live</h1>
        <p style={{ margin: '6px 0 0', opacity: 0.95 }}>
          Bengaluru Metro Feeder Status & Shared Auto Splits
        </p>
      </header>

      {error && (
        <div
          role="alert"
          style={{
            background: '#fee2e2',
            border: '1px solid #ef4444',
            color: '#991b1b',
            padding: '12px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontWeight: 600
          }}
        >
          {error}
        </div>
      )}

      <section
        style={{
          background: '#fef08a',
          border: '2px solid #eab308',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '20px'
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>BMTC Metro Feeder Buses</h2>
        {feeders.map((f) => (
          <div
            key={f.route}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              padding: '8px 0',
              borderBottom: '1px solid rgba(202, 138, 4, 0.35)'
            }}
          >
            <span>
              <strong>{f.route}</strong>: {f.from} → {f.to}
            </span>
            <span>
              <strong>{f.etaMins} min</strong> · {f.crowd} crowd
            </span>
          </div>
        ))}
      </section>

      <form
        onSubmit={handleCreate}
        style={{
          display: 'grid',
          gap: '10px',
          background: '#f3e8ff',
          border: '2px solid #a855f7',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px'
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#581c87' }}>
          Start an Auto-Rickshaw Split
        </h2>
        <input
          placeholder="Your name"
          value={form.riderName}
          onChange={(e) => setForm({ ...form, riderName: e.target.value })}
          required
          style={{ padding: '10px', borderRadius: '8px', border: '1px solid #c084fc' }}
        />
        <select
          value={form.metroStation}
          onChange={(e) => setForm({ ...form, metroStation: e.target.value })}
          style={{ padding: '10px', borderRadius: '8px', border: '1px solid #c084fc' }}
        >
          {STATIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <input
          placeholder="Exit gate (e.g., Gate B)"
          value={form.exitGate}
          onChange={(e) => setForm({ ...form, exitGate: e.target.value })}
          style={{ padding: '10px', borderRadius: '8px', border: '1px solid #c084fc' }}
        />
        <input
          placeholder="Destination (e.g., Domlur Flyover)"
          value={form.destination}
          onChange={(e) => setForm({ ...form, destination: e.target.value })}
          required
          style={{ padding: '10px', borderRadius: '8px', border: '1px solid #c084fc' }}
        />
        <input
          type="number"
          min={10}
          max={5000}
          value={form.totalFare}
          onChange={(e) => setForm({ ...form, totalFare: e.target.value })}
          required
          style={{ padding: '10px', borderRadius: '8px', border: '1px solid #c084fc' }}
        />
        <button
          type="submit"
          disabled={submitting}
          style={{
            background: '#16a34a',
            color: '#ffffff',
            padding: '11px 16px',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {submitting ? 'Posting...' : 'Post Auto Split'}
        </button>
      </form>

      <h2 style={{ fontSize: '1.2rem', marginTop: 0 }}>Open Auto Splits</h2>
      {loading ? (
        <p>Loading live rides...</p>
      ) : rides.length === 0 ? (
        <p>No active auto splits yet. Post the first one above.</p>
      ) : (
        rides.map((r) => {
          const riderCount = Array.isArray(r.riders) && r.riders.length > 0 ? r.riders.length : 1;
          const perHead = Math.round(Number(r.totalFare || 0) / riderCount);
          const isFull = r.status === 'FULL' || riderCount >= (r.seatsTotal || 3);

          return (
            <div
              key={r._id}
              style={{
                border: '2px solid #06b6d4',
                background: '#ecfeff',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '12px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                <strong>
                  {r.metroStation} ({r.exitGate}) → {r.destination}
                </strong>
                <span
                  style={{
                    background: isFull ? '#ef4444' : '#16a34a',
                    color: '#ffffff',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 700
                  }}
                >
                  {isFull ? 'FULL' : 'OPEN'}
                </span>
              </div>
              <p style={{ margin: '8px 0 4px' }}>
                Split fare: <strong>₹{perHead}/person</strong> (Total: ₹{r.totalFare})
              </p>
              <p style={{ margin: '4px 0 10px' }}>
                Riders ({riderCount}/{r.seatsTotal || 3}): {(r.riders || []).join(', ')}
              </p>
              {!isFull && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    placeholder="Your name to join"
                    value={joinNames[r._id] || ''}
                    onChange={(e) =>
                      setJoinNames((prev) => ({ ...prev, [r._id]: e.target.value }))
                    }
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid #0891b2',
                      flex: '1 1 180px'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleJoin(r._id)}
                    style={{
                      background: '#2563eb',
                      color: '#ffffff',
                      padding: '8px 14px',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Join Split
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}