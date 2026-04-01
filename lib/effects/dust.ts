import { DustParticle } from "../physics/types";

export function renderDust(
  ctx: CanvasRenderingContext2D,
  dust: DustParticle[],
  isDark: boolean
): void {
  for (const d of dust) {
    if (d.opacity <= 0) continue;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fillStyle = isDark
      ? `rgba(245, 242, 235, ${d.opacity * 0.5})`
      : `rgba(26, 22, 20, ${d.opacity * 0.4})`;
    ctx.fill();
  }
}
