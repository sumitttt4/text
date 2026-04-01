"use client";

import {
  useRef,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import { useCanvas } from "../hooks/useCanvas";
import { usePhysics } from "../hooks/usePhysics";
import { InteractionMode } from "../lib/physics/types";
import { FontDef, getFontString } from "../lib/layout/fonts";
import { renderDust } from "../lib/effects/dust";
import { renderTrail } from "../lib/effects/trail";
import { getIdleOffset } from "../lib/effects/idle";

interface CanvasProps {
  text: string;
  font: FontDef;
  fontSize: number;
  gravity: number;
  bounciness: number;
  mode: InteractionMode;
  isDark: boolean;
  showConnections: boolean;
  paragraphWidth: number;
  onFirstInteraction?: () => void;
}

export interface CanvasRef {
  reset: () => void;
  freezeAll: () => void;
  screenshot: () => void;
  explodeAll: () => void;
  forceRelayout: () => void;
}

const CURSOR_MAP: Record<InteractionMode, string> = {
  string: "grab",
  gravity: "crosshair",
  explode: "crosshair",
  magnet: "cell",
  vortex: "cell",
  freeze: "pointer",
  wind: "default",
};

export const Canvas = forwardRef<CanvasRef, CanvasProps>(function Canvas(
  props,
  ref
) {
  const {
    text,
    font,
    fontSize,
    gravity,
    bounciness,
    mode,
    isDark,
    showConnections,
    paragraphWidth,
    onFirstInteraction,
  } = props;

  const { canvasRef, dimensions } = useCanvas();
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const hasInteractedRef = useRef(false);
  const hintOpacityRef = useRef(1);

  // Keep a ref to the latest props for use inside the render loop
  const propsRef = useRef(props);
  propsRef.current = props;

  const physics = usePhysics({
    text,
    font,
    fontSize,
    lineHeight: 1.4,
    letterSpacing: 1,
    paragraphWidth,
    alignment: "center",
    gravity,
    bounciness,
    showConnections,
    textColor: isDark ? "#F5F2EB" : "#1A1614",
    mode,
    canvasWidth: dimensions.width,
    canvasHeight: dimensions.height,
    ctx: ctxRef.current,
  });

  // Keep a stable ref to physics so the render loop doesn't need it as a dep
  const physicsRef = useRef(physics);
  physicsRef.current = physics;

  // Get context when canvas mounts or resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (ctx) {
      ctxRef.current = ctx;
      physicsRef.current.forceRelayout();
    }
  }, [canvasRef, dimensions]);

  // Trigger relayout when key visual props change
  useEffect(() => {
    physicsRef.current.forceRelayout();
  }, [text, font, fontSize, paragraphWidth, isDark]);

  // Stable render loop — never recreated
  const render = useCallback((timestamp: number) => {
    const ctx = ctxRef.current;
    const p = physicsRef.current;
    const currentProps = propsRef.current;
    const w = currentProps.text ? (ctxRef.current?.canvas.width || 0) / (window.devicePixelRatio || 1) : 0;
    const h = currentProps.text ? (ctxRef.current?.canvas.height || 0) / (window.devicePixelRatio || 1) : 0;

    if (!ctx || w === 0) {
      rafRef.current = requestAnimationFrame(render);
      return;
    }

    const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = timestamp;
    timeRef.current += dt;

    p.update(dt, timeRef.current);

    const { font: f, fontSize: fs, mode: m, isDark: dark, showConnections: sc } = currentProps;
    const shake = p.cameraShakeRef.current;
    const chars = p.charsRef.current;
    const dust = p.dustRef.current;
    const constraints = p.constraintsRef.current;

    const bgColor = dark ? "#1A1614" : "#F5F2EB";

    // Clear
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Camera shake
    if (shake.intensity > 0.1) {
      ctx.translate(shake.x, shake.y);
    }

    // Connection lines
    if (sc || m === "string") {
      ctx.strokeStyle = dark
        ? "rgba(245,242,235,0.07)"
        : "rgba(26,22,20,0.06)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const c of constraints) {
        const a = chars[c.a];
        const b = chars[c.b];
        if (!a || !b) continue;
        if (!a.freed && !b.freed) continue;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }

    // Trails
    for (const char of chars) {
      if (char.trail.length > 0) renderTrail(ctx, char, f, fs);
    }

    // Characters — batch font set
    ctx.font = getFontString(f, fs);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const char of chars) {
      if (char.char === " " && char.opacity <= 0) continue;

      const idleOff = getIdleOffset(char, timeRef.current);
      const cx = char.freed ? char.x : char.homeX + idleOff.x;
      const cy = char.freed ? char.y : char.homeY + idleOff.y;

      const speed = Math.sqrt(char.vx * char.vx + char.vy * char.vy);
      const velOpacity = char.freed ? Math.max(0.45, 1 - speed * 0.0004) : 1;
      const finalOpacity = char.opacity * velOpacity;

      ctx.save();
      ctx.globalAlpha = finalOpacity;
      ctx.translate(cx, cy);
      if (char.rotation !== 0) ctx.rotate(char.rotation);
      if (char.scale !== 1) ctx.scale(char.scale, char.scale);

      if (char.frozen) {
        ctx.fillStyle = dark ? "#6688AA" : "#7799BB";
      } else {
        ctx.fillStyle = char.color;
      }

      ctx.fillText(char.char, 0, 0);
      ctx.restore();
    }

    // Dust
    renderDust(ctx, dust, dark);

    // Cursor aura
    const mouse = p.mouseRef.current;
    if (mouse.x > 0 || mouse.y > 0) {
      const r = 80;
      const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, r);
      const alpha = mouse.pressed ? 0.1 : 0.05;
      grad.addColorStop(0, dark ? `rgba(245,242,235,${alpha * 2})` : `rgba(26,22,20,${alpha * 2})`);
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drag handle (string mode)
    if (m === "string") {
      const dragIdx = p.stringDragRef.current.charIdx;
      if (dragIdx >= 0 && chars[dragIdx]) {
        const dc = chars[dragIdx];
        const dcx = dc.freed ? dc.x : dc.homeX;
        const dcy = dc.freed ? dc.y : dc.homeY;
        const t = timeRef.current;

        ctx.save();
        ctx.beginPath();
        ctx.arc(dcx, dcy, 6, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "rgba(245,242,235,0.9)" : "rgba(26,22,20,0.85)";
        ctx.fill();

        // Pulsing ring
        const pulse = (Math.sin(t * 2.5) * 0.3 + 0.7);
        ctx.beginPath();
        ctx.arc(dcx, dcy, 11 + Math.sin(t * 2) * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = dark
          ? `rgba(245,242,235,${pulse * 0.45})`
          : `rgba(26,22,20,${pulse * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // "drag me" hint
        if (!hasInteractedRef.current && hintOpacityRef.current > 0.01) {
          ctx.save();
          ctx.globalAlpha = hintOpacityRef.current * (Math.sin(t * 1.5) * 0.2 + 0.8);
          ctx.font = `500 11px "Space Grotesk", sans-serif`;
          ctx.fillStyle = dark ? "rgba(245,242,235,0.55)" : "rgba(26,22,20,0.45)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("drag me ↗", dcx + 40, dcy - 18);
          ctx.restore();
        }
      }
    }

    ctx.restore();
    rafRef.current = requestAnimationFrame(render);
  }, []); // intentionally empty — all state via refs

  useEffect(() => {
    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [render]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      physicsRef.current.handleMouseMove(e.clientX - rect.left, e.clientY - rect.top);
    },
    [canvasRef]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (!hasInteractedRef.current) {
        hasInteractedRef.current = true;
        hintOpacityRef.current = 0;
        onFirstInteraction?.();
      }
      physicsRef.current.handleMouseDown(e.clientX - rect.left, e.clientY - rect.top);
    },
    [canvasRef, onFirstInteraction]
  );

  const handleMouseUp = useCallback(() => {
    physicsRef.current.handleMouseUp();
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect || !touch) return;
      physicsRef.current.handleMouseMove(touch.clientX - rect.left, touch.clientY - rect.top);
    },
    [canvasRef]
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect || !touch) return;
      if (!hasInteractedRef.current) {
        hasInteractedRef.current = true;
        hintOpacityRef.current = 0;
        onFirstInteraction?.();
      }
      physicsRef.current.handleMouseDown(touch.clientX - rect.left, touch.clientY - rect.top);
    },
    [canvasRef, onFirstInteraction]
  );

  const handleTouchEnd = useCallback(() => {
    physicsRef.current.handleMouseUp();
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      reset: () => {
        physicsRef.current.triggerReset();
        hasInteractedRef.current = false;
        hintOpacityRef.current = 1;
      },
      freezeAll: () => physicsRef.current.triggerFreezeAll(),
      screenshot: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement("a");
        link.download = "textflow.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
      },
      explodeAll: () => physicsRef.current.triggerExplodeAll(),
      forceRelayout: () => physicsRef.current.forceRelayout(),
    }),
    [canvasRef]
  );

  return (
    <canvas
      ref={canvasRef}
      className="block touch-none w-full h-full"
      style={{ cursor: CURSOR_MAP[mode] }}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchMove={handleTouchMove}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    />
  );
});
