export function terrainPlatePlacement(w, depth, layer) {
  const width = Math.max(w * (1.17 + 0.075 * layer), depth * 0.46 * 3.91);
  // Keep cleared source margins off the canvas; see docs/HORIZON-TERRAIN.md.
  return { width, x: -(width - w) * (0.24 + 0.062 * layer) };
}
export function clamp01(t) {
  return Math.min(1, Math.max(0, t));
}
export function curve(n) {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
}
export function blend(a, b, t) {
  return a + (b - a) * t;
}
export function speck(n) {
  const x = Math.sin(n * 497.31 + 22) * 1673.87;
  return x - Math.floor(x);
}
export function wash(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
export function trace(c, points, color, width = 1, fill = false) {
  c.beginPath();
  for (const [j, [x, y]] of points.entries()) j ? c.lineTo(x, y) : c.moveTo(x, y);
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
}
export function inks(light) {
  return light
    ? ['#fff', '#143453', '#245d9b', '#7596bd', '#d5e5f5']
    : ['#000', '#e6f5ff', '#97c7fc', '#43698e', '#142537'];
}
export function halftone(c, base, dot, pitch = 3.2) {
  const tile = canvas(16, 16);
  const p = tile.getContext('2d');
  wash(p, 0, 0, 16, 16, base);
  p.fillStyle = dot;
  for (const [x, y] of [
    [4, 4],
    [12, 12],
  ]) {
    p.beginPath();
    p.arc(x, y, 3.3, 0, Math.PI * 2);
    p.fill();
  }
  const pattern = c.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(pitch / 16));
  return pattern;
}
export function shoreInk(light) {
  return light
    ? ['#e1ecf7', '#c2d6e8', '#90afcc', '#597ea3', '#375e86', '#203f62', '#0c2949']
    : ['#000', '#0c141d', '#202e40', '#42566c', '#7891ab', '#b9d2e9', '#e7f5ff'];
}
export function cutFace(c, points, paper, grain, pitch) {
  trace(c, points, paper, 1, true);
  trace(c, points, halftone(c, paper, grain, pitch), 1, true);
}
function canvas(width, height) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width, height);
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}
export function createPrints({ width: w, shore, depth, light, quick = false }, plates) {
  function spruce(c, x, y, h, id, rim) {
    const black = light ? '#7598b6' : '#000';
    c.save();
    c.translate(x, y - h);
    c.scale(h, h);
    wash(c, -0.008, 0, 0.016, 1.015, black);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const a = speck(i * 2 + id + side),
          b = speck(i + id + 4);
        const t = 0.011 + i * 0.041,
          l = side * (0.008 + 0.16 * t) * (0.53 + 0.58 * a);
        trace(
          c,
          [
            [0, t],
            [l * 0.72, t + 0.084],
            [l, t + 0.088 + b * 0.065],
            [l * 0.47, t + 0.097],
            [l * 0.7, t + 0.136],
            [0, t + 0.096],
          ],
          black,
          1,
          true,
        );
        if (rim && a > 0.26) {
          c.globalAlpha = side < 0 ? 0.86 : 0.29;
          trace(
            c,
            [
              [0, t],
              [l * 0.77, t + 0.082],
              [l, t + 0.09 + b * 0.06],
            ],
            rim,
            0.0037,
          );
          c.globalAlpha = 1;
        }
      }
    }
    c.restore();
  }
  function shorePrint(width, height, depth, unit) {
    const plate = canvas(width, height);
    const c = plate.getContext('2d', { willReadFrequently: true }),
      ink = shoreInk(light);
    for (let i = 0; i < 2; i++) {
      const edge = [[0, height]];
      for (let x = 0; x <= width; x += 2) {
        const v = x / width - 0.5;
        const fold =
          0.044 +
          0.016 * Math.sin(v * 31 + 2.8 * i) +
          0.009 * Math.sin(v * 55 - 3.7 * i) +
          0.006 * speck(x + i * 11);
        const rim = fold + Math.abs(v) * 0.145 - i * 0.021;
        edge.push([x, height - depth * rim]);
      }
      edge.push([width, height]);
      c.save();
      c.globalAlpha = 0.76;
      cutFace(c, edge, ink[i ? 0 : 1], ink[i ? 2 : 3], 4.7);
      c.restore();
    }
    for (const side of [0, 1]) {
      const edge = width * (side ? 0.735 : 0.265);
      const tip = edge + (side ? -1 : 1) * Math.min(width * 0.137, unit * 87);
      const towards = side ? -1 : 1;
      const ridge = (x) => {
        const a = (x - edge) * towards;
        const base = 1 - curve((a / unit - (side ? 12 : 28)) / (side ? 51 : 50));
        return (
          height -
          base *
            unit *
            (6.8 +
              Math.sin((a / unit) * 0.09) * 0.56 +
              Math.sin((a / unit) * 0.24) * 0.41 +
              speck(x + 77) * 0.72)
        );
      };
      const a = side ? tip : 0,
        b = side ? width : tip;
      const edgeLine = [[a, height]];
      for (let x = a; x < b; x += 1.5) edgeLine.push([x, ridge(x)]);
      edgeLine.push([b, height]);
      cutFace(c, edgeLine, ink[0], ink[2], 4.7);
      for (let j = 0; j < (quick ? 46 : 130); j++) {
        const x = blend(a, b, speck(j + side * 300));
        const v = ((edge - x) * towards) / unit;
        const size = curve((v + (side ? 35 : 46)) / 78);
        if (!size) continue;
        const tall =
          depth * (0.025 + size * (0.038 + 0.189 * speck(j + 23) ** 2)) * (0.72 + 0.28 * curve((v - 6) / 29));
        spruce(c, x, ridge(x) + unit * 1.65, tall, j + side * 271, j % 7 === 0 ? ink[4] : ink[3]);
      }
      for (let j = 0; j < (quick ? 77 : 230); j++) {
        const f = speck(j + 712);
        const x = blend(a, b, speck(j + 172));
        const y = blend(ridge(x), height, f);
        c.globalAlpha = 0.17 + 0.56 * speck(j + 36);
        wash(c, x, y, unit * (0.4 + 6 * speck(j + 42)), 0.52 * unit, ink[j % 9 ? 3 : 5]);
      }
      c.globalAlpha = 1;
      for (let j = 0; j < 9; j++) {
        const k = speck(204 + j);
        const x = edge + towards * unit * ((side ? 14 : 32) + k * 20);
        const y = ridge(x) + unit;
        spruce(c, x, y, unit * (3 + (1 - k) * 12 * speck(j + 36)), j + 140, ink[3]);
      }
    }
    return plate;
  }
  function disc() {
    const n = quick ? 240 : 480;
    const img = canvas(n, n);
    const pen = img.getContext('2d'),
      dots = pen.createImageData(n, n),
      data = dots.data;
    const wave = Float64Array.from({ length: 28 }, (_, i) => Math.cos(((i - 14) * Math.PI) / 7));
    const pale = light ? [47, 88, 136] : [206, 237, 255];
    const deep = light ? [219, 236, 251] : [44, 103, 157];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * 2 - 1,
          y = ((j + 0.5) / n) * 2 - 1,
          r = x * x + y * y;
        if (r > 1) continue;
        const p = (i + j * n) * 4;
        const m =
          (quick
            ? wave[(2 * (i + j) + 1) % 14] + wave[(2 * (j - i) + 490) % 14]
            : wave[(i + j) % 14] + wave[(j - i + 490) % 14]) *
            0.25 +
          0.5;
        const z = (y + 1) * 0.5;
        let v = 0.984 - 0.47 * z - 0.224 * z * z + 0.033 * x;
        v +=
          0.034 * Math.sin(x * 6 + y * 2) * Math.cos(y * 5 - x * 3) +
          0.012 * Math.sin(y * 16 + x * 8) * Math.sin(x * 11 - y * 7);
        v = 0.53 * v + 0.47 * clamp01((v - m) * 10 + 0.5);
        if (r > 0.963) v += 0.11;
        for (let k = 0; k < 3; k++) data[p + k] = Math.round(deep[k] + (pale[k] - deep[k]) * clamp01(v));
        data[p + 3] = 255;
      }
    pen.putImageData(dots, 0, 0);
    return img;
  }
  function mountainPrint() {
    const height = depth * 0.46;
    const top = Math.floor(shore - height),
      band = Math.floor(shore) - top,
      stock = canvas(w, band);
    const ink = stock.getContext('2d', { willReadFrequently: true });
    plates.forEach((layer, i) => {
      const { width, x } = terrainPlatePlacement(w, depth, i);
      ink.globalAlpha = (i === 0 ? 0.87 : 1) * 0.88;
      ink.drawImage(layer, x, shore - height - top, width, height);
    });
    const ridgePrint = canvas(w, shore);
    const c = ridgePrint.getContext('2d', { willReadFrequently: true });
    for (let x = 0; x < w; x++) {
      const distance = Math.abs(x - w * 0.5) / Math.max(Math.min(w * 0.187, depth * 0.242) * 1.55, w * 0.19);
      const drop = depth * 0.158 * (1 - curve(distance));
      c.drawImage(stock, x, 0, 1, band, x, top + drop, 1, band);
    }

    const image = c.getImageData(0, top, w, ridgePrint.height - top);
    const pixels = image.data;
    const tintLevels = Float32Array.from({ length: w }, (_, x) => Math.exp(-(((x / w - 0.5) * 4.1) ** 2)));
    for (let k = 0; k < pixels.length; k += 4) {
      const level = pixels[k] / 255;
      const center = tintLevels[(k / 4) % w];
      const tint = level * (0.85 + 0.15 * level) * (light ? 1.09 : 0.88 + 0.14 * center);
      pixels[k] = light ? 243 - 209 * tint : 180 * tint + 9 * center;
      pixels[k + 1] = light ? 249 - 173 * tint : 232 * tint + 19 * center;
      pixels[k + 2] = light ? 255 - 139 * tint : 255 * tint + 33 * center;
    }
    c.putImageData(image, 0, top);
    return ridgePrint;
  }

  const terrain = mountainPrint();
  const unit = Math.min(depth / 225, w / 439);
  terrain.getContext('2d').drawImage(shorePrint(w, shore, depth, unit), 0, 0);
  return { terrain, sun: disc() };
}
