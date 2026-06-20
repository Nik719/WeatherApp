/* WorldMap — Leaflet day/night map with click-to-weather */
(function () {
  'use strict';

  /* ── Sun position (Julian Date) ────────────────────────────────── */
  function sunPos(now) {
    const JD   = now / 86400000 + 2440587.5;
    const n    = JD - 2451545.0;
    const L    = (280.460 + 0.9856474 * n) % 360;
    const g    = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const lam  = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    const eps  = 23.439 * Math.PI / 180;
    const dec  = Math.asin(Math.sin(eps) * Math.sin(lam));
    const RA   = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    const GMST = (18.697374558 + 24.06570982441908 * n) % 24;
    const lon  = (RA * 180 / Math.PI / 15 - GMST) * 15;
    return { lat: dec * 180 / Math.PI, lon: ((lon % 360) + 360) % 360 - 180 };
  }

  /* ── Terminator polygon for the night hemisphere ───────────────── */
  function nightPoly(sLat, sLon) {
    const d = sLat * Math.PI / 180;
    const pts = [];

    for (let lon = -180; lon <= 180; lon++) {
      const t   = (lon - sLon) * Math.PI / 180;
      const lat = Math.abs(d) < 0.02
        ? 0
        : Math.atan(-Math.cos(t) / Math.tan(d)) * 180 / Math.PI;
      pts.push([lat, lon]);
    }

    /* close around the dark pole */
    if (d >= 0) {
      pts.push([-90, 180], [-90, -180]);
    } else {
      pts.push([90, 180], [90, -180]);
    }

    return pts;
  }

  /* twilight band: shift terminator ~8° toward night side */
  function twilightPoly(sLat, sLon) {
    const d   = sLat * Math.PI / 180;
    const shift = d >= 0 ? -8 : 8;
    const pts = [];

    for (let lon = -180; lon <= 180; lon++) {
      const t   = (lon - sLon) * Math.PI / 180;
      const lat = Math.abs(d) < 0.02
        ? shift
        : Math.atan(-Math.cos(t) / Math.tan(d)) * 180 / Math.PI + shift;
      pts.push([Math.max(-90, Math.min(90, lat)), lon]);
    }

    if (d >= 0) {
      pts.push([-90, 180], [-90, -180]);
    } else {
      pts.push([90, 180], [90, -180]);
    }

    return pts;
  }

  /* ── Tile URLs ─────────────────────────────────────────────────── */
  const TILES = {
    dark:  { url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
             attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
    light: { url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
             attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' },
  };

  /* ══════════════════════════════════════════════════════════════════
     WorldMap
  ══════════════════════════════════════════════════════════════════ */
  class WorldMap {
    constructor(el) {
      this.el       = el;
      this.onSelect = null;

      this._map     = null;
      this._tiles   = null;
      this._night   = null;
      this._twi     = null;
      this._sunMark = null;
      this._selMark = null;
      this._timer   = null;

      this._init();
    }

    _init() {
      const isLight = document.body.dataset.colorScheme === 'light';

      this._map = L.map(this.el, {
        center: [20, 10],
        zoom: 2,
        minZoom: 2,
        maxZoom: 16,
        zoomControl: true,
        attributionControl: true,
        worldCopyJump: true,
      });

      this._tiles = this._makeTiles(isLight).addTo(this._map);
      this._rebuildOverlay();

      /* click → weather */
      this._map.on('click', e => {
        const { lat, lng } = e.latlng;
        this._placeMarker(lat, lng);
        if (this.onSelect) this.onSelect(lat, lng);
      });

      /* refresh night overlay every 60 s */
      this._timer = setInterval(() => this._rebuildOverlay(), 60000);
    }

    _makeTiles(isLight) {
      const t = isLight ? TILES.light : TILES.dark;
      return L.tileLayer(t.url, { subdomains: 'abcd', maxZoom: 19, attribution: t.attr });
    }

    _rebuildOverlay() {
      const { lat, lon } = sunPos(Date.now());

      /* remove old layers */
      if (this._twi)     { this._map.removeLayer(this._twi);     this._twi = null; }
      if (this._night)   { this._map.removeLayer(this._night);   this._night = null; }
      if (this._sunMark) { this._map.removeLayer(this._sunMark); this._sunMark = null; }

      /* twilight band */
      this._twi = L.polygon(twilightPoly(lat, lon), {
        stroke: false,
        fillColor: '#001835',
        fillOpacity: 0.18,
        interactive: false,
      }).addTo(this._map);

      /* night side */
      this._night = L.polygon(nightPoly(lat, lon), {
        color:       '#001835',
        weight:      1,
        opacity:     0.4,
        dashArray:   '5,4',
        fillColor:   '#001428',
        fillOpacity: 0.46,
        interactive: false,
      }).addTo(this._map);

      /* sun marker */
      const sunIcon = L.divIcon({
        className: '',
        html: '<div class="sun-map-marker">☀</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      this._sunMark = L.marker([lat, lon], { icon: sunIcon, interactive: false })
        .addTo(this._map);
    }

    _placeMarker(lat, lng) {
      if (this._selMark) {
        this._selMark.setLatLng([lat, lng]);
      } else {
        const icon = L.divIcon({
          className: '',
          html: '<div class="sel-map-marker"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        this._selMark = L.marker([lat, lng], { icon }).addTo(this._map);
      }
    }

    setColorScheme(isLight) {
      if (this._tiles) { this._map.removeLayer(this._tiles); }
      this._tiles = this._makeTiles(isLight).addTo(this._map);
    }

    invalidate() {
      if (this._map) this._map.invalidateSize();
    }

    destroy() {
      clearInterval(this._timer);
      if (this._map) this._map.remove();
    }
  }

  window.WorldMap = WorldMap;
})();
