"use client";

import React, { useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import type { StoreSnapshot, TrackedApp } from "@/types/store";
import { createDefaultChecklist } from "@/lib/storeParsers";

interface AddAppModalProps {
  open: boolean;
  onClose: () => void;
  onAddApp: (app: TrackedApp) => void;
}

const ACCENT_PALETTE = [
  "#00D2FF",
  "#10B981",
  "#38BDF8",
  "#A855F7",
  "#F59E0B",
  "#EC4899",
];

export function AddAppModal({ open, onClose, onAddApp }: AddAppModalProps) {
  const [iosInput, setIosInput] = useState("");
  const [androidInput, setAndroidInput] = useState("");
  const [country, setCountry] = useState("us");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const extractCleanId = (raw: string, platform: "ios" | "android"): string => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (platform === "ios") {
      const m = trimmed.match(/id(\d+)/i) || trimmed.match(/^(\d+)$/);
      return m?.[1] || trimmed;
    }
    const m = trimmed.match(/\bid=([a-zA-Z0-9._]+)/i);
    return m?.[1] || trimmed;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const iosId = extractCleanId(iosInput, "ios");
    const androidPackage = extractCleanId(androidInput, "android");

    if (!iosId && !androidPackage) {
      setError("Enter at least one Apple App Store ID/URL or Google Play package/URL.");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ country });
      if (iosId) params.set("iosId", iosId);
      if (androidPackage) params.set("androidPackage", androidPackage);

      const res = await fetch(`/api/lookup?${params.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        ios?: StoreSnapshot | null;
        android?: StoreSnapshot | null;
        error?: string;
      };

      if (!res.ok || !json.ok || (!json.ios && !json.android)) {
        throw new Error(
          json.error || "Could not find live store telemetry for those IDs."
        );
      }

      const primary = json.ios || json.android!;
      const newApp: TrackedApp = {
        id: `app-${Date.now()}`,
        name: primary.name,
        category: primary.genre || "Mobile App",
        accentHex:
          ACCENT_PALETTE[Math.floor(Math.random() * ACCENT_PALETTE.length)],
        iosId: json.ios?.storeId || iosId || undefined,
        androidPackage: json.android?.storeId || androidPackage || undefined,
        ios: json.ios || undefined,
        android: json.android || undefined,
        checklist: createDefaultChecklist(),
        lastRefreshedAt: new Date().toISOString(),
      };

      onAddApp(newApp);
      setIosInput("");
      setAndroidInput("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0c1322] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00d2ff]">
              Live Store Lookup
            </p>
            <h2 className="text-lg font-extrabold text-white">
              Track Any iOS or Android App
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block font-mono text-xs font-semibold text-slate-300 mb-1.5">
              Apple App Store URL or Track ID
            </label>
            <input
              type="text"
              value={iosInput}
              onChange={(e) => setIosInput(e.target.value)}
              placeholder="e.g. 1477376905 or https://apps.apple.com/us/app/.../id1477376905"
              className="w-full rounded-xl border border-slate-700 bg-[#060910] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00d2ff] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs font-semibold text-slate-300 mb-1.5">
              Google Play URL or Package Name
            </label>
            <input
              type="text"
              value={androidInput}
              onChange={(e) => setAndroidInput(e.target.value)}
              placeholder="e.g. com.github.android or https://play.google.com/store/apps/details?id=..."
              className="w-full rounded-xl border border-slate-700 bg-[#060910] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="w-36">
              <label className="block font-mono text-xs font-semibold text-slate-300 mb-1.5">
                Storefront
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#060910] px-3 py-2 text-sm text-white focus:border-[#00d2ff] focus:outline-none"
              >
                <option value="us">United States (US)</option>
                <option value="gb">United Kingdom (GB)</option>
                <option value="ae">UAE (AE)</option>
                <option value="pk">Pakistan (PK)</option>
                <option value="de">Germany (DE)</option>
              </select>
            </div>

            <div className="flex-1 text-right pt-5">
              <button
                type="button"
                onClick={() => {
                  setIosInput("1477376905");
                  setAndroidInput("com.github.android");
                }}
                className="inline-flex items-center gap-1 font-mono text-xs text-cyan-400 hover:text-cyan-300"
              >
                <Search className="h-3.5 w-3.5" />
                Fill example (GitHub Mobile)
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00d2ff] to-[#0284c7] px-5 py-2.5 text-xs font-extrabold text-[#060910] hover:brightness-110 disabled:opacity-60 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching Live Telemetry...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Fetch &amp; Track App
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
