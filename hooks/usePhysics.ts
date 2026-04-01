"use client";
import { useRef, useCallback, useEffect } from "react";
import {
  PhysicsChar,
  Constraint,
  DustParticle,
  PhysicsConfig,
  InteractionMode,
} from "../lib/physics/types";
import {
  updatePhysics,
  explodeAt,
  resetAll,
  freezeAll,
  MouseState,
} from "../lib/physics/engine";
import { buildStringConstraints } from "../lib/physics/verlet";
import { layoutText, LayoutConfig } from "../lib/layout/textLayout";
import { FontDef } from "../lib/layout/fonts";

export interface PhysicsHookConfig {
  text: string;
  font: FontDef;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  paragraphWidth: number;
  alignment: "left" | "center" | "justify";
  gravity: number;
  bounciness: number;
  showConnections: boolean;
  textColor: string;
  mode: InteractionMode;
  canvasWidth: number;
  canvasHeight: number;
  ctx: CanvasRenderingContext2D | null;
}

export function usePhysics(config: PhysicsHookConfig) {
  // All mutable simulation state lives in refs — never causes re-renders
  const charsRef = useRef<PhysicsChar[]>([]);
  const constraintsRef = useRef<Constraint[]>([]);
  const dustRef = useRef<DustParticle[]>([]);
  const mouseRef = useRef<MouseState>({ x: 0, y: 0, pressed: false, dragging: false });
  const stringDragRef = useRef<{ active: boolean; charIdx: number }>({
    active: false,
    charIdx: -1,
  });
  const cameraShakeRef = useRef({
    x: 0,
    y: 0,
    intensity: 0,
    decay: 0.85,
  });
  const needsRelayoutRef = useRef(true);

  // Keep a ref to the latest config so callbacks always see fresh values
  const configRef = useRef(config);
  configRef.current = config;

  // Detect layout invalidation
  const prevLayoutKeyRef = useRef("");
  const layoutKey = `${config.text}|${config.font.family}|${config.fontSize}|${config.lineHeight}|${config.letterSpacing}|${config.paragraphWidth}|${config.alignment}|${config.canvasWidth}|${config.canvasHeight}`;

  if (layoutKey !== prevLayoutKeyRef.current) {
    prevLayoutKeyRef.current = layoutKey;
    needsRelayoutRef.current = true;
  }

  const relayout = useCallback(() => {
    const c = configRef.current;
    if (!c.ctx || c.canvasWidth === 0 || c.canvasHeight === 0) return;

    const layoutConfig: LayoutConfig = {
      font: c.font,
      fontSize: c.fontSize,
      lineHeight: c.lineHeight,
      letterSpacing: c.letterSpacing,
      paragraphWidth: Math.min(c.paragraphWidth, c.canvasWidth * 0.9),
      alignment: c.alignment,
      textColor: c.textColor,
    };

    const result = layoutText(
      c.text,
      layoutConfig,
      c.canvasWidth,
      c.canvasHeight,
      c.ctx!,
      charsRef.current
    );

    charsRef.current = result.chars;

    // Build string constraints between all consecutive chars
    constraintsRef.current = buildStringConstraints(result.chars, 0.8);

    // Set drag handle to last non-space visible char
    const lastVisible = [...result.chars].reverse().find((ch) => ch.char !== " ");
    if (lastVisible) {
      stringDragRef.current.charIdx = result.chars.indexOf(lastVisible);
    }

    needsRelayoutRef.current = false;
  }, []); // stable — reads from configRef

  const getPhysicsConfig = useCallback((): PhysicsConfig => {
    const c = configRef.current;
    return {
      gravity: c.gravity,
      bounciness: c.bounciness,
      friction: 0.98,
      mouseRadius: 80,
      constraintIterations: 5,
      stringStiffness: 0.8,
      stringDamping: 0.02,
      windEnabled: c.mode === "wind",
      windStrength: 0.6,
    };
  }, []);

  const update = useCallback(
    (dt: number, time: number) => {
      if (needsRelayoutRef.current) relayout();

      const c = configRef.current;
      const physicsConfig = getPhysicsConfig();

      updatePhysics(
        charsRef.current,
        c.mode === "string" ? constraintsRef.current : [],
        dustRef.current,
        mouseRef.current,
        c.mode,
        physicsConfig,
        c.canvasWidth,
        c.canvasHeight,
        dt,
        time
      );

      // Camera shake decay
      const shake = cameraShakeRef.current;
      if (shake.intensity > 0.1) {
        shake.intensity *= shake.decay;
        shake.x = (Math.random() - 0.5) * shake.intensity;
        shake.y = (Math.random() - 0.5) * shake.intensity;
      } else {
        shake.x = 0;
        shake.y = 0;
        shake.intensity = 0;
      }
    },
    [relayout, getPhysicsConfig]
  );

  const handleMouseMove = useCallback((x: number, y: number) => {
    mouseRef.current.x = x;
    mouseRef.current.y = y;

    const chars = charsRef.current;
    const mode = configRef.current.mode;

    if (mode === "gravity" && mouseRef.current.pressed) {
      const r2 = 30 * 30;
      for (const char of chars) {
        if (char.freed || char.returning) continue;
        const dx = char.homeX - x;
        const dy = char.homeY - y;
        if (dx * dx + dy * dy < r2) {
          char.freed = true;
          char.vx = (Math.random() - 0.5) * 80;
          char.vy = -80 + Math.random() * 40;
        }
      }
    }

    if (mode === "string" && stringDragRef.current.active) {
      const idx = stringDragRef.current.charIdx;
      if (idx >= 0 && chars[idx]) {
        chars[idx].x = x;
        chars[idx].y = y;
        chars[idx].prevX = x;
        chars[idx].prevY = y;
        chars[idx].freed = true;
        chars[idx].frozen = true;
      }
    }
  }, []);

  const handleMouseDown = useCallback((x: number, y: number) => {
    mouseRef.current.pressed = true;
    mouseRef.current.x = x;
    mouseRef.current.y = y;

    const chars = charsRef.current;
    const mode = configRef.current.mode;

    if (mode === "string") {
      // Find the closest char to grab from
      let bestIdx = -1;
      let bestDist = 60 * 60;

      // First try the designated drag handle
      const handleIdx = stringDragRef.current.charIdx;
      if (handleIdx >= 0 && chars[handleIdx]) {
        const dx = chars[handleIdx].x - x;
        const dy = chars[handleIdx].y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          bestIdx = handleIdx;
        }
      }

      // Also check home positions for unfree chars
      for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        if (c.freed) continue;
        const dx = c.homeX - x;
        const dy = c.homeY - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          bestIdx = i;
        }
      }

      if (bestIdx >= 0) {
        stringDragRef.current.charIdx = bestIdx;
        stringDragRef.current.active = true;
        // Free chars from bestIdx onward (they peel off)
        for (let i = bestIdx; i < chars.length; i++) {
          chars[i].freed = true;
          chars[i].connected = true;
        }
        chars[bestIdx].frozen = true;
        chars[bestIdx].x = x;
        chars[bestIdx].y = y;
        chars[bestIdx].prevX = x;
        chars[bestIdx].prevY = y;
        return;
      }
    }

    if (mode === "explode") {
      for (const char of chars) {
        const dx = char.freed ? char.x : char.homeX;
        const dy = char.freed ? char.y : char.homeY;
        char.freed = true;
        char.returning = false;
      }
      explodeAt(chars, x, y, 180, 1.2);
      cameraShakeRef.current.intensity = 14;
    }

    if (mode === "gravity") {
      const r2 = 45 * 45;
      for (const char of chars) {
        if (char.freed || char.returning) continue;
        const dx = char.homeX - x;
        const dy = char.homeY - y;
        if (dx * dx + dy * dy < r2) {
          char.freed = true;
          char.vx = (Math.random() - 0.5) * 100;
          char.vy = -100 + Math.random() * 50;
        }
      }
    }

    if (mode === "freeze") {
      for (const char of chars) {
        if (!char.freed) continue;
        const dx = char.x - x;
        const dy = char.y - y;
        if (dx * dx + dy * dy < char.width * char.width * 1.5) {
          char.frozen = !char.frozen;
          if (!char.frozen) {
            char.vx = (Math.random() - 0.5) * 30;
            char.vy = (Math.random() - 0.5) * 30;
          }
        }
      }
    }

    if (mode === "magnet" || mode === "vortex" || mode === "wind") {
      chars.forEach((c) => {
        if (!c.freed && !c.returning) {
          c.freed = true;
          c.vx = (Math.random() - 0.5) * 30;
          c.vy = (Math.random() - 0.5) * 30;
        }
      });
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    mouseRef.current.pressed = false;
    mouseRef.current.dragging = false;

    if (stringDragRef.current.active) {
      stringDragRef.current.active = false;
      const idx = stringDragRef.current.charIdx;
      const chars = charsRef.current;
      if (idx >= 0 && chars[idx]) {
        chars[idx].frozen = false;
        // Give a small release velocity
        chars[idx].vx += (Math.random() - 0.5) * 40;
        chars[idx].vy += (Math.random() - 0.5) * 20;
      }
    }
  }, []);

  const triggerReset = useCallback(() => {
    resetAll(charsRef.current);
    constraintsRef.current = buildStringConstraints(charsRef.current, 0.8);
    stringDragRef.current.active = false;
  }, []);

  const triggerFreezeAll = useCallback(() => {
    freezeAll(charsRef.current);
  }, []);

  const triggerExplodeAll = useCallback(() => {
    const chars = charsRef.current;
    const c = configRef.current;
    chars.forEach((ch) => {
      ch.freed = true;
      ch.returning = false;
    });
    explodeAt(chars, c.canvasWidth / 2, c.canvasHeight / 2, 800, 0.6);
    cameraShakeRef.current.intensity = 18;
  }, []);

  const forceRelayout = useCallback(() => {
    needsRelayoutRef.current = true;
  }, []);

  return {
    charsRef,
    constraintsRef,
    dustRef,
    mouseRef,
    stringDragRef,
    cameraShakeRef,
    update,
    handleMouseMove,
    handleMouseDown,
    handleMouseUp,
    triggerReset,
    triggerFreezeAll,
    triggerExplodeAll,
    forceRelayout,
  };
}
