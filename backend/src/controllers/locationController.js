const { searchLocations } = require('../services/geocodingService');

async function search(req, res) {
  // Validate input: must be a string of 2 to 100 characters
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 100) {
    return res
      .status(400)
      .json({ error: 'Query "q" must be between 2 and 100 characters' });
  }

  try {
    const results = await searchLocations(q);
    res.json({ query: q, count: results.length, results });
  } catch (err) {
    console.error('Geocoding error:', err.message); // details stay in the terminal
    res.status(502).json({ error: 'Location search is currently unavailable' });
  }
}

module.exports = { search };