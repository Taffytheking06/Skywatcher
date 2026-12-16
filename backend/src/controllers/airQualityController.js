const { getAirQuality } = require('../services/airQualityService');
const { parseCoordinates } = require('../utils/coordinates');

async function airQuality(req, res) {
  const coords = parseCoordinates(req.query);
  if (coords.error) {
    return res.status(400).json({ error: coords.error });
  }

  try {
    res.json(await getAirQuality(coords.lat, coords.lon));
  } catch (err) {
    console.error('Air quality error:', err.message); // details stay in the terminal
    res.status(502).json({ error: 'Air quality data is currently unavailable' });
  }
}

module.exports = { airQuality };