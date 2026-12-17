const express = require('express');
const pool = require('./config/db');
const locationRoutes = require('./routes/locationRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const floodRoutes = require('./routes/floodRoutes');
const airQualityRoutes = require('./routes/airQualityRoutes');
const earthquakeRoutes = require('./routes/earthquakeRoutes');
const path = require('path');
const app = express();

// Don't tell attackers which framework we use
app.disable('x-powered-by');

// Let the server read JSON sent in requests
app.use(express.json());

// Serve the frontend files
app.use(express.static(path.join(__dirname, '../../frontend')));
// Serve the Leaflet map library from our own project
app.use('/vendor/leaflet', express.static(path.join(__dirname, '../node_modules/leaflet/dist')));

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

module.exports = app;