# App Store Pulse

> Open-source **Google Play & Apple App Store Telemetry Dashboard** built with **Next.js 15**, **TypeScript**, and **Tailwind CSS v4** — track live app ratings, iOS/Android version parity drift, sentiment-tagged App Store reviews, store compliance release checklists, and self-hosted SVG README badges with zero paid API keys.

[![Live Demo](https://img.shields.io/badge/Live_Demo-app--store--pulse.vercel.app-00D2FF?style=flat&logo=vercel&logoColor=white)](https://app-store-pulse.vercel.app)
[![CI](https://github.com/MIshaqButt/app-store-pulse/actions/workflows/ci.yml/badge.svg)](https://github.com/MIshaqButt/app-store-pulse/actions/workflows/ci.yml)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](./LICENSE)

---

## Why App Store Pulse?

After shipping **39+ production mobile apps** to Google Play and the Apple App Store, engineering leads constantly bounce between App Store Connect, Google Play Console, spreadsheets, and Slack just to answer five daily questions:

1. Are our **iOS and Android versions aligned**, or did one store drift behind?
2. What is our **weighted rating** across both stores right now?
3. Did the latest release trigger **crash / login / battery complaints** in recent reviews?
4. Are all **2026 store compliance items** (`PrivacyInfo.xcprivacy`, Android `targetSdk 35+`, 16KB page size, dSYM/R8 upload) checked off before rollout?
5. How do we embed a **live App Store / Google Play rating badge** in our GitHub `README.md`?

**App Store Pulse** solves all five in one fast, self-hostable dark dashboard — running out-of-the-box with zero API keys required.

---

## Key Features

- **Zero-Config Live Store Lookup (`/api/lookup`):** Paste any Apple App Store URL/Track ID (`310633997`) or Google Play URL/package name (`com.whatsapp`) to pull live ratings, versions, install tiers, file size, minimum OS, and release notes.
- **iOS vs. Android Parity Detection:** Automatically highlights `ALIGNED` vs. `DRIFT` when major.minor store versions diverge.
- **Live Customer Reviews + Sentiment Tagging:** Fetches Apple RSS customer reviews and automatically tags `positive`, `neutral`, or `issue` alongside issue keywords (`#crash`, `#login`, `#battery`, `#slow`).
- **Interactive Pre-Release Store Checklist:** 8 real Play Store & App Store submission checks persisted per app in `localStorage`.
- **Self-Hosted Live SVG README Badges (`/api/badge`):** Generate live rating & version SVG badges for any iOS or Android app and copy the Markdown snippet in one click.
- **1-Click Export:** Copy a formatted **Markdown Telemetry Report** (for Slack / GitHub Releases) or download a full **JSON fleet snapshot**.

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js 15 Dashboard<br/>(App Router + Tailwind v4)"] -->|GET /api/lookup| Lookup["Store Lookup API<br/>(Edge-Cached 30m)"]
    UI -->|GET /api/badge| Badge["Live SVG Badge Generator<br/>(Edge-Cached 60m)"]
    Lookup --> Apple["Apple iTunes Lookup API<br/>+ RSS Customer Reviews"]
    Lookup --> Play["Google Play Store<br/>Metadata Parser"]
    Badge --> Apple
    Badge --> Play
    UI <--> Local["localStorage Fleet State<br/>+ Checklists + MD/JSON Export"]
```

---

## Embeddable Live README Badges

Once deployed (e.g., on Vercel), embed live store badges directly in any `README.md`:

```markdown
![App Store Rating](https://app-store-pulse.vercel.app/api/badge?store=ios&id=310633997)
![Google Play Rating](https://app-store-pulse.vercel.app/api/badge?store=android&id=com.whatsapp)
```

---

## Quick Start

```bash
git clone https://github.com/MIshaqButt/app-store-pulse.git
cd app-store-pulse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the demo fleet loads immediately, and you can click **Refresh Live** or **Add App** to query any real iOS or Android app.

### Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm test            # Node 22 native unit test suite
npm run build       # Production Next.js 15 build
```

---

## Project Structure

```text
app-store-pulse/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── lookup/route.ts      # Live Apple App Store & Google Play telemetry API
│   │   │   └── badge/route.ts       # Embeddable live SVG README badge endpoint
│   │   ├── globals.css              # Tailwind CSS v4 dark telemetry tokens
│   │   ├── layout.tsx               # App Router root layout & metadata
│   │   └── page.tsx                 # Dashboard entry point
│   ├── components/
│   │   ├── DashboardClient.tsx      # Fleet command center, KPIs & export actions
│   │   ├── TelemetryCharts.tsx      # iOS vs Android rating chart & badge builder
│   │   ├── AppInspectorPanel.tsx    # Store parity, sentiment reviews & checklist
│   │   └── AddAppModal.tsx          # Paste any App Store / Play Store URL or ID
│   ├── data/demoFleet.ts            # Pre-loaded zero-config demo fleet
│   ├── lib/
│   │   ├── storeParsers.ts          # URL/ID parsing, parity, sentiment & MD export
│   │   └── storeFetcher.ts          # Live Apple iTunes, RSS & Google Play fetchers
│   └── types/store.ts               # Strict TypeScript domain models
├── tests/storeParsers.test.ts       # Unit tests (node:test)
└── .github/workflows/ci.yml         # Automated CI (typecheck + test + build)
```

---

## Author

Built by **Muhammad Ishaq Butt** — Senior Mobile Application Engineer (Flutter · Next.js · NestJS · AI) as **Day 2/14** of the Open-Source Shipping Sprint.

- **Portfolio:** [mishaqbutt-portfolio.vercel.app](https://mishaqbutt-portfolio.vercel.app)
- **GitHub:** [@MIshaqButt](https://github.com/MIshaqButt)
- **LinkedIn:** [linkedin.com/in/mishaqbutt](https://www.linkedin.com/in/mishaqbutt)
- **Medium:** [@ishaq.info1](https://medium.com/@ishaq.info1)

If this project saves your mobile team time, consider dropping a **star** on GitHub!

## License

MIT — see [LICENSE](./LICENSE).
