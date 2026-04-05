const express = require('express');
const axios = require('axios');
const router = express.Router();

// Mock Redis if skipRedis is true or if connection fails
// Actual Redis connection logic will be in main server.js
let redisClient = null;
const setRedis = (client) => { redisClient = client; };

// GET /api/info/ip
// Returns geolocation and ISP info for the client IP
router.get('/ip', async (req, res) => {
  try {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const cacheKey = `ipinfo:${ip}`;

    // Try Redis Cache
    if (redisClient && redisClient.isReady) {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return res.json({ status: 'success', data: JSON.parse(cached), cached: true });
      }
    }

    // Callip-api.com for geolocation
    const response = await axios.get(`http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,regionName,city,zip,lat,lon,timezone,isp,org,as,query`);

    if (response.data.status !== 'success') {
      throw new Error(response.data.message || 'Failed to fetch IP info');
    }

    const { query, ...data } = response.data;
    const result = {
      ip: query,
      city: data.city,
      region: data.regionName,
      country: data.country,
      countryCode: data.countryCode,
      latitude: data.lat,
      longitude: data.lon,
      timezone: data.timezone,
      isp: data.isp,
      as: data.as
    };

    // Store in Redis for 24 hours
    if (redisClient && redisClient.isReady) {
      await redisClient.setEx(cacheKey, 86400, JSON.stringify(result));
    }

    res.json({
      status: 'success',
      data: result,
      cached: false
    });
  } catch (error) {
    res.status(error.response ? error.response.status : 500).json({
      status: 'error',
      message: error.message
    });
  }
});

module.exports = { router, setRedis };
