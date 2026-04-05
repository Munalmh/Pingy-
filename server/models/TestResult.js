const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema({
  userId: { type: String, index: true },
  downloadSpeed: { type: Number, required: true }, // Mbps
  uploadSpeed: { type: Number, required: true }, // Mbps
  ping: { type: Number, required: true }, // ms
  isp: { type: String },
  location: {
    city: String,
    region: String,
    country: { type: String, index: true },
    latitude: Number,
    longitude: Number,
    timezone: String
  },
  device: {
    type: { type: String, enum: ['mobile', 'tablet', 'desktop', 'agnostic'] },
    os: String,
    browser: String
  },
  ip: { type: String },
  userAgent: { type: String },
  timestamp: { type: Date, default: Date.now, index: -1 }
});

// Retention Policy (conceptual, can be handled with TTL indexes if needed)
// testResultSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

module.exports = mongoose.model('TestResult', testResultSchema);
