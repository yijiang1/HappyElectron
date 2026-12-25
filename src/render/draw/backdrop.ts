import { WORLD_WIDTH as W, WORLD_HEIGHT as H } from '../../engine/constants';
import { Ctx, disc, glow, oval, poly, rand } from './kit';

function sky(ctx: Ctx, colors: string[]): void {
  const g = ctx.createLinearGradient(0, 0, 0, 500);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

const hillY = (x: number, base: number, amp: number, seed: number) =>
  base - amp * (0.55 * Math.sin(x / 165 + seed) + 0.3 * Math.sin(x / 74 + seed * 2.3) + 0.15 * Math.sin(x / 31 + seed));

function hills(ctx: Ctx, base: number, amp: number, seed: number, color: string): void {
  const points = [[0, H]];
  for (let x = 0; x <= W; x += 8) points.push([x, hillY(x, base, amp, seed)]);
  poly(ctx, [...points, [W, H]], color);
}

/** Angular ridge; an optional cap colour adds snow. */
function peaks(ctx: Ctx, base: number, height: number, seed: number, color: string, cap?: string): void {
  for (let i = -1, x = -60; x < W + 60; i++) {
    const w = 150 + rand(seed + i) * 130;
    const h = height * (0.55 + rand(seed * 3 + i) * 0.45);
    const mid = x + w * (0.4 + rand(seed + i * 7) * 0.2);
    poly(ctx, [[x - 30, base], [mid, base - h], [x + w + 30, base]], color);
    if (cap) {
      const at = (t: number, side: number) => mid + side * t * (side < 0 ? mid - x + 30 : x + w + 30 - mid);
      poly(ctx, [[mid, base - h], [at(0.26, 1), base - h * 0.74], [at(0.13, 1), base - h * 0.79],
        [at(0.02, 1), base - h * 0.7], [at(0.12, -1), base - h * 0.8], [at(0.24, -1), base - h * 0.76]], cap);
    }
    x += w * 0.72;
  }
}

function tree(ctx: Ctx, x: number, y: number, s: number, leaf: string, trunk: string): void {
  ctx.fillStyle = trunk;
  ctx.fillRect(x - 2 * s, y - 16 * s, 4 * s, 18 * s);
  disc(ctx, x, y - 26 * s, 13 * s, leaf);
  disc(ctx, x - 8 * s, y - 19 * s, 9 * s, leaf);
  disc(ctx, x + 8 * s, y - 19 * s, 9 * s, leaf);
  disc(ctx, x - 4 * s, y - 30 * s, 5 * s, 'rgba(255,255,255,.18)');
}

export function cloud(ctx: Ctx, x: number, y: number, s: number, light: string, shade: string): void {
  const puffs = [[-30, 2, 15], [-12, -8, 20], [12, -11, 22], [32, 0, 16], [2, 4, 20]];
  for (const [dx, dy, r] of puffs) disc(ctx, x + dx * s, y + (dy + 4) * s, r * s, shade);
  for (const [dx, dy, r] of puffs) disc(ctx, x + dx * s, y + dy * s, (r - 1.5) * s, light);
}

function stars(ctx: Ctx, count: number, seed: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.4 + 0.6 * rand(seed + i * 3));
    disc(ctx, rand(seed + i) * W, rand(seed + i * 5) * 330, 0.6 + rand(i) * 1.1, '#ffffff');
  }
  ctx.globalAlpha = 1;
}

/** Faceted shard growing from (x, y), leaning by `lean`. */
export function crystal(ctx: Ctx, x: number, y: number, h: number, lean: number, light: string, dark: string): void {
  const w = h * 0.24;
  const tip = [x + lean * h, y - h];
  poly(ctx, [[x - w, y], [x - w * 0.8 + lean * h * 0.6, y - h * 0.68], tip, [x + w * 0.1 + lean * h * 0.5, y - h * 0.55], [x, y]], light);
  poly(ctx, [[x, y], [x + w * 0.1 + lean * h * 0.5, y - h * 0.55], tip, [x + w + lean * h * 0.6, y - h * 0.62], [x + w, y]], dark);
}

function meadow(ctx: Ctx): void {
  sky(ctx, ['#48b9f2', '#a5e2fb', '#fff4d8']);
  glow(ctx, 806, 104, 260, '255,246,190', 0.95);
  disc(ctx, 806, 104, 38, '#fff6c4');
  peaks(ctx, 440, 190, 4, '#b5dcf2', '#f2fbff');
  hills(ctx, 424, 34, 1, '#c3e8a4');
  for (let i = 0; i < 13; i++) {
    const x = 20 + i * 76 + rand(i) * 40;
    tree(ctx, x, hillY(x, 424, 34, 1) + 3, 0.55 + rand(i + 9) * 0.35, i % 3 ? '#93cf7c' : '#a9d98a', '#a98a5e');
  }
  hills(ctx, 456, 24, 4.2, '#9bd97f');
  // Windmill: the blades are ambient, so only the tower is painted here.
  const base = hillY(150, 456, 24, 4.2) + 4;
  poly(ctx, [[134, base], [141, base - 62], [159, base - 62], [166, base]], '#fff5e4');
  poly(ctx, [[137, base - 62], [150, base - 78], [163, base - 62]], '#e2745a');
  ctx.fillStyle = '#b98962';
  ctx.fillRect(145, base - 16, 10, 16);
  hills(ctx, 482, 12, 7.5, '#7fcb68');
  for (let i = 0; i < 34; i++) {
    const x = rand(i * 3.3) * W;
    disc(ctx, x, hillY(x, 482, 12, 7.5) + 3 + rand(i) * 5, 1.9, ['#fff', '#ffd6e8', '#fff1a8', '#d9c8ff'][i % 4]);
  }
}

function house(ctx: Ctx, x: number, y: number, w: number, h: number, wall: string, roof: string, seed: number): void {
  poly(ctx, [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], wall);
  ctx.fillStyle = '#8c4b52';
  ctx.fillRect(x + w * 0.7, y - h - w * 0.42, w * 0.13, w * 0.36);
  poly(ctx, [[x - 6, y - h + 2], [x + w / 2, y - h - w * 0.5], [x + w + 6, y - h + 2]], roof);
  ctx.fillStyle = '#9b5a4f';
  ctx.fillRect(x + w * 0.4, y - h * 0.5, w * 0.2, h * 0.5);
  for (const dx of [0.14, 0.7]) {
    ctx.fillStyle = rand(seed + dx) > 0.2 ? '#ffe38f' : '#d8a58e';
    ctx.beginPath();
    ctx.roundRect(x + w * dx, y - h * 0.72, w * 0.17, h * 0.3, 2);
    ctx.fill();
  }
}

function village(ctx: Ctx): void {
  sky(ctx, ['#6f7fe6', '#c79be6', '#ffb7a8', '#ffe1ab']);
  glow(ctx, 706, 392, 330, '255,240,190', 0.95);
  disc(ctx, 706, 392, 54, '#fff4cc');
  peaks(ctx, 446, 130, 9, '#dba3c4');
  hills(ctx, 426, 30, 2.6, '#d493a8');
  hills(ctx, 446, 20, 5.1, '#bd7b98');
  const walls = ['#ffe9cf', '#f9d9c2', '#fff0dc'];
  const roofs = ['#d9634f', '#c4565f', '#e07b52', '#b1556f'];
  for (const [i, x] of [38, 104, 164, 246, 322, 590, 662, 742, 808, 874].entries()) {
    const w = 42 + rand(i + 2) * 16;
    house(ctx, x, hillY(x + w / 2, 446, 20, 5.1) + 12, w, 26 + rand(i * 2) * 12, walls[i % 3], roofs[i % 4], i);
  }
  hills(ctx, 484, 12, 8.4, '#9a6189');
  ctx.strokeStyle = '#7d4c76';
  ctx.lineWidth = 3;
  for (let x = 8; x < W; x += 22) {
    const y = hillY(x, 484, 12, 8.4);
    ctx.beginPath();
    ctx.moveTo(x, y + 6); ctx.lineTo(x, y - 9);
    ctx.moveTo(x, y - 5); ctx.lineTo(x + 22, hillY(x + 22, 484, 12, 8.4) - 5);
    ctx.stroke();
  }
}

function mangrove(ctx: Ctx, x: number, y: number, s: number, flip: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.bezierCurveTo(-8, -40, -22, -120, -6, -190);
  ctx.bezierCurveTo(-30, -220, -70, -214, -92, -236);
  ctx.bezierCurveTo(-60, -232, -28, -236, 2, -214);
  ctx.bezierCurveTo(24, -240, 70, -246, 112, -232);
  ctx.bezierCurveTo(72, -226, 36, -214, 20, -186);
  ctx.bezierCurveTo(14, -120, 22, -44, 44, 0);
  ctx.closePath();
  ctx.fill();
  for (const [bx, by, r] of [[-86, -240, 34], [-44, -256, 42], [6, -262, 46], [58, -258, 42], [104, -240, 34]]) disc(ctx, bx, by, r, color);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  for (const [vx, len] of [[-96, 60], [-70, 84], [-40, 52], [40, 66], [74, 92], [108, 58]]) {
    ctx.beginPath();
    ctx.moveTo(vx, -226);
    ctx.quadraticCurveTo(vx + 6, -226 + len / 2, vx - 3, -226 + len);
    ctx.stroke();
  }
  ctx.restore();
}

function swamp(ctx: Ctx): void {
  sky(ctx, ['#6fae9f', '#b7d7b1', '#f1eabf']);
  glow(ctx, 480, 330, 380, '255,252,220', 0.7);
  disc(ctx, 660, 118, 30, 'rgba(255,253,230,.75)');
  for (let i = 0; i < 26; i++) {
    const x = i * 39 + rand(i) * 20;
    const h = 60 + rand(i * 4) * 74;
    ctx.fillStyle = '#a9ccab';
    ctx.fillRect(x, 436 - h, 5, h);
    oval(ctx, x + 2, 436 - h, 21, 27 + rand(i) * 14, '#a9ccab');
  }
  mangrove(ctx, 206, 448, 0.62, 1, '#86b297');
  mangrove(ctx, 772, 450, 0.72, -1, '#86b297');
  const water = ctx.createLinearGradient(0, 432, 0, 492);
  water.addColorStop(0, '#a8c08a');
  water.addColorStop(1, '#6d8a5b');
  ctx.fillStyle = water;
  ctx.fillRect(0, 436, W, 56);
  for (let i = 0; i < 16; i++) oval(ctx, rand(i * 2.1) * W, 446 + rand(i) * 34, 26 + rand(i * 5) * 40, 1.4, 'rgba(255,255,230,.35)');
  for (let i = 0; i < 9; i++) {
    const x = 30 + rand(i * 6.1) * 900;
    const y = 456 + rand(i * 3) * 22;
    oval(ctx, x, y, 15, 5, '#5f9455');
    oval(ctx, x + 3, y - 1, 9, 2.4, '#7db56c');
    if (i % 3 === 0) disc(ctx, x + 5, y - 4, 4, '#ffd0e4');
  }
  mangrove(ctx, 24, 492, 1.12, 1, '#4c7a68');
  mangrove(ctx, 944, 492, 1.2, -1, '#4c7a68');
  for (let i = 0; i < 22; i++) {
    const x = (i < 11 ? 0 : 760) + rand(i * 7) * 200;
    const h = 24 + rand(i) * 30;
    ctx.strokeStyle = '#547f4c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 490);
    ctx.quadraticCurveTo(x + 2, 490 - h / 2, x + (rand(i * 2) - 0.5) * 12, 490 - h);
    ctx.stroke();
    if (i % 2) oval(ctx, x + (rand(i * 2) - 0.5) * 12, 490 - h, 2.8, 7.5, '#7c5636');
  }
}

function skyline(ctx: Ctx, base: number, seed: number, color: string, lit: string | null, tall: number): void {
  for (let x = -10, i = 0; x < W; i++) {
    const w = 38 + rand(seed + i) * 42;
    const h = tall * (0.4 + rand(seed * 2 + i) * 0.6);
    ctx.fillStyle = color;
    ctx.fillRect(x, base - h, w, H);
    if (rand(seed + i * 9) > 0.6) ctx.fillRect(x + w / 2 - 1.5, base - h - 20, 3, 20);
    else if (rand(seed + i * 9) > 0.35) poly(ctx, [[x, base - h], [x + w / 2, base - h - 15], [x + w, base - h]], color);
    if (lit) {
      for (let wx = x + 8; wx < x + w - 9; wx += 12) {
        for (let wy = base - h + 11; wy < base - 4; wy += 15) {
          const glowing = rand(wx * 0.7 + wy * 1.3) > 0.52;
          ctx.fillStyle = glowing ? lit : 'rgba(255,255,255,.05)';
          ctx.fillRect(wx, wy, 5.5, 7.5);
        }
      }
    }
    x += w + 3;
  }
}

function neighborhood(ctx: Ctx): void {
  sky(ctx, ['#2c2a6b', '#6a3f98', '#e8709a', '#ffc08a']);
  stars(ctx, 70, 5, 0.85);
  glow(ctx, 150, 104, 120, '255,240,210', 0.45);
  disc(ctx, 150, 104, 25, '#fff3d4');
  disc(ctx, 161, 97, 22, '#5b3b90');
  for (const [x, y, s] of [[300, 300, 1.5], [650, 262, 1.9], [880, 316, 1.3]]) {
    ctx.globalAlpha = 0.35;
    cloud(ctx, x, y, s, '#f58fae', '#a855a0');
    ctx.globalAlpha = 1;
  }
  skyline(ctx, 486, 3, '#9a5aa3', null, 170);
  skyline(ctx, 486, 17, '#6a3f8b', '#ffd98a', 118);
  skyline(ctx, 490, 31, '#432c70', '#ffcf73', 62);
}

function canyon(ctx: Ctx): void {
  sky(ctx, ['#0c1440', '#223078', '#5a49a8', '#a970c4']);
  stars(ctx, 170, 2, 1);
  glow(ctx, 480, 470, 420, '255,150,220', 0.3);
  peaks(ctx, 486, 190, 21, '#453b8c');
  // Stepped cliffs frame the arena without crossing the flight area.
  const cliff = (side: number, color: string, reach: number, seed: number) => {
    const points = [[side < 0 ? 0 : W, H]];
    let x = reach;
    for (let y = H; y > 120; y -= 38) {
      points.push([side < 0 ? x : W - x, y], [side < 0 ? x - 4 : W - x + 4, y - 30]);
      x *= 0.78 + rand(seed + y) * 0.16;
    }
    points.push([side < 0 ? 0 : W, 120]);
    poly(ctx, points, color);
  };
  cliff(-1, '#372f78', 250, 3); cliff(1, '#372f78', 270, 8);
  cliff(-1, '#282260', 150, 5); cliff(1, '#282260', 170, 1);
  const shards = [[60, 486, 74, -0.1], [92, 488, 50, 0.22], [34, 488, 44, -0.3], [884, 486, 84, 0.08],
    [918, 488, 54, 0.3], [852, 488, 46, -0.26], [214, 486, 30, 0.1], [742, 486, 34, -0.1]];
  for (const [i, [x, y, h, lean]] of shards.entries()) {
    const pink = i % 2;
    glow(ctx, x + lean * h * 0.5, y - h * 0.5, h * 1.1, pink ? '255,120,220' : '90,230,255', 0.4);
    crystal(ctx, x, y, h, lean, pink ? '#ffb0ec' : '#a8f6ff', pink ? '#c04fc6' : '#3f9fe0');
  }
}

const WORLDS = [meadow, village, swamp, neighborhood, canyon];

export function drawBackdrop(ctx: Ctx, world: number): void {
  WORLDS[world - 1](ctx);
  // A soft vignette keeps attention on the flight path.
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.55, W / 2, H * 0.5, W * 0.68);
  v.addColorStop(0, 'rgba(20,16,50,0)');
  v.addColorStop(1, 'rgba(20,16,50,.24)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

/** Everything in the scenery that moves. */
export function drawAmbient(ctx: Ctx, world: number, t: number): void {
  // Wraps well outside the frame, in either direction, so nothing pops in or out.
  const lap = W + 480;
  const drift = (x: number, speed: number) => (((x + t * speed) % lap) + lap) % lap - 240;
  if (world === 1 || world === 2) {
    const [light, shade] = world === 1 ? ['#ffffff', '#d7ecf9'] : ['#ffe9df', '#eeb3c4'];
    ctx.globalAlpha = world === 1 ? 0.92 : 0.7;
    cloud(ctx, drift(140, 7), 118, 1.15, light, shade);
    cloud(ctx, drift(520, 4.5), 84, 0.75, light, shade);
    cloud(ctx, drift(760, 5.5), 210, 0.95, light, shade);
    cloud(ctx, drift(980, 3.5), 292, 0.6, light, shade);
    ctx.globalAlpha = 1;
  }
  if (world === 1) {
    ctx.save();
    ctx.translate(150, hillY(150, 456, 24, 4.2) - 58);
    ctx.rotate(t * 0.5);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fffdf6';
      ctx.fillRect(-1.5, 0, 3, 40);
      ctx.fillStyle = 'rgba(226,116,90,.85)';
      ctx.fillRect(1.5, 10, 9, 29);
    }
    disc(ctx, 0, 0, 4, '#8a5a3c');
    ctx.restore();
    ctx.strokeStyle = 'rgba(43,33,64,.45)';
    ctx.lineWidth = 2;
    for (const [i, [x, y]] of [[60, 168], [92, 154], [110, 180]].entries()) {
      const flap = Math.sin(t * 7 + i * 2) * 4;
      const bx = drift(x, 16);
      ctx.beginPath();
      ctx.moveTo(bx - 9, y - flap);
      ctx.quadraticCurveTo(bx - 4, y - 5, bx, y);
      ctx.quadraticCurveTo(bx + 4, y - 5, bx + 9, y - flap);
      ctx.stroke();
    }
  } else if (world === 2) {
    for (const [i, x] of [72, 204, 636, 780].entries()) {
      for (let k = 0; k < 4; k++) {
        const p = (t * 0.16 + k / 4 + i * 0.13) % 1;
        ctx.globalAlpha = 0.34 * Math.sin(p * Math.PI);
        disc(ctx, x + Math.sin(p * 5 + i) * 8 + p * 16, 402 - p * 74, 4 + p * 10, '#fff2ea');
      }
    }
    ctx.globalAlpha = 1;
  } else if (world === 3) {
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.16;
      oval(ctx, drift(i * 250, i % 2 ? 9 : -6), 372 + i * 24, 210, 17, '#ffffff');
    }
    for (let i = 0; i < 16; i++) {
      const x = rand(i * 2.7) * W + Math.sin(t * 0.5 + i) * 24;
      const y = 250 + rand(i * 4.1) * 210 + Math.cos(t * 0.7 + i * 2) * 14;
      const pulse = Math.max(0, Math.sin(t * 1.6 + i * 2.4));
      ctx.globalAlpha = pulse;
      glow(ctx, x, y, 11, '236,255,140', 0.9);
      disc(ctx, x, y, 1.7, '#fbffd0');
    }
    ctx.globalAlpha = 1;
  } else if (world === 4) {
    const x = drift(1050, -9); // A blimp out for an evening cruise
    ctx.globalAlpha = 0.9;
    poly(ctx, [[x + 34, 226], [x + 58, 212], [x + 58, 240]], '#6a479f');
    oval(ctx, x, 226, 46, 17, '#7d58b5');
    oval(ctx, x - 6, 221, 34, 8, '#9a78cf');
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - 12, 243, 24, 6);
    ctx.globalAlpha = 1;
    twinkle(ctx, t, 16, 5);
    for (const [i, bx] of [250, 604, 838].entries()) {
      ctx.globalAlpha = Math.max(0, Math.sin(t * 2.4 + i * 2));
      glow(ctx, bx, 330 - i * 14, 10, '255,90,90', 0.9);
    }
    ctx.globalAlpha = 1;
  } else {
    // Aurora: overlapping vertical curtains that sway.
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, rgb] of ['70,255,200', '120,170,255', '240,110,230'].entries()) {
      for (let x = -20; x < W; x += 24) {
        const sway = Math.sin(x / 130 + t * 0.35 + k * 1.9) + 0.6 * Math.sin(x / 57 - t * 0.22 + k);
        const top = 74 + k * 26 + sway * 22;
        const g = ctx.createLinearGradient(0, top, 0, top + 130);
        g.addColorStop(0, `rgba(${rgb},0)`);
        g.addColorStop(0.35, `rgba(${rgb},${0.05 + 0.035 * sway})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, top, 25, 130);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    twinkle(ctx, t, 26, 2);
    for (let i = 0; i < 14; i++) {
      const p = (t * 0.05 + rand(i)) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.7;
      disc(ctx, rand(i * 3) * W + Math.sin(t + i) * 10, 480 - p * 260, 1.5, i % 2 ? '#a8f6ff' : '#ffc4f1');
    }
    ctx.globalAlpha = 1;
  }
}

function twinkle(ctx: Ctx, t: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const pulse = Math.max(0, Math.sin(t * 1.3 + i * 1.7)) ** 3;
    const x = rand(seed + i * 11) * W;
    const y = rand(seed + i * 13) * 290;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 5 * pulse, y - 0.5, 10 * pulse, 1);
    ctx.fillRect(x - 0.5, y - 5 * pulse, 1, 10 * pulse);
  }
  ctx.globalAlpha = 1;
}
