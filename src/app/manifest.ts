// Web app manifest: lets the site be installed on a phone or desktop with its own name and icon.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "lesson-hub",
    short_name: "lesson-hub",
    description: "Your own video courses, self-hosted.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7fb",
    theme_color: "#3730a3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
