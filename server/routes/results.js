const express = require('express');
const router = express.Router();
const TestResult = require('../models/TestResult');

// POST /api/results/save
// Saves a test result to MongoDB
router.post('/save', async (req, res) => {
  try {
    const {
      downloadSpeed,
      uploadSpeed,
      ping,
      isp,
      location,
      device,
      userId
    } = req.body;

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const newResult = new TestResult({
      downloadSpeed,
      uploadSpeed,
      ping,
      isp,
      location,
      device,
      userId,
      ip,
      userAgent,
      timestamp: new Date()
    });

    const savedResult = await newResult.save();
    res.status(201).json({
      status: 'success',
      testId: savedResult._id,
      timestamp: savedResult.timestamp
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// GET /api/results/history
// Returns test result history with pagination and filters
router.get('/history', async (req, res) => {
  try {
    const { userId, days = 30, limit = 10, page = 1 } = req.query;
    const query = {};

    if (userId) query.userId = userId;
    
    // Time-range filter
    const dateLimit = new Date();
    dateLimit.setDate(dateLimit.getDate() - parseInt(days));
    query.timestamp = { $gte: dateLimit };

    const limitVal = Math.min(parseInt(limit), 100);
    const skipVal = (parseInt(page) - 1) * limitVal;

    const results = await TestResult.find(query)
      .sort({ timestamp: -1 })
      .skip(skipVal)
      .limit(limitVal);

    const total = await TestResult.countDocuments(query);

    res.json({
      status: 'success',
      count: results.length,
      total,
      results
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;
