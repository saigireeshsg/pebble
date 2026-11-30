import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pebble",
  description: "Voice-first viva assessments for Grades 6-8",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7c5cff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
