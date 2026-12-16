const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

// Keep real nulls, never invent a value
const val = (v) => (v === undefined ? null : v);

async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
    timezone: 'auto', // verified: without it, times default to GMT
    forecast_days: '7',
  });

  const response = await fetch(`${BASE_URL}?${params}`, {
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    // Verified error shape: { error: true, reason: "..." }
    let reason = `status ${response.status}`;
    try {
      const body = await response.json();
      if (body.reason) reason = body.reason;
    } catch (e) {
      /* body was not JSON, keep the status text */
    }
    throw new Error(`Weather API error: ${reason}`);
  }

  const data = await response.json();
  if (!data.current || !data.hourly || !data.daily) {
    throw new Error('Weather API response is missing expected sections');
  }

  const { current, hourly: h, daily: d } = data;

  // Next 24 hours, starting from the current hour (times are local ISO strings)
  let start = h.time.findIndex((t) => t >= current.time);
  if (start < 0) start = 0;
  const hourly = h.time.slice(start, start + 24).map((time, i) => ({
    time,
    temperature_c: val(h.temperature_2m[start + i]),
    rain_probability_percent: val(h.precipitation_probability[start + i]),
  }));

  const daily = d.time.map((date, i) => ({
    date,
    temp_max_c: val(d.temperature_2m_max[i]),
    temp_min_c: val(d.temperature_2m_min[i]),
    precipitation_mm: val(d.precipitation_sum[i]),
  }));

  return {
    grid_point: {
      latitude: data.latitude,
      longitude: data.longitude,
      elevation_m: val(data.elevation),
      timezone: data.timezone,
    },
    current: {
      time: current.time,
      temperature_c: val(current.temperature_2m),
      humidity_percent: val(current.relative_humidity_2m),
      precipitation_mm: val(current.precipitation),
      wind_kmh: val(current.wind_speed_10m),
    },
    hourly,
    daily,
    source: 'Open-Meteo',
    fetched_at: new Date().toISOString(),
  };
}

module.exports = { getWeather };