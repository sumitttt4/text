"use client";
import { useEffect } from "react";
import { InteractionMode } from "../lib/physics/types";

const MODE_KEYS: Record<string, InteractionMode> = {
  "1": "string",
  "2": "gravity",
  "3": "explode",
  "4": "magnet",
  "5": "vortex",
  "6": "freeze",
  "7": "wind",
};

interface KeyboardHandlers {
  onModeChange: (mode: InteractionMode) => void;
  onReset: () => void;
  onFreezeAll: () => void;
  onToggleDark: () => void;
  onToggleSettings: () => void;
  onScreenshot: () => void;
}

export function useKeyboard(handlers: KeyboardHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (MODE_KEYS[e.key]) {
        handlers.onModeChange(MODE_KEYS[e.key]);
        return;
      }

      if (key === "r") {
        handlers.onReset();
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        handlers.onFreezeAll();
        return;
      }

      if (key === "d") {
        handlers.onToggleDark();
        return;
      }

      if (key === "s") {
        handlers.onToggleSettings();
        return;
      }

      if (key === "p") {
        handlers.onScreenshot();
        return;
      }

      if (key === "escape") {
        // Close settings
        handlers.onToggleSettings();
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlers]);
}
