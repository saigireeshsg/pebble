import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pebble",
    short_name: "Pebble",
    description: "Voice-first assessments for Grades 6-8",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f5fa",
    theme_color: "#7c5cff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
