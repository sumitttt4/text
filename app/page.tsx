"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, CanvasRef } from "../components/Canvas";
import { Toolbar } from "../components/Toolbar";
import { TopBar } from "../components/TopBar";
import { Settings } from "../components/Settings";
import { useKeyboard } from "../hooks/useKeyboard";
import { InteractionMode } from "../lib/physics/types";
import { FONTS, FontDef } from "../lib/layout/fonts";

const DEFAULT_TEXT =
  "The quick brown fox jumps over the lazy dog and the words begin to fall";

function useLocalStorage<T>(key: string, defaultValue: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored !== null) setValue(JSON.parse(stored) as T);
    } catch {}
  }, [key]);

  const setAndStore = useCallback(
    (v: T) => {
      setValue(v);
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {}
    },
    [key]
  );

  return [value, setAndStore];
}

export default function Home() {
  const canvasRef = useRef<CanvasRef>(null);
  const [mode, setMode] = useState<InteractionMode>("string");
  const [isDark, setIsDark] = useLocalStorage("tf-dark", false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [text, setText] = useState(DEFAULT_TEXT);
  const [font, setFont] = useState<FontDef>(FONTS[0]);
  const [fontSize, setFontSize] = useState(32);
  const [gravity, setGravity] = useState(1.0);
  const [bounciness, setBounciness] = useState(0.5);
  const [showConnections, setShowConnections] = useState(false);
  const [paragraphWidth, setParagraphWidth] = useState(560);

  // Parse URL params on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("t");
      if (t) setText(decodeURIComponent(t));
      const f = params.get("f");
      if (f) {
        const found = FONTS.find((font) => font.name === f);
        if (found) setFont(found);
      }
      const m = params.get("m");
      if (m) setMode(m as InteractionMode);
      const fs = params.get("fs");
      if (fs) setFontSize(Number(fs));
    } catch {}
  }, []);

  const handleShare = useCallback(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams({
      t: encodeURIComponent(text),
      f: font.name,
      m: mode,
      fs: fontSize.toString(),
    });
    const url = `${window.location.origin}${window.location.pathname}?${params}`;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        const toast = document.getElementById("tf-toast");
        if (toast) {
          toast.textContent = "Link copied!";
          toast.style.opacity = "1";
          setTimeout(() => {
            (toast as HTMLElement).style.opacity = "0";
          }, 2000);
        }
      })
      .catch(() => {
        window.prompt("Share this URL:", url);
      });
  }, [text, font, mode, fontSize]);

  const handleModeChange = useCallback((newMode: InteractionMode) => {
    setMode(newMode);
  }, []);

  const handleReset = useCallback(() => {
    canvasRef.current?.reset();
  }, []);

  const handleFreezeAll = useCallback(() => {
    canvasRef.current?.freezeAll();
  }, []);

  const handleScreenshot = useCallback(() => {
    canvasRef.current?.screenshot();
  }, []);

  const handleToggleDark = useCallback(() => {
    setIsDark(!isDark);
  }, [isDark, setIsDark]);

  const handleToggleSettings = useCallback(() => {
    setSettingsOpen((o) => !o);
  }, []);

  useKeyboard({
    onModeChange: handleModeChange,
    onReset: handleReset,
    onFreezeAll: handleFreezeAll,
    onToggleDark: handleToggleDark,
    onToggleSettings: handleToggleSettings,
    onScreenshot: handleScreenshot,
  });

  const bgColor = isDark ? "#1A1614" : "#F5F2EB";
  const fgColor = isDark ? "#F5F2EB" : "#1A1614";

  return (
    <main
      className="relative w-screen h-screen overflow-hidden"
      style={{
        background: bgColor,
        color: fgColor,
        transition: "background 0.3s, color 0.3s",
      }}
    >
      <Canvas
        ref={canvasRef}
        text={text}
        font={font}
        fontSize={fontSize}
        gravity={gravity}
        bounciness={bounciness}
        mode={mode}
        isDark={isDark}
        showConnections={showConnections}
        paragraphWidth={paragraphWidth}
      />

      <TopBar
        isDark={isDark}
        onToggleDark={handleToggleDark}
        onShare={handleShare}
        onReset={handleReset}
      />

      <Toolbar mode={mode} onModeChange={handleModeChange} />

      <button
        onClick={handleToggleSettings}
        title="Settings (S)"
        className="fixed bottom-6 right-5 z-40 topbar-btn"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      <Settings
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        text={text}
        onTextChange={(t) => {
          setText(t);
          setSettingsOpen(false);
        }}
        font={font}
        onFontChange={setFont}
        fontSize={fontSize}
        onFontSizeChange={setFontSize}
        gravity={gravity}
        onGravityChange={setGravity}
        bounciness={bounciness}
        onBouncinessChange={setBounciness}
        showConnections={showConnections}
        onShowConnectionsChange={setShowConnections}
        paragraphWidth={paragraphWidth}
        onParagraphWidthChange={setParagraphWidth}
        isDark={isDark}
      />

      <div
        id="tf-toast"
        className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-sm font-medium pointer-events-none"
        style={{
          opacity: 0,
          transition: "opacity 0.3s",
          background: fgColor,
          color: bgColor,
        }}
      />
    </main>
  );
}
