// The Leaflet map (global L, ../shared/vendor/leaflet/): base layers, the
// summit markers with their hover/click popups, the distance line to the
// reference, and the "all summits" overlay. The hiking map draws with
// MapLibre GL (vendor/maplibre-gl/), loaded when that layer is first shown.

import { alertPopup, allSummitPopup } from './view.js';
import { isOwnAlert } from './alerts.js';
import { sotlasPointsColor, dotSize, sotlasMapUrl, splitSummitKey } from './summits.js';
import { loadMapView, saveMapView, loadBaseLayer, saveBaseLayer } from './store.js';
import { placeCard, cardMaxSize } from './card-place.js';
import { tx } from '../../shared/js/i18n.js';

export const USER_LOCATION_ZOOM = 9; // regional view, not street-level — shared by every "center on me" case (initial geolocation, empty-state fallback, the "locate me" button) so they stay consistent
// Above this many dots, the canvas makes the map too slow to move, so the
// note asks the operator to zoom in (#397).
const ALL_SUMMITS_MAX_MARKERS = 10000;

const PIN_SVG = '<svg viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M13 0C5.8 0 0 5.8 0 13c0 9 13 21 13 21s13-12 13-21C26 5.8 20.2 0 13 0z" stroke="#fff" stroke-width="1.5"/>' +
  '<circle cx="13" cy="13" r="5"/></svg>';

// The hiking map of Maptoolkit (#345) has vector tiles only: MapLibre GL
// draws them, inside a Leaflet layer by @maplibre/maplibre-gl-leaflet. Its
// files are here, not in ../shared/vendor/: a worker follows the policy of
// its own address, and only sota-alerts/ may reach the tile hosts
// (deploy/nginx.conf.example). Relative to index.html, like every asset.
const MAPLIBRE_DIR = 'vendor/maplibre-gl/';
const HIKING_STYLE = 'https://styles.maptoolkit.org/hiking.json';

const loadScript = src => new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = resolve;
  s.onerror = () => reject(new Error(`could not load ${src}`));
  document.head.append(s);
});

// MapLibre GL and the binding, once per visit; a failure is not kept, so
// the next selection of the layer tries again. WebGL 2 is checked first,
// before any file is requested: MapLibre starts with WebGL 1, but a shader
// of the hiking style does not compile there and the map stays empty.
let maplibreLoaded = null;
function loadMaplibre(){
  maplibreLoaded ||= (async () => {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL 2');
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = MAPLIBRE_DIR + 'maplibre-gl.css';
    document.head.append(css);
    await loadScript(MAPLIBRE_DIR + 'maplibre-gl-csp.js');
    await loadScript(MAPLIBRE_DIR + 'leaflet-maplibre-gl.js');
    maplibregl.setWorkerUrl(new URL(MAPLIBRE_DIR + 'maplibre-gl-csp-worker.js', document.baseURI).href);
  })().catch(err => { maplibreLoaded = null; throw err; });
  return maplibreLoaded;
}

// Maptoolkit's terms: its logo, at least 24 px high and linked, is always
// visible with its map. Leaflet has no logo control, so this is one.
function maptoolkitLogo(){
  const logo = L.control({ position: 'bottomleft' });
  logo.onAdd = () => {
    const a = L.DomUtil.create('a', 'maptoolkit-logo');
    a.href = 'https://www.maptoolkit.org/';
    a.target = '_blank';
    a.rel = 'noopener';
    const img = L.DomUtil.create('img', '', a);
    img.src = MAPLIBRE_DIR + 'maptoolkit-attribution.png';
    img.width = 76;
    img.height = 24;
    img.alt = 'Maptoolkit';
    return a;
  };
  return logo;
}

// The options of every card (the popups of the markers and of the dots).
// autoPan:false: the map does not move for a card. Leaflet's default pans
// the map to show the card, and the view would jump while the pointer only
// passes over pins at the edge (a card opens on hover too). positionCard()
// moves the card into the map instead.
const CARD = { autoPan: false };

const sotaCredit = () => tx('alert &amp; summit data from SOTA (unofficial)', 'Alert- und Gipfeldaten von SOTA (inoffiziell)');

function cssVar(name){
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function markerIcon(isOwn, isRef, isCandidate){
  const cls = ['sota-pin', isOwn ? 'own' : 'default', isRef ? 'reference' : '', isCandidate ? 'candidate' : ''].filter(Boolean).join(' ');
  // Reference and candidate pins are drawn larger than a plain default
  // one (see the CSS .sota-pin.reference/.candidate rules; reference
  // wins if a summit is both) — iconSize/iconAnchor/popupAnchor must
  // match whichever size actually applies or Leaflet's positioning math
  // (which anchor point sits on the real lat/lon) will be based on the
  // wrong box and the pin will look slightly offset from where it's
  // actually pointing. Only fixed class names and the fixed SVG here.
  const [w, h] = isRef ? [32, 42] : isCandidate ? [28, 37] : [26, 34];
  return L.divIcon({
    className: '',
    html: `<div class="${cls}">${PIN_SVG}</div>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -Math.round(h * 30 / 34)],
  });
}

// the crosshair of "locate me", hidden from assistive technology
function locateIcon(){
  const svg = (tag, attrs, ...kids) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  return svg('svg', { 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' },
    svg('circle', { cx: '12', cy: '12', r: '7' }),
    svg('circle', { cx: '12', cy: '12', r: '2', fill: 'currentColor' }),
    svg('path', { d: 'M12 1v4M12 19v4M1 12h4M19 12h4' }));
}

// app: { state, setReference(key|null), pin(cand, opts), unpin(key),
//        setChosen(key|null) (the chosen result of "find and pin"),
//        setAllSummitsNote(text), setMapWarning(text|null) (about the base layer),
//        allSummits() (the loaded overlay data or null),
//        dotFilter() (a test for a record of the overlay data, or null for none),
//        hasActivationData() (the loaded list has activations),
//        onLocate(button) ("locate me" pressed),
//        pathCheck(key, opener) ("path check" in a card, pathcheck.js) }
export function createMap(container, app){
  const { state } = app;
  let distanceLine = null;   // the polyline+label currently shown between the reference and a hovered/opened summit
  let hoveredKey = null;     // summit key currently under the mouse (map marker or list item), if any
  let pinnedPopupKey = null; // summit key whose popup was explicitly clicked open — stays open on mouseout regardless of hover, until closed via the popup's own control or by opening a different one
  let openPopupKey = null;   // summit key whose popup is currently open, if any
  let popupCloseTimer = null; // debounce for hover-close, so moving from a marker into its own popup content doesn't slam it shut first
  let allSummitsEnabled = false;

  const savedView = loadMapView();
  const map = L.map(container, { worldCopyJump: true })
    .setView(savedView ? [savedView.lat, savedView.lng] : [47, 10], savedView ? savedView.zoom : 4);
  map.on('moveend', () => { const c = map.getCenter(); saveMapView(c.lat, c.lng, map.getZoom()); });

  // OpenTopoMap is the default: a community OSM+SRTM-derived render with
  // contour lines and trails, much more useful for summit/hiking context
  // than plain OSM streets-and-buildings tiles, and raster tiles that
  // Leaflet draws itself (the hiking map, the style of sotl.as, needs
  // MapLibre GL and WebGL 2, below). OpenTopoMap's required credit: the OSM
  // data, SRTM elevation data and the map style (CC-BY-SA), see
  // opentopomap.org/about.
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    subdomains: 'abc',
  });
  // OSM serves its tiles from one host; the a/b/c subdomains are deprecated.
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
  });
  // basemap.at: Austria's official survey basemap (BEV/geoland), free,
  // key-less, CORS-open — but Austria-only, so it's an alternate choice
  // rather than the global default. Its tile path order is z/y/x (not
  // the usual z/x/y), hence the swapped placeholders below.
  // Host + URL confirmed against the service's own live WMTS
  // GetCapabilities document (mapsneu.wien.gv.at/basemapneu/1.0.0/
  // WMTSCapabilities.xml), which declares this exact template with no
  // subdomain scheme — the "maps1"–"maps4" load-balancing subdomains
  // from older third-party examples no longer even resolve (verified via
  // DNS lookup: NXDOMAIN). `bounds` keeps Leaflet from even trying to
  // fetch tiles outside Austria's rough extent, since alerts are shown
  // worldwide but this layer only covers one country.
  const basemapAt = L.tileLayer('https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/{z}/{y}/{x}.png', {
    maxZoom: 19,
    bounds: L.latLngBounds([46.3, 9.4], [49.1, 17.3]),
  });

  // The hiking map (#345): a Leaflet layer that loads MapLibre GL when it is
  // added, then holds the GL layer and the logo while it is on the map. If
  // it cannot be shown (no WebGL 2, the library or the style does not load),
  // OpenTopoMap takes its place with a warning; the saved choice stays, so
  // the next visit tries again. Once the style is there, a missing tile or
  // symbol is no reason to leave the map.
  let fallingBack = false; // OpenTopoMap is put in place of the hiking map, not chosen
  const hiking = new (L.Layer.extend({
    onAdd(map){
      const shown = this._shown = {};
      loadMaplibre().then(() => new Promise((resolve, reject) => {
        if (this._shown !== shown) return resolve(); // removed while loading
        shown.gl = L.maplibreGL({ style: HIKING_STYLE, attributionControl: false }).addTo(map);
        shown.logo = maptoolkitLogo().addTo(map);
        const gl = shown.gl.getMaplibreMap();
        gl.once('styledata', () => { shown.styled = true; resolve(); });
        gl.on('error', e => { if (!shown.styled) reject(e.error); });
      })).catch(() => {
        if (this._shown !== shown) return; // the operator has chosen another layer meanwhile
        fallingBack = true;
        map.removeLayer(this);
        topo.addTo(map);
        fallingBack = false;
        app.setMapWarning(tx('the hiking map is not available, so the map shows OpenTopoMap.', 'die Wanderkarte ist nicht verfügbar, daher zeigt die Karte OpenTopoMap.'));
      });
    },
    onRemove(){
      this._shown.gl?.remove();
      this._shown.logo?.remove();
      this._shown = null;
    },
  }))();

  // The base layers: the saved choice is the English name (store.js, kept
  // as it was); the control and the credits show the page's language.
  const LAYERS = [
    { name: 'Outdoor (OpenTopoMap)', layer: topo, label: () => tx('Outdoor (OpenTopoMap)', 'Gelände (OpenTopoMap)'),
      credit: () => tx('Map data: ', 'Kartendaten: ') + '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' + tx(' contributors', '-Mitwirkende') + ', SRTM · ' +
        tx('map style: ', 'Kartenstil: ') + '&copy; <a href="https://opentopomap.org/" target="_blank" rel="noopener">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC-BY-SA</a>) · ' + sotaCredit() },
    { name: 'Hiking (Maptoolkit)', layer: hiking, label: () => tx('Hiking (Maptoolkit)', 'Wandern (Maptoolkit)'),
      credit: () => '&copy; <a href="https://www.maptoolkit.com/copyright/" target="_blank" rel="noopener">Maptoolkit</a> · &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' + tx(' contributors', '-Mitwirkende') + ' · ' + sotaCredit() },
    { name: 'Streets (OpenStreetMap)', layer: streets, label: () => tx('Streets (OpenStreetMap)', 'Straßen (OpenStreetMap)'),
      credit: () => '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' + tx(' contributors', '-Mitwirkende') + ' · ' + sotaCredit() },
    { name: 'Austria (basemap.at)', layer: basemapAt, label: () => tx('Austria (basemap.at)', 'Österreich (basemap.at)'),
      credit: () => 'Grundkarte: <a href="https://basemap.at/" target="_blank" rel="noopener">basemap.at</a> · ' + sotaCredit() },
  ];
  for (const l of LAYERS) l.layer.options.attribution = l.credit();
  const savedLayerName = loadBaseLayer();
  (LAYERS.find(l => l.name === savedLayerName)?.layer || topo).addTo(map);
  let layerControl = null;
  const buildLayerControl = () => {
    layerControl?.remove();
    layerControl = L.control.layers(Object.fromEntries(LAYERS.map(l => [l.label(), l.layer])), null, { position: 'topright' }).addTo(map);
  };
  buildLayerControl();
  // Leaflet's control fires this for every base layer added, also for the
  // fallback above: that is not the operator's choice and is not saved. A
  // choice of the operator ends the warning of a fallback.
  map.on('baselayerchange', e => {
    if (fallingBack) return;
    app.setMapWarning(null);
    saveBaseLayer(LAYERS.find(l => l.layer === e.layer)?.name || e.name);
  });
  // "locate me" (#372): on the map below the zoom buttons, so it follows them
  // in the Tab order. A native button (Leaflet's own controls are links),
  // with a crosshair and its text as the name.
  let locateButton = null;
  const locate = L.control({ position: 'topleft' });
  locate.onAdd = () => {
    const box = L.DomUtil.create('div', 'leaflet-bar leaflet-control locate-control');
    locateButton = L.DomUtil.create('button', '', box);
    locateButton.type = 'button';
    locateButton.id = 'btn-locate';
    locateButton.append(locateIcon());
    locateButton.addEventListener('click', () => app.onLocate(locateButton));
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.disableScrollPropagation(box);
    return box;
  };
  locate.addTo(map);

  // Leaflet's own control texts (zoom, layers, the popup's close button,
  // the attribution prefix) in the page's language.
  const leafletTexts = () => {
    const c = map.getContainer();
    const set = (sel, attr, text) => { for (const n of c.querySelectorAll(sel)) n.setAttribute(attr, text); };
    set('.leaflet-control-zoom-in', 'title', tx('Zoom in', 'Hineinzoomen'));
    set('.leaflet-control-zoom-in', 'aria-label', tx('Zoom in', 'Hineinzoomen'));
    set('.leaflet-control-zoom-out', 'title', tx('Zoom out', 'Herauszoomen'));
    set('.leaflet-control-zoom-out', 'aria-label', tx('Zoom out', 'Herauszoomen'));
    for (const attr of ['title', 'aria-label']) locateButton.setAttribute(attr, tx('locate me', 'eigener Standort'));
    set('.leaflet-control-layers-toggle', 'title', tx('Layers', 'Kartenebenen'));
    set('.leaflet-control-layers-toggle', 'aria-label', tx('Layers', 'Kartenebenen'));
    set('.leaflet-popup-close-button', 'aria-label', tx('Close card', 'Karte schließen'));
    map.attributionControl.setPrefix(`<a href="https://leafletjs.com" title="${tx('A JavaScript library for interactive maps', 'Eine JavaScript-Bibliothek für interaktive Karten')}" target="_blank" rel="noopener">Leaflet</a>`);
  };
  map.on('popupopen', leafletTexts);

  // The open card is always completely in the map and clear of its
  // controls (zoom, "locate me", layers, the credits, the logo), which are
  // over the cards. Their sizes change with touch, the layer and the
  // language, so they are measured each time (card-place.js has the rule).
  // Leaflet keeps its own place of the card; the CSS `translate` moves it
  // from there, and leaves the tip on the pin. The sizes go inline on the
  // content: popup.update() would build the content again and lose the focus.
  let openCard = null;
  function positionCard(){
    const box = openCard?.getElement();
    if (!box) return;
    const wrap = box.querySelector('.leaflet-popup-content-wrapper');
    const content = box.querySelector('.leaflet-popup-content');
    const tip = box.querySelector('.leaflet-popup-tip-container');
    box.style.translate = tip.style.translate = '';
    content.style.maxWidth = content.style.maxHeight = '';
    const c = map.getContainer();
    const m = c.getBoundingClientRect();
    const rel = r => ({ x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height });
    const obstacles = [...c.querySelectorAll('.leaflet-control')]
      .filter(n => n.getClientRects().length).map(n => rel(n.getBoundingClientRect()));
    const size = { w: m.width, h: m.height };
    // the limits are for the whole card: less its margins and border
    const limits = () => cardMaxSize({ map: size, cardWidth: wrap.offsetWidth, obstacles });
    content.style.maxWidth = `${limits().maxW - (wrap.offsetWidth - content.offsetWidth)}px`;
    content.style.maxHeight = `${limits().maxH - (wrap.offsetHeight - content.offsetHeight)}px`;
    const card = rel(wrap.getBoundingClientRect());
    const p = map.latLngToContainerPoint(openCard.getLatLng());
    const at = placeCard({ map: size, card, natural: card, anchor: p, obstacles });
    box.style.translate = `${at.x - card.x}px ${at.y - card.y}px`;
    tip.hidden = !at.tip;
    tip.style.translate = `${at.tipShift}px 0`;
  }
  map.on('popupopen', e => { openCard = e.popup; positionCard(); });
  map.on('popupclose', e => { if (openCard === e.popup) openCard = null; });
  map.on('moveend resize', positionCard); // a zoom ends with moveend too
  // After a change of language: the control's names and the credits.
  const relabelLayers = () => {
    for (const l of LAYERS){
      const old = l.layer.options.attribution;
      l.layer.options.attribution = l.credit();
      if (map.hasLayer(l.layer)) map.attributionControl.removeAttribution(old).addAttribution(l.layer.options.attribution);
    }
    buildLayerControl();
    leafletTexts();
  };
  leafletTexts();

  const markerLayer = L.layerGroup().addTo(map);
  const markerByKey = new Map(); // summit key → its marker: the summits that have a marker now

  // The rings of "find and pin" (app.js wireFind()): around each match in
  // the view while the list is open (markFound), and around the chosen
  // result until its card closes (showFound). Under the pins, and neither
  // a target nor a Tab stop.
  const foundLayer = L.layerGroup().addTo(map);
  let chosenRing = null;
  const ring = (s, cls) => L.marker([s.lat, s.lon], {
    interactive: false, keyboard: false, zIndexOffset: -1000,
    icon: L.divIcon({ className: `found-ring ${cls}`, iconSize: [44, 44] }),
  }).addTo(foundLayer);
  const inView = s => s.lat != null && s.lon != null && map.getBounds().contains([s.lat, s.lon]);
  // found: [{ key, lat, lon }]; activeKey: the match with the focus or the pointer
  function markFound(found, activeKey = null){
    foundLayer.eachLayer(l => { if (l !== chosenRing) foundLayer.removeLayer(l); });
    const keys = new Set([state.chosenKey]);
    for (const s of found){
      if (keys.has(s.key) || !inView(s)) continue;
      keys.add(s.key);
      ring(s, s.key === activeKey ? 'active' : '');
    }
  }
  // Opens the card of a summit with a marker, as a click does. The map moves
  // only when the summit is outside the view. When the card closes, the ring
  // goes and app.setChosen(null) ends the choice; when the focus was in the
  // card, returnFocus() moves it.
  function showFound(key, returnFocus){
    const marker = markerByKey.get(key);
    const s = state.summitMap.get(key);
    if (!marker || !s) return;
    if (!inView(s)) map.setView([s.lat, s.lon], Math.max(map.getZoom(), 10));
    markFound([]);
    chosenRing?.remove();
    const shown = chosenRing = ring(s, 'active chosen');
    pinnedPopupKey = key;
    marker.openPopup();
    marker.getPopup().getElement()?.querySelector('button, a[href]')?.focus();
    marker.once('popupclose', e => {
      // the focus was in the card: the handler of the marker (renderMarkers)
      // has put it on the marker already
      const at = document.activeElement;
      if (at === marker.getElement() || e.popup.getElement()?.contains(at)) returnFocus?.();
      shown.remove();
      if (chosenRing === shown){ chosenRing = null; app.setChosen(null); }
    });
  }

  // A click on ✕ or on a button of a card must not move the focus: Safari
  // does not focus them and sends the focus to the page before "popupclose"
  // (✕, or "set as reference" that renders the markers again), so the
  // handlers that return the focus from the card would not see it there.
  // One function, so that each open of the same card adds it once.
  function keepFocusOnClose(e){
    if (e.target.closest('.leaflet-popup-close-button, button')) e.preventDefault();
  }

  // A single shared canvas renderer for the "all summits" overlay —
  // Leaflet's default per-marker SVG rendering visibly lags once you're
  // placing hundreds of circle markers; routing them through one canvas
  // element instead keeps it smooth.
  const allSummitsRenderer = L.canvas();
  const allSummitsLayer = L.layerGroup();
  map.on('moveend', () => { if (allSummitsEnabled) renderAllSummitsOverlay(); });

  // Draws (or removes) the reference→other distance line. Hover takes
  // priority over an open popup so mousing over a different summit while
  // another's popup is open previews that one instead; moving away falls
  // back to the open popup's line, if any. Distance/elevation/activator
  // details live in the summit's own popup (which opens on hover too)
  // rather than a separate floating label.
  function updateDistanceLine(){
    if (distanceLine){ map.removeLayer(distanceLine); distanceLine = null; }
    const otherKey = hoveredKey || openPopupKey || state.pathCheckKey;
    if (!state.referenceKey || !otherKey || otherKey === state.referenceKey) return;
    const ref = state.summitMap.get(state.referenceKey);
    const other = state.summitMap.get(otherKey);
    if (!ref || !other) return;
    const latlngs = [[ref.lat, ref.lon], [other.lat, other.lon]];
    // A single --warn line (matching the reference marker) blends into
    // OpenTopoMap's browns/greens/contours. Use a dedicated --route color
    // instead, plus a wider white "halo" line underneath (the standard
    // GPS-track trick) so it stays legible over any basemap.
    const halo = L.polyline(latlngs, { color: '#fff', weight: 6, opacity: 0.85, interactive: false });
    const line = L.polyline(latlngs, { color: cssVar('--route'), weight: 3, dashArray: '6 4', interactive: false });
    distanceLine = L.layerGroup([halo, line]).addTo(map);
  }

  // A list row or marker under the mouse (on) or left (off).
  function hover(key, on){
    if (on) hoveredKey = key;
    else if (hoveredKey === key) hoveredKey = null;
    updateDistanceLine();
  }

  // Hover-to-open popups need a debounced close: mousing from the marker
  // icon onto the popup box itself (to click a link/button in it) fires
  // the marker's mouseout immediately, which would otherwise slam the
  // popup shut before the click can land.
  function scheduleClosePopup(marker){
    clearTimeout(popupCloseTimer);
    popupCloseTimer = setTimeout(() => marker.closePopup(), 200);
  }
  function cancelClosePopup(){
    clearTimeout(popupCloseTimer);
  }

  // ctx: { ownSet, fitView }
  function renderMarkers(groups, { ownSet, fitView }){
    const { summitMap, referenceKey, candidates } = state;
    if (distanceLine){ map.removeLayer(distanceLine); distanceLine = null; }
    hoveredKey = null;
    openPopupKey = null;
    pinnedPopupKey = null;
    markerLayer.clearLayers();
    markerByKey.clear();
    const bounds = [];
    for (const group of groups.values()){
      const summit = summitMap.get(group.key);
      if (!summit) continue;
      const isOwn = group.alerts.some(a => isOwnAlert(a, ownSet));
      const isCandidate = candidates.has(group.key);
      const on = {
        setRef: () => app.setReference(group.key),
        clearRef: () => app.setReference(null),
        pin: () => {
          const s = state.summitMap.get(group.key);
          if (s) app.pin({ key: group.key, ...splitSummitKey(group.key), ...s });
        },
        unpin: () => app.unpin(group.key),
        pathCheck: opener => app.pathCheck(group.key, opener),
      };
      const marker = L.marker([summit.lat, summit.lon], { icon: markerIcon(isOwn, group.key === referenceKey, isCandidate) })
        .bindPopup(() => alertPopup(group, summit,
          { ownSet, referenceKey, summitMap, isCandidate, timeDisplay: state.timeDisplay }, on), CARD)
        .addTo(markerLayer);
      markerByKey.set(group.key, marker);
      // Leaflet makes the marker a focusable button (keyboard: true); give
      // it a name, since the pin itself is only an SVG.
      marker.getElement()?.setAttribute('aria-label',
        tx(`${group.key}: ${group.alerts.length} alert${group.alerts.length === 1 ? '' : 's'} — Enter shows details`, `${group.key}: ${group.alerts.length} Alert${group.alerts.length === 1 ? '' : 's'} — Enter zeigt Einzelheiten`));
      // Hovering shows the full info card, not just a click — opens on
      // mouseover, closes (debounced) on mouseout so moving the cursor
      // from the marker into the popup itself to click a link/button
      // doesn't slam it shut first (see scheduleClosePopup()). A click
      // *pins* it open regardless of hover (pinnedPopupKey) — closing then
      // only happens via the popup's own close button, clicking elsewhere
      // on the map, or clicking a different marker (Leaflet's default
      // one-popup-at-a-time behavior), never just from the mouse leaving.
      // The hover/pin also previews the distance/elevation line to the
      // reference, if one is set (see updateDistanceLine()).
      marker.on('click', () => {
        pinnedPopupKey = group.key;
        marker.openPopup();
      });
      marker.on('mouseover', () => {
        hoveredKey = group.key;
        cancelClosePopup();
        // not again when open: openPopup() builds the card again, and the keyboard focus in it would be lost
        if (!marker.isPopupOpen()) marker.openPopup();
        updateDistanceLine();
      });
      marker.on('mouseout', () => {
        if (hoveredKey === group.key) hoveredKey = null;
        if (pinnedPopupKey !== group.key) scheduleClosePopup(marker);
        updateDistanceLine();
      });
      marker.on('popupopen', (e) => {
        openPopupKey = group.key;
        updateDistanceLine();
        const el = e.popup.getElement();
        if (el){
          el.addEventListener('mousedown', keepFocusOnClose);
          el.addEventListener('mouseenter', cancelClosePopup);
          el.addEventListener('mouseleave', () => { if (pinnedPopupKey !== group.key) scheduleClosePopup(marker); });
          // Opened from the keyboard (Enter on the focused marker): move
          // focus into the popup, or its buttons would only come after
          // every other marker in the Tab order.
          if (document.activeElement === marker.getElement()) el.querySelector('button, a[href]')?.focus();
        }
      });
      marker.on('popupclose', (e) => {
        // closed (Esc, ✕, an action) while focus was inside: back to the marker
        const el = e.popup.getElement();
        if (el && el.contains(document.activeElement)) marker.getElement()?.focus();
        if (openPopupKey === group.key) openPopupKey = null;
        if (pinnedPopupKey === group.key) pinnedPopupKey = null;
        updateDistanceLine();
      });
      bounds.push([summit.lat, summit.lon]);
    }
    // Only re-frame the view on triggers that actually changed *what
    // should be in view* (a start without a kept view or with a shared
    // link; see app.js framingOwed) — not on every
    // render, or incidental UI actions (setting a reference, toggling a
    // band/mode filter, pinning a candidate) would keep yanking the
    // zoom/pan around.
    if (!fitView) return;
    if (bounds.length){
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 11 });
    } else if (state.userLocation){
      // Nothing to fit bounds to (e.g. an empty date range, or candidates-
      // only with none pinned yet) — fall back to the visitor's own
      // location rather than leaving the map wherever it happened to be.
      map.setView([state.userLocation.lat, state.userLocation.lon], USER_LOCATION_ZOOM);
    }
  }

  /* "all summits" overlay: built at site build time (data/summits.json,
     see api.js and AGENTS.md), never SOTA's API. */

  function renderAllSummitsOverlay(){
    allSummitsLayer.clearLayers();
    const data = app.allSummits();
    if (!allSummitsEnabled || !data){ app.setAllSummitsNote(''); return; }
    const bounds = map.getBounds();
    // Skip only a summit that has a marker now (alerted, pinned, or the
    // reference): a second dot under it would be clutter. Not state.summitMap:
    // it also holds summits whose alert is filtered out or whose pin was removed.
    // The filters of the panel act on the dots only, and before the limit:
    // a summit they remove costs nothing to draw.
    const passes = app.dotFilter() || (() => true);
    const inView = data.filter(s => bounds.contains([s.lat, s.lon]) && !markerByKey.has(s.key) && passes(s));
    if (inView.length > ALL_SUMMITS_MAX_MARKERS){
      app.setAllSummitsNote(tx(`${inView.length} summits in view — zoom in further to show them`, `${inView.length} Gipfel im Ausschnitt — weiter hineinzoomen, um sie zu zeigen`));
      return;
    }
    app.setAllSummitsNote('');
    const { radius, weight } = dotSize(map.getZoom(), inView.length);
    for (const entry of inView){
      const marker = L.circleMarker([entry.lat, entry.lon], {
        renderer: allSummitsRenderer,
        radius,
        weight,
        color: '#fff',
        fillColor: sotlasPointsColor(entry.points),
        fillOpacity: 0.8,
      });
      const cand = () => ({ ...entry, ...splitSummitKey(entry.key) });
      // a function, not a node: re-evaluated on each open so pin/reference state stays current
      marker.bindPopup(() => allSummitPopup(entry,
        { pinned: state.candidates.has(entry.key), isRef: entry.key === state.referenceKey, hasRef: !!state.referenceKey, hasActivationData: app.hasActivationData() }, {
          setRef: () => { app.pin(cand(), { asReference: true }); marker.closePopup(); },
          clearRef: () => { app.setReference(null); marker.closePopup(); },
          pin: () => { app.pin(cand()); marker.closePopup(); },
          unpin: () => { app.unpin(entry.key); marker.closePopup(); },
          pathCheck: opener => app.pathCheck(entry.key, opener),
        }), CARD);
      marker.addTo(allSummitsLayer);
    }
  }

  // Switch the overlay on (the data must be loaded) or off.
  function setAllSummits(on){
    allSummitsEnabled = on;
    if (on){
      allSummitsLayer.addTo(map);
    } else {
      allSummitsLayer.clearLayers();
      map.removeLayer(allSummitsLayer);
    }
  }

  return {
    map,
    inView,
    markFound,
    showFound,
    updateDistanceLine,
    hover,
    renderMarkers,
    renderAllSummitsOverlay,
    setAllSummits,
    hasMarkers: () => markerByKey.size > 0,
    relabel: relabelLayers,
    sotlasUrl: () => { const c = map.getCenter(); return sotlasMapUrl(c.lat, c.lng, map.getZoom()); },
  };
}
