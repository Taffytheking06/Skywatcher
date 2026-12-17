// All requests go to our own backend, never to outside services directly.
async function apiGet(path, params) {
  const url = new URL(path, window.location.origin);
  Object.entries(params || {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error((data && data.error) || 'Request failed');
  }
  return data;
}

function searchLocations(q) {
  return apiGet('/api/locations/search', { q });
}