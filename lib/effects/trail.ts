import { PhysicsChar } from "../physics/types";
import { FontDef, getFontString } from "../layout/fonts";

export function renderTrail(
  ctx: CanvasRenderingContext2D,
  char: PhysicsChar,
  font: FontDef,
  fontSize: number
): void {
  if (char.trail.length === 0) return;

  ctx.font = getFontString(font, fontSize * char.scale);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const t of char.trail) {
    ctx.globalAlpha = t.opacity * 0.4;
    ctx.fillStyle = char.color;
    ctx.fillText(char.char, t.x, t.y);
  }

  ctx.globalAlpha = 1;
}
