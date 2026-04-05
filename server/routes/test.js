const express = require('express');
const router = express.Router();
const crypto = require('crypto');

// GET /api/test/ping
// Returns a timestamp for latency calculation
router.get('/ping', (req, res) => {
  res.set({
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });
  res.json({
    status: 'success',
    timestamp: Date.now()
  });
});

// GET /api/test/download?size=10000000 (10MB default)
// Serves raw binary data for download speed measurement
router.get('/download', (req, res) => {
  const size = parseInt(req.query.size) || 10000000; // 10MB
  const maxLimit = 100 * 1024 * 1024; // 100MB
  const clampedSize = Math.min(size, maxLimit);
  
  res.set({
    'Content-Type': 'application/octet-stream',
    'Content-Length': clampedSize,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });

  // Dynamic generation using crypto for better performance without pre-generation
  const buffer = crypto.randomBytes(65536); // Chunk size 64KB
  let bytesWritten = 0;
  
  // Streaming response
  const sendChunk = () => {
    while (bytesWritten < clampedSize) {
      const remainingBytes = clampedSize - bytesWritten;
      const currentChunkSize = Math.min(buffer.length, remainingBytes);
      const canContinue = res.write(buffer.slice(0, currentChunkSize));
      bytesWritten += currentChunkSize;
      
      if (!canContinue) {
        res.once('drain', sendChunk);
        return;
      }
    }
    res.end();
  };
  
  sendChunk();
});

// POST /api/test/upload
// Measures upload speed by receiving raw binary data
router.post('/upload', express.raw({ type: 'application/octet-stream', limit: '100mb' }), (req, res) => {
  const bytesReceived = req.body.length || 0;
  res.json({
    status: 'success',
    bytesReceived: bytesReceived,
    timestamp: Date.now()
  });
});

module.exports = router;
