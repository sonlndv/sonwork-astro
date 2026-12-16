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
  trace,
  wash,
} from './horizon-prints.js';
export function lakeTrim(full, compact) {
  return Math.round(Math.max(0, 0.582 * full - 0.72 * compact));
}
export function createLake(frame, summitMotion, lockedDepth) {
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
        c.shadowColor = ink[5];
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
  let toneDirty = true;
  const night = { sky: 0, stars: 0, cross: 0 };
  const push = { prev: 0, amount: 0, energy: 0, distance: 0, rings: [], last: -5000 };
  function moveWater({ y, top, work, locked, near, still }) {
    const delta = y - push.prev;
    push.prev = y;
    const room = Math.max(1, innerHeight - locked);
    const cross = curve((innerHeight - work) / room);
    const progress = curve(y / Math.max(120, y + top));
    const sky = still ? 0 : Math.round(120 * (0.33 * progress + 0.5 * near + 0.17 * cross)) / 120;
    if (sky !== night.sky) toneDirty = true;
    Object.assign(night, {
      sky,
      stars: still ? 0 : progress * 0.28 + near * 0.49 + cross * 0.23,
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
    if (push.distance >= 44 && time - push.last > 490 && push.energy > 0.07) {
      push.rings.push({
        time,
        from: [0.265, 0.735, 0.5][Math.floor(time / 490) % 3],
        strength: Math.min(1, 0.86 + push.energy),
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
    c.globalAlpha = night.sky * 0.95;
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
      bx = w * 0.735,
      by = shore - u * 47;
    c.globalAlpha = night.cross * 0.43;
    const beam = c.createLinearGradient(bx, by, bx - Math.min(w * 0.214, depth * 0.77), by);
    beam.addColorStop(0, color);
    beam.addColorStop(1, light ? '#406e9b00' : '#94caff00');
    const end = bx - Math.min(w * 0.214, depth * 0.77);
    const slope = by - (bx - end) * (0.08 + 0.036 * Math.sin(t * 0.7));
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
  function wakes(c, w, shore, depth, t, dpr, position) {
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
    const bow = w * (0.31 + 0.38 * position);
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
    ctx = c.getContext('2d', { alpha: false });
  const range = document.createElement('canvas'),
    g = range.getContext('2d', { alpha: false });
  let w = 0,
    h = 0,
    dpr = 1,
    shore = 0,
    ready = false,
    visible = true,
    raf = 0,
    last = 0,
    clockT = 0,
    dirty = true;

  let position = 0.855,
    direction = -1,
    helm = null,
    roll = -1,
    cruise = 0,
    flockStart = -2.8,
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
        (0.4 + 0.6 * clamp01((near - 0.1) / 0.09));
    }
    velocity += (desired - velocity) * (1 - Math.exp(-seconds / 0.207));
    position += velocity * seconds;
    if (Math.abs(velocity) > 0.005) direction = Math.sign(velocity);
    const pulse = 1 - Math.exp(-seconds / 0.18);
    cruise += (clamp01(Math.abs(velocity) / 0.36) - cruise) * pulse;
    roll += (direction - roll) * pulse;
  }
  const sailPrint = new Map();
  function vessel(t, blue) {
    const scale = Math.min(1.18 * dpr, stillFrame() / 225, w / 255),
      x = w * (0.31 + 0.38 * position),
      y = shore + stillFrame() * 0.152 + scale * (0.76 * Math.sin(t * 2.65) + 0.48 * Math.cos(4.2 * t));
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
    const altitude = shore * (0.4 - 0.052 * Math.sin(progress * 5.3) + 0.02 * Math.sin(progress * 14));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const row = Math.floor((i + 1) * 0.5);
      const x = leader * w - row * step * 1.21 + step * (0.28 * Math.cos(i * 31 + t * 0.8) - 0.38 * (i % 2));
      const y = Math.max(
        scale * 9,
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

  let approach = 0,
    viewportDepth = 0;
  const skyX = () => w * 0.5;
  const skyY = () => shore - stillFrame() * 0.413;
  const radius = () => Math.min(w * 0.187, stillFrame() * 0.242);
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
  function stillFrame() {
    return Math.min(c.height, Math.round(lockedDepth() * dpr));
  }
  function shoreUnit() {
    return Math.min(stillFrame() / 225, w / 439);
  }
  function drawPlates() {
    const size = shoreUnit();

    g.drawImage(prints.terrain, 0, 0);
    const base = shore - size * 6.2;
    lakeHouse(g, w * 0.265, base, size, approach);
    lakeBeacon(g, w * 0.735, base, size);
  }
  function foreground(t, water) {
    const unit = shoreUnit(),
      ink = shoreInk(light);
    const x = w * 0.265,
      y = shore - unit * 6.2;
    ctx.save();
    if (approach > 0.08) {
      for (let j = 0; j < 32; j++) {
        const u = (rng(j) + t * 0.096) % 1;
        ctx.globalAlpha = (1 - u) ** 1.6 * 0.59 * curve((approach - 0.08) / 0.5);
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
      [w * 0.735, 1],
    ]) {
      for (let j = 0; j < 32; j++) {
        const u = rng(57 * j);
        const spread = (1 + u * 8) * unit;
        const center = location + Math.sin(t * 1.77 + j * 9.54) * spread;
        const breadth = unit * (0.64 + 3 * rng(j + 4) + u * 2);
        ctx.globalAlpha = (1 - u) ** 1.4 * level * (0.42 + 0.37 * Math.sin(t * 1.7 + j));
        wash(ctx, center - breadth / 2, shore + unit * (1 + u * 34), breadth, dpr * 0.76, ink[5]);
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

  function sketch() {
    const X = skyX(),
      r = radius();
    const Y = skyY();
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
    g.drawImage(prints.sun, -r, -r, 2 * r, 2 * r);
    g.fillStyle = paper;
    for (let i = 0; i < 13; i++) {
      const y = r * (-0.105 + i * 0.083),
        height = Math.max(0.48 * dpr, r * (0.008 + 0.0034 * i + 0.003 * Math.sin(i * 11)));
      g.fillRect(-r, y, 2 * r, height);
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
    tintSky(g, w, shore, stillFrame(), skyX(), skyY(), radius());
    drawPlates();
    dirty = false;
  }
  function draw() {
    if (!ready || !w || !shore) return;
    if (dirty) sketch();
    ctx.drawImage(range, 0, 0, w, shore, 0, 0, w, shore);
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
        ctx.globalAlpha = (0.43 + 0.23 * b) * (1 - f) ** 1.45;
        const extent = stillFrame() * (0.042 + 0.27 * f);
        ctx.fillRect(x + extent * a * 0.78, shore + j, extent * (0.46 + 0.39 * b), dpr);
        ctx.fillRect(x - extent * 0.57 + extent * b * 0.48, shore + j, extent * (0.26 + 0.21 * a), dpr);
      }
    }
    ctx.globalAlpha = 1;
    for (const ripple of ripples) {
      const f = clamp01((clockT - ripple.time) / 910);
      const size = shore * (0.035 + 0.25 * f);
      ctx.globalAlpha = (1 - f) ** 1.8 * 0.83;
      ctx.strokeStyle = blue;
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.ellipse(ripple.x * w, shore + stillFrame() * 0.152, size, size * 0.155, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ripples.length && clockT - ripples[0].time > 910) ripples.shift();
    ctx.globalAlpha = 1;
    lightTrail(ctx, w, shore, stillFrame(), t, dpr, skyX(), skyY(), radius());
    wakes(ctx, w, shore, stillFrame(), t, dpr, position);
    birds(t);
    vessel(t, blue);
    foreground(t, water);
    if (document.body.classList.contains('shelf-page')) studyView.render(t);
  }
  function tick(now) {
    raf = 0;
    if (
      !ready ||
      (!visible && summitMotion.matches) ||
      !w ||
      document.body.classList.contains('reading') ||
      document.hidden ||
      frame.hasAttribute('data-sleep')
    )
      return;
    const moving = summitMotion.matches && !paused;
    if (!summitMotion.matches) {
      ripples = [];
      push.rings = [];
      push.energy = 0;
      night.stars = night.sky = night.cross = 0;
      approach = 1;
      dirty = true;
    }
    const dt = Math.max(0, Math.min(now - last, 65));
    if (moving && now - last < 15 && !dirty) {
      wake();
      return;
    }
    last = now;
    if (moving) {
      clockT += dt;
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
  function setDepth() {
    if (!c.height) return;
    h = Math.min(c.height, Math.round((viewportDepth || c.clientHeight) * dpr));
    shore = Math.round(stillFrame() * 0.72) + dpr * lakeTrim(c.height / dpr, stillFrame() / dpr);
  }
  const control = frame.querySelector('#rest');
  let prints, worker, layers, requested;
  function applyPrints({ id, terrain, sun }) {
    if (id !== requested) {
      terrain.close?.();
      sun.close?.();
      return;
    }
    prints?.terrain.close?.();
    prints?.sun.close?.();
    prints = { terrain, sun };
    ready = true;
    dirty = true;
    syncControl();
    draw();
    wake();
  }
  async function renderLocally(job) {
    layers ??= Promise.all(
      ['/horizon/summits.png', '/horizon/woodland.png'].map(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }),
    );
    const plates = await layers;
    if (job.id === requested) applyPrints({ ...job, ...createPrints(job, plates) });
  }
  function size() {
    if (!c.clientWidth || !c.clientHeight) return;
    dpr = Math.min(2, 4096 / c.clientWidth);
    const width = Math.round(c.clientWidth * dpr),
      height = Math.round(c.clientHeight * dpr);
    const id = [width, height, lockedDepth(), light].join();
    if (id === requested) return;
    requested = id;
    ready = false;
    if (width !== w || height !== c.height) {
      w = c.width = range.width = width;
      c.height = range.height = height;
    }
    setDepth();
    const job = { id, width, shore, depth: stillFrame(), light };
    if (worker) worker.postMessage(job);
    else renderLocally(job);
  }
  function fallback() {
    worker?.terminate();
    worker = null;
    requested = null;
    size();
  }
  function syncControl() {
    control.hidden = !summitMotion.matches || !prints;
    control.setAttribute('aria-label', paused ? 'Play lake animation' : 'Pause lake animation');
    control.title = paused ? 'Play lake animation' : 'Pause lake animation · Drag to steer';
  }
  function init() {
    if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function') {
      try {
        worker = new Worker(new URL('./horizon-prints.worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => (data.error ? fallback() : applyPrints(data));
        worker.onerror = fallback;
      } catch {
        fallback();
      }
    }
    new ResizeObserver(size).observe(c);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    }).observe(frame);
    new MutationObserver(() => {
      light = document.documentElement.dataset.theme === 'light';
      studyView.rebuild();
      size();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let dragging = false,
      startX;
    control.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      dragging = false;
      startX = e.clientX;
      control.setPointerCapture(e.pointerId);
    });
    control.addEventListener('pointermove', (e) => {
      if (paused || !control.hasPointerCapture(e.pointerId) || Math.abs(e.clientX - startX) < 9) return;
      dragging = true;
      const box = c.getBoundingClientRect(),
        x = clamp01((e.clientX - box.left) / box.width);
      steer(clamp01((x - 0.31) / 0.38));
      if (clockT - lastPoint > 240) {
        ripples.push({ x, time: clockT });
        lastPoint = clockT;
      }
    });
    control.onclick = (e) => {
      if (e.detail && dragging) return;
      paused = !paused;
      syncControl();
      if (!paused) wake();
    };
    summitMotion.addEventListener('change', () => {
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
      studyView.show(active);
      if (active) document.querySelector('.reading-plate').prepend(stage);
      else document.querySelector('.activity').before(stage);
      size();
    },
    compose(close, depth, scroll) {
      if (scroll && !paused) moveWater(scroll);
      if (approach === close && depth === viewportDepth && !toneDirty) return;
      approach = close;
      viewportDepth = depth;
      setDepth();
      dirty = true;
      wake();
    },
  };
}
