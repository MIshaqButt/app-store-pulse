import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyReviewSentiment,
  compareMajorMinorVersion,
  computeFleetMetrics,
  formatBytes,
  formatCompactNumber,
  generateMarkdownReport,
  parseStoreIdentifier,
} from "../src/lib/storeParsers.ts";
import { DEMO_FLEET } from "../src/data/demoFleet.ts";

test("parseStoreIdentifier parses Apple App Store URLs and numeric IDs", () => {
  assert.deepEqual(
    parseStoreIdentifier(
      "https://apps.apple.com/us/app/whatsapp-messenger/id310633997"
    ),
    { platform: "ios", id: "310633997" }
  );
  assert.deepEqual(parseStoreIdentifier("1232780281"), {
    platform: "ios",
    id: "1232780281",
  });
});

test("parseStoreIdentifier parses Google Play URLs and package names", () => {
  assert.deepEqual(
    parseStoreIdentifier(
      "https://play.google.com/store/apps/details?id=com.whatsapp&hl=en"
    ),
    { platform: "android", id: "com.whatsapp" }
  );
  assert.deepEqual(parseStoreIdentifier("org.telegram.messenger"), {
    platform: "android",
    id: "org.telegram.messenger",
  });
});

test("classifyReviewSentiment detects positive, neutral, and issue reviews", () => {
  const issue = classifyReviewSentiment(
    2,
    "App crashes on login and causes battery drain"
  );
  assert.equal(issue.sentiment, "issue");
  assert.ok(issue.keywords.includes("crash"));
  assert.ok(issue.keywords.includes("login"));

  const positive = classifyReviewSentiment(
    5,
    "Super fast, clean and smooth UI!"
  );
  assert.equal(positive.sentiment, "positive");
  assert.ok(positive.keywords.includes("fast"));
});

test("compareMajorMinorVersion detects aligned vs drift vs single-store", () => {
  assert.equal(compareMajorMinorVersion("2.48.0", "2.48.3"), "aligned");
  assert.equal(compareMajorMinorVersion("2.48.0", "2.47.4"), "drift");
  assert.equal(compareMajorMinorVersion("2.48.0", null), "single-store");
});

test("formatCompactNumber and formatBytes format telemetry metrics cleanly", () => {
  assert.equal(formatCompactNumber(15_240_000), "15.2M");
  assert.equal(formatCompactNumber(1_500_000_000), "1.5B");
  assert.equal(formatCompactNumber(4200), "4.2K");
  assert.equal(formatBytes(104_857_600), "100.0 MB");
});

test("computeFleetMetrics and generateMarkdownReport produce valid fleet telemetry", () => {
  const metrics = computeFleetMetrics(
    DEMO_FLEET,
    new Date("2026-12-04T12:00:00.000Z")
  );
  assert.equal(metrics.totalApps, DEMO_FLEET.length);
  assert.ok(metrics.weightedAvgRating > 4.0 && metrics.weightedAvgRating <= 5.0);
  assert.ok(metrics.totalReviews > 100_000_000);
  assert.ok(metrics.parityPercent >= 0 && metrics.parityPercent <= 100);

  const md = generateMarkdownReport(DEMO_FLEET);
  assert.ok(md.includes("# App Store Pulse — Fleet Telemetry Report"));
  assert.ok(md.includes("WhatsApp Messenger"));
  assert.ok(md.includes("Notion: Notes, Tasks, AI"));
});
