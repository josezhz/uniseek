import { escapeHTML as esc } from './utilities.js?v=atlas-1';
import { icon } from './icons.js?v=atlas-1';
import { urlFor } from './layout.js?v=atlas-1';

let leaflet;
function loadLeaflet() {
  if (leaflet) return leaflet;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = urlFor('vendor/leaflet/leaflet.css');
  const script = document.createElement('script');
  script.src = urlFor('vendor/leaflet/leaflet.js');
  leaflet = Promise.all([style, script].map(node =>
    new Promise((resolve, reject) => {
      node.onload = resolve;
      node.onerror = reject;
      document.head.append(node);
    })));
  return leaflet;
}

export const mapShell = `<div class="map-shell">
  <div class="map-column">
    <div id="map" role="region" aria-label="University locations"></div>
    <button class="button fit" data-action="fit">${icon('fit')} Fit results</button>
    <p id="map-status" role="status" hidden></p>
  </div>
  <div id="map-results" aria-label="Universities on the map"></div>
</div>`;

export async function createMapView(container, status) {
  const alert = message => {
    status.textContent = message;
    status.hidden = !message;
  };
  try {
    await loadLeaflet();
  } catch {
    alert('Map unavailable. Open university details in the results list.');
    container.closest('.map-shell').classList.add('unavailable');
    return null;
  }
  const L = window.L;
  const map = L.map(container, {
    minZoom: 0, maxZoom: 18, zoomSnap: 0.25, zoomControl: false,
    scrollWheelZoom: false,
    zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false,
    attributionControl: true,
  }).setView([22, 10], 1);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
  const layer = L.featureGroup().addTo(map);
  const markers = new Map();

  // A local basemap for the overview. Request street tiles only for a closer look.
  const vectorMap = L.layerGroup();
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, noWrap: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
  const detailed = () => map.getZoom() >= 5;
  let tileError = false;
  let outlineError = false;
  function layers() {
    if (detailed() && !tileError) {
      vectorMap.remove();
      tiles.addTo(map);
      alert('');
    } else {
      tiles.remove();
      vectorMap.addTo(map);
      alert(outlineError ? 'Basemap unavailable. University markers are still active.' :
        detailed() ? 'Street map unavailable. Showing campus coordinates.' : '');
    }
  }
  tiles.once('tileerror', () => {
    tileError = true;
    layers();
  });
  // At world zoom, leave enough room for a campus popup to pan into view.
  map.on('zoomend', () => {
    map.setMaxBounds(map.getZoom() >= 2 ? [[-84, -200], [84, 200]] : null);
    layers();
  });
  fetch(urlFor('json/world.json')).then(response => response.json()).then(([land, edges]) => {
    L.geoJSON(land, {
      interactive: false, style: { fillColor: '#fff', fillOpacity: 1, weight: 0.8, color: '#b0c7df' },
      attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
    }).addTo(vectorMap);
    L.geoJSON(edges, { interactive: false, style: { weight: 0.75, color: '#bdcee2' } }).addTo(vectorMap);
    layers();
  }).catch(() => { outlineError = true; layers(); });

  function fit() {
    map.closePopup();
    map.invalidateSize();
    if (markers.size) map.fitBounds(layer.getBounds(), { padding: [37, 48], maxZoom: 11, animate: false });
    else map.setView([22, 10], 1, { animate: false });
    layers();
  }

  let activePopup;
  const popupWidth = () => Math.min(265, container.clientWidth - 65);
  map.on('popupclose', () => { activePopup = null; });
  map.on('popupopen', event => { activePopup = event.popup; });
  function createPopup() {
    return L.popup({
      maxWidth: popupWidth(), minWidth: 185,
      offset: [0, -12], autoPanPadding: [10, 12],
    });
  }

  // At overview zoom a chooser keeps overlapping schools accessible.
  function onMarkerClick(row, marker, content) {
    const here = map.latLngToLayerPoint(marker.getLatLng());
    const near = [...markers.entries()].filter(([, other]) =>
      here.distanceTo(map.latLngToLayerPoint(other.getLatLng())) < 28);
    if (near.length === 1) {
      open(row, marker, content);
      return;
    }
    const choices = near.map(([uni]) => `<button data-action="locate" data-rank="${uni[2021]}">
      #${uni[2021]} · ${esc(uni.Institution)}</button>`).join('');
    createPopup().setLatLng(marker.getLatLng())
      .setContent(`<div class="nearby"><strong>${near.length} nearby universities</strong>${choices}</div>`).openOn(map);
  }
  function open(row, marker, content) {
    createPopup()
      .setLatLng(marker.getLatLng()).setContent(content(row)).openOn(map);
  }

  let popup;
  const observer = new ResizeObserver(() => {
    if (!container.clientWidth || !container.clientHeight) return;
    map.invalidateSize();
    if (activePopup) {
      activePopup.options.maxWidth = popupWidth();
      activePopup.update();
    }
  });
  observer.observe(container);
  return {
    render(rows, content) {
      popup = content;
      layer.clearLayers();
      markers.clear();
      for (const row of rows) {
        if (!Number.isFinite(row.lat) || !Number.isFinite(row.lng)) continue;
        const label = `${row.Institution}, rank ${row[2021]}`;
        const marker = L.marker([row.lat, row.lng], {
          title: label, zIndexOffset: 100 * (51 - Number(row[2021])),
          icon: L.divIcon({ className: 'university-marker', iconSize: [30, 30], html: esc(row[2021]) }),
          riseOnHover: true, riseOffset: 6000,
        }).addTo(layer);
        marker.getElement().setAttribute('aria-label', label);
        marker.on('click', () => onMarkerClick(row, marker, content));
        markers.set(row, marker);
      }
      fit();
    },
    focus(row) {
      const marker = markers.get(row);
      if (!marker) return;
      container.scrollIntoView({ block: 'nearest' });
      map.setView(marker.getLatLng(), 12, { animate: false });
      open(row, marker, popup);
    },
    fit,
  };
}
