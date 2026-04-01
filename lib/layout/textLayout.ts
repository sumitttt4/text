import { PhysicsChar } from "../physics/types";
import { FontDef, getFontString } from "./fonts";

export interface LayoutConfig {
  font: FontDef;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  paragraphWidth: number;
  alignment: "left" | "center" | "justify";
  textColor: string;
}

export interface LayoutResult {
  chars: PhysicsChar[];
  totalWidth: number;
  totalHeight: number;
  lines: string[];
}

function measureChar(
  ctx: CanvasRenderingContext2D,
  char: string,
  font: FontDef,
  fontSize: number
): number {
  ctx.font = getFontString(font, fontSize);
  return ctx.measureText(char).width;
}

function wrapText(
  words: string[],
  ctx: CanvasRenderingContext2D,
  font: FontDef,
  fontSize: number,
  letterSpacing: number,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let currentLine = "";
  const spaceWidth = measureChar(ctx, " ", font, fontSize);

  for (const word of words) {
    const testLine = currentLine ? currentLine + " " + word : word;
    let lineWidth = 0;
    for (const c of testLine) {
      lineWidth += measureChar(ctx, c, font, fontSize) + letterSpacing;
    }

    if (lineWidth > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines;
}

export function layoutText(
  text: string,
  config: LayoutConfig,
  canvasWidth: number,
  canvasHeight: number,
  ctx: CanvasRenderingContext2D,
  existingChars?: PhysicsChar[]
): LayoutResult {
  const {
    font,
    fontSize,
    lineHeight,
    letterSpacing,
    paragraphWidth,
    alignment,
    textColor,
  } = config;

  ctx.font = getFontString(font, fontSize);

  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines = wrapText(words, ctx, font, fontSize, letterSpacing, paragraphWidth);

  const chars: PhysicsChar[] = [];
  let id = 0;

  const totalHeight = lines.length * fontSize * lineHeight;
  const startY = (canvasHeight - totalHeight) / 2;
  const startX = (canvasWidth - paragraphWidth) / 2;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const y = startY + lineIdx * fontSize * lineHeight + fontSize;

    // Measure line width
    let lineWidth = 0;
    for (const c of line) {
      lineWidth += measureChar(ctx, c, font, fontSize) + letterSpacing;
    }

    let xOffset = 0;
    if (alignment === "center") {
      xOffset = (paragraphWidth - lineWidth) / 2;
    } else if (alignment === "justify" && lineIdx < lines.length - 1) {
      // Distribute extra space between words
      const words = line.split(" ");
      // Handled per-character below
    }

    let x = startX + xOffset;
    const lineChars = line.split("");

    // For justify, calculate extra space per gap
    let justifyExtra = 0;
    if (alignment === "justify" && lineIdx < lines.length - 1) {
      const wordCount = line.split(" ").length;
      if (wordCount > 1) {
        const spaceCount = wordCount - 1;
        justifyExtra = (paragraphWidth - lineWidth) / spaceCount;
      }
    }

    for (let ci = 0; ci < lineChars.length; ci++) {
      const char = lineChars[ci];
      const w = measureChar(ctx, char, font, fontSize);

      // Find or reuse existing char for smooth transitions
      const existing = existingChars?.find((ec) => ec.id === id);

      const physChar: PhysicsChar = {
        id,
        char,
        x: existing?.x ?? x + w / 2,
        y: existing?.y ?? y - fontSize / 2,
        prevX: existing?.prevX ?? x + w / 2,
        prevY: existing?.prevY ?? y - fontSize / 2,
        vx: existing?.vx ?? 0,
        vy: existing?.vy ?? 0,
        rotation: existing?.rotation ?? 0,
        angularVel: existing?.angularVel ?? 0,
        mass: 1,
        homeX: x + w / 2,
        homeY: y - fontSize / 2,
        width: w + letterSpacing + 2,
        height: fontSize,
        freed: existing?.freed ?? false,
        frozen: existing?.frozen ?? false,
        connected: false,
        opacity: 1,
        scale: 1,
        color: textColor,
        trail: [],
        idleOffset: Math.random() * Math.PI * 2,
        idlePhase: 0,
        springVx: 0,
        springVy: 0,
        returning: existing?.returning ?? false,
      };

      chars.push(physChar);
      x += w + letterSpacing;

      if (char === " " && alignment === "justify") {
        x += justifyExtra;
      }

      id++;
    }

    // Add a space after each line (except last) for string continuity
    if (lineIdx < lines.length - 1) {
      const spaceW = measureChar(ctx, " ", font, fontSize);
      const existing = existingChars?.find((ec) => ec.id === id);
      chars.push({
        id,
        char: " ",
        x: existing?.x ?? x + spaceW / 2,
        y: existing?.y ?? y - fontSize / 2,
        prevX: existing?.prevX ?? x + spaceW / 2,
        prevY: existing?.prevY ?? y - fontSize / 2,
        vx: 0,
        vy: 0,
        rotation: 0,
        angularVel: 0,
        mass: 1,
        homeX: x + spaceW / 2,
        homeY: y - fontSize / 2,
        width: spaceW,
        height: fontSize,
        freed: existing?.freed ?? false,
        frozen: false,
        connected: false,
        opacity: 0,
        scale: 1,
        color: textColor,
        trail: [],
        idleOffset: Math.random() * Math.PI * 2,
        idlePhase: 0,
        springVx: 0,
        springVy: 0,
        returning: false,
      });
      id++;
    }
  }

  return {
    chars,
    totalWidth: paragraphWidth,
    totalHeight,
    lines,
  };
}
