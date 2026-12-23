import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "INTELLIGENCE OS", short_name: "Intelligence", start_url: "/", display: "standalone", background_color: "#0a0b0a", theme_color: "#0a0b0a", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] }; }
