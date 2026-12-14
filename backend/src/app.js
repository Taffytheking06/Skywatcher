const express = require('express');

const app = express();

// Don't tell attackers which framework we use
app.disable('x-powered-by');

// Let the server read JSON sent in requests
app.use(express.json());

// Health check route: proves the server is alive
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SkyWatcher API',
    time: new Date().toISOString(),
  });
});

// Any other URL: return a clean JSON 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;