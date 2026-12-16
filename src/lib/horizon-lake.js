export function createLake(frame, summitMotion) {
  const c = frame.querySelector('canvas'),
    ctx = c.getContext('2d', { alpha: false });
  let light = document.documentElement.dataset.theme === 'light';
  const range = document.createElement('canvas'),
    g = range.getContext('2d', { alpha: false });
  function load(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  const plates = ['/horizon/summits.png', '/horizon/woodland.png'].map(load);
  const sky = load('/horizon/sky.webp');
  const pause = document.querySelector('#rest');
  let w = 0,
    h = 0,
    dpr = 1,
    shore = 0,
    ready = false,
    visible = true,
    raf = 0,
    at = 0,
    drift = 0,
    last = 0,
    clockT = 0,
    aim = 0,
    change = null,
    hover = 0,
    dirty = true;
  const clamp = (x) => Math.min(1, Math.max(0, x));

  let paused = false,
    position = 0.73,
    direction = -1,
    helm = null,
    roll = -1,
    cruise = 0,
    flockStart = -2.1,
    flockLeft = false;
  const sail = new Path2D('M-1.4 -27 Q-8 -13 -14 -6.8 L-1.4 -6.8 Z');
  const jib = new Path2D('M.8 -23 Q3 -15 10 -6.8 H.8Z');
  const hull = new Path2D('M-17 -5 Q-3 -3.4 14 -5 L10 -1 H-12 Z');
  let velocity = -0.022,
    anchorTime = 0,
    ripples = [],
    lastPoint = -10;
  function steer(to) {
    const target = Math.max(0.072, Math.min(0.928, to));
    if (helm !== null && Math.abs(target - helm) < 0.004) return;
    helm = target;
    anchorTime = 0;
  }
  function sailOn(dt) {
    const seconds = dt * 0.001;
    const speed = Math.max(0.013, Math.min(0.033, (shore / w) * 0.16));
    let desired = 0;
    if (helm !== null) {
      const distance = helm - position;
      desired = 0.41 * Math.tanh(distance * 3.65);
      if (Math.abs(distance) < 0.004 && Math.abs(velocity) < 0.012) {
        anchorTime += dt;
        if (anchorTime > 1250) {
          helm = null;
          direction = position > 0.8 ? -1 : position < 0.2 ? 1 : direction;
        }
      }
    } else {
      if (position < 0.102) direction = 1;
      if (position > 0.898) direction = -1;
      const near = Math.min(position, 1 - position);
      desired =
        direction *
        speed *
        (0.87 + 0.22 * Math.sin(clockT * 0.0015) + 0.13 * Math.cos(clockT * 0.00082)) *
        (0.4 + 0.6 * clamp((near - 0.1) / 0.09));
    }
    velocity += (desired - velocity) * (1 - Math.exp(-seconds / 0.207));
    position += velocity * seconds;
    if (Math.abs(velocity) > 0.005) direction = Math.sign(velocity);
    const pulse = 1 - Math.exp(-seconds / 0.18);
    cruise += (clamp(Math.abs(velocity) / 0.36) - cruise) * pulse;
    roll += (direction - roll) * pulse;
  }
  function vessel(t, water, blue) {
    const scale = Math.max(0.83 * dpr, Math.min(1.18 * dpr, shore / 156)),
      x = w * position,
      y = shore + water * 0.4 + scale * (0.76 * Math.sin(t * 2.65) + 0.48 * Math.cos(4.2 * t));
    const white = light ? '#111923' : '#eaf5ff';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const speed = 0.48 + 0.52 * cruise,
      len = (58 + 94 * cruise) * Math.abs(roll);
    ctx.fillStyle = blue;
    for (let i = 0; i < 38; i++) {
      const u = (i * 0.61803 + t * (0.56 + cruise * 0.4)) % 1;
      const length = 1.6 + Math.sin(i * 5) ** 2 * 6;
      const v = (i % 2 ? -1 : 1) * Math.pow(u, 0.81) * (6 + Math.sin(i * 9) * 2 + cruise * 4);
      ctx.globalAlpha = (1 - u) ** 1.27 * (0.65 + 0.23 * Math.cos(i * 53 + t * 3));
      ctx.fillRect(-roll * (8 + len * u) - length * 0.5, v + Math.sin(t * 3 + i) * 0.86 + 2, length, 1);
    }
    for (let j = 0; j < 11; j++) {
      const y = 2.4 + j * 1.37,
        drift = Math.sin(t * 3.5 + j * 2.2) * 3 + Math.cos(t * 2 + j * 0.7) * 1.5;
      ctx.fillStyle = j % 3 === 0 ? blue : white;
      ctx.globalAlpha = (1 - j / 11) ** 1.44 * 0.66;
      ctx.fillRect(-11 + j + drift, y, 21 - 1.78 * j, 0.94);
    }
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = blue;
    ctx.fillRect(-18, 0.18, 36, 1.1);
    ctx.globalAlpha = 1;
    ctx.rotate((0.034 + speed * 0.011) * Math.sin(t * 2.65) + 0.012 * Math.cos(t * 1.4) + roll * 0.018);
    ctx.scale(roll > 0 ? -1 : 1, 1);
    ctx.fillStyle = white;
    ctx.fill(hull);
    ctx.scale(0.69 + 0.31 * Math.abs(roll), 1);
    ctx.fill(sail);
    ctx.fillStyle = light ? '#354563' : '#c4dcf9';
    ctx.fill(jib);
    ctx.fillStyle = blue;
    ctx.fillRect(-0.85, -31, 1.45, 27);
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.quadraticCurveTo(4, -31 + Math.sin(t * 6) * 1.65, 9, -30 + Math.sin(t * 6 - 1) * 1.4);
    ctx.lineTo(0.2, -27);
    ctx.fill();
    ctx.restore();
  }
  function birds(t) {
    const elapsed = t - flockStart,
      fly = Math.max(9.8, Math.min(16.2, (w / shore) * 1.57));
    if (elapsed > fly + 4) {
      flockStart = t;
      flockLeft = !flockLeft;
      return;
    }
    const progress = elapsed / fly;
    const leader = -0.14 + 1.58 * progress,
      step = Math.min(shore * 0.104, 24 * dpr),
      scale = Math.min(1.16 * dpr, Math.max(dpr * 0.74, shore / 177));
    const altitude = shore * (0.59 - 0.052 * Math.sin(progress * 5.3) + 0.028 * Math.sin(progress * 14));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      const row = Math.floor((i + 1) * 0.5);
      const x = leader * w - row * step * 1.21 + step * (0.28 * Math.cos(i * 31 + t * 0.8) - 0.38 * (i % 2));
      const y = Math.max(
        scale * 9,
        altitude + (i % 2 ? -1 : 1) * row * step * 0.36 + step * 0.28 * Math.cos(t * 1.4 + i * 5.1),
      );
      if (x < -20 * scale || x > w + 20 * scale) continue;
      const u = flockLeft ? w - x : x;
      const size = scale * (1.18 - i * 0.076);
      const flap = Math.sin(t * (6.4 + i * 0.33) + i * 8.2) * (0.52 + 0.48 * Math.cos(t * 1.7 + i * 0.34));
      ctx.save();
      ctx.translate(u, y);
      ctx.scale(flockLeft ? -size : size, size);
      ctx.rotate(-0.07 + Math.sin(i + t * 1.8) * 0.14);
      const lift = -2.4 - flap * 4.1;
      ctx.beginPath();
      ctx.moveTo(-6.8, lift - 0.1);
      ctx.quadraticCurveTo(-2.2, -3.4 - flap * 0.9, 0, 0.1);
      ctx.quadraticCurveTo(2.7, -3.8 - flap * 0.8, 6.6, lift + 0.28);
      ctx.strokeStyle = light ? '#ffffffbb' : '#000e';
      ctx.lineWidth = 3.25;
      ctx.stroke();
      ctx.strokeStyle = light ? '#132f55' : i % 3 === 2 ? '#9acaFF' : '#edf6ff';
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  const outline = new Path2D(
    'M-34 -1C-25 -1 -21 -4 -18 -5L-20 -8L-14 -6C-11 -7 -10 -8 -8 -8Q-7 -11 -11 -21Q-4 -19 3 -9C19 -10 25 -6 34 -3L39 -1L34 1.6L30 2L34 3.2Q24 8 12 8L4 7Q-7 11 -16 16L-9 6Q-17 4 -21 5L-20 3Q-28 .6 -34 1Z',
  );
  const caudal = new Path2D('M-1 -1 Q-6 -5 -16 -17Q-14 -8 -8 -.5Q-9 5 -15 12 Q-7 10 1 1Z');
  const flank = new Path2D('M-30 0C-16 -.5 -8 2 0 .1Q10 -1 17 .8L26 .4L34 1L29 2L33 3Q24 8 9 7L-8 5Z');
  const wing = new Path2D('M12 2Q3 10 -16 16L-4 4Z');
  function dark(shape) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke(shape);
    ctx.fillStyle = '#070b10';
    ctx.fill(shape);
  }
  function shark(f) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.translate(-32, 0);
    ctx.rotate(0.36 * Math.sin(12 * f - 1) - 0.31);
    dark(caudal);
    ctx.strokeStyle = '#b7d8f5';
    ctx.lineWidth = 1.12;
    ctx.stroke(caudal);
    ctx.restore();
    dark(outline);
    ctx.save();
    ctx.clip(outline);
    ctx.fillStyle = '#d8eaff';
    ctx.fill(flank);
    ctx.beginPath();
    for (let row = -9; row <= 4; row++) {
      for (let col = -15; col <= 16; col++) {
        const x = col * 2.36 + (row % 2 ? 1.18 : 0),
          y = row * 2.08;
        const value = clamp(0.52 + 0.39 * Math.sin(x * 0.07 + y * 0.38) - 0.018 * y);
        const s = 0.2 + 0.83 * value;
        ctx.moveTo(x + s, y);
        ctx.arc(x, y, s, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = '#809cb4';
    ctx.fill();
    ctx.fillStyle = '#000';
    for (let i = 0; i < 4; i++) {
      const x = 10 + i * 2.42;
      ctx.beginPath();
      ctx.moveTo(x, -5);
      ctx.quadraticCurveTo(x - 1, -1, x + 1, 3);
      ctx.quadraticCurveTo(x - 3, -1, x, -5);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(26, -2.5, 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(25.8, -3.25, 0.79, 0.79);
    ctx.restore();
    ctx.strokeStyle = '#e0efff';
    ctx.lineWidth = 1.13;
    ctx.stroke(outline);
    ctx.fillStyle = '#05080a';
    ctx.fill(wing);
    ctx.lineWidth = 0.84;
    ctx.stroke(wing);
  }
  let showAt = 1.35,
    bank = 0.39,
    way = 1;
  function spray(age, x, scale, blue, impact) {
    if (age < 0 || age > 1.8) return;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(scale, scale);
    const shade = light ? '#163c62' : '#e2f1ff';
    for (let j = 0; j < 3; j++) {
      const u = (age - j * 0.135) / 1.35;
      if (u <= 0 || u > 1) continue;
      ctx.globalAlpha = (1 - u) ** 2 * 0.89;
      ctx.strokeStyle = j === 1 ? shade : blue;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8 + 88 * u, 1 + 12 * u, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let j = 0; j < 54; j++) {
      const p = age / (0.52 + 0.23 * Math.cos(j * 31) + 0.065 * Math.sin(j * 11));
      if (p > 1) continue;
      const side = j % 2 ? -1 : 1;
      const radius = 9 + 49 * (0.5 + 0.5 * Math.cos(j * 23.4));
      const high = (impact ? 34 : 20) * (0.6 + 0.38 * Math.sin(j * 3.17));
      const px = side * (9 + radius * p) + 6 * p,
        py = -4 * p * (1 - p) * high;
      ctx.globalAlpha = (1 - p) ** 0.7;
      ctx.fillStyle = j % 3 ? shade : blue;
      ctx.fillRect(px, py, 1.4 + (j % 4) * 0.57, 1.1 + (j % 3) * 0.36);
    }
    ctx.restore();
  }
  function breach(t, water, blue) {
    if (!summitMotion.matches) return;
    const age = t - showAt;
    if (age < 0) return;
    if (age > 23) {
      showAt = t;
      way = position > 0.5 ? 1 : -1;
      bank = clamp(skyX() / w);
      return;
    }
    if (age > 5.2) return;
    const base = shore + water * 0.44,
      reach = Math.min(shore * 1.84, w * 0.345);
    const s = Math.max(0.47 * dpr, Math.min(shore * 0.0056, w * 0.00248, 1.32 * dpr)),
      rise = Math.min(reach * 0.48, s * 89);
    const f = clamp((age - 1.02) / 1.92),
      xx = reach * (f - 0.5);
    ctx.save();
    ctx.translate(w * bank, base);
    ctx.scale(way, 1);
    if (age < 1.19) {
      const u = clamp(age / 1.13);
      const x = -reach * 0.5 - (1 - u) * shore * 0.74;
      const lift = clamp(u * 4) * clamp((1.19 - age) * 10);
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(s, s);
      ctx.globalAlpha = lift;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(-6, -8, -10, -21);
      ctx.quadraticCurveTo(2, -16, 10, 0);
      ctx.strokeStyle = light ? '#15253c' : '#c2dfff';
      ctx.lineWidth = 1.55;
      ctx.stroke();
      ctx.fillStyle = '#0c1016';
      ctx.fill();
      for (let i = 0; i < 10; i++) {
        ctx.globalAlpha = lift * (1 - i * 0.093);
        ctx.fillStyle = i % 2 ? blue : light ? '#1c3651' : '#e6f3ff';
        ctx.fillRect(7 - i * 5, i % 2 ? -0.6 * i : 0.78 * i, 7 + 2 * Math.sin(6 * t + i), 1.35);
      }
      ctx.restore();
    }
    if (f > 0 && f < 1) {
      const y = -4 * f * (1 - f) * rise + 46 * s * (2 * f - 1) ** 6;
      const tilt = Math.atan2((2 * f - 1) * 4 * rise, reach);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w, -h, 2 * w, h);
      ctx.clip();
      ctx.translate(xx, y);
      ctx.rotate(tilt);
      ctx.scale(s, s);
      shark(f);
      ctx.restore();
      ctx.fillStyle = light ? '#193763' : '#accfec';
      for (let j = 0; j < 7; j++) {
        const extent = shore * (0.16 - j * 0.017);
        ctx.globalAlpha = (1 - j / 7) * Math.sin(Math.PI * f) * 0.42;
        ctx.fillRect(xx - extent + s * 5 * Math.cos(t * 5 + j * 2), j * 1.7 * dpr, extent * 2, dpr);
      }
      ctx.globalAlpha = 1;
    }
    spray(age - 1.08, -reach * 0.45, s, blue, false);
    spray(age - 2.77, reach * 0.435, s, blue, true);
    ctx.restore();
  }
  function setupSteering() {
    const reflect = () => {
      pause.toggleAttribute('data-off', paused);
      pause.setAttribute('aria-label', paused ? 'Play lake animation' : 'Pause lake animation');
      pause.innerHTML =
        '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' +
        (paused ? 'M4 2 14 8 4 14Z' : 'M3 2h3v12H3zM10 2h3v12h-3z') +
        '"/></svg>';
    };
    reflect();
    pause.onclick = () => {
      paused = !paused;
      reflect();
      if (paused) {
        change = null;
        at = aim;
        ripples = [];
        dirty = true;
        draw();
      } else {
        last = performance.now();
        wake();
      }
    };
    let down = null;
    function point(e) {
      const box = c.getBoundingClientRect(),
        target = clamp((e.clientX - box.left) / box.width);
      steer(target);
      if (clockT - lastPoint > 240 && Math.abs(target - position) > 0.02) {
        ripples.push({ x: target, time: clockT });
        lastPoint = clockT;
      }
      wake();
    }
    c.addEventListener('pointerdown', (e) => {
      if (e.isPrimary && e.button === 0 && !paused && summitMotion.matches) {
        down = { x: e.clientX, y: e.clientY, drag: false, id: e.pointerId };
        c.setPointerCapture(e.pointerId);
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id || paused) return;
      const dx = Math.abs(e.clientX - down.x),
        dy = Math.abs(e.clientY - down.y);
      if (!down.drag && dy > 8 && dy > dx) {
        down = null;
        return;
      }
      if (dx > 9) down.drag = true;
      if (down.drag) point(e);
    });
    c.addEventListener('lostpointercapture', () => {
      down = null;
    });
    c.addEventListener('pointercancel', () => {
      down = null;
    });
    c.addEventListener('pointerup', (e) => {
      if (down && e.pointerId === down.id && !paused && summitMotion.matches) point(e);
      down = null;
    });
  }
  const skyX = () => w * (0.5 + drift * 0.1);
  const skyY = () => shore * 0.458;
  const radius = () => Math.min(w * 0.21, shore * 0.363);
  function rng(i) {
    const raw = Math.sin(i * 54.723 + 19.889) * 9681.173;
    return raw - Math.floor(raw);
  }
  function constellations() {
    g.save();
    g.fillStyle = light ? '#235592' : '#bddcff';
    for (let j = 0; j < Math.floor((w * shore) / (dpr * dpr * 850)); j++) {
      const x = rng(j) * w,
        y = rng(j + 912) * shore * 0.85;
      if (Math.hypot(x - skyX(), y - skyY()) < radius() * 1.18) continue;
      const diam = (0.38 + 0.98 * rng(j + 123)) * dpr;
      g.globalAlpha = (0.27 + 0.68 * rng(j * 2)) * 0.56;
      g.fillRect(x, y, diam, diam);
      if (j % 13 === 5) {
        g.fillRect(x - diam * 2, y, diam * 5, diam * 0.62);
        g.fillRect(x, y - diam * 2, diam * 0.62, diam * 5);
      }
    }
    g.restore();
  }
  function drawPlates() {
    g.save();
    if (light) g.filter = 'invert(1)';
    plates.forEach((layer, i) => {
      const height = shore * 0.59;
      const width = Math.round(Math.max(w * (1.17 + 0.075 * i), height * 4.38));
      const offset = 0.24;
      const start = -(width - w) * (offset + 0.05 * i + 0.035 * drift);
      g.globalAlpha = i === 0 ? 0.87 : 1;
      g.drawImage(layer, Math.round(start), Math.floor(shore - height), width, Math.ceil(height));
    });
    g.restore();
    const x = w * 0.256,
      y = shore * 0.934;
    g.save();
    g.translate(x, y);
    g.scale(dpr, dpr);
    g.fillStyle = light ? 'white' : 'black';
    g.strokeStyle = light ? '#183053' : '#afc9e4';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(-11, 5);
    g.lineTo(-11, -3);
    g.lineTo(-5, -9);
    g.lineTo(6, -9);
    g.lineTo(12, -3);
    g.lineTo(12, 5);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-5, -9);
    g.lineTo(1, -3);
    g.lineTo(12, -3);
    g.stroke();
    g.fillStyle = light ? '#113e6d' : '#deefff';
    g.fillRect(-7, -2, 2, 2);
    g.fillRect(-4, -2, 2, 2);
    g.fillRect(3, -1, 2, 2);
    g.fillRect(7, -1, 2, 2);
    g.fillRect(-5, -6, 1, 2);
    g.restore();
    headland();
  }
  function headland() {
    g.save();
    const extent = w * 0.28,
      high = Math.min(shore * 0.123, 58 * dpr);
    const ink = light ? '#fefefe' : '#02060b',
      line = light ? '#234875' : '#89bded';
    const top = (x) =>
      shore -
      high *
        ((x / extent) ** 1.43 + 0.056 * Math.sin((x / dpr) * 0.119) + 0.027 * Math.sin((x / dpr) * 0.417));
    g.translate(w - extent, 0);
    g.beginPath();
    g.moveTo(0, shore);
    for (let x = 0; x <= extent + dpr; x += dpr) g.lineTo(x, top(x));
    g.lineWidth = 0.65 * dpr;
    g.strokeStyle = line;
    g.globalAlpha = 0.72;
    g.stroke();
    g.lineTo(extent, shore);
    g.closePath();
    g.fillStyle = ink;
    g.globalAlpha = 1;
    g.fill();
    for (let i = 0; i < (extent / dpr) * 0.92; i++) {
      const x = rng(i) * extent,
        base = top(x) + dpr * 2,
        ht = high * (0.28 + rng(i + 42) * 1.44) * (x / extent) ** 1.6;
      if (x / extent < 0.48 || ht < 3 * dpr) continue;
      g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(x, base - ht);
      for (let j = 1; j < 9; j++) {
        const dy = ht * j * 0.12;
        g.lineTo(x - dy * (0.12 + 0.066 * rng(j * 52 + i)), base - ht + dy);
        g.lineTo(x - dy * 0.068, base - ht + dy * 0.92);
      }
      g.lineTo(x + ht * 0.116, base);
      g.closePath();
      g.fill();
      g.globalAlpha = 0.39;
      g.strokeStyle = line;
      g.lineWidth = 0.46 * dpr;
      g.stroke();
    }
    g.translate(extent * 0.33, top(extent * 0.33));
    const scale = Math.min(2.2 * dpr, Math.max(dpr * 0.74, shore / 212));
    g.scale(scale, scale);
    g.globalAlpha = 1;
    const tower = new Path2D('M-4 0 L-2 -19 L2 -19 L4 0 Z M-4 -19 H4 V-20.7 H-4 Z M-4 -26 L0 -30 L4 -26Z');
    g.fillStyle = line;
    g.fill(tower);
    g.fillStyle = ink;
    g.fillRect(0, -18, 1.95, 18);
    g.fillStyle = light ? '#112536' : '#fcfdff';
    g.fillRect(-2, -25, 4, 3);
    g.fillRect(-1.2, -14, 1.2, 2);
    g.globalAlpha = 0.54;
    g.fillRect(-10, -24, 20, 0.62);
    g.fillRect(-0.26, -33, 0.6, 7);
    g.restore();
  }
  function foreground(t, water) {
    ctx.save();
    const blue = light ? '#254e88' : '#8cbcee';
    ctx.fillStyle = blue;
    for (let i = 0; i < 106; i++) {
      const u = rng(i + 335),
        y = shore + u * water;
      const x = rng(i + 389) * w + Math.sin(t * 1.15 + i) * u * 12 * dpr;
      ctx.globalAlpha = (0.12 + 0.46 * rng(i + 9)) * (1 - u) ** 0.91 * (0.66 + 0.34 * Math.sin(t * 1.24 + i));
      ctx.fillRect(x, y, (1 + u * 12) * dpr, dpr * 0.86);
    }
    ctx.restore();
  }
  function sketch() {
    const X = skyX(),
      r = radius(),
      Y = skyY() + (change?.rise || 0) * r * 0.56;
    const paper = light ? '#fff' : '#000',
      blue = light ? '#173b7b' : '#91c7ff';
    g.fillStyle = paper;
    g.fillRect(0, 0, w, shore);
    constellations();
    g.save();
    g.translate(X, Y);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.clip();
    g.drawImage(sky, 0, light ? 320 : 0, 320, 320, -r, -r, 2 * r, 2 * r);
    g.fillStyle = paper;
    for (let i = 0; i < 13; i++) {
      const cut = Math.max(0.5 * dpr, r * (0.008 + 0.0034 * i + 0.003 * Math.sin(i * 11)));
      g.fillRect(-r, r * (-0.105 + i * 0.083), 2 * r, cut);
    }
    g.restore();
    g.save();
    g.translate(X, Y);
    g.globalAlpha = 0.79;
    const cuts = [
      [-1.36, -0.35, 0.33],
      [-1.06, -0.35, 0.41],
      [-1.21, -0.29, 0.48],
      [0.44, -0.57, 0.75],
      [0.82, -0.51, 0.55],
      [1.41, -0.51, 0.16],
    ];
    for (const [x, y, l] of cuts) {
      const left = x * r,
        right = (x + l) * r;
      const edge = r * Math.sqrt(1 - y * y);
      const h = Math.max(dpr * 0.78, r * 0.014);
      g.fillStyle = blue;
      g.fillRect(left, y * r, right - left, h);
      g.fillStyle = paper;
      if (right > -edge && left < edge)
        g.fillRect(Math.max(-edge, left), y * r, Math.min(edge, right) - Math.max(-edge, left), h);
    }
    g.restore();
    drawPlates();
    dirty = false;
  }
  function draw() {
    if (!ready || !w || !shore) return;
    if (dirty) sketch();
    ctx.drawImage(range, 0, 0);
    const paper = light ? '#fff' : '#000',
      blue = light ? '#245295' : '#83bfff';
    ctx.fillStyle = paper;
    ctx.fillRect(0, shore, w, h - shore);
    const x = skyX(),
      water = h - shore;
    const t = clockT * 0.001;
    for (let j = 0; j < water; j += dpr) {
      const f = j / water,
        k = j / dpr;
      const wave =
        Math.sin(k * 1.75 + t * 2.5) + 0.7 * Math.sin(k * 0.72 - t * 3.2) + Math.sin(k * 7.21 + t * 1.1);
      const skip = Math.floor((1.13 * f + wave * 0.045 * f) * shore);
      const y = Math.max(0, Math.min(shore - dpr, shore - skip - dpr));
      ctx.globalAlpha = (0.77 + 0.18 * Math.sin(k * 6.52 + t * 3.5)) * (1 - f) ** 1.6;
      ctx.drawImage(range, 0, y, w, dpr, Math.round(wave * (1 + f * 9) * dpr), shore + j, w, dpr);
      if (k % 3 !== 2) {
        const a = Math.sin(k * 44.176 + t * 0.77),
          b = Math.cos(k * 12.644 + t * 1.63);
        ctx.fillStyle = blue;
        ctx.globalAlpha = (0.6 + 0.29 * b) * (1 - f) ** 1.3;
        const extent = shore * (0.1 + 0.4 * f);
        ctx.fillRect(x + extent * a * 0.78, shore + j, extent * (0.46 + 0.39 * b), dpr);
        ctx.fillRect(x - extent * 0.57 + extent * b * 0.48, shore + j, extent * (0.26 + 0.21 * a), dpr);
      }
    }
    ctx.globalAlpha = 1;
    for (const ripple of ripples) {
      const f = clamp((clockT - ripple.time) / 910);
      const size = shore * (0.035 + 0.25 * f);
      ctx.globalAlpha = (1 - f) ** 1.8 * 0.83;
      ctx.strokeStyle = blue;
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.ellipse(ripple.x * w, shore + water * 0.4, size, size * 0.155, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ripples.length && clockT - ripples[0].time > 910) ripples.shift();
    ctx.globalAlpha = 1;
    birds(t);
    breach(t, water, blue);
    vessel(t, water, blue);
    foreground(t, water);
  }
  function tick(now) {
    raf = 0;
    if (!ready || !visible || !w || document.body.classList.contains('reading') || document.hidden) return;
    const moving = summitMotion.matches && !paused;
    const dt = Math.max(0, Math.min(now - last, 65));
    if (moving && now - last < 39 && !change && !ripples.length && Math.abs(hover - drift) < 0.001) {
      wake();
      return;
    }
    last = now;
    if (moving) {
      clockT += dt;
      sailOn(dt);
    }
    if (change) {
      const f = moving ? clamp((now - change.time) / change.duration) : 1;
      const smooth = change.opening ? 1 - (1 - f) ** 3 : (1 - Math.cos(Math.PI * Math.pow(f, 0.8))) / 2;
      at = change.from + (aim - change.from) * smooth;
      change.rise = change.opening ? 1 - smooth : 0;
      if (f >= 1) change = null;
      dirty = true;
    }
    if (moving && hover !== drift) {
      drift += (hover - drift) * (1 - Math.exp(-dt / 110));
      if (Math.abs(hover - drift) < 0.001) drift = hover;
      dirty = true;
    }
    draw();
    if (moving) wake();
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function size() {
    if (!c.clientWidth) return;
    if (w === Math.round(c.clientWidth * dpr) && h === Math.round(c.clientHeight * dpr)) {
      wake();
      return;
    }
    dpr = devicePixelRatio > 1.3 ? 2 : 1;
    w = c.width = range.width = Math.round(c.clientWidth * dpr);
    h = c.height = Math.round(c.clientHeight * dpr);
    shore = range.height = Math.round(h * 0.63);
    dirty = true;
    draw();
    wake();
  }
  function jump(n, animated, opening = false) {
    aim = n;
    if (animated && summitMotion.matches && !paused) {
      if (!opening) steer([0.7, 0.556, 0.33][n]);
      change = {
        from: at,
        time: performance.now(),
        duration: opening ? 1340 : 1430,
        opening,
        rise: opening ? 1 : 0,
      };
    } else {
      change = null;
      at = n;
      helm = null;
      if (paused || !summitMotion.matches) position = [0.7, 0.556, 0.33][n];
    }
    dirty = true;
    draw();
    wake();
  }
  function init() {
    new ResizeObserver(size).observe(frame);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    }).observe(frame);
    new MutationObserver(() => {
      light = document.documentElement.dataset.theme === 'light';
      dirty = true;
      wake();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    summitMotion.addEventListener('change', ({ matches }) => {
      pause.hidden = !ready || !matches;
      if (!matches) {
        cancelAnimationFrame(raf);
        raf = 0;
        change = null;
        ripples = [];
        return;
      }
      last = performance.now();
      wake();
    });
    document.addEventListener('visibilitychange', wake);
    setupSteering();
    Promise.all([...plates, sky].map((p) => p.decode()))
      .then(() => {
        ready = true;
        pause.hidden = !summitMotion.matches;
        size();
        jump(aim, !location.hash, true);
      })
      .catch(() => {
        frame.hidden = true;
      });
  }
  return {
    init,
    jump,
    track: (n) => {
      if (!paused) hover = n;
      wake();
    },
  };
}
