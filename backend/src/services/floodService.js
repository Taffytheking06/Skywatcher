const BASE_URL = 'https://flood-api.open-meteo.com/v1/flood';

const val = (v) => (v === undefined ? null : v);

async function getFlood(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: 'river_discharge,river_discharge_median,river_discharge_max',
    timezone: 'auto',
    forecast_days: '7', // the API default is 92 days, which we do not need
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
    throw new Error(`Flood API error: ${reason}`);
  }

  const data = await response.json();
  const d = data.daily;
  if (!d || !Array.isArray(d.time) || !Array.isArray(d.river_discharge)) {
    throw new Error('Flood API response is missing expected sections');
  }

  const daily = d.time.map((date, i) => ({
    date,
    discharge_m3s: val(d.river_discharge[i]),
    median_m3s: val(d.river_discharge_median ? d.river_discharge_median[i] : null),
    max_m3s: val(d.river_discharge_max ? d.river_discharge_max[i] : null),
  }));

  // Decide what the numbers tell us, without inventing a risk level
  const numbers = daily.map((x) => x.discharge_m3s).filter((v) => typeof v === 'number');
  let signal;
  if (numbers.length === 0) signal = 'unavailable';
  else if (numbers.every((v) => v === 0)) signal = 'no_flow_detected';
  else signal = 'flow_detected';

  // Highest forecast value in the 7 days
  let peak = null;
  for (const x of daily) {
    const v = typeof x.max_m3s === 'number' ? x.max_m3s : x.discharge_m3s;
    if (typeof v === 'number' && (peak === null || v > peak.value_m3s)) {
      peak = { date: x.date, value_m3s: v };
    }
  }

  return {
    grid_point: {
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
    },
    unit: 'm3/s',
    signal,
    peak,
    daily,
    note:
      'Modelled estimate (GloFAS) for the largest river within about 5 km of the grid point. ' +
      'It may be a small stream or canal, not the river you have in mind. ' +
      'Zero means no flow was detected, not that the area is safe. This is not a flood risk level.',
    source: 'Open-Meteo Flood API (GloFAS)',
    fetched_at: new Date().toISOString(),
  };
}

module.exports = { getFlood };