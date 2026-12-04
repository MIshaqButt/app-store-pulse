"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";
import type { StoreSnapshot, TrackedApp } from "@/types/store";
import {
  compareMajorMinorVersion,
  daysSinceRelease,
  formatBytes,
  formatCompactNumber,
} from "@/lib/storeParsers";

interface AppInspectorPanelProps {
  app: TrackedApp | null;
  refreshingId: string | null;
  onRefreshApp: (app: TrackedApp) => void;
  onToggleChecklist: (appId: string, itemId: string) => void;
}

function StoreCard({
  snapshot,
  label,
  accentClass,
}: {
  snapshot?: StoreSnapshot;
  label: string;
  accentClass: string;
}) {
  if (!snapshot) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-4 text-center">
        <p className="text-xs font-semibold text-slate-400">{label}</p>
        <p className="mt-1 text-[11px] text-slate-500">Not linked for this app</p>
      </div>
    );
  }

  const daysAgo = daysSinceRelease(snapshot.releaseDate);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#080e1a] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${accentClass}`}
        >
          {label}
        </span>
        <a
          href={snapshot.storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-[#00d2ff] transition-colors"
        >
          Open Store
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-slate-900/80 p-2.5">
          <p className="text-[10px] font-mono uppercase text-slate-500">Rating</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-amber-400">
            <Star className="h-3.5 w-3.5 fill-current" />
            {snapshot.rating != null ? snapshot.rating.toFixed(2) : "—"}
          </p>
        </div>
        <div className="rounded-lg bg-slate-900/80 p-2.5">
          <p className="text-[10px] font-mono uppercase text-slate-500">Reviews</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-white">
            {formatCompactNumber(snapshot.ratingCount)}
          </p>
        </div>
        <div className="rounded-lg bg-slate-900/80 p-2.5">
          <p className="text-[10px] font-mono uppercase text-slate-500">Version</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-cyan-300 truncate">
            {snapshot.version ? `v${snapshot.version}` : "—"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-400 pt-1">
        <div className="flex justify-between">
          <span className="text-slate-500">ID:</span>
          <span className="font-mono text-slate-300 truncate max-w-[140px]">
            {snapshot.storeId}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">
            {snapshot.platform === "android" ? "Installs:" : "Size:"}
          </span>
          <span className="font-mono text-slate-300">
            {snapshot.platform === "android"
              ? snapshot.downloads || "—"
              : formatBytes(snapshot.fileSizeBytes)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Min OS:</span>
          <span className="font-mono text-slate-300">
            {snapshot.minOsVersion || "Standard"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Updated:</span>
          <span className="font-mono text-slate-300">
            {daysAgo != null ? `${daysAgo}d ago` : "Live"}
          </span>
        </div>
      </div>

      {snapshot.releaseNotes && (
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 p-2.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mb-1">
            Latest Release Notes
          </p>
          <p className="text-xs leading-relaxed text-slate-300 line-clamp-3">
            {snapshot.releaseNotes}
          </p>
        </div>
      )}
    </div>
  );
}

export function AppInspectorPanel({
  app,
  refreshingId,
  onRefreshApp,
  onToggleChecklist,
}: AppInspectorPanelProps) {
  const [tab, setTab] = useState<"overview" | "reviews" | "checklist">("overview");

  if (!app) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#0c1322]/90 p-8 text-center">
        <Smartphone className="h-8 w-8 text-slate-600 mx-auto" />
        <p className="mt-3 text-sm font-semibold text-slate-300">
          Select an app from your fleet to inspect live telemetry
        </p>
      </div>
    );
  }

  const parity = compareMajorMinorVersion(app.ios?.version, app.android?.version);
  const reviews = app.ios?.reviews ?? [];
  const doneCount = app.checklist.filter((c) => c.done).length;
  const checklistPct = Math.round((doneCount / Math.max(1, app.checklist.length)) * 100);
  const isLive = Boolean(app.ios?.liveVerified || app.android?.liveVerified);
  const iconUrl = app.ios?.iconUrl || app.android?.iconUrl;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/95 p-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {iconUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={iconUrl}
              alt={app.name}
              className="h-12 w-12 rounded-2xl border border-slate-700 object-cover shrink-0 bg-slate-900"
            />
          ) : (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-mono text-base font-extrabold text-[#060910]"
              style={{ backgroundColor: app.accentHex }}
            >
              {app.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-extrabold text-white truncate">
                {app.name}
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                  isLive
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {isLive ? "LIVE API" : "DEMO SNAPSHOT"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {app.ios?.developer || app.android?.developer || app.category} ·{" "}
              {app.category}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRefreshApp(app)}
          disabled={refreshingId === app.id}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#00d2ff]/40 bg-[#00d2ff]/10 px-3 py-2 text-xs font-bold text-[#00d2ff] hover:bg-[#00d2ff]/20 disabled:opacity-60 transition-colors shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshingId === app.id ? "animate-spin" : ""}`}
          />
          {refreshingId === app.id ? "Syncing..." : "Sync Live"}
        </button>
      </div>

      {/* Parity Banner */}
      <div
        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
          parity === "aligned"
            ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-300"
            : parity === "drift"
              ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
              : "border-slate-700 bg-slate-900/70 text-slate-300"
        }`}
      >
        <span className="inline-flex items-center gap-2 font-semibold">
          {parity === "drift" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldCheck className="h-4 w-4 shrink-0" />
          )}
          {parity === "aligned"
            ? "iOS & Android versions are aligned on the same major.minor release."
            : parity === "drift"
              ? `Version drift detected: iOS v${app.ios?.version} vs Android v${app.android?.version}`
              : "Single-store app — link both stores for cross-platform parity tracking."}
        </span>
      </div>

      {/* Inspector Tabs */}
      <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#060910] p-1">
        {(
          [
            { id: "overview", label: "Store Parity" },
            { id: "reviews", label: `Reviews (${reviews.length})` },
            { id: "checklist", label: `Release Checklist (${checklistPct}%)` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === item.id
                ? "bg-[#00d2ff] text-[#060910]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4">
          <StoreCard
            snapshot={app.ios}
            label="Apple App Store (iOS)"
            accentClass="bg-sky-500/15 text-sky-300 border border-sky-500/30"
          />
          <StoreCard
            snapshot={app.android}
            label="Google Play Store (Android)"
            accentClass="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
          />
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {reviews.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#080e1a] p-6 text-center">
              <MessageSquareText className="h-6 w-6 text-slate-600 mx-auto" />
              <p className="mt-2 text-xs text-slate-400">
                Click <strong>Sync Live</strong> to pull the latest App Store customer
                reviews with automatic sentiment &amp; issue tagging.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-800 bg-[#080e1a] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {rev.rating}
                    </span>
                    <span className="text-xs font-bold text-white truncate">
                      {rev.title}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0 ${
                      rev.sentiment === "positive"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : rev.sentiment === "issue"
                          ? "bg-rose-500/15 text-rose-300"
                          : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {rev.sentiment}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">{rev.body}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                  <span>
                    {rev.author} · v{rev.version}
                  </span>
                  {rev.keywords.length > 0 && (
                    <div className="flex items-center gap-1">
                      {rev.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-slate-900 border border-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "checklist" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Store Submission Readiness ({doneCount}/{app.checklist.length})
            </span>
            <span className="font-mono font-bold text-[#00d2ff]">
              {checklistPct}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00d2ff] to-emerald-400 transition-all duration-300"
              style={{ width: `${checklistPct}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {app.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleChecklist(app.id, item.id)}
                className={`w-full flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                  item.done
                    ? "border-emerald-500/25 bg-emerald-500/5 text-slate-300"
                    : "border-slate-800 bg-[#080e1a] text-slate-200 hover:border-slate-700"
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-medium ${
                      item.done ? "line-through text-slate-500" : "text-slate-200"
                    }`}
                  >
                    {item.label}
                  </p>
                  <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-slate-500">
                    <span>{item.category}</span>
                    <span>·</span>
                    <span className="uppercase">{item.platform}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
