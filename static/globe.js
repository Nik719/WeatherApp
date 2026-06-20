/* WeatherGlobe — real-time day/night globe with zoom + click-to-select location */

(function () {
  'use strict';

  /* ── Continent polygons [lon, lat] ──────────────────────────────────── */
  const LAND = [
    /* North America */
    [[-168,72],[-140,70],[-120,74],[-85,73],[-72,83],[-60,83],[-55,75],[-65,68],
     [-55,60],[-55,47],[-67,44],[-70,41],[-75,35],[-80,25],[-87,30],[-90,29],
     [-97,26],[-105,23],[-108,28],[-115,32],[-120,35],[-124,48],[-130,54],
     [-140,60],[-152,60],[-162,60],[-168,62],[-168,72]],
    /* Greenland */
    [[-44,83],[-25,83],[-18,75],[-20,70],[-28,65],[-42,65],[-52,68],[-58,75],[-44,83]],
    /* South America */
    [[-80,12],[-60,13],[-50,5],[-35,-5],[-35,-10],[-40,-20],[-45,-25],[-50,-30],
     [-55,-35],[-67,-56],[-72,-50],[-72,-40],[-75,-30],[-80,-5],[-78,5],[-80,12]],
    /* Europe */
    [[-10,36],[0,36],[10,38],[18,38],[28,41],[30,46],[28,55],[25,65],[20,70],
     [15,70],[5,62],[-2,55],[-5,48],[-8,44],[-10,36]],
    /* Scandinavia */
    [[5,58],[10,58],[12,56],[18,55],[25,60],[30,65],[30,70],[25,72],[18,70],[10,63],[5,58]],
    /* Africa */
    [[-18,15],[0,15],[10,25],[20,38],[35,22],[40,12],[42,0],[40,-5],[35,-25],
     [25,-35],[18,-35],[12,-18],[8,-5],[-2,5],[-15,10],[-18,15]],
    /* Asia */
    [[25,72],[60,70],[100,72],[120,72],[140,70],[160,65],[160,55],[145,45],
     [140,35],[130,32],[120,22],[110,10],[100,5],[95,15],[80,10],[70,22],
     [60,22],[50,28],[42,37],[35,38],[28,41],[25,72]],
    /* India */
    [[68,23],[72,22],[77,8],[80,10],[85,18],[88,22],[80,28],[72,25],[68,23]],
    /* Japan */
    [[130,31],[132,33],[135,34],[139,36],[141,40],[141,43],[135,43],[133,35],[130,31]],
    /* Australia */
    [[114,-22],[120,-18],[130,-12],[138,-12],[148,-18],[152,-25],[152,-38],
     [145,-38],[138,-35],[130,-32],[122,-34],[115,-30],[114,-22]],
    /* New Zealand */
    [[172,-40],[175,-38],[178,-38],[178,-42],[172,-46],[170,-44],[172,-40]],
    /* UK / Ireland */
    [[-6,50],[0,51],[2,52],[0,56],[-4,58],[-6,55],[-8,54],[-6,50]],
    /* Indonesia */
    [[96,5],[105,6],[110,7],[114,8],[120,3],[125,1],[130,0],[132,-2],[128,-8],
     [115,-8],[108,-7],[105,-7],[100,-2],[96,5]],
    /* Philippines */
    [[118,18],[120,18],[122,16],[122,10],[118,6],[116,8],[118,18]],
    /* Sri Lanka */
    [[80,9],[81,8],[81,7],[80,6],[80,9]],
    /* Madagascar */
    [[44,-12],[48,-13],[50,-18],[48,-25],[44,-25],[43,-18],[44,-12]],
    /* Antarctica */
    [[-180,-70],[-90,-70],[0,-70],[90,-70],[180,-70],[180,-90],[-180,-90],[-180,-70]],
  ];

  /* ── Point-in-polygon ─────────────────────────────────────────────── */
  function pip(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (((yi > py) !== (yj > py)) &&
          px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /* ── Precompute 360×180 land mask ────────────────────────────────── */
  function buildMask() {
    const mask = new Uint8Array(360 * 180);
    for (let r = 0; r < 180; r++) {
      const lat = 90 - r - 0.5;
      for (let c = 0; c < 360; c++) {
        const lon = c - 180 + 0.5;
        for (const poly of LAND) {
          if (pip(lon, lat, poly)) { mask[r * 360 + c] = 1; break; }
        }
      }
    }
    return mask;
  }

  /* ── Sun position (Julian Date astronomy) ────────────────────────── */
  function sunLatLon(date) {
    const JD  = date / 86400000 + 2440587.5;
    const n   = JD - 2451545.0;
    const L   = (280.460 + 0.9856474 * n) % 360;
    const g   = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    const eps = 23.439 * Math.PI / 180;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const RA  = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    const GMST = (18.697374558 + 24.06570982441908 * n) % 24;
    const lon  = (RA * 180 / Math.PI / 15 - GMST) * 15;
    return [dec * 180 / Math.PI, ((lon % 360) + 360) % 360 - 180];
  }

  /* ── Illumination ────────────────────────────────────────────────── */
  function illum(lat, lon, sLat, sLon) {
    const φ  = lat  * Math.PI / 180, λ  = lon  * Math.PI / 180;
    const φs = sLat * Math.PI / 180, λs = sLon * Math.PI / 180;
    return Math.sin(φ) * Math.sin(φs) + Math.cos(φ) * Math.cos(φs) * Math.cos(λ - λs);
  }

  /* ── Pixel colour ────────────────────────────────────────────────── */
  function pixelColor(isLand, il, lat, isLight) {
    const absLat    = Math.abs(lat);
    const polarDay  = il > 0.08  && absLat > 66;
    const polarNight = il < -0.08 && absLat > 66;

    if (isLand) {
      if (il > 0.18)   return isLight ? [62,137,72]  : [55,120,65];
      if (il > 0.08)   return isLight ? [95,155,80]  : [40,100,50];
      if (il > -0.08)  return isLight ? [70,100,80]  : [25,65,40];
      if (polarNight)  return [28,18,45];
      return isLight   ? [20,35,25]  : [15,25,18];
    }
    if (absLat > 70 && lat < 0) return il > 0 ? [210,230,245] : [160,180,200];
    if (il > 0.18)   return isLight ? [50,120,200] : [30,100,190];
    if (il > 0.08)   return [90,130,180];
    if (il > 0.02)   return [100,85,60];
    if (il > -0.08)  return [55,45,35];
    if (polarNight)  return [18,12,35];
    if (polarDay)    return [20,110,200];
    return isLight   ? [10,30,70]  : [5,15,45];
  }

  /* ── City lights ─────────────────────────────────────────────────── */
  const LIGHTS = [
    [40.7,-74],[51.5,-0.1],[48.9,2.3],[52.5,13.4],[55.8,37.6],
    [35.7,139.7],[22.3,114.2],[19.1,72.9],[28.6,77.2],[1.3,103.8],
    [31.2,121.5],[23.1,113.3],[-33.9,151],[-26.2,28],[30.1,31.2],
    [-23.5,-46.6],[4.7,-74.1],[6.5,3.4],[41.0,28.9],[37.6,126.9],
    [13.1,80.3],[12.9,77.6],[17.4,78.5],[22.6,88.4],[23.0,72.6],
    [18.5,73.9],[26.9,75.8],[10.5,76.9],[11.1,76.9],
  ];

  /* ════════════════════════════════════════════════════════════════════
     WeatherGlobe class
  ════════════════════════════════════════════════════════════════════ */
  class WeatherGlobe {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx    = canvas.getContext('2d');
      this.R      = 0;
      this.cx     = 0;
      this.cy     = 0;
      this.rotY   = 0;
      this.rotX   = 15;
      this.zoom   = 1;

      /* interaction state */
      this.dragging    = false;
      this.dragX       = 0;
      this._dragStartX = 0;
      this._dragStartY = 0;
      this._dragMoved  = false;
      this.pinchDist   = null;

      this.lastT  = 0;
      this.mask   = null;
      this.raf    = null;
      this.marker = null;       // {lat, lon} of the selected point
      this.onSelect = null;     // callback(lat, lon)

      this._resize();
      this._buildMask();
      this._bindEvents();
      this._tick = this._tick.bind(this);
      this.raf = requestAnimationFrame(this._tick);
    }

    /* ── Setup ──────────────────────────────────────────────────────── */
    _resize() {
      const dpr  = window.devicePixelRatio || 1;
      const size = this.canvas.offsetWidth || 240;
      this.canvas.width  = size * dpr;
      this.canvas.height = size * dpr;
      this.R  = (size * dpr) / 2 - 2;
      this.cx = (size * dpr) / 2;
      this.cy = (size * dpr) / 2;
    }

    _buildMask() { this.mask = buildMask(); }

    _bindEvents() {
      const el  = this.canvas;
      const dpr = window.devicePixelRatio || 1;

      /* ── Mouse ── */
      el.addEventListener('mousedown', e => {
        this.dragging    = true;
        this.dragX       = e.clientX;
        this._dragStartX = e.clientX;
        this._dragStartY = e.clientY;
        this._dragMoved  = false;
      });
      el.addEventListener('mousemove', e => {
        if (!this.dragging) return;
        if (Math.hypot(e.clientX - this._dragStartX, e.clientY - this._dragStartY) > 4)
          this._dragMoved = true;
        this.rotY += (e.clientX - this.dragX) * 0.4;
        this.dragX = e.clientX;
      });
      el.addEventListener('mouseup', e => {
        if (this.dragging && !this._dragMoved) this._handleClick(e.clientX, e.clientY);
        this.dragging = false;
      });
      el.addEventListener('mouseleave', () => { this.dragging = false; });

      /* ── Scroll to zoom ── */
      el.addEventListener('wheel', e => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.88 : 1.14;
        this.zoom = Math.max(1, Math.min(5, this.zoom * factor));
      }, { passive: false });

      /* ── Touch ── */
      el.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          this.dragging    = true;
          this.dragX       = e.touches[0].clientX;
          this._dragStartX = e.touches[0].clientX;
          this._dragStartY = e.touches[0].clientY;
          this._dragMoved  = false;
        } else if (e.touches.length === 2) {
          this.dragging   = false;
          this.pinchDist  = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY);
          this._dragMoved = true; // suppress click on pinch-start
        }
      }, { passive: true });

      el.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && this.dragging) {
          const dx = e.touches[0].clientX - this._dragStartX;
          const dy = e.touches[0].clientY - this._dragStartY;
          if (Math.hypot(dx, dy) > 4) this._dragMoved = true;
          this.rotY += (e.touches[0].clientX - this.dragX) * 0.4;
          this.dragX = e.touches[0].clientX;
        } else if (e.touches.length === 2 && this.pinchDist !== null) {
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY);
          this.zoom = Math.max(1, Math.min(5, this.zoom * (d / this.pinchDist)));
          this.pinchDist = d;
        }
      }, { passive: true });

      el.addEventListener('touchend', e => {
        if (this.dragging && !this._dragMoved && e.changedTouches.length === 1)
          this._handleClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        this.dragging  = false;
        this.pinchDist = null;
      });
    }

    /* ── Click → lat/lon → callback ────────────────────────────────── */
    _handleClick(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width  / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const px = (clientX - rect.left) * scaleX;
      const py = (clientY - rect.top)  * scaleY;
      const ll = this._pixelToLatLon(px, py);
      if (ll) {
        this.marker = ll;
        if (this.onSelect) this.onSelect(ll.lat, ll.lon);
      }
    }

    /* ── Inverse projection: canvas pixel → {lat, lon} ─────────────── */
    _pixelToLatLon(px, py) {
      const R   = this.R * this.zoom;
      const dx  = px - this.cx;
      const dy  = py - this.cy;
      if (dx * dx + dy * dy > R * R) return null;

      const dz   = Math.sqrt(R * R - dx * dx - dy * dy);
      const cosX = Math.cos(this.rotX * Math.PI / 180);
      const sinX = Math.sin(this.rotX * Math.PI / 180);

      const x0 = dx / R;
      const y0 = (-dy * cosX + dz * sinX) / R;
      const z0 = ( dy * sinX + dz * cosX) / R;

      const lat = Math.asin(Math.max(-1, Math.min(1, y0))) * 180 / Math.PI;
      const lon = (Math.atan2(x0, z0) - this.rotY * Math.PI / 180) * 180 / Math.PI;
      return { lat, lon: ((lon % 360) + 540) % 360 - 180 };
    }

    /* ── Forward projection: {lat, lon} → canvas pixel (or null if back) */
    _latLonToPixel(lat, lon) {
      const R       = this.R * this.zoom;
      const rotYrad = this.rotY * Math.PI / 180;
      const cosX    = Math.cos(this.rotX * Math.PI / 180);
      const sinX    = Math.sin(this.rotX * Math.PI / 180);

      const φ       = lat * Math.PI / 180;
      const lonView = lon * Math.PI / 180 + rotYrad;

      const x0 = Math.cos(φ) * Math.sin(lonView);
      const y0 = Math.sin(φ);
      const z0 = Math.cos(φ) * Math.cos(lonView);

      // Invert the X-tilt transform to get canvas dy, dz
      const dy = R * (z0 * sinX - y0 * cosX);
      const dz = R * (y0 * sinX + z0 * cosX);

      if (dz <= 0) return null; // behind the sphere

      return { px: this.cx + x0 * R, py: this.cy + dy };
    }

    /* ── Animation loop ─────────────────────────────────────────────── */
    _tick(t) {
      const dt = t - this.lastT;
      this.lastT = t;
      if (!this.dragging) this.rotY += dt * 0.005;
      this._render();
      this.raf = requestAnimationFrame(this._tick);
    }

    /* ── Render ─────────────────────────────────────────────────────── */
    _render() {
      const { ctx, cx, cy, mask } = this;
      const W      = this.canvas.width;
      const H      = this.canvas.height;
      const R      = this.R * this.zoom;
      const R2     = R * R;
      const isLight = document.body.dataset.colorScheme === 'light';

      const rotYrad = this.rotY * Math.PI / 180;
      const cosX    = Math.cos(this.rotX * Math.PI / 180);
      const sinX    = Math.sin(this.rotX * Math.PI / 180);

      const [sLat, sLon] = sunLatLon(Date.now());

      const img  = ctx.createImageData(W, H);
      const data = img.data;

      for (let py = 0; py < H; py++) {
        const dy = py - cy;
        const dy2 = dy * dy;
        for (let px = 0; px < W; px++) {
          const dx = px - cx;
          const d2 = dx * dx + dy2;
          if (d2 > R2) continue;

          const dz = Math.sqrt(R2 - d2);
          const x0 = dx / R;
          const y0 = (-dy * cosX + dz * sinX) / R;
          const z0 = ( dy * sinX + dz * cosX) / R;

          const lat  = Math.asin(Math.max(-1, Math.min(1, y0))) * 180 / Math.PI;
          const lon  = (Math.atan2(x0, z0) - rotYrad) * 180 / Math.PI;
          const lonN = ((lon % 360) + 360) % 360;

          const mr = Math.max(0, Math.min(179, Math.round(90 - lat - 0.5)));
          const mc = Math.max(0, Math.min(359, Math.round(lonN)));
          const isLand = mask[mr * 360 + mc] === 1;

          const il = illum(lat, lon, sLat, sLon);
          let [r, g, b] = pixelColor(isLand, il, lat, isLight);

          /* city lights on night-side land */
          if (il < 0 && isLand) {
            for (const [cLat, cLon] of LIGHTS) {
              if ((lat - cLat) ** 2 + (lon - cLon) ** 2 < 0.8) {
                r = 255; g = 240; b = 180; break;
              }
            }
          }

          /* limb darkening */
          const ld = 0.5 + 0.5 * Math.sqrt(1 - d2 / R2);

          const idx = (py * W + px) * 4;
          data[idx]   = r * ld;
          data[idx+1] = g * ld;
          data[idx+2] = b * ld;
          data[idx+3] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);

      /* Atmosphere glow */
      const grd = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.08);
      grd.addColorStop(0, isLight ? 'rgba(100,160,255,0.30)' : 'rgba(80,140,255,0.28)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.08, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      /* Specular highlight */
      const spec = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 0, cx, cy, R);
      spec.addColorStop(0,   'rgba(255,255,255,0.13)');
      spec.addColorStop(0.4, 'rgba(255,255,255,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = spec;
      ctx.fill();

      /* Selected location marker */
      if (this.marker) {
        const pt = this._latLonToPixel(this.marker.lat, this.marker.lon);
        if (pt) {
          const { px, py } = pt;
          const t = (Date.now() % 1400) / 1400;

          /* pulse ring */
          ctx.beginPath();
          ctx.arc(px, py, 7 + t * 16, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,70,70,${(1 - t) * 0.85})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          /* solid dot */
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,55,55,0.95)';
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      /* Zoom indicator (shows briefly at bottom when zoom > 1) */
      if (this.zoom > 1.05) {
        const label = `${this.zoom.toFixed(1)}×`;
        ctx.font = `bold ${Math.round(11 * (window.devicePixelRatio || 1))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillText(label, cx, cy + R - 14 * (window.devicePixelRatio || 1));
      }
    }

    destroy() {
      if (this.raf) cancelAnimationFrame(this.raf);
    }
  }

  window.WeatherGlobe = WeatherGlobe;
})();
