const form = document.getElementById('search-form');
const input = document.getElementById('q');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const selectedEl = document.getElementById('selected');
const selectedName = document.getElementById('selected-name');
const selectedCoords = document.getElementById('selected-coords');
const fahrenheitBox = document.getElementById('toggle-fahrenheit');
const quakesBox = document.getElementById('toggle-quakes');

const NA = 'Not available';
let lastWeather = null; // kept so the °C/°F toggle can redraw without a new request

// ---------- small helpers (all text goes in with textContent, never innerHTML) ----------
function add(parent, tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  parent.appendChild(e);
  return e;
}
const num = (v, unit, digits = 1) =>
  typeof v === 'number' ? `${Number.isInteger(v) ? v : v.toFixed(digits)}${unit}` : NA;

// Temperature in the unit chosen by the toggle (data always arrives in °C)
function temp(c, digits = 1) {
  if (typeof c !== 'number') return NA;
  return fahrenheitBox.checked
    ? `${(c * 9 / 5 + 32).toFixed(digits)} °F`
    : `${c.toFixed(digits)} °C`;
}

function setStatus(message) {
  statusEl.textContent = message;
}
function body(id) {
  const node = document.getElementById(id);
  node.replaceChildren();
  return node;
}
function loading(id) {
  add(body(id), 'p', 'Loading…', 'muted');
}
function unavailable(id, reason) {
  add(body(id), 'p', reason || 'Currently unavailable.', 'muted');
}

// ---------- renderers ----------
function renderWeather(data) {
  const el = body('body-weather');
  const c = data.current;
  add(el, 'p', temp(c.temperature_c), 'big');
  add(el, 'p', `Humidity: ${num(c.humidity_percent, '%', 0)}`);
  add(el, 'p', `Wind: ${num(c.wind_kmh, ' km/h')}`);
  add(el, 'p', `Rain now: ${num(c.precipitation_mm, ' mm')}`);
  add(el, 'p', `Source: ${data.source}`, 'note');
}

function renderDaily(data) {
  const el = body('body-daily');
  data.daily.forEach((d) => {
    const cell = add(el, 'div', undefined, 'cell');
    const label = new Date(`${d.date}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short',
    });
    add(cell, 'strong', label);
    add(cell, 'span', `${temp(d.temp_max_c, 0)} / ${temp(d.temp_min_c, 0)}`);
    add(cell, 'div', `${num(d.precipitation_mm, ' mm')} rain`);
  });
}

function renderFlood(data) {
  const el = body('body-flood');
  if (data.signal === 'flow_detected' && data.peak) {
    add(el, 'p', num(data.peak.value_m3s, ' m³/s', 2), 'big');
    add(el, 'p', `Highest forecast flow, on ${data.peak.date}`);
  } else if (data.signal === 'no_flow_detected') {
    add(el, 'p', 'No flow detected', 'big');
    add(el, 'p', 'The model found no river flow near this point.');
  } else {
    add(el, 'p', NA, 'big');
  }
  add(el, 'p', data.note, 'note');
}

function renderAir(data) {
  const el = body('body-air');
  const c = data.current;
  add(el, 'p', typeof c.us_aqi === 'number' ? `AQI ${c.us_aqi}` : NA, 'big');
  add(el, 'p', c.us_aqi_category || NA);
  add(el, 'p', `PM2.5: ${num(c.pm2_5_ugm3, ' µg/m³')} · PM10: ${num(c.pm10_ugm3, ' µg/m³')}`);
  add(el, 'p', `${data.note} Source: ${data.source}.`, 'note');
}

function renderQuakes(data) {
  const el = body('body-quakes');
  if (data.count === 0) {
    add(el, 'p', 'No earthquakes of magnitude 2.5 or more within 500 km in the last 30 days.');
  } else {
    const list = add(el, 'ul');
    data.events.forEach((q) => {
      const item = add(list, 'li');
      const when = q.time ? new Date(q.time).toLocaleDateString('en-IN') : NA;
      const text = `M${typeof q.magnitude === 'number' ? q.magnitude : '?'} · ${q.place || 'Unknown place'} · ${when} `;
      item.appendChild(document.createTextNode(text));
      if (typeof q.url === 'string' && q.url.startsWith('https://earthquake.usgs.gov/')) {
        const a = add(item, 'a', 'details');
        a.href = q.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
  }
  add(el, 'p', data.note, 'note');
}

// ---------- loading a place ----------
let requestId = 0;

async function loadPlace(place) {
  const myRequest = ++requestId; // lets us ignore answers for a place the user already left
  const lat = place.latitude;
  const lon = place.longitude;
  lastWeather = null;

  ['body-weather', 'body-flood', 'body-air', 'body-daily', 'body-quakes'].forEach(loading);
  showPlaceOnMap(place);

  const [weather, flood, air, quakes] = await Promise.allSettled([
    fetchWeather(lat, lon),
    fetchFlood(lat, lon),
    fetchAirQuality(lat, lon),
    fetchEarthquakes(lat, lon),
  ]);
  if (myRequest !== requestId) return;

  if (weather.status === 'fulfilled') {
    lastWeather = weather.value;
    renderWeather(lastWeather);
    renderDaily(lastWeather);
  } else {
    unavailable('body-weather', weather.reason.message);
    unavailable('body-daily', weather.reason.message);
  }
  flood.status === 'fulfilled' ? renderFlood(flood.value) : unavailable('body-flood', flood.reason.message);
  air.status === 'fulfilled' ? renderAir(air.value) : unavailable('body-air', air.reason.message);

  if (quakes.status === 'fulfilled') {
    renderQuakes(quakes.value);
    showQuakesOnMap(quakes.value.events);
    setQuakeLayerVisible(quakesBox.checked);
  } else {
    unavailable('body-quakes', quakes.reason.message);
  }
}

function selectPlace(place) {
  selectedName.textContent = [place.name, place.district, place.state].filter(Boolean).join(', ');
  selectedCoords.textContent = `Latitude ${place.latitude}, longitude ${place.longitude}`;
  selectedEl.hidden = false;
  loadPlace(place);
}

// ---------- toggles ----------
fahrenheitBox.addEventListener('change', () => {
  if (lastWeather) {
    renderWeather(lastWeather);
    renderDaily(lastWeather);
  }
});
quakesBox.addEventListener('change', () => setQuakeLayerVisible(quakesBox.checked));

// ---------- search ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const q = input.value.trim();
  if (q.length < 2) {
    setStatus('Please type at least 2 characters.');
    return;
  }

  setStatus('Searching…');
  resultsEl.replaceChildren();
  selectedEl.hidden = true;
  requestId++; // cancels any data still loading for the previous place

  try {
    const data = await searchLocations(q);
    if (data.count === 0) {
      setStatus('No places found. Check the spelling and try again.');
      return;
    }
    setStatus(`${data.count} place(s) found. Choose one:`);
    data.results.forEach((place) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = [place.name, place.district, place.state].filter(Boolean).join(', ');
      button.addEventListener('click', () => selectPlace(place));
      item.appendChild(button);
      resultsEl.appendChild(item);
    });
  } catch (err) {
    setStatus(err.message);
  }
});