const BASE_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';

const val = (v) => (v === undefined ? null : v);

// Only pass on links that really point to USGS (blocks unsafe values like javascript:)
function safeUrl(u) {
  return typeof u === 'string' && u.startsWith('https://earthquake.usgs.gov/') ? u : null;
}

async function getEarthquakes(
  latitude,
  longitude,
  { radiusKm = 500, minMagnitude = 2.5, days = 30, limit = 10 } = {}
) {
  // Date-only value (ISO 8601, UTC), e.g. "2026-11-17"
  const starttime = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  const params = new URLSearchParams({
    format: 'geojson', // default is XML, so this is required
    latitude: String(latitude),
    longitude: String(longitude),
    maxradiuskm: String(radiusKm),
    minmagnitude: String(minMagnitude),
    starttime,
    limit: String(limit),
    orderby: 'time', // newest first
    eventtype: 'earthquake',
  });

  const response = await fetch(`${BASE_URL}?${params}`, {
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    // Verified: USGS errors are plain text, not JSON
    const text = await response.text().catch(() => '');
    const firstLines = text.split('\n').filter(Boolean).slice(0, 2).join(' ');
    throw new Error(`USGS API error (${response.status}): ${firstLines}`);
  }

  const data = await response.json();
  if (data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('USGS response is not a valid GeoJSON FeatureCollection');
  }

  const events = data.features.map((f) => {
    const p = f.properties || {};
    const c = (f.geometry && f.geometry.coordinates) || [];
    return {
      id: val(f.id),
      magnitude: val(p.mag),
      place: val(p.place),
      time: typeof p.time === 'number' ? new Date(p.time).toISOString() : null, // ms to ISO
      latitude: val(c[1]), // coordinates are [longitude, latitude, depth_km]
      longitude: val(c[0]),
      depth_km: val(c[2]),
      status: val(p.status),
      url: safeUrl(p.url),
    };
  });

  return {
    search: { latitude, longitude, radius_km: radiusKm, min_magnitude: minMagnitude, since: starttime },
    count: events.length,
    events,
    note:
      'Earthquakes are background context only and do not indicate flooding. ' +
      'An empty list means no matching events were recorded in this window, not that the area is safe.',
    source: 'USGS Earthquake Catalog',
    fetched_at: new Date().toISOString(),
  };
}

module.exports = { getEarthquakes };