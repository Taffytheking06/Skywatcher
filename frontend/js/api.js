let csrfToken = null; // kept in memory only, never in localStorage

function setCsrfToken(token) {
  csrfToken = token || null;
}

// All requests go to our own backend, never to outside services directly.
async function request(method, path, { params, body } = {}) {
  const url = new URL(path, window.location.origin);
  Object.entries(params || {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  // Every request that changes data carries the CSRF token
  if (method !== 'GET' && csrfToken) {
    options.headers['X-CSRF-Token'] = csrfToken;
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (e) {
    throw new Error('Cannot reach the SkyWatcher server');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error((data && data.error) || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return data;
}

const apiGet = (path, params) => request('GET', path, { params });
const apiPost = (path, body) => request('POST', path, { body });

const searchLocations = (q) => apiGet('/api/locations/search', { q });
const fetchWeather = (lat, lon) => apiGet('/api/weather', { lat, lon });
const fetchFlood = (lat, lon) => apiGet('/api/flood', { lat, lon });
const fetchAirQuality = (lat, lon) => apiGet('/api/air-quality', { lat, lon });
const fetchEarthquakes = (lat, lon) => apiGet('/api/earthquakes', { lat, lon });

const registerCitizen = (body) => apiPost('/api/auth/register', body);
const loginCitizen = (body) => apiPost('/api/auth/login', body);
const logoutCitizen = () => apiPost('/api/auth/logout');
const fetchMe = () => apiGet('/api/auth/me');