import { PhysicsChar, PhysicsConfig } from "./types";
import { dist2, clamp } from "../utils/math";
import { octaveNoise } from "../utils/perlin";

export function applyGravity(char: PhysicsChar, config: PhysicsConfig, dt: number): void {
  if (char.frozen || !char.freed) return;
  char.vy += config.gravity * 980 * dt;
}

export function applyMouseAttraction(
  char: PhysicsChar,
  mx: number,
  my: number,
  strength: number,
  dt: number
): void {
  if (char.frozen) return;
  const dx = mx - char.x;
  const dy = my - char.y;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1) return;
  const d = Math.sqrt(d2);
  const force = (strength * 50000) / (d2 + 100);
  char.vx += (dx / d) * force * dt;
  char.vy += (dy / d) * force * dt;
}

export function applyMouseRepulsion(
  char: PhysicsChar,
  mx: number,
  my: number,
  radius: number,
  strength: number,
  dt: number
): void {
  if (char.frozen) return;
  const dx = char.x - mx;
  const dy = char.y - my;
  const d2 = dx * dx + dy * dy;
  if (d2 > radius * radius || d2 < 1) return;
  const d = Math.sqrt(d2);
  const force = strength * (1 - d / radius) * 800;
  char.vx += (dx / d) * force * dt;
  char.vy += (dy / d) * force * dt;
}

export function applyVortex(
  char: PhysicsChar,
  mx: number,
  my: number,
  strength: number,
  dt: number
): void {
  if (char.frozen) return;
  const dx = char.x - mx;
  const dy = char.y - my;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1) return;
  const d = Math.sqrt(d2);
  // Tangential force (perpendicular to radius) for spinning
  const tangX = -dy / d;
  const tangY = dx / d;
  const tangForce = (strength * 800) / (d + 10);
  // Inward radial pull
  const radForce = (strength * 200) / (d + 20);
  char.vx += (tangX * tangForce - (dx / d) * radForce) * dt;
  char.vy += (tangY * tangForce - (dy / d) * radForce) * dt;
}

export function applyWind(
  char: PhysicsChar,
  time: number,
  strength: number,
  dt: number
): void {
  if (char.frozen || !char.freed) return;
  // Perlin-based wind direction and strength
  const nx = octaveNoise(char.x * 0.002 + time * 0.1, char.y * 0.002, 3, 0.6);
  const ny = octaveNoise(char.x * 0.002 + time * 0.1 + 100, char.y * 0.002, 3, 0.6);
  const gust = octaveNoise(time * 0.3 + 200, 0, 2, 0.5) * 0.5 + 0.5;
  char.vx += nx * strength * 300 * gust * dt;
  char.vy += ny * strength * 150 * gust * dt;
}

export function applySpringForce(
  char: PhysicsChar,
  stiffness: number,
  damping: number,
  dt: number
): void {
  if (!char.returning) return;
  const dx = char.homeX - char.x;
  const dy = char.homeY - char.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Direct velocity control (position-based spring for Verlet)
  const speed = Math.sqrt(char.vx * char.vx + char.vy * char.vy);
  const targetVx = dx * stiffness * 0.06;
  const targetVy = dy * stiffness * 0.06;

  char.vx += (targetVx - char.vx) * damping * 0.08 * dt * 60;
  char.vy += (targetVy - char.vy) * damping * 0.08 * dt * 60;

  // Clamp to reasonable velocity
  const maxV = 600;
  const s2 = char.vx * char.vx + char.vy * char.vy;
  if (s2 > maxV * maxV) {
    const s = Math.sqrt(s2);
    char.vx = (char.vx / s) * maxV;
    char.vy = (char.vy / s) * maxV;
  }

  if (dist < 1.5 && Math.abs(char.vx) < 2 && Math.abs(char.vy) < 2) {
    char.x = char.homeX;
    char.y = char.homeY;
    char.vx = 0;
    char.vy = 0;
    char.prevX = char.homeX;
    char.prevY = char.homeY;
    char.returning = false;
    char.freed = false;
    char.rotation = 0;
    char.angularVel = 0;
  }
}

export function applyExplosion(
  char: PhysicsChar,
  ex: number,
  ey: number,
  radius: number,
  force: number
): void {
  const dx = char.x - ex;
  const dy = char.y - ey;
  const d2 = dx * dx + dy * dy;
  if (d2 > radius * radius) return;
  const d = Math.sqrt(d2) + 1;
  const falloff = 1 - d / radius;
  const impulse = force * falloff * 1200;
  char.vx += (dx / d) * impulse;
  char.vy += (dy / d) * impulse - impulse * 0.3; // slight upward bias
  char.angularVel += (Math.random() - 0.5) * 30 * falloff;
  char.freed = true;
  char.returning = false;
}
