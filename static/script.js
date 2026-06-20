/* ═══════════════════════════════════════════════════════════
   Weather Background — animated canvas art per condition
   ═══════════════════════════════════════════════════════════ */
class WeatherBackground {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    this.theme  = 'default';
    this.mx     = 0.5;   // normalised mouse x [0-1]
    this.my     = 0.5;   // normalised mouse y [0-1]
    this.particles    = [];
    this.clouds       = [];
    this.shootingStars= [];
    this.lightning    = null;
    this.lightningAlpha = 0;
    this.flashAlpha   = 0;

    this.resize();
    window.addEventListener('resize',    () => this.resize());
    window.addEventListener('mousemove', e  => {
      this.mx = e.clientX / this.w;
      this.my = e.clientY / this.h;
    });
    window.addEventListener('click', e => {
      if (this.theme === 'thunder') this.triggerLightning(e.clientX, 0);
    });
    this.tick();
  }

  resize() {
    this.w = this.canvas.width  = window.innerWidth;
    this.h = this.canvas.height = window.innerHeight;
    this.initParticles();
  }

  setTheme(theme) {
    this.theme       = theme;
    this.flashAlpha  = 0;
    this.lightning   = null;
    this.initParticles();
  }

  /* ── Particle / element setup per theme ──────────────────── */
  initParticles() {
    this.particles = [];
    this.clouds    = [];
    this.shootingStars = [];
    const { w, h, theme } = this;

    if (theme === 'sunny') {
      for (let i = 0; i < 70; i++) {
        this.particles.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -(Math.random() * 0.4 + 0.05),
          r:  Math.random() * 1.5 + 0.3,
          o:  Math.random() * 0.45 + 0.15,
        });
      }
    }

    if (theme === 'rain' || theme === 'thunder') {
      const count = theme === 'thunder' ? 260 : 150;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x:     Math.random() * w,
          y:     Math.random() * h,
          len:   Math.random() * 18 + 8,
          speed: Math.random() * 9 + 5,
          o:     Math.random() * 0.35 + 0.1,
        });
      }
    }

    if (theme === 'snow') {
      for (let i = 0; i < 130; i++) {
        this.particles.push({
          x:     Math.random() * w,
          y:     Math.random() * h,
          r:     Math.random() * 3 + 0.4,
          vx:    (Math.random() - 0.5) * 0.4,
          vy:    Math.random() * 0.7 + 0.15,
          phase: Math.random() * Math.PI * 2,
          o:     Math.random() * 0.55 + 0.2,
        });
      }
    }

    if (theme === 'night') {
      for (let i = 0; i < 220; i++) {
        this.particles.push({
          x:     Math.random() * w,
          y:     Math.random() * h * 0.92,
          r:     Math.random() * 1.4 + 0.2,
          base:  Math.random() * 0.55 + 0.2,
          phase: Math.random() * Math.PI * 2,
          spd:   Math.random() * 0.015 + 0.004,
        });
      }
    }

    if (theme === 'fog') {
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x:    (Math.random() - 0.2) * w,
          y:    h * 0.2 + Math.random() * h * 0.8,
          rw:   w * 0.4 + Math.random() * w * 0.7,
          rh:   60 + Math.random() * 100,
          spd:  (Math.random() - 0.5) * 0.35,
          o:    Math.random() * 0.045 + 0.015,
        });
      }
    }

    if (theme === 'cloudy') {
      for (let i = 0; i < 6; i++) {
        this.clouds.push({
          x:     Math.random() * w,
          y:     h * 0.08 + Math.random() * h * 0.45,
          spd:   (Math.random() * 0.25 + 0.08) * (Math.random() < 0.5 ? 1 : -1),
          scale: Math.random() * 0.9 + 0.5,
          o:     Math.random() * 0.07 + 0.04,
        });
      }
    }
  }

  /* ── Render loop ─────────────────────────────────────────── */
  tick() {
    requestAnimationFrame(() => this.tick());
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    switch (this.theme) {
      case 'sunny':   this.drawSunny();   break;
      case 'rain':    this.drawRain();    break;
      case 'thunder': this.drawThunder(); break;
      case 'snow':    this.drawSnow();    break;
      case 'fog':     this.drawFog();     break;
      case 'night':   this.drawNight();   break;
      case 'cloudy':  this.drawCloudy();  break;
      default:        this.drawDefault(); break;
    }
  }

  get isLight() { return document.body.dataset.colorScheme === 'light'; }

  /* ── SUNNY ───────────────────────────────────────────────── */
  drawSunny() {
    const { ctx, w, h, mx, my, particles } = this;
    const light = this.isLight;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      sky.addColorStop(0,    '#0d47a1');
      sky.addColorStop(0.5,  '#1976d2');
      sky.addColorStop(1,    '#64b5f6');
    } else {
      sky.addColorStop(0,    '#6e3e08');
      sky.addColorStop(0.45, '#a86018');
      sky.addColorStop(1,    '#c98828');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sx = w * 0.72 + (mx - 0.5) * 50;
    const sy = h * 0.18 + (my - 0.5) * 25;

    const coronaC0 = light ? 'rgba(255,236,64,0.18)' : 'rgba(251,191,36,0.09)';
    const coronaC1 = light ? 'rgba(255,200,40,0.07)' : 'rgba(251,130,60,0.04)';
    const corona = ctx.createRadialGradient(sx, sy, 40, sx, sy, 280);
    corona.addColorStop(0, coronaC0);
    corona.addColorStop(0.5, coronaC1);
    corona.addColorStop(1, 'transparent');
    ctx.fillStyle = corona;
    ctx.beginPath(); ctx.arc(sx, sy, 280, 0, Math.PI * 2); ctx.fill();

    const t = Date.now() / 9000;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t);
    const rayColor = light ? 'rgba(255,230,50,0.28)' : 'rgba(251,191,36,0.14)';
    for (let i = 0; i < 14; i++) {
      const a  = (i / 14) * Math.PI * 2;
      const lo = 52 + Math.sin(Date.now() / 1400 + i * 0.9) * 4;
      const hi = 78 + Math.sin(Date.now() / 1400 + i * 0.9) * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * lo, Math.sin(a) * lo);
      ctx.lineTo(Math.cos(a) * hi, Math.sin(a) * hi);
      ctx.strokeStyle = rayColor;
      ctx.lineWidth   = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, 48);
    core.addColorStop(0,    'rgba(255,252,210,0.96)');
    core.addColorStop(0.45, light ? 'rgba(255,220,30,0.75)' : 'rgba(251,191,36,0.55)');
    core.addColorStop(1,    'transparent');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(sx, sy, 48, 0, Math.PI * 2); ctx.fill();

    const dustColor = light ? 'rgba(200,240,255,0.55)' : 'rgba(255,235,160,0.65)';
    particles.forEach(p => {
      const dx   = mx * w - p.x;
      const dy   = my * h - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130) { p.vx -= (dx / dist) * 0.08; p.vy -= (dy / dist) * 0.08; }
      p.vx *= 0.992; p.vy *= 0.992;
      p.x  += p.vx;  p.y  += p.vy;
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = dustColor.replace('0.55)', `${p.o * 0.7})`).replace('0.65)', `${p.o * 0.7})`);
      ctx.fill();
    });
  }

  /* ── RAIN ────────────────────────────────────────────────── */
  drawRain() {
    const { ctx, w, h, mx, particles } = this;
    const light = this.isLight;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      sky.addColorStop(0, '#8fa8bc');
      sky.addColorStop(1, '#b0c4d4');
    } else {
      sky.addColorStop(0, '#040710');
      sky.addColorStop(1, '#08101e');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const dropColor = light ? [10, 30, 60] : [140, 185, 220];
    const dropOpMul = light ? 1.2 : 1;
    const windX = (mx - 0.5) * 5;
    particles.forEach(p => {
      p.x += windX; p.y += p.speed;
      if (p.y > h) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w) p.x = 0; if (p.x < 0) p.x = w;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - windX * 2, p.y - p.len);
      ctx.strokeStyle = `rgba(${dropColor[0]},${dropColor[1]},${dropColor[2]},${Math.min(p.o * dropOpMul, 0.7)})`;
      ctx.lineWidth   = light ? 1 : 0.8;
      ctx.stroke();
    });
    this.drawRipples(light);
  }

  drawRipples(light = false) {
    const { ctx, w, h } = this;
    const t = Date.now() / 1000;
    const rc = light ? '15,35,65' : '140,185,220';
    for (let i = 0; i < 6; i++) {
      const rx    = w * (i * 0.18 + 0.05);
      const ry    = h * 0.96;
      const phase = (t + i * 0.65) % 2;
      const alpha = Math.max(0, 0.18 - phase * 0.09);
      ctx.beginPath();
      ctx.ellipse(rx, ry, phase * 38 + 4, (phase * 38 + 4) * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rc},${alpha})`;
      ctx.lineWidth   = 0.9;
      ctx.stroke();
    }
  }

  /* ── THUNDER ─────────────────────────────────────────────── */
  drawThunder() {
    const { ctx, w, h, mx, particles } = this;
    const light = this.isLight;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      sky.addColorStop(0, '#3a4050');
      sky.addColorStop(1, '#505868');
    } else {
      sky.addColorStop(0, '#020408');
      sky.addColorStop(1, '#05080e');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(190,210,255,${this.flashAlpha * 0.18})`;
      ctx.fillRect(0, 0, w, h);
      this.flashAlpha = Math.max(0, this.flashAlpha - 0.04);
    }

    const windX = (mx - 0.5) * 6;
    const dropColor = light ? '10,25,50' : '120,165,210';
    particles.forEach(p => {
      p.x += windX; p.y += p.speed;
      if (p.y > h) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w) p.x = 0; if (p.x < 0) p.x = w;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - windX * 2, p.y - p.len);
      ctx.strokeStyle = `rgba(${dropColor},${p.o})`;
      ctx.lineWidth   = 0.7;
      ctx.stroke();
    });
    this.drawRipples(light);

    // Draw current bolt
    if (this.lightning) {
      this.drawBolt(this.lightning, this.lightningAlpha);
      this.lightningAlpha = Math.max(0, this.lightningAlpha - 0.035);
      if (this.lightningAlpha <= 0) this.lightning = null;
    }

    // Auto-fire lightning
    if (Math.random() < 0.003) {
      this.triggerLightning(w * (0.15 + Math.random() * 0.7), 0);
    }
  }

  triggerLightning(x, _y) {
    this.lightning      = this.genBolt(x, -10, this.h * (0.7 + Math.random() * 0.3));
    this.lightningAlpha = 1;
    this.flashAlpha     = 1;
  }

  genBolt(x, y0, y1) {
    const pts   = [{ x, y: y0 }];
    const steps = Math.floor((y1 - y0) / 18);
    let cx = x;
    for (let i = 1; i <= steps; i++) {
      cx += (Math.random() - 0.5) * 65;
      pts.push({ x: cx, y: y0 + (y1 - y0) * (i / steps) });
    }
    return pts;
  }

  drawBolt(pts, alpha) {
    const { ctx } = this;
    if (!pts || alpha <= 0) return;
    // Glow pass
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = `rgba(180,200,255,${alpha * 0.55})`;
    ctx.lineWidth   = 6;
    ctx.shadowBlur  = 22;
    ctx.shadowColor = 'rgba(170,190,255,0.7)';
    ctx.stroke();
    // Core
    ctx.lineWidth   = 1.5;
    ctx.strokeStyle = `rgba(240,245,255,${alpha})`;
    ctx.shadowBlur  = 0;
    ctx.stroke();
  }

  /* ── SNOW ────────────────────────────────────────────────── */
  drawSnow() {
    const { ctx, w, h, mx, my, particles } = this;
    const light = this.isLight;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (light) {
      sky.addColorStop(0, '#8dafc8');
      sky.addColorStop(1, '#c0d8ea');
    } else {
      sky.addColorStop(0, '#06090f');
      sky.addColorStop(1, '#0b1020');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const flakeColor = light ? '30,55,90' : '200,218,255';
    const t = Date.now() / 1000;
    particles.forEach(p => {
      const dx   = mx * w - p.x;
      const dy   = my * h - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 90) { p.vx -= (dx / dist) * 0.06; p.vy -= (dy / dist) * 0.025; }
      p.vx *= 0.97; p.vy = Math.max(0.1, p.vy * 0.98);
      p.x  += p.vx + Math.sin(t + p.phase) * 0.28;
      p.y  += p.vy;
      if (p.y > h) { p.y = -4; p.x = Math.random() * w; }
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${flakeColor},${light ? p.o * 0.7 : p.o})`;
      ctx.fill();
    });

    const mistStop = light ? 'rgba(160,190,215,0.18)' : 'rgba(140,165,200,0.07)';
    const mist = ctx.createLinearGradient(0, h * 0.84, 0, h);
    mist.addColorStop(0, 'transparent');
    mist.addColorStop(1, mistStop);
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h);
  }

  /* ── FOG ─────────────────────────────────────────────────── */
  drawFog() {
    const { ctx, w, h, mx, my, particles } = this;
    const light = this.isLight;

    ctx.fillStyle = light ? '#b8c4cc' : '#090b0f';
    ctx.fillRect(0, 0, w, h);

    const fogRGB = light ? '230,238,244' : '175,185,195';
    particles.forEach(p => {
      p.x += p.spd;
      if (p.x > w + p.rw / 2) p.x = -p.rw / 2;
      if (p.x < -p.rw / 2)    p.x = w + p.rw / 2;

      const dx   = mx * w - p.x;
      const dy   = my * h - p.y;
      const dist = Math.hypot(dx, dy);
      const opac = dist < 160 ? p.o * (dist / 160) : p.o;

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rw / 2);
      g.addColorStop(0, `rgba(${fogRGB},${light ? opac * 1.8 : opac})`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rw / 2, p.rh / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /* ── NIGHT ───────────────────────────────────────────────── */
  drawNight() {
    const { ctx, w, h, mx, my, particles } = this;
    const light = this.isLight;

    if (light) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0d1a35');
      sky.addColorStop(1, '#1a2d50');
      ctx.fillStyle = sky;
    } else {
      ctx.fillStyle = '#020307';
    }
    ctx.fillRect(0, 0, w, h);

    const t = Date.now() / 1000;

    // Stars
    particles.forEach(p => {
      const dx    = mx * w - p.x;
      const dy    = my * h - p.y;
      const dist  = Math.hypot(dx, dy);
      const boost = dist < 90 ? 1 + (1 - dist / 90) * 1.8 : 1;
      const alpha = Math.min(1, (p.base + Math.sin(t * p.spd * 60 + p.phase) * 0.22) * boost);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * boost, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(215,228,255,${alpha})`;
      ctx.fill();

      if (boost > 1.6) {  // sparkle halo near cursor
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * boost * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180,200,255,0.06)';
        ctx.fill();
      }
    });

    // Moon — drifts slightly with mouse
    const moonX = w * 0.8 + (mx - 0.5) * 18;
    const moonY = h * 0.14 + (my - 0.5) * 10;

    const moonGlow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 90);
    moonGlow.addColorStop(0, 'rgba(210,225,255,0.06)');
    moonGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = moonGlow;
    ctx.beginPath(); ctx.arc(moonX, moonY, 90, 0, Math.PI * 2); ctx.fill();

    const moonFace = ctx.createRadialGradient(moonX - 6, moonY - 6, 0, moonX, moonY, 30);
    moonFace.addColorStop(0, 'rgba(240,245,255,0.92)');
    moonFace.addColorStop(0.65, 'rgba(200,215,255,0.55)');
    moonFace.addColorStop(1, 'transparent');
    ctx.fillStyle = moonFace;
    ctx.beginPath(); ctx.arc(moonX, moonY, 30, 0, Math.PI * 2); ctx.fill();

    // Shooting stars
    if (Math.random() < 0.0025 && this.shootingStars.length < 2) {
      this.shootingStars.push({
        x: Math.random() * w * 0.65, y: Math.random() * h * 0.28,
        vx: 7 + Math.random() * 5, vy: 2.5 + Math.random() * 2, life: 1,
      });
    }
    this.shootingStars = this.shootingStars.filter(s => s.life > 0);
    this.shootingStars.forEach(s => {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14);
      ctx.strokeStyle = `rgba(220,232,255,${s.life * 0.75})`;
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      s.x += s.vx; s.y += s.vy; s.life -= 0.028;
    });
  }

  /* ── CLOUDY ──────────────────────────────────────────────── */
  drawCloudy() {
    const { ctx, w, h, mx, my, clouds } = this;
    const light = this.isLight;

    if (light) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#6890b0');
      sky.addColorStop(1, '#90aec8');
      ctx.fillStyle = sky;
    } else {
      ctx.fillStyle = '#0d1820';
    }
    ctx.fillRect(0, 0, w, h);

    clouds.forEach(c => {
      const dx    = mx * w - c.x;
      const dy    = my * h - c.y;
      const dist  = Math.hypot(dx, dy);
      const nudge = dist < 220 ? -(dx / dist) * 0.18 : 0;
      c.x += c.spd + nudge;
      if (c.x > w + 250) c.x = -250;
      if (c.x < -250)    c.x = w + 250;
      this.drawCloudShape(c.x, c.y, c.scale, c.o, light);
    });
  }

  drawCloudShape(x, y, scale, alpha, light = false) {
    const { ctx } = this;
    const r = 65 * scale;
    const cloudRGB = light ? '230,240,250' : '145,155,170';
    const blobs = [
      [0,       0,       r],
      [r*0.6,  -r*0.3,  r*0.72],
      [-r*0.6, -r*0.2,  r*0.78],
      [r*1.15,  r*0.1,  r*0.58],
      [-r*1.0, -r*0.1,  r*0.52],
    ];
    blobs.forEach(([ox, oy, or]) => {
      const g = ctx.createRadialGradient(x+ox, y+oy, 0, x+ox, y+oy, or);
      g.addColorStop(0, `rgba(${cloudRGB},${light ? alpha * 2.5 : alpha})`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, or, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /* ── DEFAULT (no theme yet) ──────────────────────────────── */
  drawDefault() {
    const { ctx, w, h } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (this.isLight) {
      sky.addColorStop(0, '#c8d8e8');
      sky.addColorStop(1, '#dce8f5');
    } else {
      sky.addColorStop(0, '#04040a');
      sky.addColorStop(1, '#0a0a12');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
  }
}

/* ═══════════════════════════════════════════════════════════
   App state
   ═══════════════════════════════════════════════════════════ */
let lastData    = null;
let activeUnit  = localStorage.getItem('unit') || 'c';
let activeChart = 'temp';
const MAX_RECENTS = 5;

let suggestTimer     = null;
let activeSuggestion = -1;

/* ── DOM refs ────────────────────────────────────────────── */
const form          = document.getElementById('weather-form');
const cityInput     = document.getElementById('city-input');
const searchBtn     = document.getElementById('search-btn');
const weatherCard   = document.getElementById('weather-card');
const skeleton      = document.getElementById('skeleton');
const errorBox      = document.getElementById('error-box');
const errorMsg      = document.getElementById('error-msg');
const recentsEl     = document.getElementById('recents');
const welcomeEl     = document.getElementById('welcome');
const suggestionsEl = document.getElementById('suggestions');
const chartPanel    = document.getElementById('chart-panel');
const forecastStrip = document.getElementById('forecast-strip');
const themeToggle   = document.getElementById('theme-toggle');

/* ── Background canvas ───────────────────────────────────── */
const bgCanvas = new WeatherBackground(document.getElementById('bg-canvas'));

/* ── Film grain ──────────────────────────────────────────── */
function initNoise() {
  const t = document.createElement('canvas');
  t.width = t.height = 200;
  const ctx = t.getContext('2d');
  const d = ctx.createImageData(200, 200);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255 | 0;
    d.data[i] = d.data[i+1] = d.data[i+2] = v;
    d.data[i+3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  document.querySelector('.noise-overlay').style.backgroundImage = `url(${t.toDataURL()})`;
}

/* ── Search ──────────────────────────────────────────────── */
form.addEventListener('submit', async e => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  hideSuggestions();
  await fetchWeather(city);
});

async function fetchWeather(city) {
  showSkeleton();
  try {
    const res  = await fetch(`/weather?city=${encodeURIComponent(city)}`);
    const data = await res.json();
    if (!res.ok) { showError(data.error || 'Something went wrong.'); return; }
    lastData = data;
    addRecent(data.city);
    applyTheme(data.condition_code, data.is_day);
    renderWeather(data, activeUnit);
    document.title = `${data.city} — Weather`;
  } catch {
    showError('Could not connect to the server. Please try again.');
  }
}

/* ── Render ──────────────────────────────────────────────── */
function renderWeather(d, unit) {
  const c = unit === 'c';

  document.getElementById('temperature').textContent = c ? d.temperature : d.temp_f;
  document.getElementById('feels-like').textContent  = c ? d.feels_like  : d.feelslike_f;
  document.querySelector('.feels-unit').textContent  = c ? '°C' : '°F';

  document.getElementById('temp-high').textContent = c ? d.high   : d.high_f;
  document.getElementById('temp-low').textContent  = c ? d.low    : d.low_f;

  document.getElementById('weather-description').textContent = d.description;
  document.getElementById('humidity').textContent    = d.humidity;
  document.getElementById('wind-speed').textContent  = d.wind_speed;
  document.getElementById('city-name').textContent   = `${d.city}, ${d.country}`;
  document.getElementById('local-time').textContent  = formatLocalTime(d.local_time);
  document.getElementById('weather-icon').src = d.icon;
  document.getElementById('weather-icon').alt = d.description;

  const uv = d.uv_index;
  document.getElementById('uv-index').textContent = uv;
  document.getElementById('uv-label').textContent  = uvLabel(uv);

  document.querySelectorAll('.unit-btn').forEach(btn =>
    btn.classList.toggle('active', btn.dataset.unit === unit));

  renderChart(d, unit);
  renderForecast(d, unit);

  hide(skeleton); hide(errorBox);
  show(weatherCard); show(chartPanel); show(forecastStrip);
  enableBtn();
}

/* ── Unit toggle ─────────────────────────────────────────── */
document.querySelectorAll('.unit-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const unit = btn.dataset.unit;
    if (unit === activeUnit || !lastData) return;
    activeUnit = unit;
    localStorage.setItem('unit', unit);
    renderWeather(lastData, unit);
  });
});

/* ── Chart tabs ──────────────────────────────────────────── */
document.querySelectorAll('.chart-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.chart === activeChart || !lastData) return;
    activeChart = btn.dataset.chart;
    document.querySelectorAll('.chart-tab').forEach(b =>
      b.classList.toggle('active', b.dataset.chart === activeChart));
    drawHourlyChart(lastData, activeChart);
  });
});

/* ── Autocomplete ────────────────────────────────────────── */
cityInput.addEventListener('input', () => {
  clearTimeout(suggestTimer);
  const q = cityInput.value.trim();
  if (q.length < 2) { hideSuggestions(); return; }
  suggestTimer = setTimeout(() => fetchSuggestions(q), 260);
});

cityInput.addEventListener('keydown', e => {
  const items = suggestionsEl.querySelectorAll('.suggestion-item');
  if (!items.length || suggestionsEl.classList.contains('hidden')) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeSuggestion = Math.min(activeSuggestion + 1, items.length - 1);
    highlightSuggestion(items);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeSuggestion = Math.max(activeSuggestion - 1, 0);
    highlightSuggestion(items);
  } else if (e.key === 'Escape') {
    hideSuggestions();
  } else if (e.key === 'Enter' && activeSuggestion >= 0) {
    e.preventDefault();
    items[activeSuggestion].click();
  }
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrapper')) hideSuggestions();
});

async function fetchSuggestions(q) {
  try {
    const res = await fetch(`/cities?q=${encodeURIComponent(q)}`);
    if (!res.ok) { hideSuggestions(); return; }
    renderSuggestions(await res.json());
  } catch { hideSuggestions(); }
}

function renderSuggestions(cities) {
  suggestionsEl.innerHTML = '';
  if (!cities.length) { hideSuggestions(); return; }
  cities.forEach(city => {
    const item = document.createElement('div');
    item.className = 'suggestion-item';
    item.setAttribute('role', 'option');
    const meta = [city.region, city.country].filter(Boolean).join(', ');
    item.innerHTML = `
      <svg class="pin-icon" width="12" height="12" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2" stroke-linecap="round"
           stroke-linejoin="round" aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
      <div class="suggestion-text">
        <span class="suggestion-city">${city.name}</span>
        <span class="suggestion-meta">${meta}</span>
      </div>`;
    item.addEventListener('click', () => {
      cityInput.value = city.name;
      hideSuggestions();
      fetchWeather(city.name);
    });
    suggestionsEl.appendChild(item);
  });
  activeSuggestion = -1;
  show(suggestionsEl);
}

function hideSuggestions() {
  hide(suggestionsEl);
  suggestionsEl.innerHTML = '';
  activeSuggestion = -1;
}

function highlightSuggestion(items) {
  items.forEach((item, i) => item.classList.toggle('active', i === activeSuggestion));
  const active = items[activeSuggestion];
  if (active) {
    const s = active.querySelector('.suggestion-city');
    if (s) cityInput.value = s.textContent;
  }
}

/* ── Recents ─────────────────────────────────────────────── */
function getRecents() {
  return JSON.parse(localStorage.getItem('recentCities') || '[]');
}

function addRecent(city) {
  let list = getRecents().filter(c => c.toLowerCase() !== city.toLowerCase());
  list.unshift(city);
  if (list.length > MAX_RECENTS) list = list.slice(0, MAX_RECENTS);
  localStorage.setItem('recentCities', JSON.stringify(list));
  renderRecents();
}

function renderRecents() {
  const list = getRecents();
  recentsEl.innerHTML = '';
  list.forEach(city => {
    const item = document.createElement('div');
    item.className = 'recent-item';
    item.setAttribute('role', 'listitem');

    const chip = document.createElement('button');
    chip.type      = 'button';
    chip.className = 'recent-chip';
    chip.innerHTML = `
      <svg class="chip-clock" width="9" height="9" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
           stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
      <span>${city}</span>`;
    chip.addEventListener('click', () => { cityInput.value = city; fetchWeather(city); });

    const x = document.createElement('button');
    x.type      = 'button';
    x.className = 'chip-dismiss';
    x.setAttribute('aria-label', `Remove ${city}`);
    x.innerHTML = `<svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    x.addEventListener('click', () => removeRecent(city));

    item.appendChild(chip);
    item.appendChild(x);
    recentsEl.appendChild(item);
  });
}

function removeRecent(city) {
  const list = getRecents().filter(c => c.toLowerCase() !== city.toLowerCase());
  localStorage.setItem('recentCities', JSON.stringify(list));
  renderRecents();
}

/* ── Theme ───────────────────────────────────────────────── */
function applyTheme(code, isDay) {
  const theme = resolveTheme(code, isDay);
  document.body.dataset.theme = theme;
  bgCanvas.setTheme(theme);
}

function resolveTheme(code, isDay) {
  if (code === 1000) return isDay ? 'sunny' : 'night';
  if ([1003,1006,1009].includes(code)) return isDay ? 'cloudy' : 'night';
  if ([1030,1135,1147].includes(code)) return 'fog';
  if ([1087,1273,1276,1279,1282].includes(code)) return 'thunder';
  const snow = [1066,1114,1117,1204,1207,1210,1213,1216,1219,1222,1225,1237,1255,1258,1261,1264];
  if (snow.includes(code)) return 'snow';
  return 'rain';
}

/* ── Helpers ─────────────────────────────────────────────── */
function formatLocalTime(raw) {
  const [dp, tp] = raw.split(' ');
  const [yr, mo, dy] = dp.split('-').map(Number);
  const [hr, mn]     = tp.split(':').map(Number);
  const date = new Date(yr, mo - 1, dy, hr, mn);
  const day  = date.toLocaleDateString('en-US', { weekday: 'short' });
  const mon  = date.toLocaleDateString('en-US', { month: 'short' });
  const h    = hr % 12 || 12;
  const m    = String(mn).padStart(2, '0');
  return `${day}, ${mon} ${dy} · ${h}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
}

function uvLabel(uv) {
  if (uv <= 2)  return 'Low';
  if (uv <= 5)  return 'Moderate';
  if (uv <= 7)  return 'High';
  if (uv <= 10) return 'Very High';
  return 'Extreme';
}

/* ── Chart rendering ─────────────────────────────────────── */
function renderChart(d, unit) {
  activeChart = 'temp';
  document.querySelectorAll('.chart-tab').forEach(b =>
    b.classList.toggle('active', b.dataset.chart === 'temp'));
  drawHourlyChart(d, 'temp');
}

const CHART_CFG = {
  temp:   { line: 'rgba(147,197,253,0.95)', stop0: 'rgba(99,160,237,0.45)',  stop1: 'rgba(99,160,237,0)' },
  precip: { line: 'rgba(56,189,248,0.95)',  stop0: 'rgba(14,165,233,0.45)', stop1: 'rgba(14,165,233,0)' },
  wind:   { line: 'rgba(52,211,153,0.95)',  stop0: 'rgba(16,185,129,0.45)', stop1: 'rgba(16,185,129,0)' },
};

function drawHourlyChart(d, metric) {
  const svg = document.getElementById('hourly-chart');
  const scroll = document.getElementById('chart-scroll');
  svg.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';

  const W = Math.max(scroll.getBoundingClientRect().width || 400, 300);
  const H = 150;
  const padL = 8, padR = 8, padT = 28, padB = 26;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width',  W);
  svg.setAttribute('height', H);
  svg.setAttribute('preserveAspectRatio', 'none');

  const c = activeUnit === 'c';
  const vals = d.hourly.map(h => {
    if (metric === 'temp')   return c ? h.temp_c : h.temp_f;
    if (metric === 'precip') return h.precip_mm;
    return h.wind_kph;
  });

  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const range = maxV - minV || 1;
  const n     = vals.length;

  const xOf = i => padL + (i / (n - 1)) * (W - padL - padR);
  const yOf = v => padT + (1 - (v - minV) / range) * (H - padT - padB);

  const pts = vals.map((v, i) => ({ x: xOf(i), y: yOf(v), v }));

  // Gradient fill
  const defs = document.createElementNS(ns, 'defs');
  const grad = document.createElementNS(ns, 'linearGradient');
  const gid  = `cg_${metric}`;
  grad.setAttribute('id', gid);
  grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
  grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
  [[0, CHART_CFG[metric].stop0], [1, CHART_CFG[metric].stop1]].forEach(([off, color]) => {
    const s = document.createElementNS(ns, 'stop');
    s.setAttribute('offset', off); s.setAttribute('stop-color', color);
    grad.appendChild(s);
  });
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Smooth bezier path
  let linePath = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const mx = (pts[i-1].x + pts[i].x) / 2;
    linePath += ` C ${mx} ${pts[i-1].y} ${mx} ${pts[i].y} ${pts[i].x} ${pts[i].y}`;
  }

  const area = document.createElementNS(ns, 'path');
  area.setAttribute('d', `${linePath} L ${pts[n-1].x} ${H} L ${pts[0].x} ${H} Z`);
  area.setAttribute('fill', `url(#${gid})`);
  svg.appendChild(area);

  const line = document.createElementNS(ns, 'path');
  line.setAttribute('d', linePath);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', CHART_CFG[metric].line);
  line.setAttribute('stroke-width', '1.8');
  line.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(line);

  const isLight = document.body.dataset.colorScheme === 'light';
  const txtColor  = isLight ? 'rgba(17,24,39,0.82)' : 'rgba(255,255,255,0.82)';
  const timeColor = isLight ? 'rgba(17,24,39,0.45)' : 'rgba(255,255,255,0.4)';
  const nowColor  = isLight ? 'rgba(17,24,39,0.75)' : 'rgba(255,255,255,0.75)';
  const markColor = isLight ? 'rgba(0,0,0,0.15)'    : 'rgba(255,255,255,0.2)';

  // Current hour marker
  const curHour = parseInt(d.local_time.split(' ')[1]);
  if (curHour >= 0 && curHour < 24) {
    const vl = document.createElementNS(ns, 'line');
    vl.setAttribute('x1', xOf(curHour)); vl.setAttribute('y1', padT - 4);
    vl.setAttribute('x2', xOf(curHour)); vl.setAttribute('y2', H - padB + 4);
    vl.setAttribute('stroke', markColor);
    vl.setAttribute('stroke-width', '1');
    vl.setAttribute('stroke-dasharray', '3 3');
    svg.appendChild(vl);
  }

  // Dots + labels every 3 hours
  for (let i = 0; i < pts.length; i += 3) {
    const { x, y, v } = pts[i];
    const hr = parseInt(d.hourly[i].time);

    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', '2.8');
    dot.setAttribute('fill', CHART_CFG[metric].line);
    svg.appendChild(dot);

    const vTxt = document.createElementNS(ns, 'text');
    vTxt.setAttribute('x', x); vTxt.setAttribute('y', y - 7);
    vTxt.setAttribute('text-anchor', 'middle');
    vTxt.setAttribute('font-size', '9.5');
    vTxt.setAttribute('fill', txtColor);
    vTxt.setAttribute('font-weight', '600');
    vTxt.textContent = metric === 'temp'
      ? Math.round(v) + '°'
      : metric === 'precip' ? v.toFixed(1)
      : Math.round(v);
    svg.appendChild(vTxt);

    const tTxt = document.createElementNS(ns, 'text');
    tTxt.setAttribute('x', x); tTxt.setAttribute('y', H - 6);
    tTxt.setAttribute('text-anchor', 'middle');
    tTxt.setAttribute('font-size', '9');
    tTxt.setAttribute('fill', i === curHour ? nowColor : timeColor);
    tTxt.textContent = i === 0 ? 'Now' : fmtHour(hr);
    svg.appendChild(tTxt);
  }
}

function fmtHour(h) {
  if (h === 0)  return '12a';
  if (h < 12)   return `${h}a`;
  if (h === 12) return '12p';
  return `${h - 12}p`;
}

/* ── Forecast rendering ──────────────────────────────────── */
function renderForecast(d, unit) {
  const inner = document.getElementById('forecast-inner');
  inner.innerHTML = '';
  const c = unit === 'c';

  d.forecast.forEach((day, idx) => {
    const el = document.createElement('div');
    el.className = 'forecast-day';

    const label = document.createElement('span');
    label.className = 'forecast-dow' + (idx === 0 ? ' today' : '');
    label.textContent = idx === 0 ? 'Today' : fmtDow(day.date);

    const icon = document.createElement('img');
    icon.className = 'forecast-icon';
    icon.src = day.icon; icon.alt = day.text;

    const hi = document.createElement('span');
    hi.className = 'forecast-hi';
    hi.textContent = (c ? day.max_c : day.max_f) + '°';

    const lo = document.createElement('span');
    lo.className = 'forecast-lo';
    lo.textContent = (c ? day.min_c : day.min_f) + '°';

    el.appendChild(label); el.appendChild(icon);
    el.appendChild(hi);    el.appendChild(lo);
    inner.appendChild(el);
  });
}

function fmtDow(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
}

/* ── UI states ───────────────────────────────────────────── */
function showSkeleton() {
  hide(welcomeEl); hide(weatherCard); hide(errorBox);
  hide(chartPanel); hide(forecastStrip);
  show(skeleton); disableBtn();
}
function showError(msg) {
  errorMsg.textContent = msg;
  hide(welcomeEl); hide(skeleton); hide(weatherCard);
  hide(chartPanel); hide(forecastStrip);
  show(errorBox); enableBtn();
}
function disableBtn() {
  searchBtn.disabled = true;
  searchBtn.innerHTML = '<div class="btn-spinner"></div>';
}
function enableBtn() {
  searchBtn.disabled = false;
  searchBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`;
}
function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }

/* ── Dark / light mode ───────────────────────────────────── */
let colorScheme = localStorage.getItem('color-scheme') || 'dark';

const MOON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
</svg>`;

const SUN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="5"/>
  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
</svg>`;

function applyColorScheme(scheme) {
  document.body.dataset.colorScheme = scheme;
  themeToggle.innerHTML = scheme === 'dark' ? MOON_SVG : SUN_SVG;
  themeToggle.setAttribute('aria-label', scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  if (window._worldMap) window._worldMap.setColorScheme(scheme === 'light');
}

themeToggle.addEventListener('click', () => {
  colorScheme = colorScheme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('color-scheme', colorScheme);
  applyColorScheme(colorScheme);
  if (lastData) drawHourlyChart(lastData, activeChart);
});

/* ── Quick city chips ────────────────────────────────────── */
document.querySelectorAll('.quick-city').forEach(btn => {
  btn.addEventListener('click', () => {
    const city = btn.dataset.city;
    cityInput.value = city;
    fetchWeather(city);
  });
});

/* ── Init ────────────────────────────────────────────────── */
initNoise();
applyColorScheme(colorScheme);
renderRecents();
document.querySelectorAll('.unit-btn').forEach(btn =>
  btn.classList.toggle('active', btn.dataset.unit === activeUnit));

/* ── World Map ──────────────────────────────────────────── */
const mapEl = document.getElementById('world-map');
if (mapEl && window.WorldMap) {
  window._worldMap = new WorldMap(mapEl);
  window._worldMap.onSelect = (lat, lng) => {
    cityInput.value = '';
    fetchWeather(`${lat.toFixed(4)},${lng.toFixed(4)}`);
  };
}
