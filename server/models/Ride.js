const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    metroStation: { type: String, required: true, trim: true },
    exitGate: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    totalFare: { type: Number, required: true, min: 10, max: 5000 },
    seatsTotal: { type: Number, default: 3, min: 2, max: 6 },
    riders: {
      type: [{ type: String, trim: true }],
      validate: [(v) => Array.isArray(v) && v.length >= 1, 'At least one rider is required']
    },
    status: { type: String, enum: ['OPEN', 'FULL'], default: 'OPEN' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ride', rideSchema);