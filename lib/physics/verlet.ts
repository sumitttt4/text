import { PhysicsChar, Constraint } from "./types";

// Verlet integration step for position update
export function verletIntegrate(char: PhysicsChar, dt: number): void {
  if (char.frozen) return;

  // Store current position as previous
  const currX = char.x;
  const currY = char.y;

  // Verlet: new_pos = 2*curr - prev + accel*dt^2
  // But we use velocity-Verlet with damping
  const damping = 0.995;
  char.x = currX + (currX - char.prevX) * damping + char.vx * dt;
  char.y = currY + (currY - char.prevY) * damping + char.vy * dt;

  char.prevX = currX;
  char.prevY = currY;

  // Angular velocity
  char.rotation += char.angularVel * dt;
  char.angularVel *= 0.98;
}

// Solve distance constraints (Verlet/XPBD style)
export function solveConstraints(
  chars: PhysicsChar[],
  constraints: Constraint[],
  iterations: number
): void {
  for (let iter = 0; iter < iterations; iter++) {
    for (const c of constraints) {
      const a = chars[c.a];
      const b = chars[c.b];

      if (!a || !b) continue;
      if (a.frozen && b.frozen) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist === 0) continue;

      const diff = (dist - c.restLength) / dist;
      const correction = diff * c.stiffness * 0.5;

      const cx = dx * correction;
      const cy = dy * correction;

      if (!a.frozen) {
        a.x += cx;
        a.y += cy;
      }
      if (!b.frozen) {
        b.x -= cx;
        b.y -= cy;
      }
    }
  }
}

// Build constraints for a string of characters
export function buildStringConstraints(
  chars: PhysicsChar[],
  stiffness: number
): Constraint[] {
  const constraints: Constraint[] = [];

  for (let i = 0; i < chars.length - 1; i++) {
    const a = chars[i];
    const b = chars[i + 1];
    const dx = b.homeX - a.homeX;
    const dy = b.homeY - a.homeY;
    const restLength = Math.sqrt(dx * dx + dy * dy);

    constraints.push({
      a: a.id,
      b: b.id,
      restLength: Math.max(restLength, 0.5),
      stiffness,
    });
  }

  return constraints;
}
