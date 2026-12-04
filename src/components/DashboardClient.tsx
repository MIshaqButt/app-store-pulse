"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Github,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { DEMO_FLEET } from "@/data/demoFleet";
import {
  compareMajorMinorVersion,
  computeFleetMetrics,
  formatCompactNumber,
  generateMarkdownReport,
} from "@/lib/storeParsers";
import type { StoreSnapshot, TrackedApp } from "@/types/store";
import { TelemetryCharts } from "@/components/TelemetryCharts";
import { AppInspectorPanel } from "@/components/AppInspectorPanel";
import { AddAppModal } from "@/components/AddAppModal";

const STORAGE_KEY = "app-store-pulse:fleet:v1";

export function DashboardClient() {
  const [apps, setApps] = useState<TrackedApp[]>(DEMO_FLEET);
  const [selectedId, setSelectedId] = useState<string>(DEMO_FLEET[0]?.id || "");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TrackedApp[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setApps(parsed);
          setSelectedId(parsed[0].id);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
    } catch {
      // Ignore storage write errors
    }
  }, [apps]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    apps.forEach((a) => set.add(a.category));
    return Array.from(set);
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (categoryFilter !== "All" && app.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        (app.iosId && app.iosId.includes(q)) ||
        (app.androidPackage && app.androidPackage.toLowerCase().includes(q))
      );
    });
  }, [apps, search, categoryFilter]);

  const selectedApp = useMemo(
    () => apps.find((a) => a.id === selectedId) || filteredApps[0] || null,
    [apps, selectedId, filteredApps]
  );

  const metrics = useMemo(() => computeFleetMetrics(apps), [apps]);

  const refreshSingleApp = async (app: TrackedApp): Promise<boolean> => {
    if (!app.iosId && !app.androidPackage) return false;
    setRefreshingId(app.id);
    try {
      const params = new URLSearchParams({ country: "us" });
      if (app.iosId) params.set("iosId", app.iosId);
      if (app.androidPackage) params.set("androidPackage", app.androidPackage);

      const res = await fetch(`/api/lookup?${params.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        ios?: StoreSnapshot | null;
        android?: StoreSnapshot | null;
      };

      if (!res.ok || !json.ok) return false;

      setApps((prev) =>
        prev.map((item) => {
          if (item.id !== app.id) return item;
          return {
            ...item,
            name: json.ios?.name || json.android?.name || item.name,
            ios: json.ios || item.ios,
            android: json.android || item.android,
            lastRefreshedAt: new Date().toISOString(),
          };
        })
      );
      return true;
    } catch {
      return false;
    } finally {
      setRefreshingId(null);
    }
  };

  const handleRefreshApp = async (app: TrackedApp) => {
    const ok = await refreshSingleApp(app);
    showToast(
      ok
        ? `Synced live App Store & Play telemetry for ${app.name}`
        : `Kept cached snapshot for ${app.name} (store throttled)`
    );
  };

  const handleSyncAll = async () => {
    setSyncingAll(true);
    let updated = 0;
    for (const app of apps) {
      const ok = await refreshSingleApp(app);
      if (ok) updated += 1;
    }
    setSyncingAll(false);
    showToast(`Live sync finished: ${updated}/${apps.length} apps updated`);
  };

  const handleAddApp = (newApp: TrackedApp) => {
    setApps((prev) => [newApp, ...prev]);
    setSelectedId(newApp.id);
    showToast(`Added ${newApp.name} with live store telemetry`);
  };

  const handleRemoveApp = (appId: string) => {
    setApps((prev) => {
      const next = prev.filter((a) => a.id !== appId);
      if (selectedId === appId) {
        setSelectedId(next[0]?.id || "");
      }
      return next;
    });
  };

  const handleToggleChecklist = (appId: string, itemId: string) => {
    setApps((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        return {
          ...app,
          checklist: app.checklist.map((item) =>
            item.id === itemId ? { ...item, done: !item.done } : item
          ),
        };
      })
    );
  };

  const handleCopyMarkdown = async () => {
    const md = generateMarkdownReport(apps);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2200);
      showToast("Markdown fleet telemetry report copied to clipboard");
    } catch {
      showToast("Could not access clipboard");
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(apps, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `app-store-pulse-fleet-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded fleet JSON snapshot");
  };

  const handleResetDemo = () => {
    setApps(DEMO_FLEET);
    setSelectedId(DEMO_FLEET[0].id);
    setSearch("");
    setCategoryFilter("All");
    showToast("Reset to default demo fleet");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Subtle Top Cyan Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(0,210,255,0.14),_transparent_65%)]" />

      {/* Top Command Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060910]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00d2ff] to-[#0284c7] text-[#060910] shadow-lg shadow-[#00d2ff]/20">
              <Activity className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                  App Store Pulse
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#00d2ff]/35 bg-[#00d2ff]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00d2ff]">
                  v1.0.0
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-400">
                Google Play &amp; Apple App Store Live Telemetry Command Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={syncingAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0c1322] px-3 py-2 text-xs font-bold text-slate-200 hover:border-[#00d2ff]/60 hover:text-[#00d2ff] disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {syncingAll ? "Syncing Fleet..." : "Refresh Live"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00d2ff] to-[#0284c7] px-3.5 py-2 text-xs font-extrabold text-[#060910] shadow-md shadow-[#00d2ff]/20 hover:brightness-110 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Add App</span>
            </button>

            <a
              href="https://github.com/MIshaqButt/app-store-pulse"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0c1322] px-3 py-2 text-xs font-bold text-slate-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span>Star</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#00d2ff]/40 bg-[#0c1322]/95 px-4 py-3 text-xs font-semibold text-cyan-200 shadow-2xl">
            <CheckCircle2 className="h-4 w-4 text-[#00d2ff] shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Executive KPI Strip */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-mono text-[11px] uppercase">Tracked Apps</span>
              <Layers className="h-4 w-4 text-[#00d2ff]" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-extrabold text-white">
              {metrics.totalApps}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              iOS &amp; Android Fleet
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-mono text-[11px] uppercase">Weighted Rating</span>
              <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-extrabold text-amber-400">
              {metrics.weightedAvgRating.toFixed(2)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Across {formatCompactNumber(metrics.totalReviews)} reviews
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-mono text-[11px] uppercase">Store Parity</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-extrabold text-emerald-400">
              {metrics.parityPercent}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              iOS / Android version match
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-mono text-[11px] uppercase">Release Ready</span>
              <CheckCircle2 className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-extrabold text-sky-400">
              {metrics.readinessPercent}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Store compliance checks
            </p>
          </div>

          <div className="col-span-2 md:col-span-1 rounded-2xl border border-slate-800/90 bg-[#0c1322]/90 p-4 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase text-slate-400">
              Export Reports
            </span>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] font-bold text-slate-200 hover:border-[#00d2ff]/60 hover:text-[#00d2ff] transition-colors"
              >
                {copiedReport ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
                MD
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] font-bold text-slate-200 hover:border-emerald-400/60 hover:text-emerald-300 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
            </div>
          </div>
        </section>

        {/* Charts + Badge Builder */}
        <TelemetryCharts
          apps={apps}
          metrics={metrics}
          selectedApp={selectedApp}
          onSelectApp={setSelectedId}
        />

        {/* Fleet List + Deep Inspector Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Fleet Controls & Cards */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search app name, bundle ID, or Track ID..."
                  className="w-full rounded-xl border border-slate-800 bg-[#0c1322] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#00d2ff] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleResetDemo}
                title="Reset demo fleet"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-[#0c1322] px-3 py-2.5 text-xs font-semibold text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    categoryFilter === cat
                      ? "bg-[#00d2ff] text-[#060910]"
                      : "border border-slate-800 bg-[#0c1322] text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* App Fleet Cards */}
            <div className="space-y-3">
              {filteredApps.map((app) => {
                const isSelected = selectedApp?.id === app.id;
                const parity = compareMajorMinorVersion(
                  app.ios?.version,
                  app.android?.version
                );
                const doneChecks = app.checklist.filter((c) => c.done).length;
                const iconUrl = app.ios?.iconUrl || app.android?.iconUrl;

                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedId(app.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedId(app.id);
                    }}
                    className={`group cursor-pointer rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? "border-[#00d2ff]/60 bg-[#0c1628] shadow-lg shadow-[#00d2ff]/10"
                        : "border-slate-800/90 bg-[#0c1322]/90 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {iconUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={iconUrl}
                            alt={app.name}
                            className="h-11 w-11 rounded-xl border border-slate-700/80 object-cover shrink-0 bg-slate-900"
                          />
                        ) : (
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold text-[#060910]"
                            style={{ backgroundColor: app.accentHex }}
                          >
                            {app.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white truncate">
                            {app.name}
                          </h3>
                          <p className="text-xs text-slate-400 truncate">
                            {app.category} ·{" "}
                            {app.android?.downloads
                              ? `${app.android.downloads} installs`
                              : app.ios?.bundleId || app.androidPackage}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            parity === "aligned"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : parity === "drift"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {parity === "aligned"
                            ? "ALIGNED"
                            : parity === "drift"
                              ? "DRIFT"
                              : "1 STORE"}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveApp(app.id);
                          }}
                          aria-label={`Remove ${app.name}`}
                          className="rounded-lg p-1.5 text-slate-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400 transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3.5 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-lg bg-[#060910]/90 px-2.5 py-2">
                        <p className="font-mono text-[10px] text-slate-500">iOS</p>
                        <p className="mt-0.5 font-mono font-bold text-sky-300">
                          {app.ios?.rating != null
                            ? `★ ${app.ios.rating.toFixed(2)}`
                            : "—"}{" "}
                          <span className="text-slate-500 font-normal">
                            {app.ios?.version ? `v${app.ios.version}` : ""}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#060910]/90 px-2.5 py-2">
                        <p className="font-mono text-[10px] text-slate-500">
                          Android
                        </p>
                        <p className="mt-0.5 font-mono font-bold text-emerald-300">
                          {app.android?.rating != null
                            ? `★ ${app.android.rating.toFixed(2)}`
                            : "—"}{" "}
                          <span className="text-slate-500 font-normal">
                            {app.android?.version ? `v${app.android.version}` : ""}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#060910]/90 px-2.5 py-2">
                        <p className="font-mono text-[10px] text-slate-500">
                          Checklist
                        </p>
                        <p className="mt-0.5 font-mono font-bold text-slate-200">
                          {doneChecks}/{app.checklist.length} ready
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredApps.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                  No apps match your search filter. Click <strong>Add App</strong> to
                  fetch live store telemetry for any app ID.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Deep App Inspector */}
          <div className="lg:col-span-6 lg:sticky lg:top-20">
            <AppInspectorPanel
              app={selectedApp}
              refreshingId={refreshingId}
              onRefreshApp={handleRefreshApp}
              onToggleChecklist={handleToggleChecklist}
            />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#060910] py-6 mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Built with Next.js 15, TypeScript &amp; Tailwind CSS v4 by{" "}
            <a
              href="https://mishaqbutt-portfolio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-300 hover:text-[#00d2ff]"
            >
              Muhammad Ishaq Butt
            </a>
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/MIshaqButt/app-store-pulse"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00d2ff]"
            >
              GitHub (MIT)
            </a>
            <a
              href="https://www.linkedin.com/in/mishaqbutt"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00d2ff]"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>

      <AddAppModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onAddApp={handleAddApp}
      />
    </div>
  );
}
