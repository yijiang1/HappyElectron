import { Ctx, disc, INK, poly } from './kit';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; size: number; spin: number;
  color: string; shape: 'dot' | 'spark' | 'shard' | 'ring'; gravity: number;
}

export type Burst = 'pop' | 'star' | 'boing' | 'dust' | 'win' | 'splat' | 'rock' | 'crate';

const RECIPES: Record<Burst, { n: number; speed: number; up: number; life: number; size: number; gravity: number; shape: Particle['shape']; colors: string[]; ring?: string }> = {
  pop: { n: 8, speed: 90, up: 20, life: 0.35, size: 2.4, gravity: 0, shape: 'spark', colors: ['#ffffff'] },
  star: { n: 14, speed: 150, up: 20, life: 0.6, size: 4, gravity: 120, shape: 'spark', colors: ['#ffe45c', '#fff6c9', '#ffb703'], ring: '#fff1a0' },
  boing: { n: 9, speed: 130, up: 0, life: 0.4, size: 3, gravity: 0, shape: 'spark', colors: ['#a9d4ff', '#ffffff'], ring: '#a9d4ff' },
  dust: { n: 12, speed: 70, up: 50, life: 0.7, size: 6, gravity: 60, shape: 'dot', colors: ['#f3e3c8', '#dcc39c'] },
  win: { n: 26, speed: 210, up: 150, life: 1, size: 4.4, gravity: 330, shape: 'shard', colors: ['#7dffb0', '#ffe45c', '#ff6b8a', '#7cc7ff', '#ffffff'], ring: '#7dffb0' },
  splat: { n: 22, speed: 170, up: 90, life: 0.8, size: 6, gravity: 420, shape: 'dot', colors: ['#6b4320', '#8c5b2c', '#4d2f15'] },
  rock: { n: 16, speed: 150, up: 60, life: 0.7, size: 5, gravity: 420, shape: 'shard', colors: ['#a79af0', '#6a5cc0', '#c9fbff'], ring: '#ffffff' },
  crate: { n: 18, speed: 170, up: 110, life: 0.8, size: 7, gravity: 420, shape: 'shard', colors: ['#d79a54', '#b57838', '#f0c384'], ring: '#ffe9c0' },
};

export function burst(particles: Particle[], kind: Burst, x: number, y: number): void {
  const recipe = RECIPES[kind];
  for (let i = 0; i < recipe.n; i++) {
    const a = (i / recipe.n) * Math.PI * 2 + Math.random() * 0.5;
    const speed = recipe.speed * (0.45 + Math.random() * 0.75);
    particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - recipe.up * Math.random(),
      age: 0, life: recipe.life * (0.6 + Math.random() * 0.5), size: recipe.size * (0.6 + Math.random() * 0.7),
      spin: Math.random() * 9, color: recipe.colors[i % recipe.colors.length], shape: recipe.shape, gravity: recipe.gravity,
    });
  }
  if (recipe.ring) {
    particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 0.45, size: 44, spin: 0, color: recipe.ring, shape: 'ring', gravity: 0 });
  }
}

/** Moves and draws every particle, dropping the ones that have faded. */
export function stepParticles(ctx: Ctx, particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const k = p.age / p.life;
    ctx.globalAlpha = Math.min(1, (1 - k) * 1.6);
    if (p.shape === 'ring') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + p.size * k, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5 * (1 - k);
      ctx.stroke();
    } else if (p.shape === 'spark') {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
      ctx.strokeStyle = p.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = p.size * (1 - k * 0.6);
      ctx.stroke();
    } else if (p.shape === 'shard') {
      const c = Math.cos(p.spin * p.age * 3) * p.size;
      const s = Math.sin(p.spin * p.age * 3) * p.size;
      poly(ctx, [[p.x + c, p.y + s], [p.x - s * 0.6, p.y + c * 0.6], [p.x - c, p.y - s], [p.x + s * 0.6, p.y - c * 0.6]], p.color);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      disc(ctx, p.x, p.y, p.size * (1 - k * 0.5), p.color);
    }
  }
  ctx.globalAlpha = 1;
}

export type Particles = Particle[];
