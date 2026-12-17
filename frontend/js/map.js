let map = null;
let placeMarker = null;
let quakeLayer = null;

// Popups are built as DOM elements with textContent, because Leaflet treats a plain
// string as HTML, and place names come from an outside service (XSS protection).
function popupText(lines) {
  const div = document.createElement('div');
  lines.forEach((line, i) => {
    if (i > 0) div.appendChild(document.createElement('br'));
    div.appendChild(document.createTextNode(line));
  });
  return div;
}

function ensureMap() {
  if (typeof L === 'undefined') return false; // map library did not load
  if (!map) {
    map = L.map('map');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    quakeLayer = L.layerGroup().addTo(map);
  }
  return true;
}

function showPlaceOnMap(place) {
  if (!ensureMap()) return;
  map.setView([place.latitude, place.longitude], 8);
  if (placeMarker) placeMarker.remove();
  placeMarker = L.marker([place.latitude, place.longitude])
    .addTo(map)
    .bindPopup(popupText([place.name, place.state || '']));
  quakeLayer.clearLayers();
  setTimeout(() => map.invalidateSize(), 0); // the map was hidden until now
}

function showQuakesOnMap(events) {
  if (!ensureMap()) return;
  quakeLayer.clearLayers();
  events.forEach((q) => {
    if (typeof q.latitude !== 'number' || typeof q.longitude !== 'number') return;
    const mag = typeof q.magnitude === 'number' ? q.magnitude : 0;
    L.circleMarker([q.latitude, q.longitude], {
      radius: 4 + mag * 2,
      color: '#c8283c',
      fillColor: '#c8283c',
      fillOpacity: 0.4,
    })
      .addTo(quakeLayer)
      .bindPopup(popupText([
        `Magnitude ${typeof q.magnitude === 'number' ? q.magnitude : 'not available'}`,
        q.place || 'Unknown place',
        q.time ? new Date(q.time).toLocaleDateString('en-IN') : '',
      ]));
  });
}

function setQuakeLayerVisible(visible) {
  if (!map || !quakeLayer) return;
  if (visible) quakeLayer.addTo(map);
  else map.removeLayer(quakeLayer);
}