// All requests go to our own backend, never to outside services directly.
async function apiGet(path, params) {
  const url = new URL(path, window.location.origin);
  Object.entries(params || {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  let response;
  try {
    response = await fetch(url);
  } catch (e) {
    throw new Error('Cannot reach the SkyWatcher server');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error((data && data.error) || 'Request failed');
  }
  return data;
}

const searchLocations = (q) => apiGet('/api/locations/search', { q });
const fetchWeather = (lat, lon) => apiGet('/api/weather', { lat, lon });
const fetchFlood = (lat, lon) => apiGet('/api/flood', { lat, lon });
const fetchAirQuality = (lat, lon) => apiGet('/api/air-quality', { lat, lon });
const fetchEarthquakes = (lat, lon) => apiGet('/api/earthquakes', { lat, lon });