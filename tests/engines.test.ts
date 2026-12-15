import assert from "node:assert/strict";
import test from "node:test";
import type { GridDataStore } from "../server/gridLoader.ts";
import {
  evaluateActiveMatchups, findBestCounter, findBestSynergy, getSynergyIndex,
} from "../server/synergyEngine.ts";
import { buildTeamComparison, computeWhatIfBanImpact } from "../server/whatIfEngine.ts";

const alpha = ["Ahri", "Garen", "Ashe", "Vi", "Braum"];
const beta = ["Annie", "Ornn", "Jinx", "Nami", "Graves"];

// Outcomes and side are from Alpha's perspective. Never construct the disk-backed store.
type Game = [won: boolean, number?: number, picks?: string[], red?: boolean];

function fixture(...rows: Game[]): GridDataStore {
  const games = rows.map(([won, number = 1, , red], i) => ({
    game_id: String(i), series_id: String(i), game_number: number,
    started_at: String(i), patch: "test", winner_team_id: won ? "a" : "b",
    team1_id: "a", team1_name: "Alpha", team1_side: red ? "red" : "blue",
    team2_id: "b", team2_name: "Beta", team2_side: red ? "blue" : "red",
  }));
  const rostersByGame = new Map(games.map((g, i) => {
    const roster = (team_id: string, side: string, picks: string[]) =>
      picks.map((character_name, slot) => ({
        team_id, side, character_name, player_id: team_id + slot, player_name: team_id + slot,
      }));
    return [g.game_id, [
      ...roster("a", g.team1_side, rows[i][2] ?? alpha),
      ...roster("b", g.team2_side, beta),
    ]];
  }));
  return {
    games, rostersByGame, seriesById: new Map(), gamesBySeries: new Map(),
    teamById: new Map([
      ["a", { team_id: "a", name: "Alpha" }],
      ["b", { team_id: "b", name: "Beta" }],
    ]),
    async getSeriesTelemetry(seriesId: string) {
      return { seriesId, games: [{
        gameNumber: games[Number(seriesId)].game_number, durationSeconds: 1800, draftActions: [],
        teams: ["a", "b"].map(teamId => ({
          teamId, firstKill: teamId === "a", firstDragon: teamId === "b",
          dragons: teamId === "b" ? 2 : 0, voidGrubs: 0, barons: 0,
          visionScorePerMinute: 2, moneyPerMinute: 1500, moneyDifference: 0,
          platesTop: 1, platesMid: 1, platesBot: 1,
        })),
      }] };
    },
  } as unknown as GridDataStore;
}

test("missing and short rosters contribute no matchup evidence", () => {
  const store = fixture([true], [false, 1, alpha.slice(1)]);
  store.rostersByGame.delete("0");
  const idx = getSynergyIndex(store);
  assert.deepEqual([idx.champBase.size, idx.duoMap.size, idx.vsMap.size], [0, 0, 0]);
  assert.deepEqual(evaluateActiveMatchups(idx, alpha, beta), {
    blueSynergies: [], redSynergies: [], counters: [], matchupDelta: 0,
  });
});

test("index merges reversed duos across sides but keeps counters directional", () => {
  const store = fixture([true], [true, 1, [...alpha].reverse(), true], [false]);
  const idx = getSynergyIndex(store);
  assert.equal(getSynergyIndex(store), idx);
  assert.notEqual(getSynergyIndex(fixture()), idx);
  assert.equal(idx.totalGames, 3);
  assert.equal(idx.duoMap.size, 20);
  assert.equal(idx.vsMap.size, 50);
  assert.deepEqual(idx.champBase.get("Ahri"), { games: 3, wins: 2 });
  assert.equal(findBestSynergy(idx, "Garen", ["Ahri"]), null);
  assert.equal(findBestCounter(idx, "Ahri", beta), null);
  assert.deepEqual(findBestSynergy(idx, "Garen", ["Ahri"], 3),
    { partner: "Ahri", games: 3, winRate: 66.7 });
  assert.deepEqual(findBestCounter(idx, "Ahri", beta, 3),
    { enemy: "Annie", games: 3, winRate: 66.7, sameRole: true });
  assert.deepEqual(idx.vsMap.get("Annie>>>Ahri"), { games: 3, wins: 1 });
  assert.equal(findBestCounter(idx, "Annie", ["Ahri"], 3), null);
});

test("recommendations enforce rate cutoffs and weight volume and shared roles", () => {
  const idx = getSynergyIndex(fixture());
  idx.duoMap.set("Ahri|||Vi", { games: 100, wins: 52 });
  idx.vsMap.set("Ahri>>>Annie", { games: 100, wins: 53 });
  assert.equal(findBestSynergy(idx, "Ahri", ["Vi"]), null);
  assert.equal(findBestCounter(idx, "Ahri", ["Annie"]), null);
  idx.duoMap.set("Ahri|||Vi", { games: 100, wins: 53 });
  idx.vsMap.set("Ahri>>>Annie", { games: 100, wins: 54 });
  assert.equal(findBestSynergy(idx, "Ahri", ["Vi"])?.winRate, 53);
  idx.vsMap.set("Ahri>>>Garen", { games: 100, wins: 56 });
  assert.equal(findBestCounter(idx, "Ahri", ["Garen", "Annie"])?.enemy, "Annie");
  idx.duoMap.set("Ahri|||Ashe", { games: 4, wins: 3 });
  idx.duoMap.set("Ahri|||Garen", { games: 20, wins: 13 });
  assert.equal(findBestSynergy(idx, "Ahri", ["Ashe", "Garen"])?.partner, "Garen");
});

test("active draft needs three games for duos and four for counters", () => {
  const idx = getSynergyIndex(fixture([true], [true], [true]));
  const result = evaluateActiveMatchups(idx, ["Ahri", "Vi"], ["Annie"]);
  assert.deepEqual(result.blueSynergies, [{ champA: "Ahri", champB: "Vi", games: 3, winRate: 100 }]);
  assert.deepEqual(result.counters, []);
  assert.equal(result.matchupDelta, 1.3);
});

test("even matchups retain same-role counters and neutral duos at twelve games", () => {
  const idx = getSynergyIndex(fixture([true], [false], [true], [false]));
  idx.duoMap.set("Ahri|||Vi", { games: 12, wins: 6 });
  const result = evaluateActiveMatchups(idx, ["Ahri", "Vi"], ["Annie", "Ornn"]);
  assert.equal(result.blueSynergies.length, 1);
  assert.deepEqual(result.redSynergies, []);
  assert.deepEqual(result.counters, [
    { blueChamp: "Ahri", redChamp: "Annie", games: 4, blueWinRate: 50, sameRole: true },
  ]);
  assert.equal(result.matchupDelta, 0);
});

test("active draft limits displayed pairs and clamps both directions", () => {
  const idx = getSynergyIndex(fixture([true], [true], [true], [true]));
  const result = evaluateActiveMatchups(idx, alpha, beta);
  assert.equal(result.blueSynergies.length, 4);
  assert.equal(result.redSynergies.length, 4);
  assert.equal(result.counters.length, 5);
  assert.equal(result.counters[0].sameRole, true);
  assert.equal(result.matchupDelta, 5.5);
  assert.equal(evaluateActiveMatchups(idx, beta, alpha).matchupDelta, -5.5);
});

test("unknown teams return null and empty histories have zero impact", async () => {
  const store = fixture();
  assert.equal(computeWhatIfBanImpact(store, "missing", [], "en"), null);
  assert.equal(await buildTeamComparison(store, "a", "missing", "en"), null);
  const result = computeWhatIfBanImpact(store, "a", [], "en");
  assert.ok(result);
  assert.deepEqual(result.selectedBans, []);
  assert.deepEqual(result.topCandidates, []);
  assert.deepEqual(result.fallbacks, []);
  assert.equal(result.winRateDelta, 0);
  assert.equal(result.fearlessImpactDelta, 0);
});

test("automatic ban separates overall and later-game impact and filters fallback roles", () => {
  const store = fixture(
    [true, 1, ["Ahri"]], [true, 1, ["Ahri"]], [true, 2, ["Ahri"]], [false, 3, ["Ahri"]],
    [true, 1, ["Syndra", "Garen"]], [false, 2, ["Syndra", "Garen"]], [false, 3, ["Syndra"]],
  );
  const result = computeWhatIfBanImpact(store, "a", [], "en");
  assert.ok(result);
  assert.deepEqual(result.selectedBans, ["Ahri"]);
  assert.deepEqual(result.topCandidates, [{
    champion: "Ahri", slug: "Ahri", role: "Mid", gamesWith: 4, winRateWith: 75,
    gamesWithout: 3, winRateWithout: 33.3, winRateDrop: 41.7, g1PickRate: 66.7,
  }]);
  assert.deepEqual(result.withTargets, { games: 4, wins: 3, winRate: 75, g1Games: 2, g2PlusGames: 2 });
  assert.deepEqual(result.withoutTargets, {
    games: 3, wins: 1, winRate: 33.3, g2PlusGames: 2, g2PlusWinRate: 0,
  });
  assert.equal(result.winRateDelta, -41.7);
  assert.equal(result.fearlessImpactDelta, -75);
  assert.deepEqual(result.fallbacks, [
    { champion: "Syndra", slug: "Syndra", role: "Mid", games: 3, wins: 1, winRate: 33.3 },
  ]);
});

test("manual bans count overlapping picks once and ignore opponents and the fourth ban", () => {
  const store = fixture([false, 1, ["Ahri", "Vi"]], [false, 2, ["Vi"]], [true, 3, ["Garen"]]);
  const result = computeWhatIfBanImpact(store, "a", ["Ahri", "Vi", "Jinx", "Garen"], "en");
  assert.ok(result);
  assert.deepEqual(result.selectedBans, ["Ahri", "Vi", "Jinx"]);
  assert.equal(result.withTargets.games, 2);
  assert.equal(result.withoutTargets.games, 1);
  assert.equal(result.winRateDelta, 100);
});

test("comparison keeps team identities, side splits and macro statistics aligned", async () => {
  const store = fixture([true], [false], [false, 2, alpha, true]);
  const result = await buildTeamComparison(store, "b", "a", "en");
  assert.ok(result);
  const { macro: blue, ...blueRecord } = result.blue;
  const { macro: red, ...redRecord } = result.red;
  assert.deepEqual(blueRecord, {
    teamId: "b", name: "Beta", games: 3, winRate: 66.7, blueWinRate: 100, redWinRate: 50,
  });
  assert.deepEqual(redRecord, {
    teamId: "a", name: "Alpha", games: 3, winRate: 33.3, blueWinRate: 50, redWinRate: 0,
  });
  assert.deepEqual([blue.gamesAnalyzed, blue.firstBloodRate, blue.avgDragons], [3, 0, 2]);
  assert.deepEqual([red.gamesAnalyzed, red.firstBloodRate, red.avgDragons], [3, 100, 0]);
});
import { buildTeamScoutingReport } from "../server/analytics.ts";

test("scouting excludes extra telemetry games and tolerates one failed series", async t => {
  const warning = t.mock.method(console, "warn", () => {});
  const store = fixture([true], [false]);
  const load = store.getSeriesTelemetry;
  store.getSeriesTelemetry = async id => {
    if (id === "1") throw new Error("synthetic failure");
    const tel = (await load(id))!;
    tel.games.push({ ...tel.games[0], gameNumber: 2, gameId: "extra" });
    return tel;
  };
  const report = await buildTeamScoutingReport(store, "a", { patch: "test" });
  assert.equal(warning.mock.callCount(), 1);
  assert.deepEqual(warning.mock.calls[0].arguments.slice(0, 2), ["Skipping unreadable series", "1"]);
  assert.equal(report?.macro.gamesAnalyzed, 1);
});

test("missing comparison games cannot generate a ban advantage", () => {
  const store = fixture([true], [true], [true], [true], [false]);
  store.rostersByGame.delete("4");
  const result = computeWhatIfBanImpact(store, "a", ["Vi", "Vi"], "en")!;
  assert.deepEqual(result.selectedBans, ["Vi"]);
  assert.equal(result.withoutTargets.games, 0);
  assert.equal(result.winRateDelta, 0);
  assert.equal(result.fearlessImpactDelta, 0);
  assert.deepEqual(result.topCandidates, []);
  assert.match(result.summary, /Insufficient/);
});

import { discoverPatches, evaluateDraft, generateCoachBriefMarkdown } from "../server/analytics.ts";

test("patch selection scopes meta, comfort, duo and counter evidence", async () => {
  const newer = ["Lux", ...alpha.slice(1)];
  const store = fixture(...Array.from({ length: 10 }, (_, i): Game =>
    [i < 5, 1, i < 5 ? alpha : newer]));
  store.games.forEach((g, i) => { g.patch = i < 5 ? "16.9" : "16.19"; });
  store.characters = ["Ahri", "Lux"].map(name => ({ name, games_played: 5 })) as GridDataStore["characters"];
  const req = { blueTeamId: "a", redTeamId: "b", gameNumber: 1, fearlessLocked: [],
    blueBans: [], redBans: [], bluePicks: ["Vi"], redPicks: ["Annie"],
    activeTurnSide: "blue" as const, activeTurnType: "pick" as const };
  const run = (patch?: string) => evaluateDraft(store, { ...req, patch });
  assert.deepEqual(discoverPatches(store).patches, ["16.19", "16.9"]);
  const old = await run("16.9"), latest = await run("latest");
  assert.equal(latest.activePatch, "16.19");
  assert.equal(old.recommendations[0].champion, "Ahri");
  assert.equal(latest.recommendations[0].champion, "Lux");
  assert.equal(old.recommendations[0].synergyTag?.games, 5);
  assert.equal(old.recommendations[0].counterTag?.games, 5);
  assert.equal(getSynergyIndex(store, "16.19").champBase.has("Ahri"), false);
  assert.notDeepEqual(old.bluePoolDepth, latest.bluePoolDepth);
  assert.notEqual(old.blueWinProb, latest.blueWinProb);
  assert.deepEqual(latest.samples["Vi × Annie"], [5, 10]);
  assert.deepEqual(await run(), await run("all"));
  assert.deepEqual((await run("17.1")).fallbackTeams, ["B", "R"]);
  assert.match((await generateCoachBriefMarkdown(store, { ...req, patch: "latest" })).markdown, /16\.19/);
  store.games.forEach(g => { g.patch = "unknown"; });
  assert.equal((await run("latest")).activePatch, "all");
});
