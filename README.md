# FearlessDesk C9 — LoL Macro Scouting & Fearless Draft Coaching Platform

> Built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** — **Category 2: League of Legends (Macro Scouting & Draft Management System)**

**FearlessDesk C9** replaces fragmented pre-match coaching spreadsheets with a unified, real-time coaching cockpit tailored for **Cloud9 Kia** under **Hard Fearless Draft** rules. Powered directly by official **GRID Esports Telemetry** (45 pro teams, 745 series, 1,697 valid matches across LCK, LEC, LCS, and LTA 2025–2026) and official **Riot Data Dragon** champion portraits, it gives coaches instant draft recommendations, live win-probability attribution, Fearless pool-pinch alerts, and data-backed anti-strat blueprints.

---

## Core Capabilities

### 1. Modular BO3 / BO5 Hard Fearless Draft Room
- **Authentic 20-Action Pro Sequence**: Full Phase 1 Bans → Phase 1 Picks → Phase 2 Bans → Phase 2 Picks with side swapping, undo, reset, and one-click `Demo Game 3 Fearless` mode.
- **Cross-Game Hard Fearless Lockout**: Automatically locks every champion picked in Games 1–4 across subsequent games, flagging depleted/pinched roles (`Healthy` / `Thin` / `Pinched`) against each player's GRID stage champion pool.
- **Live Draft Win-Probability Impact & Attribution**: Real-time Blue/Red win projection with transparent factor pills (*Season Winrate Baseline*, *Side Selection Edge*, *Player Comfort & Mastery*, *Composition Balance*, and *Fearless Pool Pressure*) plus a per-action win-probability trajectory chart.
- **AI Coach Top-5 Ban/Pick Recommendations**: Suggests optimal picks and target bans per turn with projected `+X.X% WR` delta, role-pinch bonuses, AP/AD/Frontline/Engage gap detection, and GRID match evidence.
- **6-Axis Composition Radar & Warnings**: Visualizes *Engage, Frontline, Early, Scaling, Poke, Pick* alongside automated composition risk warnings (e.g., Full AD, No Frontline, Low Engage).
- **One-Click Coach Brief Export**: Generates and downloads a structured Markdown matchup brief (`.md`) ready for pre-game team huddles.

### 2. Automated Opponent Macro Scouting & Anti-Strat Blueprints
- **On-Demand `.jsonl.zst` GRID Telemetry Streaming**: Uses native Node.js Zstandard decompression to stream official match feeds on demand without decompressing the 160+ GB corpus to disk, caching only compact aggregate JSON locally in `.grid-cache/`.
- **Data-Backed "How to Win" Insights**: Automatically synthesizes prioritized coaching actions across four pillars: *Fearless Pinch*, *Draft Target*, *Macro Counter*, and *Side Priority* — always backed by sample sizes (`n=games`).
- **Fearless Series Depth Curve (Game 1 → Game 4–5)**: Tracks winrate degradation and champion pool expansion deep into series to expose opponent Fearless fatigue.
- **Supporting Macro Context**: Analyzes First Void Grub vs. First Dragon priority, First Herald, First Blood, Baron control, Vision/min, and Top/Mid/Bot turret plate distribution.
- **5-Man Active Roster Pool Matrix**: Infers active starting rosters per role with Fearless Depth Scores and Game 1 vs. Game 3+ pick shifts.

### 3. Official Series Archive & Fearless Branching
- Inspects full Cloud9 Kia head-to-head histories (e.g., **Cloud9 Kia vs. LYON — 11 series, 30 games**) and recent opponent series.
- **Branch into Simulator**: Imports Games 1–2 of any real official series directly into the Fearless Draft Room so coaches can re-draft Game 3 or Game 4 under authentic lockout constraints.

### 4. Multi-Language Coaching UI & Official Champion Portraits
- Built-in **English / 简体中文 / 한국어** switcher (auto-detects browser locale for seamless global & LCK/LCS/LPL coaching staff usage), including localized champion names, cross-language search, localized AI rationales, and localized Markdown briefs.
- Official **Riot Data Dragon** square champion portraits served via a local caching proxy (`/api/icon/:key`).

---

## JetBrains Tooling Used

- **JetBrains WebStorm 2026.3.1**: Primary IDE used for full-stack TypeScript development (React 19 + Vite frontend and Express 5 + Node.js native Zstandard GRID streaming backend), TypeScript strict project checks (`tsconfig.app.json` / `tsconfig.node.json`), API route verification, and refactoring.

---

## Architecture & Data Compliance

```text
├── server/
│   ├── gridLoader.ts       # Streams official GRID meta/*.csv & lol/*.jsonl.zst (native zstd)
│   ├── championMeta.ts     # Pro-meta role, damage profile, and 6-axis comp taxonomy
│   ├── analytics.ts        # Scouting dossier builder, Fearless evaluator & Coach Brief generator
│   ├── i18nServer.ts       # Server-side EN/ZH/KO localization + Riot Data Dragon lookup
│   ├── syncDDragon.mjs     # Syncs latest Riot Data Dragon champion metadata (no GRID data)
│   └── index.ts            # Express REST API + local icon proxy + static production server
└── src/
    ├── i18n.tsx            # Global EN/ZH/KO context & multi-language champion search
    ├── components/
    │   ├── FearlessDraftRoom.tsx
    │   ├── ScoutingDashboard.tsx
    │   ├── SeriesReplayTab.tsx
    │   └── ChampAvatar.tsx
    └── App.tsx
```

> **GRID Data License Compliance**: No official GRID `.zst`, `.jsonl`, `meta/*.csv`, or derived match extracts are committed to this repository. The application reads directly from a sibling local clone of `stl-hackathon-2026-grid-starter` (configurable via `STL_DATA_DIR`).

---

## Quick Start

### Prerequisites
- **Node.js 22.15+ / 24+** (uses built-in `zlib.createZstdDecompress()` for zero-dependency `.zst` streaming)
- Local clone of the official hackathon GRID data repository placed next to this folder:
  ```text
  workspace/
  ├── stl-hackathon-2026-grid-starter/   # Official GRID data (never committed)
  └── c9-fearless-draft-coach/           # This repository
  ```
  *(Or set environment variable `STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter`.)*

### Install & Run
```bash
npm install
npm run build
npm start
```
Then open **`http://localhost:3001`** (or run `npm run dev` for Vite hot-reload on port `5173`).