export type StorePlatform = "ios" | "android";

export type ReviewSentiment = "positive" | "neutral" | "issue";

export interface StoreReview {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  version: string;
  updatedAt: string;
  sentiment: ReviewSentiment;
  keywords: string[];
}

export interface StoreSnapshot {
  platform: StorePlatform;
  storeId: string;
  bundleId?: string;
  name: string;
  developer: string;
  iconUrl: string;
  genre: string;
  rating: number | null;
  ratingCount: number | null;
  version: string | null;
  downloads?: string | null;
  minOsVersion?: string | null;
  fileSizeBytes?: number | null;
  priceLabel: string;
  releaseDate?: string | null;
  releaseNotes?: string | null;
  storeUrl: string;
  liveVerified: boolean;
  fetchedAt: string;
  reviews?: StoreReview[];
}

export interface ChecklistItem {
  id: string;
  platform: "both" | "ios" | "android";
  label: string;
  category: "Compliance" | "Performance" | "Store Assets" | "Release Ops";
  done: boolean;
}

export interface TrackedApp {
  id: string;
  name: string;
  category: string;
  accentHex: string;
  iosId?: string;
  androidPackage?: string;
  ios?: StoreSnapshot;
  android?: StoreSnapshot;
  checklist: ChecklistItem[];
  lastRefreshedAt: string;
}

export interface ParsedStoreInput {
  platform: StorePlatform | "unknown";
  id: string;
}

export interface FleetMetrics {
  totalApps: number;
  weightedAvgRating: number;
  totalReviews: number;
  parityPercent: number;
  readinessPercent: number;
  freshCount: number;
  watchCount: number;
  staleCount: number;
}
