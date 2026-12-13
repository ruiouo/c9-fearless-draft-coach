# Devpost Submission Kit — FearlessDesk C9

Use the sections below directly when filling out the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** Devpost submission form (**Category 2: League of Legends**).

---

## 1. Project Name & Tagline
- **Project Name:** FearlessDesk C9
- **Tagline:** GRID-powered Macro Scouting & Hard Fearless Draft Coach for Cloud9 Kia — live win-probability impact, role-pinch alerts, and one-click anti-strat blueprints.

---

## 2. Methodology Write-up (Copy into Devpost)

### Problem
Under modern **Hard Fearless Draft** rules (BO3/BO5), League of Legends coaching staffs can no longer rely on static spreadsheets. By Game 3 or Game 5, 20 to 40 meta champions are permanently locked out, shifting optimal ban targets, role priorities, and macro win conditions in real time. Coaches need an integrated tool that answers two questions instantly:
1. *"What pick/ban and macro tendencies repeat most often for this opponent?"*
2. *"How does their draft strength shift in Game 3, 4, or 5 of a Fearless series — and how should Cloud9 Kia punish it?"*

### Our Approach
**FearlessDesk C9** combines an **Automated Macro Scouting Engine** with a **Modular Hard Fearless Draft Simulator**, powered natively by the official **GRID Esports Telemetry** corpus (45 pro teams, 745 LoL series, 1,697 valid matches):

1. **Zero-Bloat Streaming GRID Ingestion**: Instead of decompressing gigabytes of `.jsonl.zst` files, our Node.js backend streams official GRID feeds directly with native Zstandard decompression, indexing `meta/*.csv` for instant cross-season queries and extracting full `draftActions`, objective timings (Void Grubs, Rift Herald, Dragons, Baron), and lane turret-plate distributions on demand.
2. **6-Factor Explainable Win-Probability + Data-Mined Synergy/Counter Engine**: Every Ban and Pick dynamically recalculates Blue/Red win probability across six transparent coaching factors: *Season Winrate Baseline*, *Side Selection Edge*, *GRID Player Comfort & Mastery*, *6-Axis Composition Balance*, *Fearless Pool Pressure*, and *Real GRID Duo Synergies & Direct Matchup Counters* mined across all 1,697 official pro matches. Coaches can also click **AI Auto-Draft** to simulate remaining turns with live win-probability animation and inspect the **5v5 Role-by-Role Fearless Matchup Matrix**.
3. **What-If Target Ban Lab, Tactical Rift Map & Series Branching**: Coaches can interactively select 1–3 enemy signature picks in the **What-If Ban Lab** to measure counterfactual winrate drops and predicted fallback champions (then inject those bans straight into the Draft Room), visualize early Void Grub / Dragon / lane plate bias on the **Summoner's Rift Tactical Pressure Map**, compare **Cloud9 Kia vs. Opponent Macro DNA** head-to-head, and branch real historical series from Game 3+.
4. **Actionable Anti-Strat Blueprints**: The scouting module surfaces evidence-backed "How to Win" recommendations (citing exact sample sizes `n=games`) and lets coaches import Games 1–2 of any historical Cloud9 Kia series directly into the simulator to branch Game 3+ scenarios.
4. **Global Coaching Accessibility**: Full **EN / ZH / KO** multi-language UI and cross-language champion search with official Riot Data Dragon portraits allow international coaching staffs (LCS, LCK, LPL) to collaborate seamlessly.

---

## 3. JetBrains Tooling Explanation (Copy into Devpost)

- **JetBrains WebStorm 2026.3.1**: Used as the primary IDE to architect, develop, type-check, and refactor the full-stack TypeScript codebase (React 19 + Tailwind CSS v4 + Recharts frontend and Express 5 + native Node.js Zstandard GRID streaming backend). WebStorm's integrated TypeScript project inspection (`tsconfig.app.json` & `tsconfig.node.json`), symbol navigation across frontend/backend shared data contracts, and built-in terminal/run workflows accelerated iteration and ensured clean production builds with zero type errors.
- *(Update this bullet once you run JetBrains Air / Junie inside WebStorm for final polish to also enter the **Bonus Prize: Best AI-Powered Workflow Story**!)*

---

## 4. 3-Minute YouTube Demo Video Script (Shot-by-Shot)

> Tip: Switch the top-right language toggle to **EN** before recording so judges immediately read everything in English, then showcase switching to **中文 / 한국어** briefly at the end as a bonus polish highlight!

- **0:00 – 0:25 | Intro & Problem Hook**
  - Show `FearlessDesk C9` landing page (`http://localhost:3001`), point to the green **`GRID Live (1697g)`** badge and **Cloud9 Kia vs. LYON** matchup selector.
  - Voiceover: *"In Hard Fearless BO5s, spreadsheets break by Game 3. FearlessDesk C9 turns 1,697 official GRID pro matches into a live coaching cockpit for Cloud9 Kia."*
- **0:25 – 1:15 | Live Hard Fearless Draft Room (Core Showcase)**
  - Click **`Demo Game 3 Fearless`** to lock 20 champions from Games 1–2 instantly.
  - Point to the **Fearless Lockout Strip**, the **Opponent Remaining Pool (Pinch Targets)** panel on the right, and the **GRID-Backed Coach Recommendations** at the top.
  - Click **`Auto-Lock #1`** 4–5 times to show the **Live Win-Probability Bar**, **Factor Attribution Pills**, **6-Axis Composition Radar**, and **Win-Probability Trajectory Chart** updating in real time.
- **1:15 – 2:05 | Automated Macro Scout & Anti-Strat Blueprint**
  - Switch to the **`Macro Scout`** tab (showing **LYON** or **Team Liquid Alienware**).
  - Highlight the **4 "How to Win" Anti-Strat Blueprint cards** with sample sizes (`n=games`), the **Fearless Series Depth Curve (Game 1 → Game 4–5)**, **Top/Mid/Bot Plate Pressure & Grub vs. Dragon priority**, and the **5-Man Roster Pool Matrix**.
- **2:05 – 2:40 | Series Archive Branching & Coach Brief Export**
  - Switch to **`Series Archive`**, show the **Cloud9 Kia vs. LYON** 30-game head-to-head archive, and click **`Branch Game 3 in Fearless Simulator`** to jump straight into a real historical Game 3 draft.
  - Click **`Coach Brief`** → show the generated Markdown tactical report and click **`Download .md`**.
  - Quickly click the **🌐 EN / 中文 / 한국어** toggle to show instant multi-language support for international rosters and coaches.
- **2:40 – 3:00 | WebStorm & GRID Compliance Wrap-Up**
  - Briefly flash the project open inside **JetBrains WebStorm 2026.3.1** showing the clean TypeScript structure and `.gitignore` protecting official GRID data.
  - Close with: *"FearlessDesk C9 — Scout smarter, draft sharper, built with JetBrains WebStorm."*