import type { Particle } from '../types/game.ts';

export function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  count: number,
  colors: string[],
  speed = 48,
  maxLife = 0.42,
  size = 2,
  gravity = 90,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const spd = speed * (0.55 + Math.random() * 0.65);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      z: 2 + Math.random() * 4,
      vz: 24 + Math.random() * 28,
      size,
      color: colors[i % colors.length],
      life: maxLife * (0.75 + Math.random() * 0.4),
      maxLife,
      gravity,
    });
  }
}

export function spawnRing(
  particles: Particle[],
  x: number,
  y: number,
  radius: number,
  color: string,
  maxLife = 0.28,
): void {
  particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    size: 2,
    color,
    life: maxLife,
    maxLife,
    ring: true,
    ringRadius: radius,
  });
}

export function updateParticles(particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) {
      p.vz -= p.gravity * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
    }
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    if (p.ring && p.ringRadius) {
      const r = p.ringRadius * (1 - alpha * 0.75);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y), r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(
        Math.round(p.x - p.size / 2),
        Math.round(p.y - p.z - p.size / 2),
        p.size,
        p.size,
      );
    }
  }
  ctx.globalAlpha = 1;
}
