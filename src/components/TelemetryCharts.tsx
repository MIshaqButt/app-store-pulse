"use client";

import React, { useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import type { FleetMetrics, TrackedApp } from "@/types/store";

interface TelemetryChartsProps {
  apps: TrackedApp[];
  metrics: FleetMetrics;
  selectedApp: TrackedApp | null;
  onSelectApp: (id: string) => void;
}

export function TelemetryCharts({
  apps,
  metrics,
  selectedApp,
  onSelectApp,
}: TelemetryChartsProps) {
  const [badgeStore, setBadgeStore] = useState<"ios" | "android">("ios");
  const [copiedBadge, setCopiedBadge] = useState(false);

  const badgeId =
    badgeStore === "ios"
      ? selectedApp?.iosId || "310633997"
      : selectedApp?.androidPackage || "com.whatsapp";

  const badgeOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://app-store-pulse.vercel.app";

  const badgePath = `/api/badge?store=${badgeStore}&id=${encodeURIComponent(badgeId)}`;
  const badgeMarkdown = `![${badgeStore === "ios" ? "App Store" : "Google Play"} Rating](${badgeOrigin}${badgePath})`;

  const handleCopyBadge = async () => {
    try {
      await navigator.clipboard.writeText(badgeMarkdown);
      setCopiedBadge(true);
      setTimeout(() => setCopiedBadge(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const totalFreshness = Math.max(
    1,
    metrics.freshCount + metrics.watchCount + metrics.staleCount
  );
  const freshPct = Math.round((metrics.freshCount / totalFreshness) * 100);
  const watchPct = Math.round((metrics.watchCount / totalFreshness) * 100);
  const stalePct = Math.max(0, 100 - freshPct - watchPct);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: iOS vs Android Rating Comparison Bar Chart */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00d2ff]">
              Cross-Store Rating Benchmark
            </p>
            <h2 className="text-base font-bold text-white">
              Apple App Store vs. Google Play
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
              iOS App Store
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
              Google Play
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {apps.slice(0, 6).map((app) => {
            const iosRating = app.ios?.rating ?? 0;
            const androidRating = app.android?.rating ?? 0;
            const isSelected = selectedApp?.id === app.id;

            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onSelectApp(app.id)}
                className={`w-full text-left rounded-xl border p-2.5 transition-all ${
                  isSelected
                    ? "border-[#00d2ff]/50 bg-[#00d2ff]/8"
                    : "border-transparent hover:border-slate-800 hover:bg-slate-900/50"
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-200 truncate pr-2">
                    {app.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    iOS {iosRating ? iosRating.toFixed(2) : "—"} · Play{" "}
                    {androidRating ? androidRating.toFixed(2) : "—"}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0284c7] to-[#38bdf8] transition-all duration-500"
                      style={{ width: `${Math.min(100, (iosRating / 5) * 100)}%` }}
                    />
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (androidRating / 5) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Freshness Distribution + Embeddable Live SVG Badge Builder */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        {/* Release Freshness Card */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00d2ff]">
            Release Cadence Health
          </p>
          <h2 className="text-base font-bold text-white">
            Store Freshness Distribution
          </h2>

          <div className="mt-4 h-3 w-full rounded-full bg-slate-900 overflow-hidden flex">
            <div
              className="h-full bg-emerald-400 transition-all"
              style={{ width: `${freshPct}%` }}
              title={`Fresh (<30d): ${metrics.freshCount}`}
            />
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: `${watchPct}%` }}
              title={`Watch (30-90d): ${metrics.watchCount}`}
            />
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${stalePct}%` }}
              title={`Stale (>90d): ${metrics.staleCount}`}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5">
              <p className="font-mono text-lg font-extrabold text-emerald-400">
                {metrics.freshCount}
              </p>
              <p className="text-[11px] text-slate-400">Fresh (&lt;30d)</p>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5">
              <p className="font-mono text-lg font-extrabold text-amber-400">
                {metrics.watchCount}
              </p>
              <p className="text-[11px] text-slate-400">Watch (30–90d)</p>
            </div>
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-2.5">
              <p className="font-mono text-lg font-extrabold text-rose-400">
                {metrics.staleCount}
              </p>
              <p className="text-[11px] text-slate-400">Stale (&gt;90d)</p>
            </div>
          </div>
        </div>

        {/* Live README SVG Badge Builder */}
        <div className="flex-1 rounded-2xl border border-[#00d2ff]/25 bg-gradient-to-br from-[#0c1322] to-[#0a1929] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#00d2ff]" />
              <h2 className="text-sm font-bold text-white">
                Embeddable Live README Badge
              </h2>
            </div>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setBadgeStore("ios")}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                  badgeStore === "ios"
                    ? "bg-[#38bdf8] text-[#060910]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                iOS
              </button>
              <button
                type="button"
                onClick={() => setBadgeStore("android")}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                  badgeStore === "android"
                    ? "bg-emerald-400 text-[#060910]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Play
              </button>
            </div>
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            Drop a live self-hosted store rating &amp; version badge into any GitHub{" "}
            <code className="text-cyan-300">README.md</code>:
          </p>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#060910] px-3.5 py-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badgePath}
              alt="Live App Store Pulse SVG Badge"
              className="h-6"
            />
            <button
              type="button"
              onClick={handleCopyBadge}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#00d2ff]/60 hover:text-[#00d2ff] transition-colors"
            >
              {copiedBadge ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy MD
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
