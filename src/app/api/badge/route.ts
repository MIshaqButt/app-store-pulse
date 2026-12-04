import {
  fetchAppleStoreSnapshot,
  fetchGooglePlaySnapshot,
} from "@/lib/storeFetcher";

export const runtime = "nodejs";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBadgeSvg(label: string, value: string, accent: string): string {
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);
  const labelWidth = Math.max(76, safeLabel.length * 7.2 + 20);
  const valueWidth = Math.max(92, safeValue.length * 7.2 + 22);
  const totalWidth = Math.round(labelWidth + valueWidth);
  const labelCenter = Math.round(labelWidth / 2);
  const valueCenter = Math.round(labelWidth + valueWidth / 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="24" role="img" aria-label="${safeLabel}: ${safeValue}">
  <linearGradient id="g" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".12"/>
    <stop offset="1" stop-opacity=".12"/>
  </linearGradient>
  <clipPath id="r"><rect width="${totalWidth}" height="24" rx="5" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${Math.round(labelWidth)}" height="24" fill="#0B1322"/>
    <rect x="${Math.round(labelWidth)}" width="${Math.round(valueWidth)}" height="24" fill="${accent}"/>
    <rect width="${totalWidth}" height="24" fill="url(#g)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="600">
    <text x="${labelCenter}" y="16">${safeLabel}</text>
    <text x="${valueCenter}" y="16" fill="#060910">${safeValue}</text>
  </g>
</svg>`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const store = (searchParams.get("store") || "ios").toLowerCase();
  const id = (searchParams.get("id") || "310633997").trim();
  const country = (searchParams.get("country") || "us").toLowerCase();

  const snapshot =
    store === "android"
      ? await fetchGooglePlaySnapshot(id, country)
      : await fetchAppleStoreSnapshot(id, country);

  const label = store === "android" ? "Google Play" : "App Store";
  const accent = store === "android" ? "#34D399" : "#38BDF8";

  const value = snapshot
    ? [
        snapshot.rating != null ? `★ ${snapshot.rating.toFixed(1)}` : null,
        snapshot.version ? `v${snapshot.version}` : snapshot.downloads || null,
      ]
        .filter(Boolean)
        .join(" · ") || "Live"
    : "Unavailable";

  const svg = renderBadgeSvg(label, value, accent);

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
    },
  });
}
