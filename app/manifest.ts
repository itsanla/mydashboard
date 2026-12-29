import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyDashboard",
    short_name: "MyDashboard",
    start_url: "/",
    display: "standalone",
    background_color: "#54485e",
    theme_color: "#54485e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
