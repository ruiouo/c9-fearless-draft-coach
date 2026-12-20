# AI-Powered Workflow Story — FearlessDesk C9

> Bonus Category Submission (`Best AI-Powered Workflow Story`) for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**  
> Repository: [https://github.com/ruiouo/c9-fearless-draft-coach](https://github.com/ruiouo/c9-fearless-draft-coach)

---

## Overview

As a solo independent builder, I paired **JetBrains WebStorm 2026.3.1** and **JetBrains Air (CLI v3.2.0)** with **OpenAI Codex (`gpt-6.3-astra`)** and **Antigravity** to design, audit, and verify **FearlessDesk C9** — a patch-aligned Hard Fearless Draft cockpit and macro scouting engine powered by **1,697 official GRID pro matches**.

Rather than relying on blind code generation, the workflow separated **architecture guardrails**, **implementation**, **independent code/UX review**, and **automated verification** into distinct agent passes.

---

## 1. Repository-Level Guardrails in WebStorm (`.junie/guidelines.md`)

Before scaling AI-assisted iteration, the repository enforced explicit constraints inside `.junie/guidelines.md` (with WebStorm 2026.3.1 handling strict TypeScript checks and build inspection):

- **Strict Type Safety**: Zero `any` leaks across `tsconfig.app.json` and `tsconfig.node.json` (`npm run build` runs `tsc -b && vite build`).
- **Trilingual Parity**: Every UI string, champion search label, AI recommendation rationale, and Coach Brief export stays synchronized across **English / 简体中文 / 한국어**.
- **GRID License Compliance**: Hard prohibition against committing any `.jsonl.zst`, `.jsonl`, `meta/*.csv`, or derived match extracts into Git. All tests run on **synthetic fixtures** with zero licensed files required.

---

## 2. Multi-Agent Architecture with JetBrains Air CLI + Antigravity

Using **JetBrains Air CLI (`air`)** to drive **OpenAI Codex (`gpt-6.3-astra`)** alongside **Antigravity** gave me a repeatable review loop:

1. **Architecture & Data-Pipeline Pass (Implementation)**
   - Built native Node.js `zlib.createZstdDecompress()` streaming ingestion (`server/gridLoader.ts`) indexing **45 pro teams · 745 series · 1,697 valid matches · 28 patches (`15.1`–`16.17`)**.
   - Implemented `synergyEngine.ts`, `whatIfEngine.ts`, `analytics.ts`, and `FearlessDraftRoom.tsx`.
2. **Adversarial Review & Edge-Case Audit (`gpt-6.3-astra` via JetBrains Air)**
   - Caught and fixed **false positive ban-advantage deltas on zero-sample splits**: when an opponent had zero historical games without a signature champion, early UI showed misleading `0%` / positive deltas instead of `N/A`.
   - Caught **duplicate lane role labels** on flex-pick cards: unified frontend pick cards with backend `roleAssignments` so every 5-man draft resolves cleanly to distinct `Top / Jungle / Mid / Bot / Support` roles.
   - Improved **fault tolerance** for unreadable or malformed `.jsonl.zst` series files during startup indexing.
   - Added **Patch-Aligned BP (`GET /api/patches`, `POST /api/draft/evaluate`)** so switching between `16.17`, `15.1`, and `All Patches` realigns champion popularity, synergies, lane counters, and team comfort.
3. **Synthetic Regression Testing & Build Verification (`Antigravity` + `node:test`)**
   - Added synthetic, zero-`.zst` regression tests (`tests/`) covering role assignment, zero-sample `WhatIfBanLab` handling, and patch alignment (`npm test`: **14/14 passing**).
   - Verified production bundling (`npm run build`: **0 errors, 0 warnings**).
4. **Demo Video Audit & V2 Rebuild (`gpt-6.3-astra` via JetBrains Air)**
   - Audited the V1 demo video, caught a stray loading banner inside the Macro Scout segment and non-Latin font glyph boxes in the language switcher label, and rebuilt **`FearlessDesk_C9_Demo_EN_v2.mp4`** (`142.81s`, 1080p, 30 fps) with verified frames.

---

## 3. Concrete Impact on Solo Velocity & Quality

| Dimension | Outcome |
|---|---|
| Test Reliability | **14/14** synthetic unit & patch-alignment tests pass with zero GRID `.zst` files needed |
| Build Hygiene | Strict `tsc -b && vite build` clean (0 errors, 0 warnings) |
| Data Honesty | Sparse counterfactual splits render **`N/A`** instead of fabricated trends |
| License Hygiene | Zero licensed GRID data files committed; standard **MIT** `LICENSE` visible on GitHub |
| Localization | Full **EN / ZH / KO** parity verified across UI and Markdown Coach Brief exports |

---

## 4. Honest Tooling Note

- **IDEs & JetBrains Tools Actually Used**: **JetBrains WebStorm 2026.3.1**, **JetBrains Air (CLI v3.2.0)**, and repository-level **`.junie/guidelines.md`** rules.
- **AI Coding Agents Actually Used**: **OpenAI Codex (`gpt-6.3-astra`)** orchestrated via JetBrains Air CLI, plus **Antigravity**.
- **Junie Agent Usage**: Did not run the standalone Junie agent interactively during coding; only authored `.junie/guidelines.md` as project rules alongside WebStorm and Air CLI.
