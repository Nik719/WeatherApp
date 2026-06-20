/* WeatherGlobe — real-time day/night 3D globe using Canvas 2D + orthographic projection */

(function () {
  'use strict';

  /* ── Simplified continent polygons [lon, lat] ──────────────────────────── */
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
     [-55,-35],[-67,-56],[-72,-50],[-72,-40],[-75,-30],[-80,-5],[- 78,5],[-80,12]],
    /* Europe */
    [[-10,36],[0,36],[10,38],[18,38],[28,41],[30,46],[28,55],[25,65],[20,70],
     [15,70],[5,62],[-2,55],[-5,48],[-8,44],[-10,36]],
    /* Scandinavia */
    [[5,58],[10,58],[12,56],[18,55],[25,60],[30,65],[30,70],[25,72],[18,70],[10,63],[5,58]],
    /* Africa */
    [[-18,15],[0,15],[10,25],[20,38],[35,22],[40,12],[42,0],[40,-5],[35,-25],
     [25,-35],[18,-35],[12,-18],[8,-5],[-2,5],[-15,10],[-18,15]],
    /* Asia (simplified) */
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
    /* Indonesia (simplified) */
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

  /* ── Point-in-polygon (ray casting) ──────────────────────────────────── */
  function pip(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (((yi > py) !== (yj > py)) &&
          px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  /* ── Precompute 360×180 land mask ────────────────────────────────────── */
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

  /* ── Sun position (approximate, Julian Date astronomy) ───────────────── */
  function sunLatLon(date) {
    const JD = date / 86400000 + 2440587.5;
    const n  = JD - 2451545.0;
    const L  = (280.460 + 0.9856474 * n) % 360;
    const g  = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    const eps = 23.439 * Math.PI / 180;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const RA  = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    const GMST = (18.697374558 + 24.06570982441908 * n) % 24;
    const lon  = (RA * 180 / Math.PI / 15 - GMST) * 15;
    return [dec * 180 / Math.PI, ((lon % 360) + 360) % 360 - 180];
  }

  /* ── Illumination: cosine of angle to sub-solar point ───────────────── */
  function illum(lat, lon, sLat, sLon) {
    const φ  = lat  * Math.PI / 180,  λ  = lon  * Math.PI / 180;
    const φs = sLat * Math.PI / 180,  λs = sLon * Math.PI / 180;
    return Math.sin(φ) * Math.sin(φs) +
           Math.cos(φ) * Math.cos(φs) * Math.cos(λ - λs);
  }

  /* ── Pixel colour ────────────────────────────────────────────────────── */
  function pixelColor(isLand, il, lat, isLight) {
    const absLat = Math.abs(lat);
    /* Polar day / polar night (rough: sun declination handled by illum) */
    const polarDay   = il > 0.08 && absLat > 66;
    const polarNight = il < -0.08 && absLat > 66;

    if (isLand) {
      if (il > 0.18)      return isLight ? [62,137,72]   : [55,120,65];   // day land
      if (il > 0.08)      return isLight ? [95,155,80]   : [40,100,50];   // bright twilight land
      if (il > -0.08)     return isLight ? [70,100,80]   : [25,65,40];    // dim twilight land
      if (polarNight)     return [28,18,45];                               // polar night land
      return isLight      ? [20,35,25]   : [15,25,18];                     // night land
    } else {
      /* Antarctica ice */
      if (absLat > 70 && lat < 0) {
        if (il > 0) return [210,230,245];
        return [160,180,200];
      }
      if (il > 0.18)      return isLight ? [50,120,200]  : [30,100,190];  // day ocean
      if (il > 0.08)      return [90,130,180];                            // bright twilight ocean
      if (il > 0.02)      return [100,85,60];                             // dawn/dusk orange
      if (il > -0.08)     return [55,45,35];                              // dim twilight
      if (polarNight)     return [18,12,35];                              // polar night ocean
      if (polarDay)       return [20,110,200];                            // midnight sun ocean
      return isLight      ? [10,30,70]   : [5,15,45];                     // night ocean
    }
  }

  /* ── City lights (sparse dots on night side) ─────────────────────────── */
  const LIGHTS = [
    [40.7,-74],[51.5,-0.1],[48.9,2.3],[52.5,13.4],[55.8,37.6],
    [35.7,139.7],[22.3,114.2],[19.1,72.9],[28.6,77.2],[1.3,103.8],
    [31.2,121.5],[23.1,113.3],[-33.9,151],[-26.2,28],[30.1,31.2],
    [-23.5,-46.6],[4.7,-74.1],[6.5,3.4],[41.0,28.9],[37.6,126.9],
    [13.1,80.3],[12.9,77.6],[17.4,78.5],[22.6,88.4],[23.0,72.6],
    [18.5,73.9],[26.9,75.8],[10.5,76.9],[13.1,80.3],[11.1,76.9],
  ];

  class WeatherGlobe {
    constructor(canvas) {
      this.canvas  = canvas;
      this.ctx     = canvas.getContext('2d');
      this.R       = 0;       // sphere radius in px
      this.cx      = 0;       // canvas centre x
      this.cy      = 0;       // canvas centre y
      this.rotY    = 0;       // longitude offset (degrees)
      this.rotX    = 15;      // tilt (degrees, fixed)
      this.dragging = false;
      this.dragX   = 0;
      this.lastT   = 0;
      this.mask    = null;
      this.raf     = null;

      this._resize();
      this._buildMask();
      this._bindEvents();
      this._tick = this._tick.bind(this);
      this.raf = requestAnimationFrame(this._tick);
    }

    _resize() {
      const dpr = window.devicePixelRatio || 1;
      const size = this.canvas.offsetWidth || 240;
      this.canvas.width  = size * dpr;
      this.canvas.height = size * dpr;
      this.R  = (size * dpr) / 2 - 2;
      this.cx = (size * dpr) / 2;
      this.cy = (size * dpr) / 2;
    }

    _buildMask() {
      this.mask = buildMask();
    }

    _bindEvents() {
      const el = this.canvas;
      el.addEventListener('mousedown',  e => { this.dragging = true;  this.dragX = e.clientX; });
      el.addEventListener('mousemove',  e => { if (this.dragging) { this.rotY += (e.clientX - this.dragX) * 0.4; this.dragX = e.clientX; } });
      el.addEventListener('mouseup',    () => { this.dragging = false; });
      el.addEventListener('mouseleave', () => { this.dragging = false; });
      el.addEventListener('touchstart', e => { this.dragging = true;  this.dragX = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchmove',  e => { if (this.dragging) { this.rotY += (e.touches[0].clientX - this.dragX) * 0.4; this.dragX = e.touches[0].clientX; } }, { passive: true });
      el.addEventListener('touchend',   () => { this.dragging = false; });
    }

    _tick(t) {
      const dt = t - this.lastT;
      this.lastT = t;
      if (!this.dragging) this.rotY += dt * 0.005; // ~0.3°/s auto-rotate
      this._render();
      this.raf = requestAnimationFrame(this._tick);
    }

    _render() {
      const { ctx, R, cx, cy, mask, rotY, rotX } = this;
      const W = this.canvas.width, H = this.canvas.height;
      const isLight = document.body.dataset.colorScheme === 'light';

      /* Sun position */
      const [sLat, sLon] = sunLatLon(Date.now());

      /* ImageData for pixel-level fill */
      const img = ctx.createImageData(W, H);
      const data = img.data;

      const R2 = R * R;
      const rotYrad = rotY * Math.PI / 180;
      const rotXrad = rotX * Math.PI / 180;

      for (let py = 0; py < H; py++) {
        const dy = py - cy;
        for (let px = 0; px < W; px++) {
          const dx = px - cx;
          const d2 = dx * dx + dy * dy;
          if (d2 > R2) continue;

          /* 3-D point on sphere */
          const dz = Math.sqrt(R2 - d2);
          /* Apply X-tilt (fixed), then Y-rotation */
          const x0 = dx / R;
          const y0 = (-dy * Math.cos(rotXrad) + dz * Math.sin(rotXrad)) / R;
          const z0 = (dy * Math.sin(rotXrad) + dz * Math.cos(rotXrad)) / R;

          const lat = Math.asin(Math.max(-1, Math.min(1, y0))) * 180 / Math.PI;
          const lon = (Math.atan2(x0, z0) - rotYrad) * 180 / Math.PI;
          const lonN = ((lon % 360) + 360) % 360;

          /* Land mask lookup */
          const mr = Math.round(90 - lat - 0.5);
          const mc = Math.round(lonN);
          const mr2 = Math.max(0, Math.min(179, mr));
          const mc2 = Math.max(0, Math.min(359, mc));
          const isLand = mask[mr2 * 360 + mc2] === 1;

          /* Illumination */
          const il = illum(lat, lon, sLat, sLon);

          /* Colour */
          const [r, g, b] = pixelColor(isLand, il, lat, isLight);

          /* City lights on night side */
          let cr = r, cg = g, cb = b;
          if (il < 0 && isLand) {
            for (const [cLat, cLon] of LIGHTS) {
              const dLat = lat - cLat, dLon = lon - cLon;
              if (dLat*dLat + dLon*dLon < 0.8) { cr=255; cg=240; cb=180; break; }
            }
          }

          /* Limb darkening */
          const limb = Math.sqrt(1 - (dx*dx + dy*dy) / R2);
          const ld = 0.5 + 0.5 * limb;

          const idx = (py * W + px) * 4;
          data[idx]   = cr * ld;
          data[idx+1] = cg * ld;
          data[idx+2] = cb * ld;
          data[idx+3] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);

      /* Atmosphere glow */
      const grd = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.06);
      grd.addColorStop(0,   isLight ? 'rgba(100,160,255,0.30)' : 'rgba(80,140,255,0.28)');
      grd.addColorStop(1,   'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      /* Specular highlight */
      const spec = ctx.createRadialGradient(cx - R*0.3, cy - R*0.3, 0, cx, cy, R);
      spec.addColorStop(0,   'rgba(255,255,255,0.12)');
      spec.addColorStop(0.4, 'rgba(255,255,255,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = spec;
      ctx.fill();
    }

    destroy() {
      if (this.raf) cancelAnimationFrame(this.raf);
    }
  }

  window.WeatherGlobe = WeatherGlobe;
})();
