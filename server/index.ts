import { isDraftRequest } from "./draftRequest.ts";
﻿import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { GridDataStore } from "./gridLoader.ts";
import {
  buildTeamScoutingReport,
  evaluateDraft, discoverPatches, draftScope, patchSummary,
  generateCoachBriefMarkdown,
} from "./analytics.ts";
import { getChampionMeta, getDDragonSlug } from "./championMeta.ts";
import { buildTeamComparison, computeWhatIfBanImpact } from "./whatIfEngine.ts";
import {
  Lang,
  formatLocalizedBrief,
  getChampLocale,
  getDDragonVersion,
  localizeDraftEval,
  localizeScoutingReport,
} from "./i18nServer.ts";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const store = new GridDataStore();
const ICON_CACHE_DIR = path.resolve(process.cwd(), ".grid-cache", "icons");
fs.mkdirSync(ICON_CACHE_DIR, { recursive: true });
const DDRAGON_HOST = ["ddragon", "leagueoflegends", "com"].join(".");

function parseLang(v: unknown): Lang {
  if (v === "zh" || v === "ko") return v;
  return "en";
}

async function prewarmChampionIcons() {
  const ids = [
    ...new Set(
      store.characters
        .map((c) => getChampLocale(c.name)?.id || getDDragonSlug(c.name))
        .filter(Boolean)
    ),
  ];
  const version = getDDragonVersion();
  let fetched = 0;
  for (let i = 0; i < ids.length; i += 8) {
    const batch = ids.slice(i, i + 8);
    await Promise.all(
      batch.map(async (id) => {
        const dest = path.join(ICON_CACHE_DIR, `${id}.png`);
        if (fs.existsSync(dest) && fs.statSync(dest).size > 500) return;
        try {
          const r = await fetch(`https://${DDRAGON_HOST}/cdn/${version}/img/champion/${id}.png`, {
            signal: AbortSignal.timeout(10000),
          });
          if (!r.ok) return;
          fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
          fetched++;
        } catch {
          // retry on-demand later
        }
      })
    );
  }
  console.log(`[FearlessDesk C9] Icon cache ready (${ids.length} champs, newly fetched: ${fetched})`);
}

console.log(
  `[FearlessDesk C9] GRID Dir: ${store.dataDir || "NOT FOUND"} | Teams: ${store.teams.length} | Games: ${store.games.length} | DDragon: ${getDDragonVersion()}`
);

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    gridConnected: Boolean(store.dataDir && store.teams.length >= 2 && store.games.length && store.characters.length),
    ddragonVersion: getDDragonVersion(),
    counts: {
      teams: store.teams.length,
      series: store.series.length,
      validGames: store.games.length,
      champions: store.characters.length,
    },
  });
});

app.get("/api/icon/:key", async (req, res) => {
  const rawKey = req.params.key.trim();
  const loc = getChampLocale(rawKey);
  const id = (loc?.id || getDDragonSlug(rawKey)).replace(/[^a-zA-Z0-9_]/g, "");
  if (!id) {
    res.setHeader("Cache-Control", "no-store"); res.status(404).end();
    return;
  }

  const cachedPath = path.join(ICON_CACHE_DIR, `${id}.png`);
  if (fs.existsSync(cachedPath)) {
    res.setHeader("Cache-Control", "public, max-age=604800");
    res.type("image/png").send(fs.readFileSync(cachedPath));
    return;
  }

  try {
    const version = getDDragonVersion();
    const url = `https://${DDRAGON_HOST}/cdn/${version}/img/champion/${id}.png`;
    const upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) {
      res.setHeader("Cache-Control", "no-store"); res.status(404).end();
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    try {
      fs.writeFileSync(cachedPath, buf);
    } catch {
      // ignore
    }
    res.setHeader("Cache-Control", "public, max-age=604800");
    res.type("image/png").send(buf);
  } catch {
    res.setHeader("Cache-Control", "no-store"); res.status(404).end();
  }
});

app.get("/api/teams", (_req, res) => {
  const blueId = store.teamById.has("47351") ? "47351" : store.teams[0]?.team_id;
  const opponents = store.teams.filter(team => team.team_id !== blueId);
  res.json({
    teams: store.teams,
    defaultBlueTeamId: blueId,
    defaultRedTeamId:
      opponents.find((t) => t.name.includes("LYON"))?.team_id ||
      opponents.find((t) => t.name.includes("Team Liquid"))?.team_id ||
      opponents[0]?.team_id,
  });
});

app.get("/api/champions", (_req, res) => {
  const champions = store.characters.map((c) => {
    const meta = getChampionMeta(c.name);
    const loc = getChampLocale(c.name);
    return {
      id: c.character_id,
      name: c.name,
      slug: loc?.id || getDDragonSlug(c.name),
      nameZh: loc?.zh || c.name,
      nameZhTitle: loc?.zhTitle || "",
      nameKo: loc?.ko || c.name,
      gamesPlayed: c.games_played,
      roles: meta.roles,
      primaryRole: meta.roles[0],
      damage: meta.damage,
      tags: meta.tags,
      stats: {
        engage: meta.engage,
        frontline: meta.frontline,
        early: meta.early,
        scaling: meta.scaling,
        poke: meta.poke,
        pick: meta.pick,
      },
    };
  });
  res.json({ champions });
});

app.get("/api/scout/:teamId", async (req, res) => {
  const patch = typeof req.query.patch === "string" ? req.query.patch : "all";
  const limit = Number(req.query.limit) || 14;
  const lang = parseLang(req.query.lang);
  const report = await buildTeamScoutingReport(store, req.params.teamId, {
    patch,
    telemetrySeriesLimit: Math.min(30, Math.max(4, limit)),
  });
  if (!report) {
    res.status(404).json({ error: "Team not found in GRID dataset" });
    return;
  }
  res.json(localizeScoutingReport(report, lang));
});


app.get("/api/whatif/:teamId", (req, res) => {
  const lang = parseLang(req.query.lang);
  const rawBans = typeof req.query.bans === "string" ? req.query.bans : "";
  const bans = rawBans
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const result = computeWhatIfBanImpact(store, req.params.teamId, bans, lang);
  if (!result) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.json(result);
});

app.get("/api/compare", async (req, res) => {
  const blueTeamId = String(req.query.blueTeamId || "47351");
  const redTeamId = String(req.query.redTeamId || "");
  const lang = parseLang(req.query.lang);
  if (!redTeamId) {
    res.status(400).json({ error: "redTeamId is required" });
    return;
  }
  const result = await buildTeamComparison(store, blueTeamId, redTeamId, lang);
  if (!result) {
    res.status(404).json({ error: "Teams not found" });
    return;
  }
  res.json(result);
});

app.get("/api/h2h", (req, res) => {
  const teamA = String(req.query.teamA || "47351");
  const teamB = String(req.query.teamB || "");
  if (!teamB) {
    res.status(400).json({ error: "teamB is required" });
    return;
  }

  const h2hGames = store.games
    .filter(
      (g) =>
        (g.team1_id === teamA && g.team2_id === teamB) ||
        (g.team1_id === teamB && g.team2_id === teamA)
    )
    .sort((a, b) => b.started_at.localeCompare(a.started_at));

  const seriesMap = new Map<string, typeof h2hGames>();
  for (const g of h2hGames) {
    const arr = seriesMap.get(g.series_id) || [];
    arr.push(g);
    seriesMap.set(g.series_id, arr);
  }

  let teamAWins = 0;
  let teamBWins = 0;
  for (const g of h2hGames) {
    if (g.winner_team_id === teamA) teamAWins++;
    else if (g.winner_team_id === teamB) teamBWins++;
  }

  const series = [...seriesMap.entries()].map(([sid, games]) => {
    games.sort((a, b) => a.game_number - b.game_number);
    const sMeta = store.seriesById.get(sid);
    return {
      seriesId: sid,
      event: sMeta?.event || "Pro League",
      stage: sMeta?.stage || "",
      date: sMeta?.scheduled_start || games[0].started_at,
      games: games.map((g) => {
        const blueId = g.team1_side === "blue" ? g.team1_id : g.team2_id;
        const blueName = g.team1_side === "blue" ? g.team1_name : g.team2_name;
        const redId = g.team1_side === "red" ? g.team1_id : g.team2_id;
        const redName = g.team1_side === "red" ? g.team1_name : g.team2_name;
        const roster = store.rostersByGame.get(g.game_id) || [];
        return {
          gameId: g.game_id,
          gameNumber: g.game_number,
          patch: g.patch,
          blueTeamId: blueId,
          blueTeamName: blueName,
          redTeamId: redId,
          redTeamName: redName,
          winnerTeamId: g.winner_team_id,
          bluePicks: roster.filter((r) => r.side === "blue").map((r) => r.character_name),
          redPicks: roster.filter((r) => r.side === "red").map((r) => r.character_name),
        };
      }),
    };
  });

  res.json({
    teamAId: teamA,
    teamAName: store.teamById.get(teamA)?.name || teamA,
    teamBId: teamB,
    teamBName: store.teamById.get(teamB)?.name || teamB,
    totalGames: h2hGames.length,
    teamAWins,
    teamBWins,
    series,
  });
});

const validateDraft: express.RequestHandler = (req, res, next) => {
  const body: unknown = req.body;
  if (!isDraftRequest(body)) {
    res.status(400).json({ error: "Invalid draft" });
    return;
  }
  if (!store.teamById.has(body.blueTeamId) || !store.teamById.has(body.redTeamId)) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  next();
};

app.get("/api/patches", (_req, res) => {
  res.json({ ...discoverPatches(store), ddragonVersion: getDDragonVersion() });
});

app.post("/api/draft/evaluate", validateDraft, async (req, res) => {
  const lang = parseLang(req.body?.lang);
  const result = await evaluateDraft(store, req.body);
  res.json(localizeDraftEval(result, lang));
});

app.post("/api/coach/brief", validateDraft, async (req, res) => {
  const lang = parseLang(req.body?.lang);
  const body = req.body;
  if (lang !== "en") {
    const scope = draftScope(store, body);
    const [blueReport, redReport, evalRes] = await Promise.all([
      buildTeamScoutingReport(store, body.blueTeamId, scope.blue),
      buildTeamScoutingReport(store, body.redTeamId, scope.red),
      evaluateDraft(store, body),
    ]);
    const markdown = formatLocalizedBrief(
      lang,
      blueReport?.team.name || "蓝色方",
      redReport?.team.name || "红色方",
      body,
      evalRes,
      redReport
    );
    res.json({ markdown: patchSummary(evalRes, lang) + "\n\n" + markdown });
    return;
  }
  const brief = await generateCoachBriefMarkdown(store, body);
  res.json(brief);
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Unknown API route" });
});

const apiError: express.ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err && typeof err === "object" && "status" in err ? err.status : 500;
  const code = status === 413 || status === 400 ? status : 500;
  if (code === 500) console.error(err);
  res.status(code).json({ error: code === 500 ? "Internal server error" : "Invalid request" });
};
app.use("/api", apiError);

const distDir = path.resolve(process.cwd(), "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { setHeaders: (res, filePath) => { if (filePath.endsWith("index.html")) res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate"); } }));
  app.get("/{*splat}", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate"); res.sendFile(path.join(distDir, "index.html"));
  });
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`[FearlessDesk C9] API server listening on port ${PORT}`);
  prewarmChampionIcons().catch(() => {});
});
