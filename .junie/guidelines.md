# FearlessDesk C9 — JetBrains Junie / AI Assistant Engineering Guidelines

## Project Context
**FearlessDesk C9** is a full-stack League of Legends Macro Scouting & Hard Fearless Draft coaching platform built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 (Category 2)**.

## Non-Negotiable Data Compliance Rules
1. **NEVER commit official GRID hackathon data** (`.zst`, `.jsonl`, `meta/*.csv`, `c9-grid-starter/`, `stl-hackathon-2026-grid-starter/`, or `.grid-cache/`).
2. Always read official GRID feeds from a sibling directory (`../c9-grid-starter` or `../stl-hackathon-2026-grid-starter`, configurable via `STL_DATA_DIR`) using streaming decompression (`zlib.createZstdDecompress()`).
3. Before committing any change, verify `git diff --cached --name-only` contains zero licensed data files or local caches.

## Architecture Conventions
- **Backend (`server/`)**: Express 5 + strict TypeScript (`tsconfig.node.json`).
  - `gridLoader.ts`: Streams `meta/*.csv` and `lol/*.jsonl.zst` on demand.
  - `synergyEngine.ts`: In-memory duo synergy & direct counter matchup index mined from all valid GRID LoL games.
  - `whatIfEngine.ts`: Counterfactual target-ban winrate stress tester & Blue/Red macro DNA comparator.
  - `analytics.ts`: Scouting dossier builder, 6-factor live draft win-probability model, and Coach Brief exporter.
  - `i18nServer.ts`: Multi-language (`en` / `zh` / `ko`) response localizer and Riot Data Dragon metadata lookup.
- **Frontend (`src/`)**: React 19 + Tailwind CSS v4 + Recharts (`tsconfig.app.json`).
  - Keep all user-visible UI strings localized across `en`, `zh`, and `ko` inside `src/i18n.tsx`.
  - Champion icons are served via `/api/icon/:slug` with automatic fallback badges.

## Verification Checklist
Run before finalizing any change:
```bash
npm run build
```
Ensure zero TypeScript errors (`tsc -b`) and zero Vite bundle chunk warnings.