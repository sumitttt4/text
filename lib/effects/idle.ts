import { PhysicsChar } from "../physics/types";

export function getIdleOffset(char: PhysicsChar, time: number): { x: number; y: number } {
  if (char.freed || char.returning) return { x: 0, y: 0 };

  const amplitude = 1.2;
  const speed = 0.5;
  const y = Math.sin(time * speed + char.idleOffset) * amplitude;
  const x = Math.cos(time * speed * 0.7 + char.idleOffset) * amplitude * 0.3;

  return { x, y };
}
