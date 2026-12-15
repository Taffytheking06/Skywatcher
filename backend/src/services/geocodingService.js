const BASE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

// Searches Indian locations by name and returns a clean list
async function searchLocations(name, count = 5) {
  const params = new URLSearchParams({
    name,
    count: String(count),
    countryCode: 'IN', // verified by testing: country_code is ignored
    language: 'en',
  });

  const response = await fetch(`${BASE_URL}?${params}`, {
    signal: AbortSignal.timeout(8000), // give up after 8 seconds
  });

  if (!response.ok) {
    throw new Error(`Geocoding API returned status ${response.status}`);
  }

  const data = await response.json();

  // When nothing matches, the API sends no "results" key at all
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map((place) => ({
    id: place.id,
    name: place.name,
    state: place.admin1 || null,
    district: place.admin2 || null,
    country_code: place.country_code,
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone || null,
  }));
}

module.exports = { searchLocations };