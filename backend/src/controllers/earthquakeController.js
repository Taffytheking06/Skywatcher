const { getEarthquakes } = require('../services/earthquakeService');
const { parseCoordinates } = require('../utils/coordinates');

// Reads an optional numeric query value within a range; returns { value } or { error }
function optionalNumber(raw, name, min, max, fallback) {
  if (raw === undefined) return { value: fallback };
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) {
    return { error: `"${name}" must be a number from ${min} to ${max}` };
  }
  return { value: n };
}

async function earthquakes(req, res) {
  const coords = parseCoordinates(req.query);
  if (coords.error) return res.status(400).json({ error: coords.error });

  const radius = optionalNumber(req.query.radius_km, 'radius_km', 1, 1000, 500);
  if (radius.error) return res.status(400).json({ error: radius.error });

  const mag = optionalNumber(req.query.min_mag, 'min_mag', 0, 10, 2.5);
  if (mag.error) return res.status(400).json({ error: mag.error });

  try {
    res.json(
      await getEarthquakes(coords.lat, coords.lon, {
        radiusKm: radius.value,
        minMagnitude: mag.value,
      })
    );
  } catch (err) {
    console.error('Earthquake error:', err.message); // details stay in the terminal
    res.status(502).json({ error: 'Earthquake data is currently unavailable' });
  }
}

module.exports = { earthquakes };