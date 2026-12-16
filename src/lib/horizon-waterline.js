import { curve, clamp01, speck } from './horizon-prints.js';
export function createWaterline() {
  const image = document.createElement('canvas');
  const p = image.getContext('2d');
  const brokenWater = [];
  let bankWidth = 0,
    bankHeight = 0,
    density = 1,
    fade;
  function resize(width, height, dpr) {
    const scale = Math.min(dpr, 1.5);
    if (width === bankWidth && height === bankHeight && density === scale) return;
    bankWidth = width;
    bankHeight = height;
    density = scale;
    image.width = Math.round(bankWidth * density);
    image.height = bankWidth ? Math.round(bankHeight * density) : 0;
    brokenWater.length = 0;
    if (!bankWidth) return;
    fade = [0, 1].map((i) => {
      const mask = p.createLinearGradient(i ? bankWidth : 0, 0, i ? 0 : bankWidth, 0);
      mask.addColorStop(0.37, '#000');
      mask.addColorStop(0.66, '#0009');
      mask.addColorStop(0.88, '#0002');
      mask.addColorStop(1, '#0000');
      return mask;
    });
  }
  function disturb(x, y, width, time, tap) {
    if (y < 1 || y >= bankHeight) return;
    if (!tap && time - (brokenWater.at(-1)?.time ?? -1000) < 160) return;
    brokenWater.push({ x: Math.min(x, width - x), y, time, i: Number(x > width / 2), tap });
    if (brokenWater.length > 14) brokenWater.shift();
  }
  function draw(ctx, range, { shore, dpr, depth, clockT, light, lift, visibleDepth }) {
    const w = range.width,
      t = clockT * 0.001;
    const start = shore / dpr + lift,
      reflectionHeight = bankHeight - start;
    const top = -lift * dpr;
    const height = visibleDepth * dpr;
    const skyFade = 0.05,
      waterFade = 0.79;
    const mask = ctx.createLinearGradient(0, top, 0, top + height);
    mask.addColorStop(0, '#0000');
    mask.addColorStop(skyFade, '#000');
    mask.addColorStop(waterFade, '#000');
    mask.addColorStop(0.99, '#0000');
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.floor(top), w, Math.ceil(height * skyFade) + 1);
    ctx.rect(0, Math.floor(top + height * waterFade), w, Math.ceil(height * (1 - waterFade)) + 2);
    ctx.clip();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, ctx.canvas.height);
    ctx.restore();
    if (reflectionHeight <= 0) return;
    const water = light ? '#fff' : '#000',
      skyInk = light ? '#164368' : '#87baf0',
      silver = light ? '#1f487b' : '#b5d6ff';
    const level = curve((bankHeight - start) / 160);
    while (brokenWater.length && clockT - brokenWater[0].time > 2250) brokenWater.shift();
    for (const i of [0, 1]) {
      p.setTransform(density, 0, 0, density, 0, 0);
      p.clearRect(0, 0, bankWidth, bankHeight);
      p.save();
      p.globalAlpha = 1;
      p.fillStyle = water;
      p.fillRect(0, 0, bankWidth, reflectionHeight + 1);
      const sourceWidth = bankWidth * dpr,
        source = i ? w - sourceWidth : 0;
      const tint = light ? 0.76 : 1;

      for (let y = 0, n = 0; y < reflectionHeight; n++) {
        const f = y / reflectionHeight;
        const wave =
          0.52 * Math.sin(n * 2.35 + t * 2.15) +
          0.78 * Math.sin(n * 4.35 - t * 1.57) +
          0.41 * Math.sin(n * 0.33 + t * 1.68);
        const size = (1 + f * 2.1) * (0.77 + 0.55 * speck(n + 23));
        const dist = (1 - Math.exp(-y / (depth * 0.96))) * 0.62;
        const py = depth * (dist + wave * 0.021 * curve(f * 5) + 0.047 * Math.sin(2.8 * f) * speck(n + 35));
        const wander = wave * (1 + f * 18) + Math.sin(n * 0.72 + t) * f * 7;
        const sy = Math.round(Math.max(0, shore - (py + 1) * dpr));
        p.globalAlpha = Math.min(
          1,
          level *
            tint *
            (0.92 + 0.08 * wave) *
            (0.89 * Math.exp(-y / (depth * 0.4)) + 0.215 * (1 - curve(0.22 + f * 0.78))),
        );
        p.drawImage(range, source, sy, sourceWidth, 2, wander, y, bankWidth, size + 0.25);
        y += size;
      }
      p.translate(i ? bankWidth : 0, 0);
      if (i) p.scale(-1, 1);
      const streaks = Math.round((bankWidth * reflectionHeight) / 505);
      for (let j = 0; j < streaks; j++) {
        const key = j + i * 458;
        const f = speck(key + 168),
          seed = speck(key * 4.7);
        const ripple = f * reflectionHeight;
        const x = bankWidth * (speck(key + 84) - 0.07) + Math.sin(t * 0.8 + seed * 91 + f * 24) * 5;
        const extent = (0.16 + f) * (0.7 + seed * seed * 23);
        const pulse = 0.53 + 0.45 * Math.cos(t * 1.53 + seed * 37 + f * 8);
        p.globalAlpha = (0.085 + 0.42 * seed) * pulse * (1 - f * 0.62) * curve(f * 10);
        p.fillStyle = j % 4 ? skyInk : silver;
        p.fillRect(x, ripple, extent, 0.45 + seed * 0.64);
      }
      for (const r of brokenWater) {
        if (r.i !== i) continue;
        const f = (clockT - r.time) / 2250;
        for (let j = 0; j < (r.tap ? 4 : 2); j++) {
          const v = clamp01((f - 0.065 * j) * 1.05);
          const radius = (r.tap ? 145 : 66) * (1 - (1 - v) ** 2);
          if (!radius) continue;
          p.globalAlpha = Math.sin(Math.PI * Math.pow(v, 0.6)) * (1 - v) * (r.tap ? 0.79 : 0.49);
          p.lineWidth = 0.87;
          p.strokeStyle = silver;
          p.beginPath();
          p.ellipse(r.x, r.y, radius, radius * 0.145, 0, 0.1, Math.PI * 1.99);
          p.stroke();
        }
      }
      p.restore();
      p.save();
      p.globalCompositeOperation = 'destination-in';
      p.fillStyle = fade[i];
      p.fillRect(0, 0, bankWidth, bankHeight);
      p.restore();
      ctx.drawImage(image, i ? w - sourceWidth : 0, shore, sourceWidth, bankHeight * dpr);
    }
  }

  return { draw, resize, disturb };
}
