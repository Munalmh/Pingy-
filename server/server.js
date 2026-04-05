const express = require('express');
const mongoose = require('mongoose');
const redis = require('redis');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const infoRoutes = require('./routes/info');
const testRoutes = require('./routes/test');
const resultsRoutes = require('./routes/results');
const statsRoutes = require('./routes/stats');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security and Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  optionsSuccessStatus: 200
}));
app.use(express.json());

// Global Rate Limiting (Mainly for test execution to prevent abuse)
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // Increase slightly from the request prompt if needed for development
  message: 'Too many speed tests from this IP, please try again in an hour.'
});

// Database Connections
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pingy', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

// Redis Setup (Optional)
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.log('Redis Client Error', err));
redisClient.on('ready', () => {
  console.log('Redis connected successfully');
  infoRoutes.setRedis(redisClient); // Pass client to routes
});

(async () => {
  await connectDB();
  try {
    await redisClient.connect();
  } catch (e) {
    console.log('Redis not reachable, skipping cache');
  }
})();

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'up',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Routes
app.use('/api/info', infoRoutes.router);
app.use('/api/test', limiter, testRoutes); // Apply rate limit to test execution
app.use('/api/results', resultsRoutes);
app.use('/api/stats', statsRoutes);

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`Pingy Backend Server listening at http://localhost:${PORT}`);
});
