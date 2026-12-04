import type {
  ChecklistItem,
  FleetMetrics,
  ParsedStoreInput,
  ReviewSentiment,
  TrackedApp,
} from "../types/store.ts";

const ISSUE_KEYWORDS = [
  "crash",
  "freeze",
  "bug",
  "slow",
  "lag",
  "broken",
  "error",
  "login",
  "battery",
  "drain",
  "fix",
  "failed",
  "stuck",
];

const POSITIVE_KEYWORDS = [
  "love",
  "great",
  "fast",
  "clean",
  "smooth",
  "best",
  "awesome",
  "helpful",
  "reliable",
  "amazing",
  "polished",
];

/**
 * Parses a pasted Apple App Store URL, Google Play Store URL,
 * numeric Apple track ID, or reverse-DNS Android package name.
 */
export function parseStoreIdentifier(rawInput: string): ParsedStoreInput {
  const input = rawInput.trim();
  if (!input) return { platform: "unknown", id: "" };

  // Apple App Store URL: https://apps.apple.com/us/app/whatsapp-messenger/id310633997
  const appleUrlMatch = input.match(/apps\.apple\.com\/[^\s]*\/id(\d+)/i);
  if (appleUrlMatch?.[1]) {
    return { platform: "ios", id: appleUrlMatch[1] };
  }

  // Google Play URL: https://play.google.com/store/apps/details?id=com.whatsapp
  const playUrlMatch = input.match(
    /play\.google\.com\/store\/apps\/details\?[^#\s]*\bid=([a-zA-Z0-9._]+)/i
  );
  if (playUrlMatch?.[1]) {
    return { platform: "android", id: playUrlMatch[1] };
  }

  // Raw numeric iOS Track ID (e.g. "310633997" or "id310633997")
  const iosIdMatch = input.match(/^(?:id)?(\d{6,12})$/i);
  if (iosIdMatch?.[1]) {
    return { platform: "ios", id: iosIdMatch[1] };
  }

  // Reverse-DNS Android package name (e.g. "com.whatsapp", "org.telegram.messenger")
  if (/^[a-z][a-z0-9_]*(\.[a-z0-9_]+){1,}$/i.test(input)) {
    return { platform: "android", id: input };
  }

  return { platform: "unknown", id: input };
}

export function classifyReviewSentiment(
  rating: number,
  text: string
): { sentiment: ReviewSentiment; keywords: string[] } {
  const lower = text.toLowerCase();
  const issueHits = ISSUE_KEYWORDS.filter((kw) => lower.includes(kw));
  const positiveHits = POSITIVE_KEYWORDS.filter((kw) => lower.includes(kw));

  if (rating <= 2 || (rating === 3 && issueHits.length > 0)) {
    return { sentiment: "issue", keywords: issueHits.slice(0, 3) };
  }
  if (rating >= 4 && issueHits.length === 0) {
    return { sentiment: "positive", keywords: positiveHits.slice(0, 3) };
  }
  return {
    sentiment: issueHits.length > positiveHits.length ? "issue" : "neutral",
    keywords: [...issueHits, ...positiveHits].slice(0, 3),
  };
}

export function compareMajorMinorVersion(
  v1?: string | null,
  v2?: string | null
): "aligned" | "drift" | "single-store" {
  if (!v1 || !v2) return "single-store";
  const normalize = (v: string) => {
    const clean = v.replace(/^v/i, "").trim();
    const parts = clean.split(".").slice(0, 2);
    return parts.join(".");
  };
  return normalize(v1) === normalize(v2) ? "aligned" : "drift";
}

export function daysSinceRelease(isoDate?: string | null, now = new Date()): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  const diffMs = now.getTime() - parsed;
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatCompactNumber(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return "—";
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function computeFleetMetrics(apps: TrackedApp[], now = new Date()): FleetMetrics {
  let weightedRatingSum = 0;
  let totalReviews = 0;
  let dualStoreCount = 0;
  let alignedCount = 0;
  let totalChecks = 0;
  let doneChecks = 0;
  let freshCount = 0;
  let watchCount = 0;
  let staleCount = 0;

  for (const app of apps) {
    const stores = [app.ios, app.android].filter(Boolean);
    let newestDays: number | null = null;

    for (const store of stores) {
      if (!store) continue;
      if (store.rating != null && store.ratingCount != null && store.ratingCount > 0) {
        weightedRatingSum += store.rating * store.ratingCount;
        totalReviews += store.ratingCount;
      } else if (store.rating != null) {
        weightedRatingSum += store.rating;
        totalReviews += 1;
      }

      const d = daysSinceRelease(store.releaseDate, now);
      if (d != null && (newestDays == null || d < newestDays)) {
        newestDays = d;
      }
    }

    if (newestDays == null || newestDays <= 30) freshCount += 1;
    else if (newestDays <= 90) watchCount += 1;
    else staleCount += 1;

    const parity = compareMajorMinorVersion(app.ios?.version, app.android?.version);
    if (parity !== "single-store") {
      dualStoreCount += 1;
      if (parity === "aligned") alignedCount += 1;
    }

    for (const item of app.checklist) {
      totalChecks += 1;
      if (item.done) doneChecks += 1;
    }
  }

  return {
    totalApps: apps.length,
    weightedAvgRating:
      totalReviews > 0 ? Number((weightedRatingSum / totalReviews).toFixed(2)) : 0,
    totalReviews,
    parityPercent:
      dualStoreCount > 0 ? Math.round((alignedCount / dualStoreCount) * 100) : 100,
    readinessPercent:
      totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0,
    freshCount,
    watchCount,
    staleCount,
  };
}

export function createDefaultChecklist(): ChecklistItem[] {
  return [
    {
      id: "privacy-manifest",
      platform: "ios",
      label: "iOS PrivacyInfo.xcprivacy manifest verified",
      category: "Compliance",
      done: true,
    },
    {
      id: "target-sdk-35",
      platform: "android",
      label: "Android targetSdkVersion 35+ & 16KB page alignment",
      category: "Compliance",
      done: true,
    },
    {
      id: "data-safety",
      platform: "both",
      label: "App Privacy / Play Data Safety forms synced",
      category: "Compliance",
      done: true,
    },
    {
      id: "dsym-mapping",
      platform: "both",
      label: "Crashlytics dSYM & ProGuard/R8 mapping uploaded",
      category: "Performance",
      done: true,
    },
    {
      id: "cold-start",
      platform: "both",
      label: "Cold start < 1.5s & 60/120fps scroll profile clean",
      category: "Performance",
      done: true,
    },
    {
      id: "screenshots-69",
      platform: "both",
      label: "6.9\" iPhone, iPad & Play feature graphics updated",
      category: "Store Assets",
      done: false,
    },
    {
      id: "release-notes",
      platform: "both",
      label: "Localized What's New changelog reviewed",
      category: "Store Assets",
      done: true,
    },
    {
      id: "staged-rollout",
      platform: "both",
      label: "Phased release / 10% staged rollout configured",
      category: "Release Ops",
      done: false,
    },
  ];
}

export function generateMarkdownReport(apps: TrackedApp[]): string {
  const metrics = computeFleetMetrics(apps);
  const dateStr = new Date().toISOString().slice(0, 10);

  const rows = apps.map((app) => {
    const iosText = app.ios
      ? `★ ${app.ios.rating?.toFixed(2) ?? "—"} (v${app.ios.version ?? "—"})`
      : "—";
    const androidText = app.android
      ? `★ ${app.android.rating?.toFixed(2) ?? "—"} (${app.android.downloads ?? "—"})`
      : "—";
    const parity = compareMajorMinorVersion(app.ios?.version, app.android?.version);
    const done = app.checklist.filter((c) => c.done).length;
    return `| **${app.name}** | ${app.category} | ${iosText} | ${androidText} | ${parity} | ${done}/${app.checklist.length} |`;
  });

  return [
    `# App Store Pulse — Fleet Telemetry Report (${dateStr})`,
    "",
    `- **Tracked Apps:** ${metrics.totalApps}`,
    `- **Weighted Fleet Rating:** ★ ${metrics.weightedAvgRating.toFixed(2)} (${formatCompactNumber(metrics.totalReviews)} reviews)`,
    `- **iOS / Android Version Parity:** ${metrics.parityPercent}%`,
    `- **Release Checklist Readiness:** ${metrics.readinessPercent}%`,
    "",
    "| App | Category | Apple App Store | Google Play | Parity | Checklist |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
    ...rows,
    "",
    "_Generated by [App Store Pulse](https://github.com/MIshaqButt/app-store-pulse)_",
  ].join("\n");
}
