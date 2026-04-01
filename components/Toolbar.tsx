"use client";

import { InteractionMode } from "../lib/physics/types";

interface ToolbarProps {
  mode: InteractionMode;
  onModeChange: (mode: InteractionMode) => void;
}

const MODES: { id: InteractionMode; label: string; icon: string; key: string }[] = [
  { id: "string", label: "String", icon: "⌇", key: "1" },
  { id: "gravity", label: "Gravity", icon: "↓", key: "2" },
  { id: "explode", label: "Explode", icon: "✦", key: "3" },
  { id: "magnet", label: "Magnet", icon: "◎", key: "4" },
  { id: "vortex", label: "Vortex", icon: "◌", key: "5" },
  { id: "freeze", label: "Freeze", icon: "❄", key: "6" },
  { id: "wind", label: "Wind", icon: "~", key: "7" },
];

export function Toolbar({ mode, onModeChange }: ToolbarProps) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
      <div className="toolbar-glass flex items-center gap-1 px-2 py-2 rounded-full">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onModeChange(m.id)}
            title={`${m.label} (${m.key})`}
            className={`
              toolbar-btn relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
              transition-all duration-200 select-none
              ${
                mode === m.id
                  ? "toolbar-btn-active"
                  : "toolbar-btn-inactive"
              }
            `}
          >
            <span className="text-base leading-none">{m.icon}</span>
            <span className="hidden sm:inline">{m.label}</span>
            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] opacity-30 font-mono">
              {m.key}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
