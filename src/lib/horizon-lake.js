import { advanceWake, windTime } from './horizon-flow.js';
import { renderSky } from './horizon-sky.js';
import { moonSize, moonCuts, valley, glints } from './horizon-moon.js';
import { createWaterline } from './horizon-waterline.js';
import { compactPlateLimit, loadTerrain, loadTerrainDetail } from './horizon-layers.js';
import printWorkerUrl from './horizon-prints.worker.js?worker&url';
import {
  blend,
  clamp01,
  createPrints,
  curve,
  cutFace,
  halftone,
  inks,
  shoreInk,
  speck,
  terrainPlateWidth,
  trace,
  wash,
} from './horizon-prints.js';
export function lakeTrim(full, compact) {
  return Math.round(Math.max(0, 0.582 * full - 0.72 * compact));
}
export function createLake(frame, summitMotion, lockedDepth) {
  const cabinX = 0.265,
    beaconX = 0.735;
  let motionAllowed = summitMotion.matches;
  let light = document.documentElement.dataset.theme === 'light';
  function lakeHouse(c, x, y, u, lit) {
    const ink = shoreInk(light);
    const stroke = (p, n, d = 0.46) => trace(c, p, ink[n], d);
    const fill = (p, n) => trace(c, p, ink[n], 1, true);
    const bar = (a, b, d, e, n) => wash(c, a, b, d, e, ink[n]);
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    c.lineJoin = 'round';
    const pitch = 4.7 / u;
    fill(
      [
        [-29, 0],
        [-29, -17],
        [-13, -36],
        [13, -36],
        [29, -18],
        [29, 0],
      ],
      0,
    );
    cutFace(
      c,
      [
        [-28, 0],
        [-28, -17],
        [-13, -34],
        [3, -17],
        [3, 0],
      ],
      ink[0],
      ink[2],
      pitch,
    );
    cutFace(
      c,
      [
        [3, -17],
        [29, -18],
        [29, 0],
        [3, 0],
      ],
      ink[1],
      ink[3],
      pitch,
    );
    for (let i = 0; i < 11; i++) {
      const a = -27 + i * 2.8;
      stroke(
        [
          [a, -16 - Math.min(i, 10 - i) * 2.92],
          [a, -1],
        ],
        2,
        0.34,
      );
    }
    for (let j = 0; j < 9; j++) bar(3, -15.5 + j * 1.65, 26, 0.36, j % 3 === 0 ? 3 : 2);
    cutFace(
      c,
      [
        [-13, -36],
        [14, -36],
        [33, -17],
        [4, -17],
      ],
      ink[2],
      ink[5],
      pitch,
    );
    for (let i = 0; i <= 9; i++) {
      const a = -12 + i * 2.85;
      stroke(
        [
          [a, -35.3],
          [a + 17.4, -17.5],
        ],
        i % 3 === 0 ? 5 : 1,
        0.47,
      );
    }
    stroke(
      [
        [-31, -15],
        [-13, -36],
        [14, -36],
        [33, -17],
      ],
      5,
      0.96,
    );
    stroke(
      [
        [-13, -36],
        [4, -17],
        [33, -17],
      ],
      6,
      0.75,
    );
    stroke(
      [
        [-31, -13],
        [-13, -33.4],
        [3, -15],
      ],
      3,
      0.56,
    );
    bar(11, -42, 4, 11, 1);
    bar(13.8, -42, 1.2, 10.8, 4);
    bar(10, -43, 6, 0.9, 5);
    bar(10, -41.3, 6, 0.67, 3);
    bar(-8, -13, 7.9, 13, 3);
    bar(-7.4, -12.3, 6.65, 12.3, 0);
    bar(-2.5, -5, 0.8, 0.8, 5);
    for (const [index, [a, b, d, e]] of [
      [-15.4, -25, 5, 5],
      [-24, -13, 5.8, 6],
      [-17, -13, 5.8, 6],
      [-6.6, -11.6, 4.5, 5.3],
      [8, -13, 6.1, 6],
      [19, -13, 6, 6],
    ].entries()) {
      const intensity = curve((lit - index * 0.11) / 0.43);
      bar(a - 0.6, b - 0.6, d + 1.2, e + 1.2, 4);
      bar(a, b, d, e, 1);
      if (intensity > 0) {
        c.save();
        c.globalAlpha = intensity;
        if (!light) ink[6] = '#fff1ce';
        c.shadowColor = light ? ink[5] : '#f3c783';
        c.shadowBlur = u * 1.25;
        bar(a, b, d, e, 6);
        c.restore();
      }
      bar(a + d * 0.48, b, 0.54, e, 0);
      bar(a, b + e * 0.4, d, 0.45, 0);
      bar(a - 0.8, b + e + 0.38, d + 1.6, 0.45, 4);
    }
    stroke(
      [
        [-28, -16],
        [-28, 0],
        [29, 0],
        [29, -16],
      ],
      4,
      0.66,
    );
    bar(2, -16, 1, 16, 3);
    bar(-30, 0, 61, 1.1, 1);
    bar(-30, 0, 61, 0.52, 4);
    for (let i = 0; i < 3; i++) bar(-9 - i, i * 1.04, 10 + 2 * i, 0.54, 4);
    c.restore();
  }
  function lakeBeacon(c, x, y, u) {
    const ink = shoreInk(light);
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    const line = (points, n, d = 0.43) => trace(c, points, ink[n], d);
    const bar = (x, y, w, h, n) => wash(c, x, y, w, h, ink[n]);
    const body = [
      [-8, 0],
      [-4.4, -34],
      [4.4, -34],
      [8, 0],
    ];
    cutFace(c, body, ink[1], ink[3], 4.7 / u);
    cutFace(
      c,
      [
        [-8, 0],
        [-4.4, -34],
        [0.2, -34],
        [-1, 0],
      ],
      ink[5],
      ink[3],
      4.7 / u,
    );
    cutFace(
      c,
      [
        [-1, 0],
        [0, -34],
        [2.8, -34],
        [3.6, 0],
      ],
      ink[3],
      ink[2],
      4.7 / u,
    );
    for (let i = 0; i < 14; i++) {
      const r = 4.6 + i * 0.245;
      bar(-r, -32 + i * 2.4, r * 2, 0.35, i % 3 === 0 ? 4 : 2);
    }
    line(
      [
        [-8, 0],
        [-4.4, -34],
        [4.4, -34],
        [8, 0],
      ],
      4,
      0.7,
    );
    for (const h of [-26, -17]) {
      bar(-2.6, h, 1.9, 3.45, 1);
      bar(-2.5, h, 0.57, 2.8, 0);
      bar(-2.8, h + 3.45, 2.1, 0.48, 5);
    }
    bar(-2.7, -8, 4.8, 8, 0);
    bar(-2, -7, 3.6, 7, 2);
    bar(-9, -1.6, 18, 1.9, 2);
    bar(-9, -1.6, 18, 0.6, 5);
    trace(
      c,
      [
        [-7.7, -36],
        [7.7, -36],
        [4.4, -32],
        [-4.4, -32],
      ],
      ink[2],
      1,
      true,
    );
    bar(-8.4, -36.9, 16.8, 1.2, 5);
    bar(-4.9, -44.6, 9.8, 7.4, 0);
    c.save();
    c.shadowBlur = u * 6;
    c.shadowColor = ink[5];
    bar(-3.7, -43, 7.4, 4.8, 6);
    c.restore();
    for (const a of [-8, -5, -2, 2, 5, 8]) bar(a, -40, 0.57, 3.4, 4);
    bar(-8, -40, 16, 0.52, 4);
    bar(-6.3, -45.2, 12.6, 0.9, 5);
    cutFace(
      c,
      [
        [-6, -45.5],
        [0, -51],
        [6, -45.5],
      ],
      ink[2],
      ink[5],
      4.7 / u,
    );
    line(
      [
        [-6, -45.5],
        [0, -51],
        [6, -45.5],
      ],
      5,
      0.8,
    );
    bar(-0.35, -54, 0.7, 4, 4);
    c.restore();
  }
  let toneDirty = true,
    descent = 0,
    lastPort = 0;
  const night = { sky: 0, stars: 0, cross: 0 };
  const push = { prev: 0, amount: 0, energy: 0, distance: 0, rings: [], last: -5000 };
  function moveWater({ y, top, work, locked, near, still, evening, homecoming }) {
    const delta = y - push.prev;
    push.prev = y;
    const room = Math.max(1, innerHeight - locked);
    const cross = curve((innerHeight - work) / room);
    const progress = curve(y / Math.max(120, y + top));
    const arc = still
      ? 0
      : Math.round(
          (progress * 0.22 + near * 0.23 + evening * 0.23 + cross * 0.23 + homecoming * 0.09) * 180,
        ) / 180;
    if (arc !== descent || lastPort !== homecoming) toneDirty = true;
    descent = arc;
    lastPort = still ? 0 : homecoming;
    const sky = still
      ? 0
      : Math.round(120 * (0.19 * progress + 0.31 * near + 0.23 * evening + 0.2 * cross + 0.07 * homecoming)) /
        120;
    if (sky !== night.sky) toneDirty = true;
    Object.assign(night, {
      sky,
      stars: still ? 0 : progress * 0.12 + near * 0.3 + evening * 0.3 + cross * 0.23 + homecoming * 0.05,
      cross: still ? 0 : cross,
    });
    if (still) {
      push.rings = [];
      push.energy = push.amount = 0;
    } else if (delta) {
      push.amount = Math.min(1, push.amount + Math.abs(delta) * 0.012);
      push.distance += Math.min(85, Math.abs(delta));
    }
  }
  function advanceWater(dt, time) {
    push.energy += (push.amount - push.energy) * (1 - Math.exp(-dt / 105));
    push.amount *= Math.exp(-dt / 194);
    if (push.distance >= 90 && time - push.last > 890 && push.energy > 0.07) {
      push.rings.push({
        time,
        from: night.cross > 0.26 ? beaconX : approach > 0.24 ? cabinX : boatX(),
        strength: Math.min(0.65, 0.33 + push.energy * 0.44),
      });
      push.last = time;
      push.distance = 0;
    }
    push.rings = push.rings.filter((r) => time - r.time < 2240);
  }
  function tintSky(c, w, shore, depth, x, y, radius) {
    if (night.sky === 0) return;
    c.save();
    c.beginPath();
    c.rect(0, 0, w, shore);
    c.moveTo(x + radius, y);
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.clip('evenodd');
    const sky = c.createLinearGradient(0, shore - depth * 0.72, 0, shore);
    const colors = light
      ? ['#f9fcff', '#deedff', '#aecbe8', '#f7fbff']
      : ['#010309', '#081833', '#204371', '#75b1db'];
    for (const [i, offset] of [0, 0.45, 0.79, 1].entries()) sky.addColorStop(offset, colors[i]);
    c.globalAlpha = night.sky * 0.95 * curve((-view.lift * dpr) / Math.max(1, shore - depth * 0.72));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, shore);
    c.restore();
  }
  function lightTrail(c, w, shore, depth, t, dpr, x, y, r) {
    if (night.stars === 0) return;
    c.save();
    const color = light ? '#315d8b' : '#c2e2ff';
    const top = shore - depth * 0.72;
    c.fillStyle = c.strokeStyle = color;
    for (let i = 0; i < Math.min(140, (w / dpr) * 0.15); i++) {
      const a = speck(i + 41) * w,
        b = top + depth * (0.027 + speck(i + 78) * 0.306);
      if (Math.hypot(x - a, y - b) < r * 1.1) continue;
      const s = dpr * (0.48 + speck(i + 128) * 0.92);
      c.globalAlpha = night.stars * (0.53 + 0.26 * Math.sin(i + 1.35 * t));
      c.fillRect(a, b, s, s);
    }
    const paths = [
      [
        [0.06, 0.21],
        [0.22, 0.149],
        [0.35, 0.143],
        [0.53, 0.11],
        [0.88, 0.062],
        [0.82, 0.159],
        [0.59, 0.194],
        [0.53, 0.11],
      ],
      [
        [0.15, 0.11],
        [0.31, 0.212],
        [0.51, 0.116],
        [0.69, 0.147],
        [0.79, 0.055],
      ],
    ];
    const span = Math.min(x - r - depth * 0.042, depth * 0.77);
    const offset = (x - r - span) * 0.51;
    for (const [j, path] of paths.entries()) {
      const amount = clamp01((night.stars - (j ? 0.45 : 0.115)) * (j ? 1.82 : 1.56));
      const dots = path.map(([a, b]) => [j ? w - offset - span * a : offset + span * a, top + b * depth]);
      const k = amount * (dots.length - 1);
      for (const [i, [a, b]] of dots.entries()) {
        const glow = curve((k - i + 0.6) / 0.62);
        if (!glow) continue;
        if (i < dots.length - 1) {
          const [e, f] = dots[i + 1],
            reach = clamp01(k - i);
          c.globalAlpha = 0.5 * glow;
          c.lineWidth = 0.68 * dpr;
          c.beginPath();
          c.moveTo(a, b);
          c.lineTo(blend(a, e, reach), blend(b, f, reach));
          c.stroke();
        }
        const size = dpr * (i % 3 === 1 ? 1.7 : 1.12);
        c.globalAlpha = glow * (0.83 + 0.15 * Math.sin(1.74 * t + 3 * i));
        c.beginPath();
        c.arc(a, b, size, 0, Math.PI * 2);
        c.fill();
        if (i % 3 === 1) {
          c.fillRect(a - size * 2.65, b - 0.28 * dpr, size * 5.3, dpr * 0.56);
          c.fillRect(a - 0.28 * dpr, b - size * 2.65, dpr * 0.56, size * 5.3);
        }
      }
    }
    const u = Math.min(depth / 225, w / 439),
      bx = w * beaconX,
      by = shore - u * 47;
    c.globalAlpha = night.cross * (0.32 + 0.08 * Math.cos(t * 1.08));
    const beam = c.createLinearGradient(bx, by, bx - Math.min(w * 0.214, depth * 0.77), by);
    beam.addColorStop(0, color);
    beam.addColorStop(1, light ? '#406e9b00' : '#94caff00');
    const end = bx - Math.min(w * 0.214, depth * 0.77);
    const slope = by - (bx - end) * (0.035 + 0.15 * night.cross + 0.053 * Math.sin(t * 0.74));
    trace(
      c,
      [
        [bx, by - 1.1 * u],
        [end, slope - 0.035 * depth],
        [end, slope + 0.035 * depth],
        [bx, by + 1.1 * u],
      ],
      beam,
      1,
      true,
    );
    c.restore();
  }
  function wakes(c, w, shore, depth, t, dpr) {
    c.save();
    const color = light ? '#245993' : '#a7d6ff';
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = dpr * 1.05;
    for (const pulse of push.rings) {
      const progress = clamp01((t - pulse.time * 0.001) / 2.24);
      const y = shore + depth * (0.064 + progress * 0.105);
      const x = pulse.from * w + Math.sin(2 * progress) * depth * 0.024;
      for (let j = 0; j < 3; j++) {
        const f = clamp01(progress - j * 0.062);
        if (!f) continue;
        const size = (0.018 + 0.38 * (1 - (1 - f) ** 2)) * depth;
        c.globalAlpha =
          pulse.strength * Math.sin(Math.PI * Math.sqrt(f)) * (1 - progress) * (0.99 - j * 0.18);
        c.beginPath();
        c.ellipse(x, y, size, size * 0.142, 0, 0.09, Math.PI - 0.14);
        c.stroke();
        c.beginPath();
        c.ellipse(x, y, size * 0.87, size * 0.103, 0, Math.PI + 0.47, Math.PI * 1.84);
        c.stroke();
      }
    }
    const fade = push.energy;
    const bow = w * boatX();
    for (let i = 0; i < 96 && fade > 0.012; i++) {
      const u = speck(i * 8 + 23);
      const a = bow + depth * (speck(i + 94) - 0.5) * (0.26 + u * 1.2) + Math.sin(t * 2 + i) * 4 * dpr;
      const b = shore + depth * (0.06 + u * 0.19);
      c.globalAlpha = fade * (1 - u) * (0.38 + 0.34 * Math.sin(t * 4 + i * 2));
      c.fillRect(a, b, depth * (0.006 + 0.037 * speck(i + 129)), 0.87 * dpr);
    }
    c.restore();
  }

  const studyView = (() => {
    const room = document.querySelector('.reading-plate');
    const field = document.createElement('canvas');
    field.className = 'vignette';
    field.setAttribute('aria-hidden', 'true');

    const pen = field.getContext('2d'),
      paper = document.createElement('canvas'),
      ctx = paper.getContext('2d');
    let w, h, px, pale, blue, dim, ink, seed;
    const rand = () => speck(++seed),
      stroke = trace,
      block = wash;
    const shape = (points, color) => trace(ctx, points, color, 1, true);
    function readingRoom() {
      const k = Math.min(w / 426, h / 250);
      ctx.save();
      ctx.translate(w / 2, h * 0.55);
      ctx.scale(k, k);
      const rule = (x, y, x2, y2, c = dim, l = 0.9) =>
        stroke(
          ctx,
          [
            [x, y],
            [x2, y2],
          ],
          c,
          l,
        );
      const rect = (x, y, l, m, c) => block(ctx, x, y, l, m, c);
      const cloth = halftone(ctx, ink, dim, 2.35);
      function book(x, base, b, z, a = 0) {
        const tone = rand(),
          edge = tone > 0.6 ? blue : dim;
        ctx.save();
        ctx.translate(x, base);
        ctx.rotate(a);
        rect(0, -z, b, z, edge);
        rect(0.8, -z + 1, b - 1.6, z - 1.8, tone < 0.36 ? cloth : ink);
        rect(1, -z + 2, 1.4, z - 2, ink);
        rect(b - 2, -z + 2, 0.8, z - 2, dim);
        for (const y of [5, 7, z - 6, z - 4]) rect(1, -y, b - 1, 0.8, edge);
        if (b > 8) {
          rect(2, -z + 10, b - 4, 9, edge);
          rect(3, -z + 11, b - 6, 7, ink);
          for (let j = 0; j < 4; j++) rect(3, -z + 12 + j * 1.3, (b - 6) * rand(), 0.7, pale);
          for (let j = 0; j < 6; j++) rect(b * 0.45, -9 - j * 2, 1.2, 0.7, blue);
        }
        ctx.restore();
      }
      function ledge(x, y, len) {
        rect(x, y, len, 1.3, blue);
        rect(x + 2, y + 2, len - 2, 3.5, dim);
        rect(x + 2, y + 3, len - 4, 2, ink);
        for (let j = 0; j < 24; j++) rect(x + rand() * (len - 7), y + 3, 5 * rand(), 0.6, blue);
      }
      for (let y of [-45, 24, 93]) {
        let x = -177;
        for (let j = 0; x < -51; j++) {
          const wide = 6 + Math.round(rand() * 8),
            depth = 34 + rand() * 26;
          if (j === 3 || j === 8) {
            book(x, y, wide, depth, 0.22);
            x += wide + 14;
          } else {
            book(x, y, wide, depth);
            x += wide + 1.5;
          }
        }
        ledge(-190, y, 179);
      }
      rule(-182, -118, -182, 100, blue, 1.8);
      rule(-180, -118, -180, 100, dim);
      rule(-26, -118, -26, 100, blue, 1.8);
      rule(-22, -118, -22, 100, dim);
      ledge(-190, -113, 179);
      rect(3, -108, 165, 150, dim);
      rect(5, -106, 161, 146, ink);
      ctx.save();
      ctx.beginPath();
      ctx.rect(10, -101, 151, 134);
      ctx.clip();
      ctx.clearRect(10, -101, 151, 134);
      rect(65, -101, 4, 134, ink);
      rule(69, -101, 69, 33, blue, 0.65);
      ctx.restore();
      ledge(-1, 41, 173);
      for (let j = 0; j < 4; j++) {
        const x = 5 + rand() * 12,
          b = 51 + rand() * 16;
        rect(x, 85 - j * 8, b, 7, blue);
        rect(x + 1, 86 - j * 8, b - 3, 5, ink);
        rule(x + 3, 89 - j * 8, x + b - 7, 89 - j * 8, dim, 0.8);
      }
      rect(98, 72, 24, 19, pale);
      rect(99, 73, 20, 18, ink);
      ctx.beginPath();
      ctx.arc(122, 81, 6, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = blue;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      rule(96, 92, 127, 92, blue, 1.2);
      rule(104, 75, 104, 87, dim);
      const stem = 170;
      rule(stem, 92, stem, 27, blue, 2);
      rule(stem, 27, 151, 14, pale, 1.8);
      shape(
        [
          [149, 13],
          [156, 18],
          [155, 35],
          [126, 25],
        ],
        ink,
      );
      stroke(
        ctx,
        [
          [126, 25],
          [149, 13],
          [156, 18],
          [155, 35],
          [126, 25],
        ],
        pale,
        1.4,
      );
      rule(125, 27, 155, 37, blue, 1.7);
      rule(158, 91, 182, 91, blue, 2);
      ledge(-21, 93, 221);
      ctx.restore();
    }
    function roomLight(t) {
      const k = Math.min(w / 426, h / 250);
      pen.save();
      pen.translate(w / 2, h * 0.55);
      pen.scale(k, k);
      const lightX = 139,
        lightY = 34;
      const halo = pen.createRadialGradient(lightX, lightY, 1, lightX, lightY, 52);
      halo.addColorStop(0, light ? '#164c8c77' : '#c3ddffbb');
      halo.addColorStop(1, light ? '#164c8c00' : '#8ccaff00');
      pen.globalAlpha = 0.63 + 0.11 * Math.sin(t * 2.14);
      pen.fillStyle = halo;
      pen.beginPath();
      pen.moveTo(124, 27);
      pen.lineTo(156, 37);
      pen.lineTo(176, 93);
      pen.lineTo(65, 93);
      pen.fill();
      const selected = room.dataset.filter === 'read' ? [-174, -145, -111] : [-174, -157];
      selected.forEach((x, j) => {
        pen.globalAlpha = 0.65 + 0.19 * Math.cos(t * 1.6 + j);
        block(pen, x, room.dataset.filter === 'read' ? 12 : -58, 4, 1.2, pale);
      });
      for (let j = 0; j < 24; j++) {
        const u = (j / 24 + t * 0.27) % 1;
        pen.globalAlpha = (1 - u) ** 1.35 * 0.9;
        block(pen, 109 + Math.sin(t * 3 - u * 7) * (2 + u * 6), 69 - u * 29, 1 + u * 5, 1.3, blue);
      }
      pen.restore();
    }
    function rebuild() {
      if (!field.clientWidth) return;
      w = field.clientWidth;
      h = field.clientHeight;
      px = 2;
      field.width = w * px;
      field.height = h * px;
      pen.scale(px, px);
      [ink, pale, blue, dim] = inks(light);
      seed = 932;
      const k = Math.min(w / 426, h / 250);
      room.style.setProperty('--pane', k + 'px');
      paper.width = field.width;
      paper.height = field.height;
      ctx.scale(px, px);
      wash(ctx, 0, 0, w, h, ink);
      readingRoom();
      render();
    }
    function render(t = 0) {
      if (!w) return;
      pen.clearRect(0, 0, w, h);
      pen.drawImage(paper, 0, 0, w, h);
      roomLight(t);
    }
    new ResizeObserver(rebuild).observe(field);
    return {
      render,
      rebuild,
      show(active) {
        if (active) room.append(field);
        else field.remove();
        rebuild();
      },
    };
  })();

  const c = frame.querySelector('canvas'),
    ctx = c.getContext('2d'),
    surface = c.parentElement;
  const range = document.createElement('canvas'),
    g = range.getContext('2d', { alpha: false });
  let w = 0,
    h = 0,
    skyHeight = 0,
    canvasHeight = 0,
    dpr = 1,
    shore = 0,
    sceneDepth = 0,
    ready = false,
    visible = true,
    raf = 0,
    last = 0,
    clockT = 0,
    dirty = true;

  let position = 0.795,
    direction = -1,
    velocity = -0.087,
    helm = null,
    roll = -1,
    cruise = 0.22,
    wakePhase = 0;
  let flockStart = -2.8,
    flockLeft = false,
    ripples = [],
    lastPoint = -1e4;
  const sail = new Path2D('M-1.4 -27 Q-8 -13 -14 -6.8 L-1.4 -6.8 Z');
  const jib = new Path2D('M.8 -23 Q3 -15 10 -6.8 H.8Z');
  const hull = new Path2D('M-17 -5 Q-3 -3.4 14 -5 L10 -1 H-12 Z');
  const boatX = () => 0.278 + 0.444 * position;
  function steer(x) {
    const aim = Math.max(0.058, Math.min(0.942, (x - 0.278) / 0.444));
    if (Math.abs(aim - position) > 0.023) {
      direction = Math.sign(aim - position);
      helm = aim;
    }
    if (clockT - lastPoint > 155) {
      ripples.push({ x, time: clockT });
      lastPoint = clockT;
    }
  }
  function sailOn(dt) {
    const seconds = dt / 1000;
    if (position <= 0.045 || position >= 0.955) {
      direction = position < 0.5 ? 1 : -1;
      helm = null;
    }
    if (helm !== null && (helm - position) * direction <= 0.017) helm = null;
    const speed = (w / dpr < 650 ? 0.126 : 0.082) * (1 + 0.096 * Math.sin(clockT * 0.0018));
    const boost = helm === null ? 0 : Math.min(0.43, Math.abs(helm - position) * 1.38);
    velocity += (direction * (speed + boost) - velocity) * (1 - Math.exp(-seconds / 0.18));
    position += velocity * seconds;
    const pulse = 1 - Math.exp(-seconds / 0.19);
    cruise += (clamp01(Math.abs(velocity) / 0.445) - cruise) * pulse;
    roll += (direction - roll) * pulse;
    wakePhase = advanceWake(wakePhase, seconds, cruise);
  }

  const profile = document.querySelector('.profile');
  let meteors = [],
    profileVisible = true;
  function connectSky(point) {
    let contact = null;
    const allowed = (e) =>
      motionAllowed &&
      ready &&
      !paused &&
      !document.body.matches('.shelf-page,.reading,[data-flipping]') &&
      e.target.closest('.profile,.mast') &&
      !e.target.closest('button,a,input,textarea,select,[role=button],[contenteditable=true],dialog') &&
      !e.altKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey;
    document.addEventListener(
      'pointerdown',
      (e) => {
        contact = null;
        if (!e.isPrimary || e.button !== 0 || !allowed(e)) return;
        contact = { id: e.pointerId, x: e.clientX, y: e.clientY, top: scrollY, time: e.timeStamp };
      },
      { passive: true },
    );
    document.addEventListener(
      'pointermove',
      (e) => {
        if (
          contact &&
          contact.id === e.pointerId &&
          Math.hypot(contact.x - e.clientX, contact.y - e.clientY) > 8
        )
          contact = null;
      },
      { passive: true },
    );
    document.addEventListener('pointercancel', () => (contact = null), { passive: true });
    document.addEventListener(
      'pointerup',
      (e) => {
        const down = contact;
        contact = null;
        if (
          !down ||
          down.id !== e.pointerId ||
          Math.abs(scrollY - down.top) > 3 ||
          e.timeStamp - down.time > 600 ||
          Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 ||
          !allowed(e) ||
          !window.getSelection()?.isCollapsed
        )
          return;
        const p = point(e);
        if (p.y >= 0 || (e.clientY < document.querySelector('.mast').offsetHeight && scrollY > 70)) return;
        summon(p);
      },
      { passive: true },
    );
  }
  function launchMeteor(point, kind) {
    if (!motionAllowed || paused) return;
    const moon = kind === 'sun',
      startX = moon ? skyX() : point.x * w;
    const startY = moon ? skyY() - radius() * 1.12 : point.y;
    const tight = w / dpr < 650;
    const dir = moon ? 1 : startX < w * 0.5 ? 1 : -1;
    const span = Math.min(w * (tight ? 0.52 : 0.307), dpr * 484);
    const travel = Math.min(span * 0.54, Math.max(0, (shore - startY) * 0.67));
    const life = tight ? 1200 : 1360;
    const count = moon ? 5 : 2;
    const lanes = [];
    for (let i = 0; i < count; i++) {
      const sign = moon ? (i % 2 ? -1 : 1) : dir;
      const offset = moon ? (i - 2) * radius() * 0.22 : 0;
      const distance = Math.min(
        span * (moon ? 0.58 + 0.064 * i : i ? 0.71 : 1),
        Math.max(dpr * 40, (sign > 0 ? w - startX : startX) * 0.91),
      );
      const fall = moon ? Math.min(radius() * 0.55, travel * 0.36) : travel * (i ? 0.61 : 1);
      lanes.push({
        x: startX + offset,
        y: startY - (i ? dpr * (moon ? 4 + 4 * i : 9) : 0),
        dx: sign * distance,
        dy: fall,
        delay: i * (moon ? 132 : 174),
        speed: i && !moon ? 0.85 : 1,
        scale: i && !moon ? 0.62 : moon ? 0.9 : 1,
      });
    }
    meteors.push({ born: clockT, lanes, life, moon, duration: life + (count - 1) * (moon ? 132 : 174) + 80 });
    if (meteors.length > 5) meteors.shift();
    dirty = true;
    wake();
  }
  function drawMeteors(pen) {
    const hot = light ? '#083e7f' : '#f2fdff',
      cold = light ? '#1667a2' : '#80caff';
    pen.save();
    for (const burst of meteors) {
      const age = clockT - burst.born;
      for (const s of burst.lanes) {
        const f = (age - s.delay) / (burst.life * s.speed);
        if (f < 0 || f >= 1) continue;
        const progress = 1 - (1 - f) ** 1.38;
        const x = s.x + s.dx * progress,
          y = s.y + s.dy * progress;
        const path = Math.hypot(s.dx, s.dy);
        const tail = Math.min(path * progress, dpr * 186 * s.scale, path * 0.52) * (1 - 0.4 * f);
        const width = dpr * (light ? 1.85 : 1.62) * s.scale;
        const fade = (0.78 + 0.22 * Math.sin(Math.PI * f)) * (1 - curve((f - 0.52) / 0.48)) * s.scale;
        pen.save();
        pen.translate(x, y);
        pen.rotate(Math.atan2(s.dy, s.dx));
        if (tail > 0) {
          const streak = pen.createLinearGradient(0, 0, -tail, 0);
          streak.addColorStop(0, hot);
          streak.addColorStop(0.22, cold);
          streak.addColorStop(0.7, cold + '85');
          streak.addColorStop(1, cold + '00');
          pen.fillStyle = streak;
          for (const [thickness, weight] of [
            [3.35, 0.108],
            [1, 0.96],
          ]) {
            pen.globalAlpha = weight * fade;
            pen.beginPath();
            pen.moveTo(0, -width * thickness * 0.51);
            pen.lineTo(-tail, 0);
            pen.lineTo(0, width * thickness * 0.51);
            pen.closePath();
            pen.fill();
          }
          for (let i = 0; i < 15; i++) {
            const h = (i + 1) / 16;
            const sparkY = (speck(i * 17 + 45) - 0.5) * (2 + h * 12) * dpr;
            pen.fillStyle = i % 3 ? cold : hot;
            pen.globalAlpha = fade * (1 - h) * (0.43 + 0.35 * Math.sin(i * 24 + f * 16));
            pen.fillRect(-h * tail, sparkY, (0.8 + 1.9 * speck(i * 7.8)) * dpr, dpr * 0.89);
          }
        }
        pen.restore();
        const size = dpr * s.scale * (5.6 + 2.1 * Math.sin(Math.PI * f) + 3.8 * (1 - curve(f / 0.23)));
        const glow = pen.createRadialGradient(x, y, 0, x, y, size * 2.85);
        glow.addColorStop(0, cold);
        glow.addColorStop(0.38, cold + '70');
        glow.addColorStop(1, cold + '00');
        pen.fillStyle = glow;
        pen.globalAlpha = fade * (light ? 0.34 : 0.61);
        pen.fillRect(x - size * 3, y - size * 3, size * 6, size * 6);
        pen.globalAlpha = fade;
        pen.fillStyle = hot;
        pen.beginPath();
        pen.moveTo(x - size, y);
        pen.quadraticCurveTo(x, y, x, y - size * 1.27);
        pen.quadraticCurveTo(x, y, x + size, y);
        pen.quadraticCurveTo(x, y, x, y + size * 1.27);
        pen.quadraticCurveTo(x, y, x - size, y);
        pen.fill();
        if (!s.delay && age < 380 && !burst.moon) {
          const u = age / 380;
          pen.globalAlpha = (1 - u) ** 2 * 0.56;
          pen.strokeStyle = cold;
          pen.lineWidth = 0.8 * dpr;
          pen.beginPath();
          pen.arc(s.x, s.y, (3 + 16 * u) * dpr, 0, Math.PI * 2);
          pen.stroke();
        }
      }
    }
    pen.restore();
  }

  let signals = [],
    glisten = [],
    lastSkim = -1000,
    seenLight = -10000,
    hoverPoint = null;
  let sprayAt = -10000,
    illuminated = false;
  function landmark({ x, y }) {
    if (y < 0) return 'sky';
    const u = shoreUnit(),
      px = x * w;
    if (
      Math.abs(px - cabinX * w) < Math.max(32 * u, 23 * dpr) &&
      Math.abs(y - (shore - 24 * u)) < Math.max(30 * u, 23 * dpr)
    )
      return 'house';
    if (
      Math.abs(px - beaconX * w) < Math.max(20 * u, 22 * dpr) &&
      Math.abs(y - (shore - 34 * u)) < Math.max(36 * u, 23 * dpr)
    )
      return 'light';
    if (Math.hypot(px - skyX(), y - skyY()) < radius() * 1.06) return 'sun';
    return y < shore - 0.25 * sceneDepth ? 'sky' : 'lake';
  }
  function skim(point) {
    const kind = landmark(point);
    hoverPoint = { ...point, time: clockT, kind };
    control.style.cursor = kind === 'lake' ? 'crosshair' : 'pointer';
    if (clockT - lastSkim < 85 || kind !== 'lake' || point.y < shore) return;
    lastSkim = clockT;
    glisten.push({ ...point, time: clockT });
  }
  function summon(point) {
    const kind = landmark(point);
    if (kind === 'lake') {
      sprayAt = clockT;
      glisten.push({ ...point, y: Math.max(shore + 2 * dpr, point.y), time: clockT, large: true });
      return false;
    }
    if (kind === 'house') {
      illuminated = !illuminated;
      dirty = true;
    }
    if (kind === 'light') seenLight = clockT;
    if (kind === 'sky' || kind === 'sun') launchMeteor(point, kind);
    if (kind === 'sky') return true;
    signals.push({ kind, ...point, time: clockT });
    if (signals.length > 10) signals.shift();
    return true;
  }
  function drawSignals(t) {
    if (!motionAllowed) return;
    const u = shoreUnit(),
      depth = sceneDepth;
    const ink = light ? '#1c4b87' : '#c1e1ff',
      mist = light ? '#2b6498' : '#83bfff',
      lamp = light ? '#ad5b16' : '#ffd392';
    const halo = (x, y, size, color, opacity) => {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + '00');
      ctx.globalAlpha = opacity;
      ctx.fillStyle = gradient;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    };
    const star = (x, y, r, color, opacity) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r * 1.35);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r * 1.35);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.fill();
    };
    ctx.save();
    const tip = hoverPoint;
    if (tip && clockT - tip.time < 1150 && tip.kind !== 'lake' && tip.kind !== 'sky') {
      const fade = 1 - curve((clockT - tip.time - 600) / 550);
      const [x, y] =
        tip.kind === 'sun'
          ? [skyX() + 0.71 * radius(), skyY() - 0.7 * radius()]
          : tip.kind === 'light'
            ? [w * beaconX, shore - 47 * u]
            : [w * cabinX - 13 * u, shore - 29 * u];
      halo(x, y, 19 * dpr, tip.kind === 'house' ? lamp : mist, 0.37 * fade);
      star(x, y, (6 + Math.sin(t * 3.1)) * dpr, ink, fade);
    }
    if (illuminated) {
      const level = 0.93 + 0.07 * Math.sin(3 * t);
      const bx = w * cabinX,
        by = shore - 6.2 * u;
      halo(bx, by - 10 * u, 49 * u, lamp, 0.12 * level);
      for (const [off, top] of [
        [-13, -22.5],
        [-21, -10],
        [-14, -10],
        [-4.4, -9],
        [11, -10],
        [22, -10],
      ]) {
        const px = bx + off * u,
          py = by + top * u;
        halo(px, py, 7.8 * u, lamp, 0.52 * level);
        ctx.globalAlpha = level;
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            wash(
              ctx,
              px + (a < 0 ? -2.45 : 0.48) * u,
              py + (b < 0 ? -2.5 : 0.3) * u,
              1.93 * u,
              1.96 * u,
              lamp,
            );
      }
      for (let i = 0; i < 56; i++) {
        const v = speck(i + 333),
          a = i % 2 ? -14 : 12;
        ctx.globalAlpha = 0.58 * (1 - v) ** 1.5 * (0.64 + 0.35 * Math.sin(t * 2.7 + i));
        wash(
          ctx,
          bx + (a - 4 + Math.sin(t * 2 + i * 13) * (2 + 17 * v)) * u,
          shore + (3 + 38 * v) * u,
          u * (3 + speck(i) * 9),
          dpr,
          lamp,
        );
      }
    }
    const signal = (clockT - seenLight) / 4750;
    if (signal < 1) {
      const strength = curve(signal * 9) * curve((1 - signal) * 4);
      const bx = w * beaconX,
        by = shore - 47 * u;
      const phase = 0.5 + 0.5 * Math.cos(2 * Math.PI * signal);
      const x = bx - Math.min(w * 0.56, depth * 2.59);
      const y = by + (0.3 - phase * 0.66) * depth;
      const beam = ctx.createLinearGradient(bx, by, x, y);
      beam.addColorStop(0, ink);
      beam.addColorStop(0.42, mist + '83');
      beam.addColorStop(1, mist + '00');
      ctx.globalAlpha = 0.83 * strength;
      trace(
        ctx,
        [
          [bx, by - u],
          [x, y - depth * 0.11],
          [x, y + depth * 0.11],
          [bx, by + u],
        ],
        beam,
        1,
        true,
      );
      halo(bx, by, 23 * u, ink, 0.57 * strength);
      star(bx, by, 10 * u, ink, strength);
      for (let i = 0; i < 29; i++) {
        const v = speck(i + 596),
          offset = (v - 0.5) * 0.42 * depth;
        ctx.globalAlpha = strength * speck(i + 9) * 0.74;
        wash(
          ctx,
          bx + Math.sin(1.6 * t + 3 * i) * 14 * u,
          shore + depth * 0.15 + offset * 0.59,
          4 * dpr,
          dpr,
          mist,
        );
      }
    }
    signals = signals.filter((s) => clockT - s.time < 2900);
    for (const s of signals) {
      const p = (clockT - s.time) / 2900;
      if (s.kind === 'sun') {
        const f = curve(p);
        ctx.strokeStyle = mist;
        ctx.globalAlpha = 0.64 * (1 - f);
        ctx.lineWidth = dpr * 0.72;
        ctx.beginPath();
        ctx.arc(skyX(), skyY(), radius() * (1 + f * 0.66), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (s.kind === 'house') {
        for (let i = 0; i < 24; i++) {
          const f = clamp01(p * 1.25 - speck(i + 7) * 0.26);
          const x = w * cabinX + u * (13 + f * (Math.sin(i + f * 5) * 19 + 16));
          const y = shore - u * (49 + f * (32 + speck(i) * 47));
          star(x, y, u * (i % 4 ? 0.9 : 2.7), lamp, Math.sin(f * Math.PI));
        }
      }
    }
    glisten = glisten.filter((p) => clockT - p.time < 1580);
    for (const g of glisten) {
      const f = (clockT - g.time) / 1580;
      const size = (g.large ? depth * 0.47 : depth * 0.17) * (0.07 + 1 - (1 - f) ** 2);
      for (let j = 0; j < (g.large ? 3 : 1); j++) {
        ctx.beginPath();
        ctx.globalAlpha = (1 - f) ** 1.7 * (g.large ? 0.84 : 0.48);
        ctx.strokeStyle = ink;
        ctx.lineWidth = (g.large ? 0.95 : 0.7) * dpr;
        const r = size * (1 - 0.21 * j);
        ctx.ellipse(w * g.x, g.y, r, r * 0.148, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    const flow = (clockT - sprayAt) / 1750;
    if (flow < 1 || helm !== null) {
      const strength = helm === null ? clamp01(1 - flow) : 0.85;
      const x = boatX() * w,
        y = shore + launchDepth() * depth;
      for (let j = 0; j < 54; j++) {
        const f = (speck(j + 915) + t * 0.85) % 1;
        const dx = (j % 2 ? -1 : 1) * f * speck(j) * u * 13;
        const dy = (speck(j + 65) * 9 - 4.5) * u * f;
        ctx.globalAlpha = strength * (1 - f) * 0.9;
        wash(ctx, x - direction * f * u * 115 + dx, y + dy + 4 * u, 2 * u, dpr, ink);
      }
    }
    ctx.restore();
  }

  const sailPrint = new Map();
  const launchDepth = () => (w / dpr < 660 ? 0.195 : 0.168);
  function vessel(t, blue) {
    const scale = Math.min(1.32 * dpr, sceneDepth / 187, w / 230),
      x = w * boatX(),
      y = shore + sceneDepth * launchDepth() + scale * (0.76 * Math.sin(t * 2.65) + 0.48 * Math.cos(4.2 * t));
    const white = light ? '#111923' : '#eaf5ff';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const speed = 0.48 + 0.52 * cruise,
      len = (58 + 94 * cruise) * Math.abs(roll);
    ctx.fillStyle = blue;
    for (let i = 0; i < 38; i++) {
      const u = (i * 0.61803 + wakePhase) % 1;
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
    if (!sailPrint.has(white)) sailPrint.set(white, halftone(ctx, white, blue, 3.85));
    ctx.fillStyle = white;
    ctx.fill(hull);
    ctx.scale(0.69 + 0.31 * Math.abs(roll), 1);
    ctx.fillStyle = sailPrint.get(white);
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
      scale = Math.min(0.98 * dpr, Math.max(dpr * 0.74, shore / 186));
    const altitude =
      shore * (0.34 - 0.047 * Math.sin(progress * 5.3) + 0.02 * Math.sin(progress * 14)) -
      Math.exp(-(((leader - 0.5) * 5) ** 2)) * sceneDepth * 0.05;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const row = Math.floor((i + 1) * 0.5);
      const x = leader * w - row * step * 1.21 + step * (0.28 * Math.cos(i * 31 + t * 0.8) - 0.38 * (i % 2));
      const y = Math.max(
        scale * 9 - view.lift * dpr,
        altitude + (i % 2 ? -1 : 1) * row * step * 0.36 + step * 0.28 * Math.cos(t * 1.4 + i * 5.1),
      );
      if (x < -20 * scale || x > w + 20 * scale) continue;
      const u = flockLeft ? w - x : x;

      const size = Math.min(scale, shore / 164) * (0.86 - i * 0.066);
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

  let approach = 0;
  const skyX = () => w * 0.5;
  const skyY = () =>
    shore - sceneDepth * (document.body.classList.contains('shelf-page') ? 0.413 : 0.405 - descent * 0.118);
  const radius = () =>
    document.body.classList.contains('shelf-page')
      ? Math.min(w * 0.187, sceneDepth * 0.242)
      : moonSize(w, sceneDepth, dpr) * (1 - 0.145 * descent);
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
  function shoreUnit() {
    return Math.min(sceneDepth / 225, w / 439);
  }
  function drawPlates() {
    const size = shoreUnit();

    g.drawImage(prints.terrain, 0, 0, w, Math.floor(shore));
    const base = shore - size * 6.2;
    lakeHouse(g, w * cabinX, base, size, illuminated ? 1 : approach);
    lakeBeacon(g, w * beaconX, base, size);
  }
  function foreground(t, water) {
    const unit = shoreUnit(),
      ink = shoreInk(light);
    const x = w * cabinX,
      y = shore - unit * 6.2;
    ctx.save();
    const warmth = illuminated ? 1 : approach;
    if (warmth > 0.08) {
      for (let j = 0; j < 32; j++) {
        const u = (rng(j) + t * 0.096) % 1;
        ctx.globalAlpha = (1 - u) ** 1.6 * 0.59 * curve((warmth - 0.08) / 0.5);
        wash(
          ctx,
          x + unit * (13 + u * 19 + u * Math.sin(t * 1.08 - u * 6) * 8),
          y - unit * (43 + u * 24),
          unit * (0.37 + u * 2),
          dpr,
          ink[5],
        );
      }
    }
    for (const [location, level] of [
      [x - unit * 13, approach],
      [x + unit * 13, approach],
      [w * beaconX, 0.45 + 0.55 * night.cross],
    ]) {
      for (let j = 0; j < 32; j++) {
        const u = rng(57 * j);
        const spread = (1 + u * 8) * unit;
        const center = location + Math.sin(t * 1.77 + j * 9.54) * spread;
        const breadth = unit * (0.64 + 3 * rng(j + 4) + u * 2);
        ctx.globalAlpha = (1 - u) ** 1.4 * level * (0.42 + 0.37 * Math.sin(t * 1.7 + j));
        wash(
          ctx,
          center - breadth / 2,
          shore + unit * (1 + u * 34),
          breadth,
          dpr * 0.76,
          !light && location < w * 0.5 ? '#f8d7a5' : ink[5],
        );
      }
    }
    ctx.globalAlpha = 1;
    const blue = ink[4];
    ctx.fillStyle = blue;
    for (let i = 0; i < 106; i++) {
      const u = rng(i + 335),
        y = shore + u * water;
      const x = rng(i + 389) * w + Math.sin(t * 1.15 + i) * u * 12 * dpr;
      ctx.globalAlpha = (0.12 + 0.36 * rng(i + 9)) * (1 - u) ** 0.91 * (0.66 + 0.34 * Math.sin(t * 1.24 + i));
      ctx.fillRect(x, y, (1 + u * 12) * dpr, dpr * 0.86);
    }
    ctx.restore();
  }

  function sceneDimensions() {
    return { w, shore, dpr, depth: sceneDepth, day: light, skyHeight };
  }
  function skyFrame() {
    return {
      ...sceneDimensions(),
      density: window.devicePixelRatio || 1,
      t: windTime(clockT * 0.001) * 1000,
      moonY: skyY(),
      r: radius(),
      scroll: scrollY,
    };
  }
  let sky,
    skyChanged = false,
    pendingSky = false;
  function drawSky(shared) {
    if (!skyHeight) return;
    const image = worker && sky ? sky : renderSky(skyFrame());
    const height = Math.round(skyHeight * dpr);
    const cut = (image.height * height) / (height + shore);
    ctx.drawImage(image, 0, 0, image.width, cut, 0, -height, w, height);
    g.drawImage(image, 0, cut, image.width, image.height - cut, 0, 0, w, shore);
    if (shared && meteors.length) {
      drawMeteors(ctx);
      drawMeteors(g);
    }
  }
  function sketch() {
    const X = skyX(),
      r = radius();
    const Y = skyY();
    const paper = light ? '#fff' : '#000',
      blue = light ? '#173b7b' : '#91c7ff';
    g.fillStyle = paper;
    if (document.body.classList.contains('shelf-page')) g.fillRect(0, 0, w, shore);
    const sharedSky = !view.lift && !document.body.classList.contains('shelf-page');
    if (document.body.classList.contains('shelf-page')) constellations();
    else drawSky(sharedSky);
    g.save();
    g.translate(X, Y);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.clip();
    g.drawImage(prints.sun, -r, -r, 2 * r, 2 * r);
    g.fillStyle = paper;
    moonCuts(g, r, dpr, light);
    g.restore();
    g.save();
    g.translate(X, Y);
    g.globalAlpha = 0.69;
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
    tintSky(g, w, shore, sceneDepth, skyX(), skyY(), radius());
    if (!sharedSky && meteors.length) drawMeteors(g);
    valley(g, sceneDimensions(), X, r);
    drawPlates();
    dirty = false;
  }
  function draw() {
    if (!ready || !w || !shore) return;
    if (dirty || skyChanged) {
      skyChanged = false;
      const detail = prints.quick ? 'preview' : 'full';
      if (document.body.dataset.detail !== detail) document.body.dataset.detail = detail;
      meteors = meteors.filter((m) => clockT - m.born < m.duration);
      sketch();
    }
    const visibleDepth = view.visibleDepth || h / dpr;
    const bottom = bankWidth ? Math.min(h, Math.ceil((visibleDepth - view.lift) * dpr)) : h;
    if (bankWidth) {
      ctx.clearRect(0, bottom, w, canvasHeight - bottom);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, bottom);
      ctx.clip();
    }
    ctx.drawImage(range, 0, 0, w, shore, 0, 0, w, shore);
    const paper = light ? '#fff' : '#000',
      blue = light ? '#245295' : '#83bfff';
    ctx.fillStyle = paper;
    ctx.fillRect(0, shore, w, bottom - shore);
    const x = skyX(),
      water = h - shore;
    const t = clockT * 0.001;
    const swell = windTime(t);
    for (let j = 0; j < Math.min(bottom - shore, water * 0.85); j += dpr) {
      const f = j / water,
        k = j / dpr;
      const wave =
        Math.sin(k * 1.75 + swell * 2.5) + 0.7 * Math.sin(k * 0.72 - swell * 3.2) + Math.sin(k * 7.21 + swell * 1.1);
      const skip = Math.floor((1.13 * f + wave * 0.066 * f) * shore);
      const y = Math.max(0, Math.min(shore - dpr, shore - skip - dpr));
      ctx.globalAlpha = (0.64 + 0.17 * Math.sin(k * 6.52 + swell * 3.5)) * (1 - f) ** 1.6;
      ctx.drawImage(range, 0, y, w, dpr, Math.round(wave * (1 + f * 9) * dpr), shore + j, w, dpr);
      if (k % 3 !== 2) {
        const a = Math.sin(k * 44.176 + swell * 0.77),
          b = Math.cos(k * 12.644 + swell * 1.63);
        ctx.fillStyle = blue;
        ctx.globalAlpha = (0.16 + 0.13 * b) * (1 - f) ** 1.45;
        const extent = radius() * (0.156 + 1.02 * f);
        ctx.fillRect(x + extent * a * 0.78, shore + j, extent * (0.46 + 0.39 * b), dpr);
        ctx.fillRect(x - extent * 0.57 + extent * b * 0.48, shore + j, extent * (0.26 + 0.21 * a), dpr);
      }
    }
    ctx.globalAlpha = 1;
    glints(ctx, sceneDimensions(), swell, radius(), water);
    for (const ripple of ripples) {
      const f = clamp01((clockT - ripple.time) / 910);
      const size = shore * (0.035 + 0.25 * f);
      ctx.globalAlpha = (1 - f) ** 1.8 * 0.83;
      ctx.strokeStyle = blue;
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.ellipse(ripple.x * w, shore + sceneDepth * launchDepth(), size, size * 0.155, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ripples.length && clockT - ripples[0].time > 910) ripples.shift();
    ctx.globalAlpha = 1;
    lightTrail(ctx, w, shore, sceneDepth, t, dpr, skyX(), skyY(), radius());
    wakes(ctx, w, shore, sceneDepth, t, dpr);
    birds(t);
    vessel(swell, blue);
    foreground(t, water);
    drawSignals(t);
    if (bankWidth) {
      ctx.restore();
      banks.draw(ctx, range, {
        shore,
        dpr,
        depth: sceneDepth / dpr,
        clockT,
        light,
        lift: view.lift,
        visibleDepth,
      });
    }
    if (document.body.classList.contains('shelf-page')) studyView.render(t);
  }
  let lastSky = -1;
  function tick(now) {
    raf = 0;
    if (
      !ready ||
      (!visible && !profileVisible && motionAllowed) ||
      !w ||
      document.body.classList.contains('reading') ||
      document.hidden ||
      frame.hasAttribute('data-sleep')
    )
      return;
    const moving = motionAllowed && !paused;
    if (!motionAllowed) {
      ripples = [];
      push.rings = [];
      push.energy = 0;
      night.stars = night.sky = night.cross = 0;
      approach = 1;
      dirty = true;
    }
    const dt = Math.max(0, Math.min(now - last, 65));
    const interacting = meteors.length || helm !== null || signals.length || ripples.length || glisten.length;
    if (moving && !dirty && now - last < (interacting ? 15 : 31)) {
      wake();
      return;
    }
    last = now;
    if (moving) {
      clockT += dt;
      if (clockT - lastSky >= 62 && scrollY < skyHeight) {
        lastSky = clockT;
        if (worker && !pendingSky) {
          pendingSky = true;
          worker.postMessage({ id: printId, sky: skyFrame() });
        }
        if (!worker) dirty = true;
      }
      if (meteors.length) dirty = true;
      sailOn(dt);
    }
    if (moving) advanceWater(dt, clockT);
    if (toneDirty) {
      dirty = true;
      toneDirty = false;
    }
    draw();
    if (moving) wake();
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  const control = document.getElementById('helm'),
    rest = document.getElementById('rest');
  let prints, worker, layers, loading, upgrade, requested, printTimeout;
  const stored = new Map();
  let printId = 0;
  function applyPrints({ id, terrain, sun }) {
    if (id !== printId) {
      terrain.close?.();
      sun.close?.();
      return;
    }
    clearTimeout(printTimeout);
    const firstFrame = !prints;
    const frozen = ready && paused;
    const { key } = requested;
    stored.delete(key);
    stored.set(key, { terrain, sun });
    if (stored.size > 3) {
      const [old, image] = stored.entries().next().value;
      image.terrain.close?.();
      image.sun.close?.();
      stored.delete(old);
    }
    prints = { terrain, sun, quick: layers.quick };
    ready = true;
    dirty = true;
    if (frozen) return;
    draw();
    if (firstFrame) {
      document.body.dataset.shore = 'ready';
      window.firstTap?.((first) => {
        if (!motionAllowed || paused || document.body.matches('.reading,.shelf-page')) return;
        const p = point(first);
        if (!summon(p)) steer(p.x);
      });
    }
    syncControl();
    document.dispatchEvent(new Event('ink-ready'));
    wake();
  }
  async function loadLayers() {
    if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function') {
      try {
        worker = window.lakeWorker ?? new Worker(printWorkerUrl, { type: 'module' });
        delete window.lakeWorker;
        worker.onmessage = ({ data }) => {
          if (data.error) return fallback();
          if (!data.sky) return applyPrints(data);
          if (data.id !== printId) {
            data.sky.close();
            return;
          }
          pendingSky = false;
          sky?.close();
          sky = data.sky;
          if (!paused && motionAllowed) skyChanged = true;
        };
        worker.onerror = worker.onmessageerror = fallback;
      } catch {
        worker = null;
      }
    }
    await loadTerrain(prepareLayers, () => measureScene().compact);
  }
  async function prepareLayers(images) {
    if (worker) {
      try {
        const bitmaps = await Promise.all(images.map((image) => createImageBitmap(image)));
        worker.postMessage({ layers: bitmaps }, bitmaps);
      } catch {
        fallback();
      }
    }
    layers = images;
    size();
  }
  const banks = createWaterline();
  const wide = matchMedia('(min-width:1000px)');
  const column = document.querySelector('.activity .heat');
  let bankWidth = 0,
    view = { lift: 0, visibleDepth: 0 };
  function measureScene() {
    const density = Math.max(1.5, window.devicePixelRatio || 1);
    const renderDpr = Math.min(wide.matches ? 2 : density, 2, 3400 / c.clientWidth);
    const width = Math.round(c.clientWidth * renderDpr);
    const height = Math.round(surface.clientHeight * renderDpr);
    const depth = Math.min(height, Math.round(lockedDepth() * renderDpr));
    const compact = width > 0 && terrainPlateWidth(width, depth, 1) <= compactPlateLimit;
    return { renderDpr, width, height, depth, compact };
  }
  function size() {
    if (!c.clientWidth || !c.clientHeight) return;
    if (!layers) {
      loading ??= loadLayers().catch(() => {
        if (!layers) worker?.terminate();
      });
      return;
    }
    skyHeight = profile.offsetHeight;
    frame.style.setProperty('--sky', skyHeight + 'px');
    const { renderDpr, width, height, depth, compact } = measureScene();
    // Keep the current plates on screen until the larger pair is ready.
    if (layers.compact && !compact) upgrade ??= loadTerrainDetail(false).then(prepareLayers).catch(() => {});
    dpr = renderDpr;
    canvasHeight = Math.round((c.clientHeight - skyHeight) * dpr);
    h = height;
    bankWidth =
      wide.matches && !document.body.classList.contains('shelf-page')
        ? Math.max(0, Math.round((c.clientWidth - column.offsetWidth) / 2) - 7)
        : 0;
    const outputDensity = bankWidth ? Math.min(dpr, window.devicePixelRatio || 1) : dpr;
    const outputWidth = Math.round(c.clientWidth * outputDensity);
    const outputHeight = Math.round(c.clientHeight * outputDensity);
    banks.resize(bankWidth, frame.clientHeight - skyHeight, outputDensity);
    sceneDepth = depth;
    shore = Math.round(sceneDepth * 0.72) + dpr * lakeTrim(h / dpr, sceneDepth / dpr);
    const geometry = [width, canvasHeight, outputWidth, outputHeight, h, bankWidth, sceneDepth, light].join();
    if (geometry === requested?.geometry && layers === requested.layers) return;
    if (geometry !== requested?.geometry) {
      ready = false;
      sky?.close();
      sky = null;
    }
    const key = geometry + (layers.quick ? 'q' : layers.compact ? 'c' : 'd');
    requested = { geometry, layers, key };
    if (width !== w) {
      meteors = [];
      w = range.width = width;
    }
    if (outputWidth !== c.width) c.width = outputWidth;
    if (outputHeight !== c.height) c.height = outputHeight;
    const offset = Math.round(skyHeight * outputDensity);
    ctx.setTransform(outputWidth / w, 0, 0, (outputHeight - offset) / canvasHeight, 0, offset);
    const sampleHeight = Math.ceil(shore) + 2;
    if (range.height !== sampleHeight) range.height = sampleHeight;
    const job = { id: ++printId, width, shore, depth: sceneDepth, light };
    pendingSky = false;
    if (stored.has(key)) {
      applyPrints({ ...job, ...stored.get(key) });
      return;
    }
    if (layers.quick) {
      const factor = Math.min(1, 790 / width);
      job.quick = true;
      job.width = Math.round(width * factor);
      job.shore = Math.round(shore * factor);
      job.depth = Math.round(sceneDepth * factor);
    }
    if (worker) {
      if (skyHeight && !sky) job.sky = skyFrame();
      clearTimeout(printTimeout);
      printTimeout = setTimeout(fallback, 1200);
      worker.postMessage(job);
    } else applyPrints({ ...job, ...createPrints(job, layers) });
  }
  function fallback() {
    clearTimeout(printTimeout);
    worker?.terminate();
    worker = null;
    requested = null;
    size();
  }
  function syncControl() {
    control.hidden = !motionAllowed || !prints || paused;
    rest.hidden = !motionAllowed || !prints;
    rest.textContent = paused ? 'Play lake animation' : 'Pause lake animation';
  }
  function point(e) {
    const r = surface.getBoundingClientRect();
    return {
      x: clamp01((e.clientX - r.left) / r.width),
      y: ((e.clientY - r.top) * h) / r.height,
    };
  }
  function connectHelm() {
    let down = null;
    connectSky(point);
    control.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
      control.setPointerCapture(e.pointerId);
    };
    control.onpointermove = (e) => {
      const p = point(e);
      if (!down || down.id !== e.pointerId) {
        if (e.pointerType === 'mouse') skim(p);
        return;
      }
      if (
        !down.drag &&
        Math.abs(e.clientY - down.y) > 9 &&
        Math.abs(e.clientY - down.y) > Math.abs(e.clientX - down.x)
      ) {
        down = null;
        return;
      }
      if (Math.abs(e.clientX - down.x) > 6) down.drag = true;
      if (down.drag) steer(p.x);
    };
    control.onpointerup = (e) => {
      if (!down || down.id !== e.pointerId) return;
      const p = point(e);
      if (down.drag || !summon(p)) steer(p.x);
      down = null;
    };
    control.onlostpointercapture = control.onpointercancel = () => {
      down = null;
    };
    control.onkeydown = (e) => {
      const spots = { ArrowLeft: 0.29, ArrowRight: 0.71, Home: 0.29, End: 0.71 };
      if (!(e.key in spots)) return;
      e.preventDefault();
      e.stopPropagation();
      steer(spots[e.key]);
    };
    control.onclick = (e) => {
      if (!e.detail) steer(direction > 0 ? 0.3 : 0.7);
    };
  }

  function init(syncScroll) {
    const resize = new ResizeObserver(size);
    for (const el of [c, surface, column, profile]) resize.observe(el);
    window.addEventListener('resize', size);
    function disturb(e) {
      if (!bankWidth || !ready || paused || !motionAllowed || document.body.classList.contains('reading'))
        return;
      if (Math.min(e.clientX, c.clientWidth - e.clientX) > bankWidth * 0.88) return;
      const box = surface.getBoundingClientRect();
      banks.disturb(
        e.clientX - box.left,
        e.clientY - box.top - shore / dpr,
        box.width,
        clockT,
        e.type === 'pointerdown',
      );
    }
    document.addEventListener('pointermove', disturb, { passive: true });
    document.addEventListener('pointerdown', disturb, { passive: true });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    }).observe(frame);
    new IntersectionObserver(([entry]) => {
      profileVisible = entry.isIntersecting;
      if (profileVisible) wake();
    }).observe(profile);
    new MutationObserver(() => {
      light = document.documentElement.dataset.theme === 'light';
      studyView.rebuild();
      size();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    connectHelm();
    rest.onclick = () => {
      if (paused) {
        paused = false;
        wake();
      } else {
        syncScroll();
        if (meteors.length) {
          meteors = [];
          dirty = true;
        }
        paused = true;
        cancelAnimationFrame(raf);
        raf = 0;
        if (dirty || toneDirty) tick(performance.now());
      }
      syncControl();
    };
    summitMotion.addEventListener('change', (event) => {
      motionAllowed = event.matches;
      meteors = [];
      signals = [];
      ripples = [];
      syncControl();
      dirty = true;
      wake();
    });
    syncControl();
    document.addEventListener('visibilitychange', wake);
  }
  let paused = false;
  return {
    init,
    showLibrary(active, stage) {
      meteors = [];
      signals = [];
      dirty = true;
      if (active) view = { lift: 0, visibleDepth: 0 };
      studyView.show(active);
      if (active) document.querySelector('.reading-plate').prepend(stage);
      else document.querySelector('.activity').before(stage);
      size();
    },
    compose(close, scroll) {
      const shifted = scroll && (scroll.lift !== view.lift || scroll.depth !== view.visibleDepth);
      if (shifted) view = { lift: scroll.lift, visibleDepth: scroll.depth };
      if (scroll && !paused) moveWater(scroll);
      if (!shifted && (paused || (approach === close && !toneDirty))) return;
      approach = close;
      dirty = true;
      wake();
    },
  };
}
