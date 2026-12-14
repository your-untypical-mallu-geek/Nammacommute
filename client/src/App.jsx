import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const STATIONS = ['Whitefield (Kadugodi)', 'Indiranagar', 'MG Road', 'Majestic', 'Jayanagar'];

const load = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};
const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ }
};

export default function App() {
  const [rides, setRides] = useState([]);
  const [feeders, setFeeders] = useState([]);
  const [station, setStation] = useState('ALL');
  const [query, setQuery] = useState('');
  const [name, setName] = useState(() => load('nc-name', ''));
  const [seats, setSeats] = useState(() => load('nc-seats', {}));
  const [status, setStatus] = useState('loading');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ metroStation: 'Indiranagar', exitGate: '', destination: '', totalFare: 90, seatsTotal: 3 });

  const refresh = useCallback(async () => {
    try {
      const [r, f] = await Promise.all([axios.get('/api/rides'), axios.get('/api/feeders')]);
      setRides(r.data);
      setFeeders(f.data);
      setStatus('ready');
    } catch {
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 15000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [refresh]);
  useEffect(() => save('nc-name', name), [name]);
  useEffect(() => save('nc-seats', seats), [seats]);

  const act = async (fn, done) => {
    setBusy(true);
    try {
      await fn();
      setNote(done);
    } catch (e) {
      setNote(e.response?.data?.error || 'Network problem. Try again.');
    }
    await refresh();
    setBusy(false);
  };

  const post = (e) => {
    e.preventDefault();
    act(async () => {
      const { data } = await axios.post('/api/rides', { ...form, riderName: name });
      setSeats((s) => ({ ...s, [data.ride._id]: data.key }));
      setForm((f) => ({ ...f, destination: '' }));
    }, 'Your split is posted.');
  };
  const join = (id) => {
    if (!name.trim()) {
      setNote('Enter your name first.');
      document.getElementById('name').focus();
      return;
    }
    act(async () => {
      const { data } = await axios.patch(`/api/rides/${id}/join`, { riderName: name });
      setSeats((s) => ({ ...s, [id]: data.key }));
    }, 'Seat saved. Meet at the exit gate.');
  };
  const leave = (id) => act(async () => {
    await axios.patch(`/api/rides/${id}/leave`, { key: seats[id] });
    setSeats((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== id)));
  }, 'You left the ride.');
  const share = async (r) => {
    const msg = `Auto split: ${r.metroStation} (${r.exitGate}) to ${r.destination}. Join at ${location.origin}`;
    if (navigator.share) return navigator.share({ text: msg }).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const pick = (s) => { setStation(s); if (s !== 'ALL') setForm((f) => ({ ...f, metroStation: s })); };
  const field = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const shown = rides.filter((r) =>
    (station === 'ALL' || r.metroStation === station) && r.destination.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <header>
        <div className="wrap">
          <p className="brand">ನಮ್ಮ NammaCommute</p>
          <h1>Get off the metro. Split the auto.</h1>
          <nav className="line" aria-label="Filter by station">
            {['ALL', ...STATIONS].map((s) => (
              <button key={s} aria-pressed={station === s} onClick={() => pick(s)}>{s === 'ALL' ? 'All stations' : s}</button>
            ))}
          </nav>
        </div>
      </header>
      <main className="wrap">
        <section>
          <div className="bar">
            <h2>Rides leaving soon</h2>
            <input type="search" aria-label="Search destination" placeholder="Where to?" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {status === 'loading' && <p>Loading rides…</p>}
          {status === 'offline' && <p className="empty">Can’t reach the server. Retrying every 15 seconds.</p>}
          {status === 'ready' && !shown.length && <p className="empty">No rides here yet. Post one and others can join you.</p>}
          {shown.map((r) => {
            const full = r.riders.length >= r.seatsTotal;
            const mine = seats[r._id];
            const fare = Math.ceil(r.totalFare / (full || mine ? r.riders.length : r.riders.length + 1));
            return (
              <article key={r._id} className={full ? 'ticket full' : 'ticket'}>
                <div>
                  <h3>{r.destination}</h3>
                  <p>{r.metroStation}, {r.exitGate}</p>
                  <p>{r.riders.join(', ')}</p>
                  <p className="seats" aria-label={`${r.riders.length} of ${r.seatsTotal} seats taken`}>
                    {Array.from({ length: r.seatsTotal }, (_, i) => <i key={i} className={i < r.riders.length ? 'on' : ''} />)}
                  </p>
                </div>
                <div className="stub">
                  <strong>₹{fare}</strong>
                  <small>{full || mine ? 'per head now' : 'if you join'}</small>
                  {mine ? <button disabled={busy} onClick={() => leave(r._id)}>Leave</button>
                    : <button disabled={busy || full} onClick={() => join(r._id)}>{full ? 'Full' : 'Join'}</button>}
                  <button className="quiet" onClick={() => share(r)}>Share</button>
                </div>
              </article>
            );
          })}
        </section>
        <aside>
          <form onSubmit={post}>
            <h2>Start a split</h2>
            <label>Your name<input id="name" required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label>Station<select {...field('metroStation')}>{STATIONS.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>Exit gate<input maxLength={20} placeholder="Gate A" {...field('exitGate')} /></label>
            <label>Destination<input required maxLength={80} placeholder="Domlur flyover" {...field('destination')} /></label>
            <label>Total fare (₹)<input type="number" required min={10} max={5000} {...field('totalFare')} /></label>
            <label>Seats<select {...field('seatsTotal')}><option value={2}>2</option><option value={3}>3</option></select></label>
            <button disabled={busy}>Post split</button>
          </form>
          <div className="buses">
            <h2>Feeder buses</h2>
            <p>Sample timings, not live tracking.</p>
            {feeders.map((f) => (
              <button key={f.route} onClick={() => pick(f.from)}>
                <b>{f.route}</b><span>{f.from} to {f.to}<small>{f.crowd} crowd</small></span><b>{f.etaMins} min</b>
              </button>
            ))}
          </div>
        </aside>
      </main>
      {note && <button className="toast" role="status" onClick={() => setNote('')}>{note} ✕</button>}
    </>
  );
}
