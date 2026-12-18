const express = require('express');
const pool = require('./config/db');
const locationRoutes = require('./routes/locationRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const floodRoutes = require('./routes/floodRoutes');
const airQualityRoutes = require('./routes/airQualityRoutes');
const earthquakeRoutes = require('./routes/earthquakeRoutes');
const path = require('path');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const app = express();

// Don't tell attackers which framework we use
app.disable('x-powered-by');
// Security headers, including a strict Content Security Policy
app.use(
  helmet({
    // Tell OpenStreetMap which site the tile requests come from
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:', 'https://tile.openstreetmap.org'],
        'upgrade-insecure-requests': null,
      },
    },
  })
);

// Reject oversized request bodies
app.use(express.json({ limit: '10kb' }));

// Serve the frontend files
app.use(express.static(path.join(__dirname, '../../frontend')));
// Serve the Leaflet map library from our own project
app.use('/vendor/leaflet', express.static(path.join(__dirname, '../node_modules/leaflet/dist')));


// Rate limit: each IP gets 60 API requests per minute
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});
app.use('/api', apiLimiter);

// Health check route: proves the server is alive
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SkyWatcher API',
    time: new Date().toISOString(),
  });
});

// Database check: reads the sample locations
app.get('/api/db-check', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT city_or_village, state FROM Locations ORDER BY location_id'
    );
    res.json({ status: 'ok', count: result.rowCount, locations: result.rows });
  } catch (err) {
    console.error('DB error:', err.message); // details stay in the terminal
    res.status(500).json({ status: 'error', error: 'Database connection failed' });
  }
});

app.use('/api/locations', locationRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/flood', floodRoutes);
app.use('/api/air-quality', airQualityRoutes);
app.use('/api/earthquakes', earthquakeRoutes);
// Any other URL: return a clean JSON 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Central error handler: must be the last app.use, and must have 4 parameters
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  console.error('Unhandled error:', err.message); // full details stay in the terminal
  res.status(500).json({ error: 'Something went wrong on the server' });
});

module.exports = app;