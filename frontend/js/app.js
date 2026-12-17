const form = document.getElementById('search-form');
const input = document.getElementById('q');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const selectedEl = document.getElementById('selected');
const selectedName = document.getElementById('selected-name');
const selectedCoords = document.getElementById('selected-coords');

function setStatus(message) {
  statusEl.textContent = message; // textContent is safe: it never runs HTML
}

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

function selectPlace(place) {
  selectedName.textContent = [place.name, place.state].filter(Boolean).join(', ');
  selectedCoords.textContent = `Latitude ${place.latitude}, longitude ${place.longitude}`;
  selectedEl.hidden = false;
  // Next part: load weather, flood, air quality and earthquakes for this place
}