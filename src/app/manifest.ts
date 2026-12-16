import type { MetadataRoute } from "next";

/**
 * Web app manifest for the Payroll (Paie) app — makes it installable and launchable offline.
 * Its own identity and icons (payroll-logo); HRM ships its own separate manifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KSM Paie",
    short_name: "KSM Paie",
    description: "Back-office de paie multi-tenant — KSM Paie",
    id: "/?app=paie",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#faf7f2",
    theme_color: "#ED5B20",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
