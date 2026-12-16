const BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

// Keep real nulls: a missing value must never become 0 (zero would look like clean air)
const val = (v) => (v === undefined ? null : v);

// US EPA AQI categories
function usAqiCategory(aqi) {
  if (typeof aqi !== 'number') return null;
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

async function getAirQuality(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'us_aqi,european_aqi,pm2_5,pm10',
    timezone: 'auto',
  });

  const response = await fetch(`${BASE_URL}?${params}`, {
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    let reason = `status ${response.status}`;
    try {
      const body = await response.json();
      if (body.reason) reason = body.reason;
    } catch (e) {
      /* not JSON, keep the status text */
    }
    throw new Error(`Air Quality API error: ${reason}`);
  }

  const data = await response.json();
  if (!data.current) {
    throw new Error('Air Quality API response is missing the current section');
  }

  const c = data.current;
  const usAqi = val(c.us_aqi);

  return {
    grid_point: {
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
    },
    current: {
      time: c.time,
      us_aqi: usAqi,
      us_aqi_category: usAqiCategory(usAqi),
      european_aqi: val(c.european_aqi),
      pm2_5_ugm3: val(c.pm2_5),
      pm10_ugm3: val(c.pm10),
    },
    note:
      'Modelled estimate for a grid cell, not a reading from a monitoring station. ' +
      'Categories follow the US EPA scale.',
    source: 'Open-Meteo Air Quality API (CAMS ENSEMBLE data, Copernicus Atmosphere Monitoring Service)',
    fetched_at: new Date().toISOString(),
  };
}

module.exports = { getAirQuality };