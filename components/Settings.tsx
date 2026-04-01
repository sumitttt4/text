"use client";

import { useState, useEffect, useRef } from "react";
import { FontDef, FONTS } from "../lib/layout/fonts";

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  text: string;
  onTextChange: (text: string) => void;
  font: FontDef;
  onFontChange: (font: FontDef) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  gravity: number;
  onGravityChange: (g: number) => void;
  bounciness: number;
  onBouncinessChange: (b: number) => void;
  showConnections: boolean;
  onShowConnectionsChange: (v: boolean) => void;
  paragraphWidth: number;
  onParagraphWidthChange: (v: number) => void;
  isDark: boolean;
}

export function Settings({
  isOpen,
  onClose,
  text,
  onTextChange,
  font,
  onFontChange,
  fontSize,
  onFontSizeChange,
  gravity,
  onGravityChange,
  bounciness,
  onBouncinessChange,
  showConnections,
  onShowConnectionsChange,
  paragraphWidth,
  onParagraphWidthChange,
  isDark,
}: SettingsProps) {
  const [localText, setLocalText] = useState(text);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Sync local text when external text changes
  useEffect(() => {
    setLocalText(text);
  }, [text]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleTextSubmit = () => {
    if (localText.trim()) {
      onTextChange(localText.trim());
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        style={{ background: "rgba(0,0,0,0.15)" }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className={`fixed bottom-0 left-0 right-0 z-50 settings-drawer rounded-t-2xl transition-transform duration-300 ease-out ${
          isOpen ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ maxHeight: "80vh" }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div
            className="w-10 h-1 rounded-full opacity-30"
            style={{ background: isDark ? "#F5F2EB" : "#1A1614" }}
          />
        </div>

        <div className="overflow-y-auto px-6 pb-8 pt-2" style={{ maxHeight: "calc(80vh - 40px)" }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold tracking-tight opacity-80">Settings</h2>
            <button
              onClick={onClose}
              className="opacity-40 hover:opacity-70 transition-opacity text-xl leading-none"
              aria-label="Close settings"
            >
              ×
            </button>
          </div>

          <div className="grid gap-5">
            {/* Text input */}
            <div>
              <label className="settings-label">Text</label>
              <textarea
                value={localText}
                onChange={(e) => setLocalText(e.target.value)}
                onBlur={handleTextSubmit}
                rows={3}
                className="settings-textarea"
                placeholder="Type or paste any text..."
              />
              <button
                onClick={handleTextSubmit}
                className="mt-2 settings-apply-btn"
              >
                Apply
              </button>
            </div>

            {/* Font picker */}
            <div>
              <label className="settings-label">Font</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FONTS.map((f) => (
                  <button
                    key={f.name}
                    onClick={() => onFontChange(f)}
                    className={`settings-font-btn ${font.name === f.name ? "settings-font-btn-active" : ""}`}
                    style={{ fontFamily: `"${f.family}", serif` }}
                  >
                    <span className="text-lg leading-tight">Aa</span>
                    <span className="text-[10px] mt-0.5 opacity-60 font-sans">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font size */}
            <div>
              <label className="settings-label">
                Font Size
                <span className="settings-value">{fontSize}px</span>
              </label>
              <input
                type="range"
                min={16}
                max={72}
                value={fontSize}
                onChange={(e) => onFontSizeChange(Number(e.target.value))}
                className="settings-range"
              />
            </div>

            {/* Paragraph width */}
            <div>
              <label className="settings-label">
                Text Width
                <span className="settings-value">{paragraphWidth}px</span>
              </label>
              <input
                type="range"
                min={200}
                max={800}
                step={10}
                value={paragraphWidth}
                onChange={(e) => onParagraphWidthChange(Number(e.target.value))}
                className="settings-range"
              />
            </div>

            {/* Gravity */}
            <div>
              <label className="settings-label">
                Gravity
                <span className="settings-value">{gravity.toFixed(1)}×</span>
              </label>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={gravity}
                onChange={(e) => onGravityChange(Number(e.target.value))}
                className="settings-range"
              />
            </div>

            {/* Bounciness */}
            <div>
              <label className="settings-label">
                Bounciness
                <span className="settings-value">{(bounciness * 100).toFixed(0)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={0.95}
                step={0.05}
                value={bounciness}
                onChange={(e) => onBouncinessChange(Number(e.target.value))}
                className="settings-range"
              />
            </div>

            {/* Toggles */}
            <div className="flex items-center justify-between">
              <label className="settings-label mb-0">Show Connections</label>
              <button
                onClick={() => onShowConnectionsChange(!showConnections)}
                className={`settings-toggle ${showConnections ? "settings-toggle-on" : "settings-toggle-off"}`}
                role="switch"
                aria-checked={showConnections}
              >
                <span className="settings-toggle-thumb" />
              </button>
            </div>
          </div>

          {/* Keyboard shortcuts */}
          <div className="mt-6 pt-5 border-t border-current border-opacity-10">
            <p className="settings-label mb-2">Keyboard Shortcuts</p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs opacity-50">
              {[
                ["1–7", "Switch modes"],
                ["R", "Reset"],
                ["Space", "Freeze all"],
                ["D", "Dark mode"],
                ["S", "Settings"],
                ["P", "Screenshot"],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center gap-2">
                  <kbd className="font-mono bg-current bg-opacity-10 px-1.5 py-0.5 rounded text-[10px]">
                    {key}
                  </kbd>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
