export interface FontDef {
  name: string;
  family: string;
  googleName: string;
  weight: string;
  style: string;
  category: string;
}

export const FONTS: FontDef[] = [
  {
    name: "Playfair",
    family: "Playfair Display",
    googleName: "Playfair+Display:wght@700",
    weight: "700",
    style: "normal",
    category: "serif",
  },
  {
    name: "Libre Baskerville",
    family: "Libre Baskerville",
    googleName: "Libre+Baskerville:wght@700",
    weight: "700",
    style: "normal",
    category: "serif",
  },
  {
    name: "Space Grotesk",
    family: "Space Grotesk",
    googleName: "Space+Grotesk:wght@700",
    weight: "700",
    style: "normal",
    category: "sans-serif",
  },
  {
    name: "Space Mono",
    family: "Space Mono",
    googleName: "Space+Mono:wght@700",
    weight: "700",
    style: "normal",
    category: "monospace",
  },
  {
    name: "Abril Fatface",
    family: "Abril Fatface",
    googleName: "Abril+Fatface",
    weight: "400",
    style: "normal",
    category: "display",
  },
  {
    name: "Caveat",
    family: "Caveat",
    googleName: "Caveat:wght@700",
    weight: "700",
    style: "normal",
    category: "handwriting",
  },
];

export function getFontString(font: FontDef, size: number): string {
  return `${font.weight} ${size}px "${font.family}", serif`;
}

export function getGoogleFontsUrl(fonts: FontDef[]): string {
  const families = fonts.map((f) => f.googleName).join("&family=");
  return `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
}
