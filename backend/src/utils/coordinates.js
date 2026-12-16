// Reads and validates ?lat= and ?lon= from a request.
// Returns { lat, lon } or { error: "message" }.
function toNumber(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function parseCoordinates(query) {
  const lat = toNumber(query.lat);
  const lon = toNumber(query.lon);

  if (lat === null || lon === null) {
    return { error: 'Query parameters "lat" and "lon" must be numbers' };
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { error: 'Latitude must be -90 to 90 and longitude -180 to 180' };
  }
  return { lat, lon };
}

module.exports = { parseCoordinates };