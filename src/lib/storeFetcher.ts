import type { StoreReview, StoreSnapshot } from "@/types/store";
import { classifyReviewSentiment } from "@/lib/storeParsers";

interface ITunesLookupResult {
  trackId?: number;
  bundleId?: string;
  trackName?: string;
  artistName?: string;
  artworkUrl512?: string;
  artworkUrl100?: string;
  primaryGenreName?: string;
  averageUserRating?: number;
  userRatingCount?: number;
  version?: string;
  minimumOsVersion?: string;
  fileSizeBytes?: string;
  formattedPrice?: string;
  currentVersionReleaseDate?: string;
  releaseNotes?: string;
  trackViewUrl?: string;
}

interface ITunesRssEntry {
  id?: { label?: string };
  author?: { name?: { label?: string } };
  "im:rating"?: { label?: string };
  "im:version"?: { label?: string };
  title?: { label?: string };
  content?: { label?: string };
  updated?: { label?: string };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\\u0026/g, "&")
    .replace(/\\"/g, '"');
}

export async function fetchAppleStoreReviews(
  trackId: string,
  country = "us"
): Promise<StoreReview[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/${encodeURIComponent(country)}/rss/customerreviews/id=${encodeURIComponent(trackId)}/sortBy=mostRecent/json`,
      {
        headers: { "User-Agent": "AppStorePulse/1.0" },
        next: { revalidate: 1800 },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      feed?: { entry?: ITunesRssEntry[] | ITunesRssEntry };
    };
    const rawEntries = data.feed?.entry;
    if (!rawEntries) return [];
    const list = Array.isArray(rawEntries) ? rawEntries : [rawEntries];

    return list
      .filter((entry) => Boolean(entry.content?.label && entry["im:rating"]?.label))
      .slice(0, 8)
      .map((entry, idx) => {
        const rating = Number(entry["im:rating"]?.label ?? 5);
        const title = entry.title?.label?.trim() || "App Review";
        const body = entry.content?.label?.trim() || "";
        const { sentiment, keywords } = classifyReviewSentiment(
          rating,
          `${title} ${body}`
        );
        return {
          id: entry.id?.label || `rev-${trackId}-${idx}`,
          author: entry.author?.name?.label || "App Store User",
          rating: Number.isFinite(rating) ? rating : 5,
          title,
          body,
          version: entry["im:version"]?.label || "—",
          updatedAt: entry.updated?.label || new Date().toISOString(),
          sentiment,
          keywords,
        };
      });
  } catch {
    return [];
  }
}

export async function fetchAppleStoreSnapshot(
  trackIdOrBundle: string,
  country = "us"
): Promise<StoreSnapshot | null> {
  const isNumeric = /^\d+$/.test(trackIdOrBundle.trim());
  const param = isNumeric
    ? `id=${encodeURIComponent(trackIdOrBundle.trim())}`
    : `bundleId=${encodeURIComponent(trackIdOrBundle.trim())}`;

  try {
    const res = await fetch(
      `https://itunes.apple.com/lookup?${param}&country=${encodeURIComponent(country)}`,
      {
        headers: { "User-Agent": "AppStorePulse/1.0" },
        next: { revalidate: 1800 },
      }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      resultCount?: number;
      results?: ITunesLookupResult[];
    };
    const app = json.results?.[0];
    if (!app || !app.trackId) return null;

    const reviews = await fetchAppleStoreReviews(String(app.trackId), country);

    return {
      platform: "ios",
      storeId: String(app.trackId),
      bundleId: app.bundleId,
      name: app.trackName || trackIdOrBundle,
      developer: app.artistName || "Unknown Developer",
      iconUrl: app.artworkUrl512 || app.artworkUrl100 || "",
      genre: app.primaryGenreName || "App",
      rating:
        typeof app.averageUserRating === "number"
          ? Number(app.averageUserRating.toFixed(2))
          : null,
      ratingCount:
        typeof app.userRatingCount === "number" ? app.userRatingCount : null,
      version: app.version || null,
      minOsVersion: app.minimumOsVersion ? `iOS ${app.minimumOsVersion}+` : null,
      fileSizeBytes: app.fileSizeBytes ? Number(app.fileSizeBytes) : null,
      priceLabel: app.formattedPrice || "Free",
      releaseDate: app.currentVersionReleaseDate || null,
      releaseNotes: app.releaseNotes || null,
      storeUrl:
        app.trackViewUrl ||
        `https://apps.apple.com/${country}/app/id${app.trackId}`,
      liveVerified: true,
      fetchedAt: new Date().toISOString(),
      reviews,
    };
  } catch {
    return null;
  }
}

export async function fetchGooglePlaySnapshot(
  packageId: string,
  country = "us"
): Promise<StoreSnapshot | null> {
  const cleanId = packageId.trim();
  const storeUrl = `https://play.google.com/store/apps/details?id=${encodeURIComponent(cleanId)}&hl=en&gl=${encodeURIComponent(country)}`;

  try {
    const res = await fetch(storeUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;

    const html = await res.text();
    if (!html || html.length < 1000) return null;

    // Extract JSON-LD SoftwareApplication metadata when present
    let ldJson: Record<string, unknown> | null = null;
    const ldMatch = html.match(
      /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i
    );
    if (ldMatch?.[1]) {
      try {
        ldJson = JSON.parse(ldMatch[1]) as Record<string, unknown>;
      } catch {
        ldJson = null;
      }
    }

    const ogTitle =
      html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] || "";
    const ogImage =
      html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1] || "";

    const rawName =
      (typeof ldJson?.name === "string" ? ldJson.name : "") ||
      ogTitle.replace(/\s*-\s*Apps on Google Play$/i, "").trim() ||
      cleanId;

    const aggregateRating = ldJson?.aggregateRating as
      | { ratingValue?: number | string; ratingCount?: number | string }
      | undefined;

    const parsedRating = aggregateRating?.ratingValue
      ? Number(Number(aggregateRating.ratingValue).toFixed(2))
      : null;
    const parsedRatingCount = aggregateRating?.ratingCount
      ? Number(String(aggregateRating.ratingCount).replace(/,/g, ""))
      : null;

    const authorObj = ldJson?.author as { name?: string } | undefined;
    const developer = authorObj?.name || "Google Play Developer";

    const genre =
      typeof ldJson?.applicationCategory === "string"
        ? ldJson.applicationCategory
            .replace(/^GAME_/, "")
            .replace(/_/g, " ")
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : "Mobile App";

    // Extract install tier like "10M+", "1B+", "500K+"
    const downloadsMatch = html.match(/(\d+(?:\.\d+)?[KMB]\+)\s*<\/div>\s*<div[^>]*>Downloads/i)
      || html.match(/"(\d+(?:,\d+)*\+)"\s*,\s*\d+\s*,\s*\d+\s*,\s*"(\d+[KMB]\+)"/);
    const downloads = downloadsMatch?.[2] || downloadsMatch?.[1] || null;

    // Best-effort version extraction from embedded Play script payload
    const versionMatch = html.match(/\[\[\["(\d+\.\d+(?:\.\d+)?(?:\.\d+)?)"\]\]/);
    const version = versionMatch?.[1] || null;

    return {
      platform: "android",
      storeId: cleanId,
      bundleId: cleanId,
      name: decodeHtmlEntities(rawName),
      developer: decodeHtmlEntities(developer),
      iconUrl:
        (typeof ldJson?.image === "string" ? ldJson.image : "") || ogImage || "",
      genre,
      rating: Number.isFinite(parsedRating) ? parsedRating : null,
      ratingCount: Number.isFinite(parsedRatingCount) ? parsedRatingCount : null,
      version,
      downloads,
      priceLabel: "Free",
      releaseDate: null,
      releaseNotes: null,
      storeUrl,
      liveVerified: true,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
