const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    metroStation: { type: String, required: true, trim: true, maxlength: 60 },
    exitGate: { type: String, required: true, trim: true, maxlength: 20 },
    destination: { type: String, required: true, trim: true, maxlength: 80 },
    totalFare: { type: Number, required: true, min: 10, max: 5000 },
    seatsTotal: { type: Number, default: 3, min: 2, max: 6 },
    riders: [{ type: String, trim: true, maxlength: 30 }],
    // private seat keys, so only the person who took a seat can give it up
    keys: { type: [{ _id: false, k: String, name: String }], select: false },
    status: { type: String, enum: ['OPEN', 'FULL'], default: 'OPEN' }
  },
  { timestamps: true }
);
rideSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Ride', rideSchema);
