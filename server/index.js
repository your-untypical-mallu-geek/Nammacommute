require('dotenv').config();
const path = require('path');
const { randomUUID } = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const Ride = require('./models/Ride');

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));

const FEEDERS = [
  { route: 'MF-1', from: 'Indiranagar', to: 'Koramangala 8th Block', etaMins: 6, crowd: 'Moderate' },
  { route: 'MF-12', from: 'Majestic', to: 'Electronic City', etaMins: 14, crowd: 'High' },
  { route: 'KIA-8', from: 'MG Road', to: 'Kempegowda Airport', etaMins: 22, crowd: 'Low' }
];
const DEFAULT_MONGO_URI =
  'mongodb+srv://civinvincentvee27_db_user:gKIHquoF7QlwD3aM@cluster0.0yfabn9.mongodb.net/nammacommute?retryWrites=true&w=majority';
const LIVE_HOURS = 3;
const text = (v, max) => String(v ?? '').trim().slice(0, max);
const publicRide = (doc) => {
  const { keys, ...ride } = doc.toObject();
  return ride;
};

// basic spam guard: 30 writes per minute per IP
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
app.use('/api', (req, res, next) => {
  if (req.method === 'GET') return next();
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  if (n > 30) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
  next();
});

app.get('/api/health', (_req, res) => res.json({ ok: true, dbConnected: mongoose.connection.readyState === 1 }));
app.get('/api/feeders', (_req, res) => res.json(FEEDERS));

app.get('/api/rides', async (req, res) => {
  const filter = { createdAt: { $gte: new Date(Date.now() - LIVE_HOURS * 3600000) } };
  if (req.query.station && req.query.station !== 'ALL') filter.metroStation = text(req.query.station, 60);
  res.json(await Ride.find(filter).sort({ createdAt: -1 }).limit(100).lean());
});

app.post('/api/rides', async (req, res) => {
  const b = req.body || {};
  const name = text(b.riderName, 30);
  const metroStation = text(b.metroStation, 60);
  const destination = text(b.destination, 80);
  if (!name || !metroStation || !destination) return res.status(400).json({ error: 'Add your name, station and destination.' });
  const key = randomUUID();
  const ride = await Ride.create({
    metroStation,
    destination,
    exitGate: text(b.exitGate, 20) || 'Gate A',
    totalFare: Number(b.totalFare),
    seatsTotal: Number(b.seatsTotal) || 3,
    riders: [name],
    keys: [{ k: key, name }]
  });
  res.status(201).json({ ride: publicRide(ride), key });
});

app.patch('/api/rides/:id/join', async (req, res) => {
  const name = text(req.body?.riderName, 30);
  if (!name) return res.status(400).json({ error: 'Add your name to join.' });
  const key = randomUUID();
  // one atomic update, so two people can't grab the last seat
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, riders: { $ne: name }, $expr: { $lt: [{ $size: '$riders' }, '$seatsTotal'] } },
    { $push: { riders: name, keys: { k: key, name } } },
    { returnDocument: 'after' }
  );
  if (!ride) return res.status(409).json({ error: 'That ride is full, gone, or already has your name.' });
  if (ride.riders.length >= ride.seatsTotal) {
    ride.status = 'FULL';
    await ride.save();
  }
  res.json({ ride: publicRide(ride), key });
});

app.patch('/api/rides/:id/leave', async (req, res) => {
  const ride = await Ride.findById(req.params.id).select('+keys');
  const seat = ride?.keys.find((s) => s.k === req.body?.key);
  if (!seat) return res.status(403).json({ error: 'You can only leave a seat you took on this device.' });
  ride.riders.pull(seat.name);
  ride.keys = ride.keys.filter((s) => s.k !== seat.k);
  ride.status = 'OPEN';
  if (ride.riders.length) await ride.save();
  else await ride.deleteOne();
  res.json({ ok: true });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

const dist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(dist));
app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: 'Check the fare (₹10–5000) and seats.' });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid ride.' });
  console.error(err);
  res.status(err.status || 500).json({ error: 'Something went wrong. Try again.' });
});

const PORT = process.env.PORT || 10000;
async function start() {
  await mongoose.connect(process.env.MONGO_URI || DEFAULT_MONGO_URI);
  app.listen(PORT, () => console.log(`NammaCommute live on port ${PORT}`));
}
start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
