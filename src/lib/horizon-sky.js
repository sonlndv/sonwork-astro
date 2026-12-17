const layer = () => document.createElement('canvas');
const plate = layer(),
  base = layer(),
  silk = layer(),
  b = base.getContext('2d', { alpha: false }),
  c = plate.getContext('2d', { alpha: false }),
  v = silk.getContext('2d');
let seed = 79,
  key = '',
  silkPixels,
  weights,
  phase,
  field;
const { min, max, sin, cos, exp, abs, floor, ceil, round, PI } = Math;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const clamp = (x) => max(0, min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const bell = (x) => exp(-x * x);
const sequence = Float32Array.from({ length: 4096 }, rand);
function noise(x) {
  const i = floor(x),
    f = smooth(x - i);
  return sequence[i & 4095] * (1 - f) + sequence[(i + 1) & 4095] * f;
}
const lutSize = 1200;
const ray = Float32Array.from({ length: lutSize * 2 + 1 }, (_, i) => {
  const h = (i - lutSize) / lutSize;
  return smooth((h + 0.022) * 31) * exp(-max(0, h) * 11.5);
});
const cloud = Float32Array.from(ray, (_, i) => bell(((i - lutSize) / lutSize - 0.08) / 0.18));
function prepare(W, H, P, depth, day, D, sy, r) {
  seed = 7890;
  const scale = min(D, max(1, Math.min(devicePixelRatio || 1, 1.6)), 1920 / W);
  const wid = round(W * scale),
    ht = round(H * scale);
  plate.width = base.width = wid;
  plate.height = base.height = ht;
  const mobile = W < 690;
  b.setTransform(scale, 0, 0, scale, 0, 0);
  const low = layer(),
    lw = (low.width = round(min(790, W * 0.81))),
    lh = (low.height = round(min(438, H * 0.64))),
    ctx = low.getContext('2d');
  const raster = ctx.createImageData(lw, lh),
    data = raster.data;
  const xShade = Float32Array.from({ length: lw }, (_, i) => smooth((abs(i / lw - 0.5) - 0.065) / 0.435));
  const xHalo = Float32Array.from(xShade, (_, i) => bell(((i / lw - 0.5) * W) / (r * 2.8)));
  const arm = Float32Array.from(xShade, (_, i) => 0.22 * noise(i * 0.014) + 0.07 * noise(i * 0.1));
  for (let j = 0; j < lh; j++) {
    const y = (j / lh) * H,
      yn = j / lh;
    const horizon = bell((y - sy) / (depth * 0.42)),
      haloY = bell((y - sy) / (r * 1.85));
    const ink = day ? 1 - 0.42 * smooth((yn - 0.92) / 0.08) : 1 - 0.12 * smooth((yn - 0.95) / 0.05);
    const sky = smooth((0.61 - yn) / 0.67);
    const edgeLit = day ? 0.41 + 0.59 * sky : 1;
    const belt = bell((y - H + 0.082 * depth) / (depth * 0.177));
    for (let i = 0; i < lw; i++) {
      const u = (j * lw + i) * 4;
      const edge = xShade[i] * edgeLit;
      const glow = haloY * xHalo[i],
        faint = (rand() - 0.5) * (2.1 + 3.1 * edge + 3 * horizon) + arm[i];
      const haze = belt * xHalo[i];
      const mist = horizon * (0.49 + 0.5 * xHalo[i]);
      if (day) {
        data[u] = 255 - ink * (4 + edge * 20 + sky * 12 + mist * 41 - glow * 41 + faint);
        data[u + 1] = 255 - ink * (2 + edge * 10 + sky * 5 + mist * 20 - glow * 15 + haze * 4 + faint * 0.77);
        data[u + 2] = 255 - ink * (0.5 + edge * 2 + mist * 6 + glow * 5 + haze * 10 + faint * 0.5);
      } else {
        data[u] = ink * (1 + 1.5 * edge + 4 * mist + glow * 12 + haze * 24 + faint * 0.38);
        data[u + 1] = ink * (2.3 + 4.6 * edge + 12 * mist + glow * 25 + haze * 47 + faint * 0.61);
        data[u + 2] = ink * (6.2 + 9.2 * edge + 22 * mist + glow * 39 + haze * 59 + faint * 0.81);
      }
      data[u + 3] = 255;
    }
  }
  ctx.putImageData(raster, 0, 0);
  b.drawImage(low, 0, 0, W + 1, H + 1);
  const safe = (x, y) => {
    const gap = abs(x - W / 2),
      margin =
        (y < P * 0.37 ? min(W * 0.29, 104) : y > P - 72 ? min(W * 0.45, 420) : min(W * 0.44, 245)) *
        (0.85 + 0.23 * noise(x / 109 + y / 85));
    return (
      (0.025 + 0.975 * max(smooth((y - P - 1) / 53), smooth((gap - margin + 20) / (mobile ? 34 : 105)))) *
      (0.38 + 0.62 * smooth((y - 48) / 31)) *
      smooth((Math.hypot(x - W / 2, y - sy) - r * 1.09) / 35) *
      smooth((H - y) / 75)
    );
  };
  function star(x, y, d, a, f) {
    const alpha = clamp(a * safe(x, y));
    if (alpha < 0.025) return;
    b.fillStyle = day ? (f ? '#4272af' : '#5982b8') : '#bfddff';
    b.globalAlpha = alpha;
    b.fillRect(x - d / 2, y - d / 2, d, d);
    if (f) {
      b.globalAlpha = alpha * 0.8;
      b.beginPath();
      b.moveTo(x, y - f * 0.58);
      b.lineTo(x + 0.65, y - 0.72);
      b.lineTo(x + f * 0.48, y);
      b.lineTo(x + 0.65, y + 0.72);
      b.lineTo(x, y + f * 0.58);
      b.lineTo(x - 0.65, y + 0.72);
      b.lineTo(x - f * 0.48, y);
      b.lineTo(x - 0.65, y - 0.72);
      b.closePath();
      b.fill();
    }
  }
  for (let j = 0; j < (W * H) / (day ? 2060 : 775); j++) {
    const x = rand() * W,
      y = rand() * H;
    star(
      x,
      y,
      0.59 + rand() ** 3 * 0.96,
      (0.21 + 0.59 * rand()) * (day ? 0.64 : 1),
      rand() < 0.045 ? 3 + rand() * 3 : 0,
    );
  }
  const stars = mobile
    ? [
        [0.12, 0.16, 8],
        [0.9, 0.23, 7],
        [0.15, 0.74, 6],
        [0.88, 0.81, 9],
      ]
    : [
        [0.078, 0.18, 9],
        [0.203, 0.345, 13],
        [0.129, 0.628, 7],
        [0.34, 0.735, 6],
        [0.816, 0.214, 9],
        [0.924, 0.421, 13],
        [0.784, 0.6, 8],
        [0.68, 0.805, 7],
        [0.35, 0.142, 6],
      ];
  for (const [x, y, s] of stars) {
    star(x * W, y * H, 1.55, day ? 0.68 : 0.87, s);
    for (let i = 0; i < 4; i++) star(x * W + (rand() - 0.5) * 64, y * H + (rand() - 0.5) * 51, 1.1, 0.51, 0);
  }
  for (const [x, y, size] of [
    [0.02, 0.83, 0.161],
    [0.77, 0.86, 0.117],
    [0.9, 0.78, 0.15],
    [0.28, 0.92, 0.079],
    [0.585, 0.97, 0.13],
  ]) {
    for (let j = 0; j < 7; j++) {
      b.fillStyle = day ? '#7499c6' : '#78ace5';
      b.globalAlpha = 0.09 + rand() * 0.19;
      b.fillRect((x + rand() * 0.04) * W, y * sy + (j % 4) * 3, rand() * size * W, 0.65);
    }
  }
  b.globalAlpha = 1;
  const points = round(min(mobile ? W * 1.14 : W, 996)),
    rows = round(min(H * 0.49, 322));
  silk.width = points;
  silk.height = rows;
  silkPixels = v.createImageData(points, rows);
  weights = new Float32Array(points * rows);
  field = new Float32Array(points * 8);
  phase = Int32Array.from({ length: rows }, (_, j) => round((j / rows) * lutSize));
  const ranges = Array.from({ length: rows }, (_, j) => {
    const y = j / rows,
      Y = y * H;
    return [
      smooth((Y - P + 115) / 42) * smooth((P + 32 - Y) / 46),
      smooth((Y - P + 38) / max(60, sy - P)),
      (mobile ? 0.83 - 0.41 * bell((y - 0.45) / 0.148) : 1) * smooth((1 - y) * 8),
    ];
  });
  for (let i = 0; i < points; i++) {
    const x = i / points,
      u = abs(x - 0.5) * 2;
    const edge = smooth((u - 0.075) / 0.72);
    const guard = smooth((min(W * 0.5, 446) - abs(x * W - W / 2)) / min(W * 0.3, 90));
    for (let j = 0; j < rows; j++) {
      const contact = 1 - (mobile ? 0.58 : 0.48) * ranges[j][0] * guard;
      const lower = ranges[j][1];
      const center = (0.06 + 0.94 * edge) * (0.94 + 0.06 * lower) + 0.18 * lower;
      weights[j * points + i] = contact * center * ranges[j][2];
    }
  }
}
let lastPhase = -1;
function current(t, day, fade) {
  if (!fade) {
    if (lastPhase !== -2) c.drawImage(base, 0, 0);
    lastPhase = -2;
    return;
  }
  if (lastPhase < 0 || t - lastPhase >= 31) {
    lastPhase = t;
    const w = silk.width,
      h = silk.height,
      pixels = silkPixels.data;
    const time = t * 0.001;
    const s = time * 0.44;
    const envelope = 0.88 + 0.13 * sin(s * 1.18 - 0.7);
    for (let i = 0; i < w; i++) {
      const x = i / w;
      const warp = 0.019 * sin(x * 10 - s) + 0.011 * sin(23 * x + s * 0.9) + 0.008 * sin(35 * x - s * 1.6);
      const u = x + warp;
      const high =
        0.252 +
        0.24 * sin(5.1 * u - 0.82 + 0.27 * sin(s)) +
        0.09 * sin(12 * u - 1.8 + 0.76 * sin(s * 0.67)) +
        0.38 * x +
        0.031 * cos(13 * x - s * 1.2);
      const low =
        0.311 +
        0.18 * sin(5.1 * u - 1.6 + 0.35 * cos(s * 0.7)) +
        0.111 * sin(u * 10.2 - 0.6 - 0.63 * sin(s * 0.8)) +
        0.07 * sin(17 * u - 0.26 + 0.64 * cos(s * 0.88)) +
        0.38 * x;
      const arch = 0.052 * sin(7 * x + s * 0.81) + 0.027 * cos(18 * x - s * 1.14);
      const turn = 0.024 * sin(s * 1.33 - 14 * u);
      const fine = 0.022 * (noise(u * 51 + s * 0.76) - 0.5) + 0.037 * (noise(u * 13 - s * 0.3) - 0.5);
      const top = high + arch + fine;
      const other = low + turn - 0.024 * sin(7 * x + s * 1.03) + fine * 0.6;
      const k = 8 * i;
      field[k] = round(lutSize * clamp(top)) + lutSize;
      field[k + 1] = round(lutSize * clamp(other)) + lutSize;
      const fold1 = 0.7 + 0.45 * noise(u * 13 + s * 1.4) + 0.22 * cos(27 * u - 2 * s);
      const fold2 = 0.67 + 0.54 * noise(u * 8 - s) + 0.19 * sin(33 * u + 2 * s);
      field[k + 2] = fold1 * envelope * (0.83 + 0.18 * cos(x * 9 - s * 1.7));
      field[k + 3] = fold2 * (0.68 + 0.18 * sin(x * 12 + s * 1.3));
      field[k + 4] = 0.27 + 0.73 * bell((x - 0.154 + 0.057 * sin(s)) / 0.32);
      const p = i + w * (0.013 * sin(x * 15 + s) * 0.5 + 0.014 * sin(x * 7 - s * 0.7)) - 0.011 * s * w;
      field[k + 5] =
        0.47 +
        0.28 * noise(p / 15 + 12) +
        0.41 * noise(p / 3.3) +
        0.19 * noise(p * 0.85) +
        0.1 * noise(p * 1.8 - s * 0.3);
      field[k + 6] = 0.95 + 0.13 * sin(11 * x + s * 1.66);
      field[k + 7] = 0.6 + 0.34 * noise(i / 24 + s * 0.82);
    }
    const tilt = round(w * 0.083);
    for (let j = 0; j < h; j++) {
      const shift = round((j / h - 0.48) * tilt),
        row = j * w,
        at = phase[j];
      for (let i = 0; i < w; i++) {
        const pos = 4 * (row + i),
          k = i * 8;
        const a = field[k] - at,
          b = field[k + 1] - at;
        const shiftX = i + shift,
          m = 8 * (shiftX < 0 ? -shiftX : shiftX >= w ? 2 * w - 2 - shiftX : shiftX);
        const waves = (ray[a] * field[k + 2] + ray[b] * field[k + 3]) * field[m + 5];
        const mist = (cloud[a] * 0.45 + cloud[b] * 0.65) * field[k + 7];
        const tint = field[k + 4],
          q = weights[row + i] * field[k + 6];
        if (day) {
          pixels[pos] = q * ((91 + 21 * tint) * waves + 28 * mist);
          pixels[pos + 1] = q * ((74 - 58 * tint) * waves + 18 * mist);
          pixels[pos + 2] = q * ((5 + 21 * tint) * waves + 2 * mist);
        } else {
          pixels[pos] = q * (9 * waves + 4 * mist);
          pixels[pos + 1] = q * ((31 + 60 * tint) * waves + 11 * mist);
          pixels[pos + 2] = q * ((84 + 14 * tint) * waves + 33 * mist);
        }
        pixels[pos + 3] = 255;
      }
    }
    if (day) {
      const words = new Uint32Array(pixels.buffer);
      for (let j = 0; j < words.length; j++) words[j] ^= 0xffffff;
    }
    v.putImageData(silkPixels, 0, 0);
  }
  c.globalCompositeOperation = 'copy';
  c.drawImage(base, 0, 0);
  c.globalCompositeOperation = day ? 'multiply' : 'lighter';
  c.globalAlpha = fade;
  c.drawImage(silk, 0, 0, plate.width, plate.height);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}
export const skyPlate = (ctx, g, { w, shore, dpr, depth, day, skyHeight }, t, moonY, r, meteors) => {
  const W = w / dpr,
    P = round(skyHeight * dpr),
    H = (P + shore) / dpr;
  if (!P || !W) return;
  const next = [w, P, shore, depth, day].join();
  if (next !== key) {
    lastPhase = -1;
    prepare(W, H, P / dpr, depth / dpr, day, dpr, (P + moonY) / dpr, r / dpr);
    key = next;
  }
  current(t, day, 1 - smooth((scrollY - (P / dpr) * 0.52) / ((P / dpr) * 0.46)));
  if (meteors) {
    c.save();
    c.scale(plate.width / w, plate.height / (P + shore));
    c.translate(0, P);
    meteors(c);
    c.restore();
    if (lastPhase === -2) lastPhase = -1;
  }
  const cut = (plate.height * P) / (P + shore);
  ctx.drawImage(plate, 0, 0, plate.width, cut, 0, -P, w, P);
  g.drawImage(plate, 0, cut, plate.width, plate.height - cut, 0, 0, w, shore);
};
