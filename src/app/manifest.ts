import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CocokIn",
    short_name: "CocokIn",
    description: "Rekomendasi tempat yang paling cocok dengan preferensimu.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1d55f0",
    orientation: "portrait",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
