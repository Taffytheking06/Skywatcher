const { getFlood } = require('../services/floodService');
const { parseCoordinates } = require('../utils/coordinates');

async function flood(req, res) {
  const coords = parseCoordinates(req.query);
  if (coords.error) {
    return res.status(400).json({ error: coords.error });
  }

  try {
    res.json(await getFlood(coords.lat, coords.lon));
  } catch (err) {
    console.error('Flood error:', err.message); // details stay in the terminal
    res.status(502).json({ error: 'Flood data is currently unavailable' });
  }
}

module.exports = { flood };