import { PhysicsChar, PhysicsConfig, DustParticle } from "./types";
import { randomBetween, randomSign } from "../utils/math";

// Spatial hash for broad-phase collision
export class SpatialHash {
  private cellSize: number;
  private cells: Map<number, number[]>;

  constructor(cellSize = 50) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  private hash(cx: number, cy: number): number {
    return cx * 73856093 ^ cy * 19349663;
  }

  clear(): void {
    this.cells.clear();
  }

  insert(index: number, x: number, y: number, w: number, h: number): void {
    const minCX = Math.floor((x - w / 2) / this.cellSize);
    const maxCX = Math.floor((x + w / 2) / this.cellSize);
    const minCY = Math.floor((y - h / 2) / this.cellSize);
    const maxCY = Math.floor((y + h / 2) / this.cellSize);

    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cy = minCY; cy <= maxCY; cy++) {
        const key = this.hash(cx, cy);
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key)!.push(index);
      }
    }
  }

  query(x: number, y: number, w: number, h: number): number[] {
    const minCX = Math.floor((x - w / 2) / this.cellSize);
    const maxCX = Math.floor((x + w / 2) / this.cellSize);
    const minCY = Math.floor((y - h / 2) / this.cellSize);
    const maxCY = Math.floor((y + h / 2) / this.cellSize);

    const results = new Set<number>();
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cy = minCY; cy <= maxCY; cy++) {
        const key = this.hash(cx, cy);
        const cell = this.cells.get(key);
        if (cell) cell.forEach((i) => results.add(i));
      }
    }
    return Array.from(results);
  }
}

// Resolve character-to-boundary collision
export function resolveBoundary(
  char: PhysicsChar,
  width: number,
  height: number,
  bounciness: number,
  dust: DustParticle[]
): void {
  if (char.frozen) return;

  const hw = char.width * 0.5;
  const hh = char.height * 0.5;

  // Floor
  if (char.y + hh > height) {
    const wasMovingFast = Math.abs(char.vy) > 100;
    char.y = height - hh;
    char.vy = -char.vy * bounciness;
    char.vx *= 0.85; // floor friction
    char.angularVel *= 0.7;
    // Prev position sync for Verlet
    char.prevY = char.y + char.vy * 0.016;

    // Spawn dust on impact
    if (wasMovingFast && dust.length < 200) {
      for (let i = 0; i < 4; i++) {
        dust.push({
          x: char.x + randomBetween(-hw, hw),
          y: height,
          vx: randomBetween(-60, 60),
          vy: randomBetween(-80, -20),
          opacity: 0.6,
          size: randomBetween(1.5, 3.5),
          life: 1,
        });
      }
    }
  }

  // Ceiling
  if (char.y - hh < 0) {
    char.y = hh;
    char.vy = Math.abs(char.vy) * bounciness;
    char.prevY = char.y - char.vy * 0.016;
  }

  // Left wall
  if (char.x - hw < 0) {
    char.x = hw;
    char.vx = Math.abs(char.vx) * bounciness;
    char.prevX = char.x - char.vx * 0.016;
  }

  // Right wall
  if (char.x + hw > width) {
    char.x = width - hw;
    char.vx = -Math.abs(char.vx) * bounciness;
    char.prevX = char.x - char.vx * 0.016;
  }
}

// Resolve character-to-character collision
export function resolveCharCollision(
  a: PhysicsChar,
  b: PhysicsChar,
  bounciness: number
): void {
  if ((a.frozen && b.frozen) || !a.freed || !b.freed) return;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const minDist = (a.width * 0.5 + b.width * 0.5) * 0.7;

  if (d2 >= minDist * minDist || d2 === 0) return;

  const d = Math.sqrt(d2);
  const overlap = minDist - d;
  const nx = dx / d;
  const ny = dy / d;

  // Positional correction
  if (!a.frozen) {
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
  }
  if (!b.frozen) {
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;
  }

  // Velocity exchange (elastic-ish)
  const relVx = b.vx - a.vx;
  const relVy = b.vy - a.vy;
  const dot = relVx * nx + relVy * ny;

  if (dot > 0) return; // Already separating

  const impulse = (1 + bounciness) * dot * 0.5;
  if (!a.frozen) {
    a.vx += impulse * nx;
    a.vy += impulse * ny;
    a.angularVel += impulse * 2;
  }
  if (!b.frozen) {
    b.vx -= impulse * nx;
    b.vy -= impulse * ny;
    b.angularVel -= impulse * 2;
  }
}
