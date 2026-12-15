# FearlessDesk C9 — LoL Macro Scouting & Hard Fearless Draft Coach

> Built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** — **Category 2: League of Legends (Macro Scouting & Draft Management System)**

**FearlessDesk C9** replaces static pre-match coaching spreadsheets with a real-time, broadcast-grade esports coaching cockpit built for **Cloud9 Kia** under **Hard Fearless Draft** rules. Powered directly by official **GRID Esports Telemetry** (**45 pro teams · 745 series · 1,697 valid matches** across LCK, LEC, LCS, and LTA 2025–2026) and official **Riot Data Dragon** champion portraits, it delivers live win-probability attribution, data-mined duo synergies & counter matchups, counterfactual target-ban stress testing, and interactive tactical map visualization.

---

## Live Preview Screenshots

### Hard Fearless Draft Room (Game 3 — 20 Champions Locked, Live Win Prob, Synergy/Counter Badges & 5v5 Role Matrix)
![FearlessDesk C9 — Game 3 Hard Fearless Draft Room](docs/screenshots/01-fearless-draft-g3.png)

### Macro Scouting Cockpit (What-If Target Ban Stress Test, Summoner's Rift Pressure Map & Macro DNA)
![FearlessDesk C9 — Macro Scout, What-If Ban Lab & Tactical Rift Map](docs/screenshots/02-macro-scout.png)

### Official GRID Head-to-Head Series Archive & Game 3+ Branching
![FearlessDesk C9 — Official GRID Series Archive](docs/screenshots/03-series-archive.png)

---

## Key Features

### 1. Broadcast-Grade BO3 / BO5 Hard Fearless Draft Room
- **Standard 20-Action Pro Draft & Phase Timeline**: Phase 1 Bans → Phase 1 Picks → Phase 2 Bans → Phase 2 Picks with live 20-step progress timeline, glowing active slots, side swapping, undo (`Ctrl+Z`), quick search (`/`), and one-click **`Demo Game 3 Fearless`** preset.
- **Data-Mined GRID Duo Synergy & Direct Counter Engine**: Mines all **1,697 official GRID pro games** at startup to surface real-world duo synergies (e.g., *Xayah + Rakan*, *Lucian + Nami*) and direct lane counter winrates directly on AI recommendation cards and the live draft signals panel.
- **6-Factor Explainable Win-Probability Engine**: Dynamically updates Blue/Red win projection on every Ban and Pick across six transparent coaching pillars: *Season Winrate Baseline*, *Side Selection Edge*, *Player Comfort & Mastery*, *Composition Balance*, *Fearless Pool Pressure*, and *GRID Synergy & Counters*.
- **Animated AI Auto-Draft Remaining**: Click **`AI Auto-Draft`** to watch the AI coach complete the remaining draft turn-by-turn with live win-probability trajectory animation.
- **5v5 Role-by-Role Fearless Matchup & Pool Matrix**: Side-by-side Top / Jungle / Mid / Bot / Support alignment comparing locked picks against remaining proven stage champion pools (`Healthy` / `Thin` / `Pinched`).
- **One-Click Coach Brief Export**: Generates and downloads a structured Markdown tactical brief (`.md`) ready for pre-game team huddles.

### 2. Automated Macro Scouting, What-If Ban Lab & Tactical Rift Map
- **What-If Target Ban Stress Test (`WhatIfBanLab`)**: Click 1–3 opponent signature champions to run a historical pick-split comparison — measuring opponent winrate in games *with* vs. *without* those picks (including Fearless Game 2–5 splits and observed fallback champions, while marking unavailable sample splits as `N/A`), with one-click **`Send Bans to Draft Room`** injection.
- **Summoner's Rift Early Pressure Map (`TacticalRiftMap`)**: Interactive SVG tactical map visualizing Void Grub / Rift Herald / Dragon pit control heat glow, Baron control rate, and Top/Mid/Bot turret plate pressure shares.
- **Head-to-Head Macro DNA Comparison**: Side-by-side tug-of-war telemetry bars pitting **Cloud9 Kia** directly against any scouted opponent across 6 core macro KPIs.
- **Data-Backed "How to Win" Anti-Strat Blueprints & Fearless Depth Curve**: Auto-synthesizes prioritized coaching actions citing exact sample sizes (`n=games`) alongside Game 1 → Game 4–5 Fearless winrate curves and 5-man active roster champion pools.

### 3. Official Series Archive & Fearless Branching
- Explores full Cloud9 Kia head-to-head archives (e.g., **Cloud9 Kia vs. LYON — 11 series, 30 games**) and imports Games 1–2 of any real series directly into the Draft Room to branch Game 3+ scenarios under authentic Fearless lockouts.

### 4. Global Multi-Language Support & Official Champion Portraits
- Built-in **English / 简体中文 / 한국어** switcher (auto-detects browser locale) covering the entire UI, cross-language champion search, localized AI rationales, and localized Markdown briefs.
- Official **Riot Data Dragon** champion square portraits served through a fast local caching proxy (`/api/icon/:key`).

---

## JetBrains Tooling Used

- **JetBrains WebStorm 2026.3.1**: Primary IDE for full-stack TypeScript architecture, strict type-checking (`tsconfig.app.json` & `tsconfig.node.json`), Vite code-splitting optimization, and API verification.
- **JetBrains AI / Junie Guidelines (`.junie/guidelines.md`)**: Repository-level engineering & GRID data-compliance rules configured for safe AI-assisted iteration inside WebStorm.

---

## Architecture & GRID License Compliance

```text
├── .junie/
│   └── guidelines.md       # JetBrains Junie engineering & GRID compliance guidelines
├── server/
│   ├── gridLoader.ts       # Native Node.js zstd streaming for official GRID meta/*.csv & lol/*.jsonl.zst
│   ├── synergyEngine.ts    # Mines duo synergies & direct matchup counters across 1,697 valid GRID games
│   ├── whatIfEngine.ts     # Counterfactual target-ban stress test & Blue/Red macro DNA comparator
│   ├── analytics.ts        # Scouting dossier builder, 6-factor draft evaluator & Coach Brief generator
│   ├── championMeta.ts     # Pro-meta role, damage profile & 6-axis composition taxonomy
│   ├── i18nServer.ts       # Server-side EN/ZH/KO localization + Riot Data Dragon lookup
│   └── index.ts            # Express 5 REST API + local icon cache proxy + production server
└── src/
    ├── i18n.tsx            # Global EN/ZH/KO context & cross-language champion search
    ├── components/
    │   ├── FearlessDraftRoom.tsx   # BO3/BO5 Fearless Draft Board, AI Auto-Draft & 5v5 Role Matrix
    │   ├── ScoutingDashboard.tsx   # Macro Scout, Anti-Strat Blueprints & Macro DNA Comparison
    │   ├── WhatIfBanLab.tsx        # Interactive Counterfactual Target Ban Lab
    │   ├── TacticalRiftMap.tsx     # Summoner's Rift SVG Early Pressure Map
    │   ├── SeriesReplayTab.tsx     # Official GRID Head-to-Head Archive & Branching
    │   └── ChampAvatar.tsx         # Official Riot DDragon portrait with role rings & fallback
    └── App.tsx
```

> **GRID Data License Compliance**: Zero official GRID `.zst`, `.jsonl`, `meta/*.csv`, or derived match extracts are committed to this repository. The backend streams directly from a sibling local clone of `stl-hackathon-2026-grid-starter` (or `STL_DATA_DIR`).

---

## Quick Start

### Prerequisites
- **Node.js 22.15+ / 24+** (uses native `zlib.createZstdDecompress()` for zero-dependency `.zst` streaming)
- Local clone of the official hackathon GRID data repository placed next to this project:
  ```text
  workspace/
  ├── stl-hackathon-2026-grid-starter/   # Official GRID data (never committed)
  └── c9-fearless-draft-coach/           # This repository
  ```
  *(Or set `STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter`.)*

### Build, Test & Launch
```bash
npm install
npm test      # 13 synthetic engine/analytics unit tests (zero GRID data required)
npm run build # TypeScript strict check + Vite production bundle
npm start
```
Open **`http://localhost:3001`** (or `npm run dev` for hot-reload on port `5173`).