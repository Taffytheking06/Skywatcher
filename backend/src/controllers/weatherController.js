const { getWeather } = require('../services/weatherService');

// Turns a query value into a number, or null if it is not a valid number
function toNumber(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

async function weather(req, res) {
  const lat = toNumber(req.query.lat);
  const lon = toNumber(req.query.lon);

  if (lat === null || lon === null) {
    return res.status(400).json({ error: 'Query parameters "lat" and "lon" must be numbers' });
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Latitude must be -90 to 90 and longitude -180 to 180' });
  }

  try {
    res.json(await getWeather(lat, lon));
  } catch (err) {
    console.error('Weather error:', err.message); // details stay in the terminal
    res.status(502).json({ error: 'Weather data is currently unavailable' });
  }
}

module.exports = { weather };