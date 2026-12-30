import { NextResponse } from "next/server";

export function GET() {
  const manifest = {
    id: "/admin/",
    name: "REX Admin — Command Centre",
    short_name: "REX Admin",
    description: "Royal Estate Connect Admin Command Centre",
    start_url: "/admin/login",
    scope: "/admin",
    display: "standalone",
    background_color: "#0b1120",
    theme_color: "#0f172a",
    orientation: "portrait",
    icons: [
      {
        src: "/brand/app-icon.png",
        sizes: "247x248",
        type: "image/png",
        purpose: "any",
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
