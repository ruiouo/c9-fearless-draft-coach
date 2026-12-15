# Devpost Submission Copy — FearlessDesk C9

> **Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon 2026  
> **Primary Category:** Category 2 — League of Legends (Macro Scouting & Draft Management System)  
> **Bonus Category:** Best AI-Powered Workflow Story  
> **Repository:** https://github.com/ruiouo/c9-fearless-draft-coach  
> **License:** MIT  

---

## 1. Tagline (One-Line Pitch)
**A patch-aligned, broadcast-grade Hard Fearless Draft cockpit and macro scouting engine for Cloud9 Kia, powered by 1,697 official GRID pro matches.**

---

## 2. Inspiration & Problem Statement
Under **Hard Fearless Draft** rules in BO3/BO5 series, every champion picked in earlier games is permanently locked out for the rest of the match. By Game 3–5, static pre-match spreadsheets break down:
1. Coaches need **real-time counterfactual answers** ("If we ban their signature comfort pick in Game 3, what is their fallback and historical winrate split?").
2. Pro meta shifts dramatically across patches — **blending old patches with current patches skews recommendations**.
3. Coaches need **explainable, data-backed reasoning** (sample sizes, duo synergies, lane counters, and 5v5 role assignments) rather than opaque black-box numbers.

---

## 3. What FearlessDesk C9 Does
1. **Patch-Aligned Hard Fearless Draft Room (`GET /api/patches`, `POST /api/draft/evaluate`)**
   - Dynamically indexes all **28 patches** (`15.1` – `16.17`) from official GRID telemetry while displaying the live **Riot Data Dragon (`16.24.1`)** version.
   - Switching **Match Patch** (`Latest Patch` / specific patch / `All Patches`) immediately realigns champion popularity, duo synergies, direct lane counters, and team comfort to that patch's meta.
   - Enforces **unique 5v5 role assignment** (`Top / Jungle / Mid / Bot / Support`) so duplicate lane slots never occur, and updates a **6-factor explainable win-probability model** on every pick and ban.
   - Includes **AI Auto-Draft**, **Demo Game 3 Fearless** preset, and **one-click Coach Brief Markdown export** (`POST /api/coach/brief`).
2. **Automated Macro Scouting & What-If Ban Lab (`WhatIfBanLab`, `TacticalRiftMap`)**
   - Streams official GRID `.jsonl.zst` telemetry via native Node.js `zlib.createZstdDecompress()` across **45 pro teams · 745 series · 1,697 valid matches**.
   - **What-If Target Ban Lab**: Select 1–3 opponent signature champions to inspect historical pick-split winrates (*with* vs. *without*), Game 2–5 Fearless splits, and observed fallback picks (explicitly marking sparse splits `N/A` rather than fabricating trends).
   - **Tactical Rift Map & Macro DNA**: Visualizes early objective pressure (Void Grubs, Rift Herald, Dragon, Baron, and Top/Mid/Bot turret plate shares) alongside Cloud9 Kia head-to-head comparisons.
3. **Official Series Archive & Trilingual Support**
   - Imports real GRID BO3/BO5 games (e.g., *Cloud9 Kia vs. LYON*) directly into the Draft Room to branch Game 3+ scenarios.
   - Full **English / 简体中文 / 한국어** localization across UI, champion search, AI rationales, and Coach Briefs.

---

## 4. How We Built It & JetBrains / AI-Powered Workflow (Bonus Category)
- **Stack**: TypeScript (strict `tsc -b`), Express 5, React 19, Tailwind CSS v4, Recharts, Vite 6, and Node `node:test` (`tsx --test`).
- **JetBrains Tooling & AI Workflow**:
  - Developed in **JetBrains WebStorm 2026.3.1** using repository-level **`.junie/guidelines.md`** guardrails (strict TypeScript, trilingual i18n parity, and zero-leakage rules preventing `.zst` / `.csv` GRID files from ever entering Git).
  - Used **JetBrains Air (CLI v3.2.0)** + **OpenAI Codex (`gpt-6.3-astra`)** alongside **Antigravity** in a structured multi-agent workflow:
    1. Built synthetic, zero-`.zst` engine regression tests (`npm test`: **14/14 passing**).
    2. Audited analytics edge cases (eliminating false ban-advantage signals on zero-sample splits and improving unreadable-series fault tolerance).
    3. Designed and verified **Patch-Aligned BP** across `16.17`, `15.1`, and `all` patches with live end-to-end simulation.

---

## 5. Challenges & Lessons Learned
- **Preventing Misleading Zero-Sample Percentages**: Early prototypes showed `0%` or positive ban deltas when a champion had zero unpicked comparison games. We fixed both the backend (`whatIfEngine.ts`) and UI (`WhatIfBanLab.tsx`) to return and render `N/A` when comparison splits lack data.
- **Unique Role Resolution**: Flex picks initially displayed duplicate primary role labels on pick cards; we unified frontend cards with backend `roleAssignments` so every 5-man draft resolves cleanly to distinct lanes.
- **Streaming Large GRID Feeds**: Used native Node.js `zlib.createZstdDecompress()` streaming to index 1,697 matches without bloating memory or committing any licensed GRID files.

---

## 6. Verification & Quick Start (For Judges)
```bash
npm install
npm test       # 14/14 synthetic unit & patch-alignment tests pass
npm run build  # tsc -b && vite build (0 errors, 0 warnings)
npm start      # Requires sibling stl-hackathon-2026-grid-starter or STL_DATA_DIR
```
