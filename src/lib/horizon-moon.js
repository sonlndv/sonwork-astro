const { sin, cos, min, max, abs, floor, round, sqrt, exp, PI } = Math;
const unit = (x) => max(0, min(1, x));
const samples = new Map();
const rand = (i) => {
  if (!samples.has(i)) {
    const v = sin(81.819 * i + 54.112) * 11813;
    samples.set(i, v - floor(v));
  }
  return samples.get(i);
};
export const moonSize = (w, d, dpr) => {
  const phone = unit((640 - w / dpr) / 220);
  return min(w * 0.144, d * (0.277 - 0.056 * phone));
};
export const moonCuts = (g, r, dpr, day) => {
  const ink = day ? '#eff8fe' : '#082042';
  const pen = day ? '#769bbb' : '#8dbde8';
  const rim = day ? '#365a81' : '#ddf9ff';
  g.save();
  const tonal = g.createLinearGradient(0, -r, 0, r);
  tonal.addColorStop(0, day ? '#edfaff25' : '#ebfcff26');
  tonal.addColorStop(0.45, day ? '#9de2e838' : '#6adfef29');
  tonal.addColorStop(1, day ? '#3d638417' : '#04182f40');
  g.fillStyle = tonal;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.lineWidth = dpr * 0.91;
  g.strokeStyle = rim;
  g.globalAlpha = day ? 0.32 : 0.65;
  g.beginPath();
  g.arc(0, 0, r - 0.7 * dpr, PI * 0.89, PI * 1.98);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const f = i / 11,
      y = r * (-0.074 + i * 0.09),
      h = max(0.65 * dpr, r * (0.009 + f * 0.031));
    const span = r * sqrt(1 - (y / r) ** 2);
    g.fillStyle = ink;
    g.globalAlpha = 0.66 + 0.3 * f;
    g.fillRect(-r, y, 2 * r, h);
    if (i > 4) {
      for (let j = 0; j < 3 + i / 2; j++) {
        const x = (rand(i * 33 + j) * 2 - 1) * span;
        g.fillStyle = j % 3 ? pen : rim;
        g.globalAlpha = (0.24 + 0.53 * rand(i * 32 + j)) * f;
        g.fillRect(
          x,
          y + rand(i * 15 + j) * h,
          r * (0.016 + rand(i * 9 + j) * 0.21),
          max(0.65 * dpr, h * 0.26),
        );
      }
    }
  }
  g.restore();
};
let back = null,
  lastKey = '';
export const valley = (c, { w, shore: S, depth: d, day, dpr: D }, X, r) => {
  if (document.body.classList.contains('shelf-page')) return;
  const cacheKey = [w, S, d, day].join();
  const h = round(d * 0.43);
  if (cacheKey !== lastKey) {
    lastKey = cacheKey;
    back = document.createElement('canvas');
    back.width = w;
    back.height = h;
    const p = back.getContext('2d');
    const base = day ? ['#adcadf', '#81aac6', '#557c9e'] : ['#507696', '#274862', '#132c48'];
    const step = max(1, D * 0.82);
    const width = min(moonSize(w, d, D) * 4.6, w * 0.5);
    for (let l = 0; l < 3; l++) {
      p.fillStyle = base[l];
      p.globalAlpha = day ? 0.68 : 0.9;
      const z = 5 + l * 52;
      const horizon = [];
      for (let i = 0; i <= w; i += step) {
        const x = (i - X) / width,
          u = abs(x);
        const ridge =
          sin(x * 9 + z) * 0.022 +
          cos(x * 21 - z) * 0.012 +
          sin(x * 42 + z) * 0.006 +
          cos(x * 73 - z) * 0.004 +
          rand(i + l) * 0.003;
        const y = h - d * (0.082 - l * 0.019 + 0.192 * min(1, u) ** 1.57 + ridge * (0.57 + 0.43 * min(1, u)));
        horizon.push([i, y]);
      }
      p.beginPath();
      p.moveTo(0, h);
      for (const [x, y] of horizon) p.lineTo(x, y);
      p.lineTo(w, h);
      p.fill();
      p.fillStyle = day ? '#f3faff' : '#adddff';
      for (let i = 0; i < horizon.length; i += 3) {
        const [x, y] = horizon[i];
        p.globalAlpha = 0.2 * rand(i + 42);
        p.fillRect(x, y, step * 2, D * 0.65);
        for (let j = 1; j < 11; j++) {
          p.globalAlpha = 0.21 * (1 - j / 11);
          p.fillRect(x + (j % 2) * step * 1.5, y + j * D * 1.36, D * 0.88, D * 0.78);
        }
      }
    }
    const border = p.createLinearGradient(0, 0, w, 0);
    for (const [k, col] of [
      [0, '#0000'],
      [0.12, '#0000'],
      [0.34, '#000'],
      [0.66, '#000'],
      [0.88, '#0000'],
      [1, '#0000'],
    ])
      border.addColorStop(k, col);
    p.globalAlpha = 1;
    p.globalCompositeOperation = 'destination-in';
    p.fillStyle = border;
    p.fillRect(0, 0, w, h);
  }
  c.save();
  c.drawImage(back, 0, S - h);
  c.fillStyle = day ? '#fcfeff' : '#bbecff';
  for (let i = 0; i < 19; i++) {
    const y = S - d * (0.055 + 0.11 * rand(i + 23)),
      side = i % 2 ? 1 : -1;
    const x = X + side * r * (0.54 + rand(i * 3.1 + 21) * 1.7);
    c.globalAlpha = (day ? 0.33 : 0.16) * rand(i + 1.8);
    c.fillRect(x, y, side * (0.12 + 0.56 * rand(6 * i)) * r, D * (0.45 + 0.6 * rand(i)));
  }
  c.restore();
};
export const glints = (c, { w, shore: S, depth: d, day, dpr: D }, t, r, water) => {
  if (document.body.classList.contains('shelf-page')) return;
  const x = w / 2;
  c.save();
  const flow = min(d * 0.333, water * 0.57);
  const shade = c.createLinearGradient(x - r * 1.44, 0, x + r * 1.44, 0);
  const base = day ? '248,252,255' : '1,6,15';
  for (const [k, alpha] of [
    [0, 0],
    [0.11, 0.97],
    [0.2, 1],
    [0.5, 1],
    [0.8, 1],
    [0.89, 0.97],
    [1, 0],
  ])
    shade.addColorStop(k, `rgba(${base},${alpha})`);
  c.fillStyle = shade;
  for (let j = 0; j < water; j += D) {
    c.globalAlpha = 0.32 + 0.68 * unit(j / (d * 0.085));
    c.fillRect(x - r * 1.44, S + j, r * 2.88, D + 0.12);
  }
  c.globalAlpha = 1;
  const wash = c.createLinearGradient(0, S, 0, S + flow);
  wash.addColorStop(0, day ? '#7daed547' : '#78bbe226');
  wash.addColorStop(0.58, day ? '#71a2c621' : '#0e37622a');
  wash.addColorStop(1, day ? '#71a2c600' : '#0e376200');
  c.fillStyle = wash;
  c.fillRect(0, S, w, flow);
  const ink = day
    ? ['#173b64', '#2e6081', '#287caa', '#448595']
    : ['#c7efff', '#88d6fa', '#5698ef', '#3ec9ea'];
  for (let i = 0; i < 285; i++) {
    const f = rand(i + 3.74),
      phase = rand(3 * i + 0.23) * 16;
    const flick = 0.49 + 0.5 * sin(t * (0.83 + 0.48 * rand(i + 41)) + phase + f * 12);
    const center = x + sin(19 * f + t * 1.63) * (0.04 + 0.08 * f) * r;
    const u = rand(i + 63) * 2 - 1;
    const width = (0.26 + 0.6 * f) * r;
    const dx = width * u * (0.72 + 0.28 * sin(phase + t * 0.61));
    const len = r * (0.024 + 0.33 * rand(i + 4.9) ** 1.6) * (0.35 + flick * 0.86);
    const yy = S + (f * flow + sin(phase + t) * D * 0.68);
    c.fillStyle = ink[i % 4];
    c.globalAlpha = (day ? 0.68 : 0.91) * (0.17 + 0.83 * flick) * (1 - f) ** 1.09 * (1 - abs(u) * 0.65);
    c.fillRect(center + dx - len / 2, yy, len, D * (0.5 + 0.81 * rand(i + 5)));
  }
  for (let i = 0; i < 75; i++) {
    const f = rand(5.8 + i),
      shift = sin(i * 6.53 + t * 0.73) * r * 0.05;
    const len = r * (0.08 + 0.66 * rand(i + 33)) * (0.8 + 0.2 * cos(t * 1.12 + i));
    const xx = x + r * (rand(81 + i) - 0.5) * (0.55 + 0.5 * f) - len / 2 + shift;
    c.fillStyle = ink[i % 3];
    c.globalAlpha = (0.07 + 0.17 * rand(i)) * (1 - f) ** 1.4;
    c.fillRect(xx, S + flow * (0.19 + 1.22 * f), len, D * 0.91);
  }
  for (let i = 0; i < 137; i++) {
    const side = i % 2 ? 1 : -1,
      f = rand(2.6 + i),
      ph = rand(i + 53) * 8;
    const m = side < 0 ? 0.18 : 0.823,
      span = 0.12 * rand(i + 12.7);
    const xx = w * (m + span * sin(ph * 9)) + sin(t + ph) * D * 4;
    c.fillStyle = ink[side < 0 ? 3 : 2];
    c.globalAlpha = (1 - f) * (0.055 + 0.14 * ((1 + cos(t * 1.6 + ph)) * 0.5));
    c.fillRect(xx, S + flow * f, r * (0.038 + rand(i + 21) * 0.21), D * 0.83);
  }
  c.restore();
};
