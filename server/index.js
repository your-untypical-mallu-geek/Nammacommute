require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Ride = require('./models/Ride');

const app = express();
app.use(cors());
app.use(express.json());

const DEFAULT_MONGO_URI =
  'mongodb+srv://civinvincentvee27_db_user:gKIHquoF7QlwD3aM@cluster0.0yfabn9.mongodb.net/nammacommute?retryWrites=true&w=majority';

const FEEDERS = [
  { route: 'MF-1', from: 'Indiranagar Metro', to: 'Koramangala 8th Block', etaMins: 6, crowd: 'Moderate' },
  { route: 'MF-12', from: 'Majestic', to: 'Electronic City', etaMins: 14, crowd: 'High' },
  { route: 'KIA-8', from: 'MG Road', to: 'Kempegowda Airport', etaMins: 22, crowd: 'Low' }
];

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dbConnected: mongoose.connection.readyState === 1 });
});

app.get('/api/feeders', (_req, res) => {
  res.json(FEEDERS);
});

app.get('/api/rides', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.station && req.query.station !== 'ALL') {
      filter.metroStation = String(req.query.station).trim();
    }
    const rides = await Ride.find(filter).sort({ createdAt: -1 }).lean();
    res.json(rides);
  } catch (err) {
    next(err);
  }
});

app.post('/api/rides', async (req, res, next) => {
  try {
    const metroStation = String(req.body.metroStation || '').trim();
    const exitGate = String(req.body.exitGate || 'Gate A').trim();
    const destination = String(req.body.destination || '').trim();
    const riderName = String(req.body.riderName || '').trim();
    const totalFare = Number(req.body.totalFare);

    if (!metroStation || !destination || !riderName || !Number.isFinite(totalFare) || totalFare <= 0) {
      return res.status(400).json({ error: 'Valid station, destination, rider name, and fare are required.' });
    }

    const ride = await Ride.create({
      metroStation,
      exitGate,
      destination,
      totalFare,
      riders: [riderName],
      status: 'OPEN'
    });
    res.status(201).json(ride);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/rides/:id/join', async (req, res, next) => {
  try {
    const riderName = String(req.body.riderName || '').trim();
    if (!riderName) {
      return res.status(400).json({ error: 'Rider name is required to join.' });
    }

    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found.' });
    }
    if (ride.status === 'FULL' || ride.riders.length >= ride.seatsTotal) {
      ride.status = 'FULL';
      await ride.save();
      return res.status(409).json({ error: 'This auto ride is already full.' });
    }

    ride.riders.push(riderName);
    if (ride.riders.length >= ride.seatsTotal) {
      ride.status = 'FULL';
    }
    await ride.save();
    res.json(ride);
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ride ID.' });
    }
    next(err);
  }
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(__dirname, "../client/dist/index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

const PORT = process.env.PORT || 10000;

async function start() {
  const uri = process.env.MONGO_URI || DEFAULT_MONGO_URI;
  await mongoose.connect(uri);
  app.listen(PORT, () => console.log(`NammaCommute live on port ${PORT}`));
}

start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
