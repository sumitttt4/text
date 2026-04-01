import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Textflow — Physics Text Playground",
  description:
    "An open-source interactive experiment where text behaves like a physical material. Drag, explode, magnetize, and vortex your words.",
  openGraph: {
    title: "Textflow — Physics Text Playground",
    description:
      "An open-source interactive experiment where text behaves like a physical material.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Libre+Baskerville:wght@700&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@700&family=Abril+Fatface&family=Caveat:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full overflow-hidden antialiased">{children}</body>
    </html>
  );
}
