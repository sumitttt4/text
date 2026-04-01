import { PhysicsChar, Constraint, DustParticle, PhysicsConfig, InteractionMode } from "./types";
import { verletIntegrate, solveConstraints } from "./verlet";
import { SpatialHash, resolveBoundary, resolveCharCollision } from "./collision";
import {
  applyGravity,
  applyMouseAttraction,
  applyMouseRepulsion,
  applyVortex,
  applyWind,
  applySpringForce,
  applyExplosion,
} from "./forces";
import { clamp } from "../utils/math";

export interface MouseState {
  x: number;
  y: number;
  pressed: boolean;
  dragging: boolean;
}

const spatialHash = new SpatialHash(50);

export function updatePhysics(
  chars: PhysicsChar[],
  constraints: Constraint[],
  dust: DustParticle[],
  mouse: MouseState,
  mode: InteractionMode,
  config: PhysicsConfig,
  canvasWidth: number,
  canvasHeight: number,
  dt: number,
  time: number
): void {
  const clampedDt = clamp(dt, 0, 0.05); // max 50ms step

  // In wind mode, gradually free all characters
  if (mode === "wind") {
    for (const char of chars) {
      if (!char.freed && !char.returning && Math.random() < clampedDt * 2) {
        char.freed = true;
        char.vx = (Math.random() - 0.5) * 20;
        char.vy = (Math.random() - 0.5) * 10;
      }
    }
  }

  // Apply forces
  for (const char of chars) {
    if (!char.freed) {
      if (char.returning) {
        applySpringForce(char, 80, 8, clampedDt);
      }
      continue;
    }

    applyGravity(char, config, clampedDt);

    if (mode === "wind" && config.windEnabled) {
      applyWind(char, time, config.windStrength, clampedDt);
    }

    if (mode === "magnet" && mouse.pressed) {
      applyMouseAttraction(char, mouse.x, mouse.y, 1.0, clampedDt);
    }

    if (mode === "vortex" && mouse.pressed) {
      applyVortex(char, mouse.x, mouse.y, 1.0, clampedDt);
    }

    // Mouse push-away (all modes)
    if (!mouse.pressed || mode !== "magnet") {
      applyMouseRepulsion(char, mouse.x, mouse.y, config.mouseRadius, 0.3, clampedDt);
    }

    if (char.returning) {
      applySpringForce(char, 80, 8, clampedDt);
    }
  }

  // Verlet integration for freed characters
  for (const char of chars) {
    if (!char.freed || char.frozen) continue;
    verletIntegrate(char, clampedDt);
  }

  // String mode: handle dragging the end handle
  if (mode === "string") {
    // Solve constraints multiple times for stability
    solveConstraints(chars, constraints, config.constraintIterations);
  }

  // Boundary collisions
  for (const char of chars) {
    if (!char.freed || char.frozen) continue;
    resolveBoundary(char, canvasWidth, canvasHeight, config.bounciness, dust);
  }

  // Character-to-character collision (spatial hash)
  spatialHash.clear();
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c.freed) {
      spatialHash.insert(i, c.x, c.y, c.width, c.height);
    }
  }

  for (let i = 0; i < chars.length; i++) {
    const a = chars[i];
    if (!a.freed) continue;
    const candidates = spatialHash.query(a.x, a.y, a.width * 2, a.height * 2);
    for (const j of candidates) {
      if (j <= i) continue;
      const b = chars[j];
      if (!b.freed) continue;
      resolveCharCollision(a, b, config.bounciness);
    }
  }

  // Update dust particles
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.x += d.vx * clampedDt;
    d.y += d.vy * clampedDt;
    d.vy += 200 * clampedDt; // gravity on dust
    d.life -= clampedDt * 2;
    d.opacity = d.life * 0.6;
    if (d.life <= 0) dust.splice(i, 1);
  }

  // Update trails
  for (const char of chars) {
    if (!char.freed) {
      char.trail = [];
      continue;
    }
    const speed = Math.sqrt(char.vx * char.vx + char.vy * char.vy);
    if (speed > 50) {
      char.trail.unshift({ x: char.x, y: char.y, opacity: 0.3 });
      if (char.trail.length > 4) char.trail.pop();
    } else {
      if (char.trail.length > 0) char.trail.pop();
    }
    // Fade trail
    char.trail.forEach((t, i) => {
      t.opacity = (0.3 * (char.trail.length - i)) / char.trail.length;
    });
  }

  // Idle animation for settled characters
  for (const char of chars) {
    if (!char.freed && !char.returning) {
      char.idlePhase += clampedDt * 0.8;
    }
  }
}

export function explodeAt(
  chars: PhysicsChar[],
  ex: number,
  ey: number,
  radius: number,
  force: number
): void {
  for (const char of chars) {
    if (char.frozen) continue;
    applyExplosion(char, ex, ey, radius, force);
  }
}

export function resetAll(chars: PhysicsChar[]): void {
  for (const char of chars) {
    const wasAlreadyHome = !char.freed && !char.returning;
    if (wasAlreadyHome) continue;

    char.freed = true;
    char.returning = true;
    char.frozen = false;
    char.trail = [];
    char.connected = false;
    char.angularVel = char.angularVel * 0.3; // bleed off spin
  }
}

export function freezeAll(chars: PhysicsChar[]): boolean {
  const anyFrozen = chars.some((c) => c.frozen);
  if (anyFrozen) {
    chars.forEach((c) => {
      c.frozen = false;
    });
    return false;
  } else {
    chars.forEach((c) => {
      if (c.freed) c.frozen = true;
    });
    return true;
  }
}
