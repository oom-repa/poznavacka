import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Poznávačka přírody",
    short_name: "Poznávačka",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8ef",
    theme_color: "#059669",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
