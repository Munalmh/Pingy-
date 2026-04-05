const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const TestResult = require('../models/TestResult');

// GET /api/stats/average?days=7&country=USA
// Returns network averages for comparison
router.get('/average', async (req, res) => {
  try {
    const { days = 7, country } = req.query;
    
    // Date filter
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const pipeline = [
      {
        $match: {
          timestamp: { $gte: startDate }
        }
      }
    ];

    if (country) {
      pipeline[0].$match['location.country'] = country;
    }

    pipeline.push({
      $group: {
        _id: null,
        avgDownload: { $avg: '$downloadSpeed' },
        avgUpload: { $avg: '$uploadSpeed' },
        avgPing: { $avg: '$ping' },
        totalTests: { $count: {} }
      }
    });

    const stats = await TestResult.aggregate(pipeline);

    if (stats.length === 0) {
      return res.json({
        status: 'success',
        avgDownload: 0,
        avgUpload: 0,
        avgPing: 0,
        totalTests: 0,
        message: 'No data for this period'
      });
    }

    res.json({
      status: 'success',
      avgDownload: parseFloat(stats[0].avgDownload.toFixed(2)),
      avgUpload: parseFloat(stats[0].avgUpload.toFixed(2)),
      avgPing: parseFloat(stats[0].avgPing.toFixed(2)),
      totalTests: stats[0].totalTests,
      note: `Aggregated data over the last ${days} days`
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;
