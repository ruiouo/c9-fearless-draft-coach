import {
  GridDataStore,
  GameRecord,
  ParsedSeriesTelemetry,
} from "./gridLoader.ts";
import {
  ChampionMeta,
  Role,
  getChampionMeta,
  getDDragonSlug,
  inferPlayerRole,
} from "./championMeta.ts";
import {
  ActiveDraftCounter,
  ActiveDraftSynergy,
  CounterTag,
  SynergyTag,
  evaluateActiveMatchups,
  findBestCounter,
  findBestSynergy,
  getSynergyIndex, duoKey, vsKey,
} from "./synergyEngine.ts";

export interface PlayerPoolEntry {
  champion: string;
  slug: string;
  games: number;
  wins: number;
  winRate: number;
  g1Games: number;
  lateGames: number; // Game 3, 4, 5
  primaryRole: Role;
}

export interface PlayerScoutingProfile {
  playerId: string;
  playerName: string;
  role: Role;
  totalGames: number;
  winRate: number;
  uniqueChampions: number;
  fearlessDepthScore: number; // 0-100
  champions: PlayerPoolEntry[];
}

export interface BanStat {
  champion: string;
  slug: string;
  count: number;
  rate: number; // % of analyzed games
  phase1Count: number;
}

export interface FearlessGameSplit {
  bucket: string;
  games: number;
  wins: number;
  winRate: number;
  uniqueChamps: number;
  avgDurationMin: number;
}

export interface MacroProfile {
  gamesAnalyzed: number;
  firstBloodRate: number;
  firstVoidGrubRate: number;
  avgVoidGrubs: number;
  firstHeraldRate: number;
  firstDragonRate: number;
  avgDragons: number;
  firstTowerRate: number;
  baronControlRate: number;
  avgDurationMin: number;
  avgVisionPerMin: number;
  avgGoldPerMin: number;
  avgGoldDiff: number;
  plateShareTop: number;
  plateShareMid: number;
  plateShareBot: number;
  playstyleTag: string;
  playstyleSummary: string;
}

export interface AntiStratInsight {
  id: string;
  category: "Draft Target" | "Fearless Pinch" | "Macro Counter" | "Side Priority";
  priority: "HIGH" | "MEDIUM";
  title: string;
  metric: string;
  evidence: string;
  action: string;
}

export interface RecentSeriesSummary {
  seriesId: string;
  event: string;
  stage: string;
  date: string;
  opponentId: string;
  opponentName: string;
  teamScore: number;
  opponentScore: number;
  won: boolean;
  games: Array<{
    gameId: string;
    gameNumber: number;
    patch: string;
    blueTeamId: string;
    blueTeamName: string;
    redTeamId: string;
    redTeamName: string;
    winnerTeamId: string;
    bluePicks: string[];
    redPicks: string[];
    blueBans: string[];
    redBans: string[];
  }>;
}

export interface TeamScoutingReport {
  team: {
    teamId: string;
    name: string;
    region: string;
    seriesCount: number;
    lastSeen: string;
  };
  record: {
    games: number;
    wins: number;
    winRate: number;
    blueGames: number;
    blueWinRate: number;
    redGames: number;
    redWinRate: number;
    patches: string[];
  };
  fearlessSplits: FearlessGameSplit[];
  roster: PlayerScoutingProfile[];
  draftTendencies: {
    gamesAnalyzed: number;
    topBansByTeam: BanStat[];
    topBansAgainstTeam: BanStat[];
    firstPickPriorities: Array<{ champion: string; slug: string; count: number; rate: number }>;
    mostPicked: Array<{ champion: string; slug: string; games: number; wins: number; winRate: number; role: Role }>;
  };
  macro: MacroProfile;
  insights: AntiStratInsight[];
  recentSeries: RecentSeriesSummary[];
}

const ROLE_ORDER: Role[] = ["Top", "Jungle", "Mid", "Bot", "Support"];

function pct(num: number, den: number): number {
  if (!den) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function getTeamGames(store: GridDataStore, teamId: string, patch?: string): GameRecord[] {
  return store.games
    .filter((g) => {
      const involved = g.team1_id === teamId || g.team2_id === teamId;
      if (!involved) return false;
      if (patch && patch !== "all" && g.patch?.trim() !== patch) return false;
      return true;
    })
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
}

export async function buildTeamScoutingReport(
  store: GridDataStore,
  teamId: string,
  options: { patch?: string; telemetrySeriesLimit?: number } = {}
): Promise<TeamScoutingReport | null> {
  const team = store.teamById.get(teamId);
  if (!team) return null;

  const allTeamGames = getTeamGames(store, teamId, options.patch);
  const patches = [...new Set(getTeamGames(store, teamId).map((g) => g.patch))].sort().reverse();

  let wins = 0;
  let blueGames = 0;
  let blueWins = 0;
  let redGames = 0;
  let redWins = 0;

  const champAgg = new Map<string, { games: number; wins: number }>();
  const playerMap = new Map<
    string,
    {
      playerId: string;
      playerName: string;
      totalGames: number;
      wins: number;
      recentGames: number;
      champs: Map<string, { games: number; wins: number; g1: number; late: number }>;
    }
  >();

  const recentGameCutoff = Math.max(0, allTeamGames.length - 15);
  const recentGameIdSet = new Set(allTeamGames.slice(recentGameCutoff).map((g) => g.game_id));

  const bucketMap: Record<string, { games: number; wins: number; champs: Set<string>; durations: number[] }> = {
    "Game 1": { games: 0, wins: 0, champs: new Set(), durations: [] },
    "Game 2": { games: 0, wins: 0, champs: new Set(), durations: [] },
    "Game 3": { games: 0, wins: 0, champs: new Set(), durations: [] },
    "Game 4-5": { games: 0, wins: 0, champs: new Set(), durations: [] },
  };

  for (const g of allTeamGames) {
    const isT1 = g.team1_id === teamId;
    const side = isT1 ? g.team1_side : g.team2_side;
    const won = g.winner_team_id === teamId;
    if (won) wins++;
    if (side === "blue") {
      blueGames++;
      if (won) blueWins++;
    } else {
      redGames++;
      if (won) redWins++;
    }

    const bucketKey =
      g.game_number === 1
        ? "Game 1"
        : g.game_number === 2
        ? "Game 2"
        : g.game_number === 3
        ? "Game 3"
        : "Game 4-5";
    bucketMap[bucketKey].games++;
    if (won) bucketMap[bucketKey].wins++;

    const rosterRows = (store.rostersByGame.get(g.game_id) || []).filter((r) => r.team_id === teamId);
    for (const r of rosterRows) {
      bucketMap[bucketKey].champs.add(r.character_name);

      const cAgg = champAgg.get(r.character_name) || { games: 0, wins: 0 };
      cAgg.games++;
      if (won) cAgg.wins++;
      champAgg.set(r.character_name, cAgg);

      let p = playerMap.get(r.player_id);
      if (!p) {
        p = {
          playerId: r.player_id,
          playerName: r.player_name,
          totalGames: 0,
          wins: 0,
          recentGames: 0,
          champs: new Map(),
        };
        playerMap.set(r.player_id, p);
      }
      p.playerName = r.player_name;
      p.totalGames++;
      if (won) p.wins++;
      if (recentGameIdSet.has(g.game_id)) p.recentGames++;

      const pc = p.champs.get(r.character_name) || { games: 0, wins: 0, g1: 0, late: 0 };
      pc.games++;
      if (won) pc.wins++;
      if (g.game_number === 1) pc.g1++;
      if (g.game_number >= 3) pc.late++;
      p.champs.set(r.character_name, pc);
    }
  }

  // Infer roles for all players and pick active 5-man roster (1 per role, preferring recentGames)
  const allPlayers: Array<PlayerScoutingProfile & { recentGames: number }> = [];
  for (const p of playerMap.values()) {
    const counts: Record<string, number> = {};
    for (const [c, st] of p.champs.entries()) counts[c] = st.games;
    const role = inferPlayerRole(counts);
    const champions: PlayerPoolEntry[] = [...p.champs.entries()]
      .map(([champion, st]) => ({
        champion,
        slug: getDDragonSlug(champion),
        games: st.games,
        wins: st.wins,
        winRate: pct(st.wins, st.games),
        g1Games: st.g1,
        lateGames: st.late,
        primaryRole: getChampionMeta(champion).roles[0],
      }))
      .sort((a, b) => b.games - a.games || b.winRate - a.winRate);

    const provenCount = champions.filter((c) => c.games >= 2).length;
    const fearlessDepthScore = Math.min(
      100,
      Math.round(provenCount * 10 + champions.length * 2.5)
    );

    allPlayers.push({
      playerId: p.playerId,
      playerName: p.playerName,
      role,
      totalGames: p.totalGames,
      winRate: pct(p.wins, p.totalGames),
      uniqueChampions: champions.length,
      fearlessDepthScore,
      champions,
      recentGames: p.recentGames,
    });
  }

  // Assign best active player to each role
  const activeRoster: PlayerScoutingProfile[] = [];
  const usedPlayerIds = new Set<string>();
  for (const role of ROLE_ORDER) {
    const candidates = allPlayers
      .filter((p) => p.role === role && !usedPlayerIds.has(p.playerId))
      .sort((a, b) => b.recentGames - a.recentGames || b.totalGames - a.totalGames);
    if (candidates[0]) {
      usedPlayerIds.add(candidates[0].playerId);
      const { recentGames: _r, ...clean } = candidates[0];
      activeRoster.push(clean);
    }
  }
  // Fill any missing role with remaining most active player
  for (const role of ROLE_ORDER) {
    if (!activeRoster.find((p) => p.role === role)) {
      const fallback = allPlayers
        .filter((p) => !usedPlayerIds.has(p.playerId))
        .sort((a, b) => b.recentGames - a.recentGames || b.totalGames - a.totalGames)[0];
      if (fallback) {
        usedPlayerIds.add(fallback.playerId);
        const { recentGames: _r, ...clean } = fallback;
        activeRoster.push({ ...clean, role });
      }
    }
  }
  activeRoster.sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));

  // Stream telemetry for the most recent series (up to telemetrySeriesLimit)
  const seriesOrder = [...new Set(allTeamGames.map((g) => g.series_id))].reverse();
  const limit = options.telemetrySeriesLimit ?? 14;
  const targetSeriesIds = seriesOrder.slice(0, limit);

  const telemetryResults: ParsedSeriesTelemetry[] = [];
  for (const sid of targetSeriesIds) {
    const telemetry = await store.getSeriesTelemetry(sid).catch((error: unknown) => {
      console.warn("Skipping unreadable series", sid, error);
      return null;
    });
    if (!telemetry || !Array.isArray(telemetry.games)) continue;
    const eligible = allTeamGames.filter(game => game.series_id === sid);
    const games = telemetry.games.filter(g => eligible.some(record =>
      g.gameId ? record.game_id === g.gameId : record.game_number === g.gameNumber
    ));
    telemetryResults.push({ ...telemetry, games });
  }
  const telemetryBySeries = new Map(telemetryResults.map((t) => [t.seriesId, t]));

  // Aggregate bans, first picks, and macro telemetry
  const bansByTeam = new Map<string, { count: number; phase1: number }>();
  const bansAgainstTeam = new Map<string, { count: number; phase1: number }>();
  const firstPicks = new Map<string, number>();

  let macroGames = 0;
  let fbCount = 0;
  let fGrubCount = 0;
  let grubSum = 0;
  let fHeraldCount = 0;
  let fDrakeCount = 0;
  let drakeSum = 0;
  let fTowerCount = 0;
  let baronGames = 0;
  let durSum = 0;
  let visionSum = 0;
  let gpmSum = 0;
  let goldDiffSum = 0;
  let platesTopSum = 0;
  let platesMidSum = 0;
  let platesBotSum = 0;

  let draftGamesAnalyzed = 0;

  for (const tel of telemetryResults) {
    for (const g of tel.games) {
      const ourTeam = g.teams.find((t) => t.teamId === teamId);
      if (!ourTeam) continue;

      macroGames++;
      if (ourTeam.firstKill) fbCount++;
      if (ourTeam.firstVoidGrub) fGrubCount++;
      grubSum += ourTeam.voidGrubs;
      if (ourTeam.firstRiftHerald) fHeraldCount++;
      if (ourTeam.firstDragon) fDrakeCount++;
      drakeSum += ourTeam.dragons;
      if (ourTeam.firstTower) fTowerCount++;
      if (ourTeam.barons > 0) baronGames++;
      durSum += g.durationSeconds;
      visionSum += ourTeam.visionScorePerMinute;
      gpmSum += ourTeam.moneyPerMinute;
      goldDiffSum += ourTeam.moneyDifference;
      platesTopSum += ourTeam.platesTop;
      platesMidSum += ourTeam.platesMid;
      platesBotSum += ourTeam.platesBot;

      const bKey =
        g.gameNumber === 1
          ? "Game 1"
          : g.gameNumber === 2
          ? "Game 2"
          : g.gameNumber === 3
          ? "Game 3"
          : "Game 4-5";
      if (bucketMap[bKey]) bucketMap[bKey].durations.push(g.durationSeconds / 60);

      if (g.draftActions.length > 0) {
        draftGamesAnalyzed++;
        let pickSeenForTeam = false;
        for (const d of g.draftActions) {
          if (!d.champion) continue;
          const isPhase1 = d.sequenceNumber <= 6;
          if (d.type === "ban") {
            if (d.teamId === teamId) {
              const cur = bansByTeam.get(d.champion) || { count: 0, phase1: 0 };
              cur.count++;
              if (isPhase1) cur.phase1++;
              bansByTeam.set(d.champion, cur);
            } else {
              const cur = bansAgainstTeam.get(d.champion) || { count: 0, phase1: 0 };
              cur.count++;
              if (isPhase1) cur.phase1++;
              bansAgainstTeam.set(d.champion, cur);
            }
          } else if (d.type === "pick" && d.teamId === teamId && !pickSeenForTeam) {
            pickSeenForTeam = true;
            firstPicks.set(d.champion, (firstPicks.get(d.champion) || 0) + 1);
          }
        }
      }
    }
  }

  const totalPlates = platesTopSum + platesMidSum + platesBotSum || 1;
  const plateShareTop = pct(platesTopSum, totalPlates);
  const plateShareMid = pct(platesMidSum, totalPlates);
  const plateShareBot = pct(platesBotSum, totalPlates);
  const firstVoidGrubRate = pct(fGrubCount, macroGames);
  const firstDragonRate = pct(fDrakeCount, macroGames);
  const firstHeraldRate = pct(fHeraldCount, macroGames);
  const avgDurationMin = macroGames ? round1(durSum / macroGames / 60) : 31.5;

  let playstyleTag = "Balanced Objective Control";
  let playstyleSummary = "Distributes early jungle pathing evenly across river objectives without extreme lane bias.";
  if (firstVoidGrubRate >= firstDragonRate + 10 || plateShareTop >= plateShareBot + 5) {
    playstyleTag = "Top-Side Grub & Herald Tempo";
    playstyleSummary = `Prioritizes early top-river control (${firstVoidGrubRate}% First Grubs, ${firstHeraldRate}% First Herald) and top-lane plate pressure (${plateShareTop}% share).`;
  } else if (firstDragonRate >= firstVoidGrubRate + 10 || plateShareBot >= plateShareTop + 5) {
    playstyleTag = "Bot-Side Dragon Scaling";
    playstyleSummary = `Plays through bot-river dragon stacking (${firstDragonRate}% First Drake, ${round1(drakeSum / (macroGames || 1))} avg drakes) and bot plates (${plateShareBot}% share).`;
  } else if (avgDurationMin < 30.5) {
    playstyleTag = "Fast Early-Game Skirmish";
    playstyleSummary = `Closes games quickly (avg ${avgDurationMin}m) via early fight acceleration and high turret pressure.`;
  }

  const macro: MacroProfile = {
    gamesAnalyzed: macroGames,
    firstBloodRate: pct(fbCount, macroGames),
    firstVoidGrubRate,
    avgVoidGrubs: macroGames ? round1(grubSum / macroGames) : 0,
    firstHeraldRate,
    firstDragonRate,
    avgDragons: macroGames ? round1(drakeSum / macroGames) : 0,
    firstTowerRate: pct(fTowerCount, macroGames),
    baronControlRate: pct(baronGames, macroGames),
    avgDurationMin,
    avgVisionPerMin: macroGames ? round1(visionSum / macroGames) : 0,
    avgGoldPerMin: macroGames ? Math.round(gpmSum / macroGames) : 0,
    avgGoldDiff: macroGames ? Math.round(goldDiffSum / macroGames) : 0,
    plateShareTop,
    plateShareMid,
    plateShareBot,
    playstyleTag,
    playstyleSummary,
  };

  const fearlessSplits: FearlessGameSplit[] = Object.entries(bucketMap).map(([bucket, st]) => ({
    bucket,
    games: st.games,
    wins: st.wins,
    winRate: pct(st.wins, st.games),
    uniqueChamps: st.champs.size,
    avgDurationMin: st.durations.length
      ? round1(st.durations.reduce((a, b) => a + b, 0) / st.durations.length)
      : avgDurationMin,
  }));

  const topBansByTeam: BanStat[] = [...bansByTeam.entries()]
    .map(([champion, st]) => ({
      champion,
      slug: getDDragonSlug(champion),
      count: st.count,
      rate: pct(st.count, draftGamesAnalyzed),
      phase1Count: st.phase1,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const topBansAgainstTeam: BanStat[] = [...bansAgainstTeam.entries()]
    .map(([champion, st]) => ({
      champion,
      slug: getDDragonSlug(champion),
      count: st.count,
      rate: pct(st.count, draftGamesAnalyzed),
      phase1Count: st.phase1,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const firstPickPriorities = [...firstPicks.entries()]
    .map(([champion, count]) => ({
      champion,
      slug: getDDragonSlug(champion),
      count,
      rate: pct(count, draftGamesAnalyzed),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const mostPicked = [...champAgg.entries()]
    .map(([champion, st]) => ({
      champion,
      slug: getDDragonSlug(champion),
      games: st.games,
      wins: st.wins,
      winRate: pct(st.wins, st.games),
      role: getChampionMeta(champion).roles[0],
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 15);

  // Build data-backed "How to Win" anti-strat insights for Cloud9 Kia
  const insights: AntiStratInsight[] = [];

  // 1. Fearless Game 3+ drop-off or endurance insight
  const g1 = fearlessSplits[0];
  const g3PlusGames = fearlessSplits[2].games + fearlessSplits[3].games;
  const g3PlusWins = fearlessSplits[2].wins + fearlessSplits[3].wins;
  const g3PlusWR = pct(g3PlusWins, g3PlusGames);
  const shallowestPlayer = [...activeRoster].sort(
    (a, b) => a.champions.filter((c) => c.games >= 2).length - b.champions.filter((c) => c.games >= 2).length
  )[0];

  if (g3PlusGames >= 3) {
    const delta = round1(g3PlusWR - g1.winRate);
    insights.push({
      id: "fearless-dropoff",
      category: "Fearless Pinch",
      priority: delta <= -8 ? "HIGH" : "MEDIUM",
      title:
        delta <= -8
          ? `Exploit Late-Series Fearless Fatigue (${delta}% WR drop in G3–5)`
          : `Deep-Series Resilience: Pinch ${shallowestPlayer?.role || "Target"} Pool Early`,
      metric: `G1: ${g1.winRate}% (${g1.games}g) -> G3–5: ${g3PlusWR}% (${g3PlusGames}g)`,
      evidence: `Across ${allTeamGames.length} official GRID games, ${team.name} drops from ${g1.winRate}% WR in Game 1 to ${g3PlusWR}% in Games 3–5. ${
        shallowestPlayer
          ? `${shallowestPlayer.playerName} (${shallowestPlayer.role}) has only ${
              shallowestPlayer.champions.filter((c) => c.games >= 2).length
            } proven stage picks (2+ games).`
          : ""
      }`,
      action: shallowestPlayer
        ? `Hand-shake high-priority ${shallowestPlayer.role} trades in Game 1–2, then stack 2 bans on ${shallowestPlayer.playerName}'s remaining comfort picks (${shallowestPlayer.champions
            .slice(0, 3)
            .map((c) => c.champion)
            .join(", ")}) in Game 3.`
        : `Force extended BO5 pool trades in Game 1–2 to exhaust their primary comfort openers.`,
    });
  }

  // 2. Top Target Ban / Comfort Denial
  const topCarryPick = mostPicked.find((c) => c.games >= 5 && c.winRate >= 55) || mostPicked[0];
  const topRespectBan = topBansAgainstTeam[0];
  if (topCarryPick) {
    insights.push({
      id: "draft-priority",
      category: "Draft Target",
      priority: "HIGH",
      title: `Neutralize ${topCarryPick.champion} Priority (${topCarryPick.winRate}% WR)`,
      metric: `${topCarryPick.games} picks · ${topCarryPick.winRate}% WR${
        topRespectBan ? ` · #1 Respect Ban: ${topRespectBan.champion} (${topRespectBan.rate}%)` : ""
      }`,
      evidence: `${team.name} leans heavily on ${topCarryPick.champion} (${topCarryPick.wins}W-${
        topCarryPick.games - topCarryPick.wins
      }L).${
        topRespectBan
          ? ` Opponents ban ${topRespectBan.champion} in ${topRespectBan.rate}% of their recent ${draftGamesAnalyzed} games (${topRespectBan.phase1Count} in Phase 1).`
          : ""
      }`,
      action: `Either B1-steal ${topCarryPick.champion} on Blue Side or keep it permanently banned in Phase 1 on Red Side to break their opening script.`,
    });
  }

  // 3. Macro Objective Counter
  if (macroGames >= 3) {
    const topBias = macro.firstVoidGrubRate >= macro.firstDragonRate;
    insights.push({
      id: "macro-counter",
      category: "Macro Counter",
      priority: Math.abs(macro.firstVoidGrubRate - macro.firstDragonRate) >= 12 ? "HIGH" : "MEDIUM",
      title: topBias
        ? `Contest Early Top-River & Grubs (${macro.firstVoidGrubRate}% First Grub Rate)`
        : `Punish Bot-River Dragon Stacking (${macro.firstDragonRate}% First Drake Rate)`,
      metric: `Grubs ${macro.firstVoidGrubRate}% vs Drake ${macro.firstDragonRate}% (n=${macroGames}g)`,
      evidence: `${macro.playstyleSummary} Avg game length is ${macro.avgDurationMin}m with ${macro.firstBloodRate}% First Blood and ${macro.baronControlRate}% Baron control.`,
      action: topBias
        ? `Draft winning Top/Mid push priority (e.g., Rumble/Jayce/Taliyah) to meet their 6-minute Void Grub setup, or cross-map dive Bot for early plates.`
        : `Draft Bot lane push + engage support (Varus/Ashe + Nautilus/Rell) to deny level-5 dragon setups and force them into unfavorable river skirmishes.`,
    });
  }

  // 4. Side Selection Advantage
  const sideDelta = round1(pct(blueWins, blueGames) - pct(redWins, redGames));
  insights.push({
    id: "side-priority",
    category: "Side Priority",
    priority: Math.abs(sideDelta) >= 10 ? "HIGH" : "MEDIUM",
    title:
      sideDelta >= 0
        ? `Blue-Side Dependent (+${sideDelta}% Blue WR Gap)`
        : `Dangerous Red-Side Counter-Pickers (${Math.abs(sideDelta)}% Red WR Edge)`,
    metric: `Blue ${pct(blueWins, blueGames)}% (${blueGames}g) · Red ${pct(redWins, redGames)}% (${redGames}g)`,
    evidence: `Based on ${allTeamGames.length} valid GRID matches, ${team.name} wins ${pct(
      blueWins,
      blueGames
    )}% on Blue vs ${pct(redWins, redGames)}% on Red.`,
    action:
      sideDelta >= 0
        ? `When Cloud9 Kia holds side selection, lock Blue Side to deny their B1 opener (${
            firstPickPriorities[0]?.champion || topCarryPick?.champion || "priority meta pick"
          }).`
        : `Respect their R5 counter-pick pocket; hold Cloud9's solo-lane flex picks until Phase 2 when playing Blue Side.`,
  });

  // Recent series list (for "Load Series into Fearless Simulator")
  const recentSeries: RecentSeriesSummary[] = [];
  for (const sid of seriesOrder.slice(0, 12)) {
    const sMeta = store.seriesById.get(sid);
    const sGames = allTeamGames.filter(game => game.series_id === sid);
    if (!sGames.length) continue;

    const firstG = sGames[0];
    const oppId = firstG.team1_id === teamId ? firstG.team2_id : firstG.team1_id;
    const oppName = firstG.team1_id === teamId ? firstG.team2_name : firstG.team1_name;
    let tScore = 0;
    let oScore = 0;
    const tel = telemetryBySeries.get(sid);

    const formattedGames = sGames.map((g) => {
      if (g.winner_team_id === teamId) tScore++;
      else oScore++;
      const blueId = g.team1_side === "blue" ? g.team1_id : g.team2_id;
      const blueName = g.team1_side === "blue" ? g.team1_name : g.team2_name;
      const redId = g.team1_side === "red" ? g.team1_id : g.team2_id;
      const redName = g.team1_side === "red" ? g.team1_name : g.team2_name;

      const roster = store.rostersByGame.get(g.game_id) || [];
      const bluePicks = roster.filter((r) => r.side === "blue").map((r) => r.character_name);
      const redPicks = roster.filter((r) => r.side === "red").map((r) => r.character_name);

      const telGame = tel?.games.find((tg) => tg.gameId === g.game_id || tg.gameNumber === g.game_number);
      const blueBans = (telGame?.draftActions || [])
        .filter((d) => d.type === "ban" && d.teamId === blueId)
        .map((d) => d.champion);
      const redBans = (telGame?.draftActions || [])
        .filter((d) => d.type === "ban" && d.teamId === redId)
        .map((d) => d.champion);

      return {
        gameId: g.game_id,
        gameNumber: g.game_number,
        patch: g.patch,
        blueTeamId: blueId,
        blueTeamName: blueName,
        redTeamId: redId,
        redTeamName: redName,
        winnerTeamId: g.winner_team_id,
        bluePicks,
        redPicks,
        blueBans,
        redBans,
      };
    });

    recentSeries.push({
      seriesId: sid,
      event: sMeta?.event || "Pro League",
      stage: sMeta?.stage || "",
      date: sMeta?.scheduled_start || firstG.started_at,
      opponentId: oppId,
      opponentName: oppName,
      teamScore: tScore,
      opponentScore: oScore,
      won: tScore > oScore,
      games: formattedGames,
    });
  }

  return {
    team: {
      teamId: team.team_id,
      name: team.name,
      region: team.region,
      seriesCount: team.series_count,
      lastSeen: team.last_seen,
    },
    record: {
      games: allTeamGames.length,
      wins,
      winRate: pct(wins, allTeamGames.length),
      blueGames,
      blueWinRate: pct(blueWins, blueGames),
      redGames,
      redWinRate: pct(redWins, redGames),
      patches,
    },
    fearlessSplits,
    roster: activeRoster,
    draftTendencies: {
      gamesAnalyzed: draftGamesAnalyzed,
      topBansByTeam,
      topBansAgainstTeam,
      firstPickPriorities,
      mostPicked,
    },
    macro,
    insights,
    recentSeries,
  };
}

// ============================================================
// LIVE FEARLESS DRAFT SIMULATOR & WINRATE EVALUATION ENGINE
// ============================================================

export interface DraftEvalRequest {
  patch?: string;
  blueTeamId: string;
  redTeamId: string;
  gameNumber: number;
  fearlessLocked: string[]; // champions played in earlier games of this series
  blueBans: string[];
  redBans: string[];
  bluePicks: string[];
  redPicks: string[];
  activeTurnSide: "blue" | "red";
  activeTurnType: "ban" | "pick";
}

export interface CompRadar {
  engage: number;
  frontline: number;
  early: number;
  scaling: number;
  poke: number;
  pick: number;
  adCount: number;
  apCount: number;
  tankCount: number;
  warnings: string[];
}

export interface RolePoolDepth {
  role: Role;
  playerName: string;
  totalProven: number;
  remainingProven: number;
  topRemaining: string[];
  status: "Healthy" | "Thin" | "Pinched";
}

export interface DraftRecommendation {
  champion: string;
  slug: string;
  role: Role;
  action: "ban" | "pick";
  score: number;
  winRateDelta: number; // projected +X.X% shift
  playerName?: string;
  reason: string;
  evidence: string;
  tags: string[];
  synergyTag?: SynergyTag | null;
  counterTag?: CounterTag | null;
}

export interface DraftEvalResponse {
  activePatch: string;
  samples: Record<string, [number, number]>;
  fallbackTeams: string[];
  blueWinProb: number;
  redWinProb: number;
  factors: Array<{ label: string; delta: number; detail: string }>;
  blueComp: CompRadar;
  redComp: CompRadar;
  bluePoolDepth: RolePoolDepth[];
  redPoolDepth: RolePoolDepth[];
  recommendations: DraftRecommendation[];
  matchupInsights: {
    blueSynergies: ActiveDraftSynergy[];
    redSynergies: ActiveDraftSynergy[];
    counters: ActiveDraftCounter[];
  };
  roleAssignments: {
    blue: Record<Role, string | null>;
    red: Record<Role, string | null>;
  };
}

function scoreComposition(picks: string[]): CompRadar {
  if (picks.length === 0) {
    return {
      engage: 0,
      frontline: 0,
      early: 0,
      scaling: 0,
      poke: 0,
      pick: 0,
      adCount: 0,
      apCount: 0,
      tankCount: 0,
      warnings: [],
    };
  }
  const metas = picks.map(getChampionMeta);
  const n = metas.length;
  const avg = (fn: (m: ChampionMeta) => number) =>
    Math.round((metas.reduce((s, m) => s + fn(m), 0) / n) * 10);

  const adCount = metas.filter((m) => m.damage === "AD").length;
  const apCount = metas.filter((m) => m.damage === "AP").length;
  const tankCount = metas.filter((m) => m.damage === "Tank" || m.frontline >= 8).length;
  const maxEngage = Math.max(...metas.map((m) => m.engage));

  const warnings: string[] = [];
  if (n >= 3 && apCount === 0 && !metas.some((m) => m.damage === "Hybrid")) {
    warnings.push("Full AD composition — vulnerable to armor stacking");
  }
  if (n >= 3 && adCount === 0 && !metas.some((m) => m.damage === "Hybrid")) {
    warnings.push("Heavy AP damage profile — vulnerable to MR stacking");
  }
  if (n >= 4 && tankCount === 0) {
    warnings.push("No primary frontline / tank to anchor objective fights");
  }
  if (n >= 4 && maxEngage < 7) {
    warnings.push("Low hard-engage reliability — must rely on poke or counter-engage");
  }

  return {
    engage: Math.min(100, avg((m) => m.engage)),
    frontline: Math.min(100, avg((m) => m.frontline)),
    early: Math.min(100, avg((m) => m.early)),
    scaling: Math.min(100, avg((m) => m.scaling)),
    poke: Math.min(100, avg((m) => m.poke)),
    pick: Math.min(100, avg((m) => m.pick)),
    adCount,
    apCount,
    tankCount,
    warnings,
  };
}

function compQualityScore(comp: CompRadar, pickCount: number): number {
  if (pickCount === 0) return 0;
  let score = 0;
  if (comp.frontline >= 45) score += 2.2;
  if (comp.engage >= 55) score += 2.0;
  if (comp.apCount >= 1 && comp.adCount >= 1) score += 2.5;
  score -= comp.warnings.length * 2.4;
  return score;
}

function inferFilledRoles(picks: string[]): Set<Role> {
  const filled = new Set<Role>();
  for (const ch of picks) {
    const roles = getChampionMeta(ch).roles;
    const free = roles.find((r) => !filled.has(r));
    if (free) filled.add(free);
  }
  return filled;
}

function assignPicksToRoles(picks: string[]): Record<Role, string | null> {
  const assigned: Record<Role, string | null> = {
    Top: null,
    Jungle: null,
    Mid: null,
    Bot: null,
    Support: null,
  };
  const remaining: string[] = [];
  // First pass: single-role specialists
  for (const ch of picks) {
    const roles = getChampionMeta(ch).roles;
    if (roles.length === 1 && !assigned[roles[0]]) {
      assigned[roles[0]] = ch;
    } else {
      remaining.push(ch);
    }
  }
  // Second pass: flex picks
  for (const ch of remaining) {
    const roles = getChampionMeta(ch).roles;
    const free = roles.find((r) => !assigned[r]) || ROLE_ORDER.find((r) => !assigned[r]);
    if (free) assigned[free] = ch;
  }
  return assigned;
}

function computePoolDepth(
  roster: PlayerScoutingProfile[],
  unavailable: Set<string>,
  filledRoles: Set<Role>
): RolePoolDepth[] {
  return ROLE_ORDER.map((role) => {
    const player = roster.find((p) => p.role === role);
    if (!player) {
      return {
        role,
        playerName: role,
        totalProven: 0,
        remainingProven: 0,
        topRemaining: [],
        status: "Healthy",
      };
    }
    const proven = player.champions.filter((c) => c.games >= 2);
    const remaining = proven.filter((c) => !unavailable.has(c.champion));
    const remCount = remaining.length;
    let status: "Healthy" | "Thin" | "Pinched" = "Healthy";
    if (!filledRoles.has(role)) {
      if (remCount <= 1) status = "Pinched";
      else if (remCount <= 3) status = "Thin";
    }
    return {
      role,
      playerName: player.playerName,
      totalProven: proven.length,
      remainingProven: remCount,
      topRemaining: remaining.slice(0, 4).map((c) => c.champion),
      status,
    };
  });
}

function getTeamComfortForChamp(
  roster: PlayerScoutingProfile[],
  champ: string
): { games: number; winRate: number; playerName: string; role: Role } | null {
  let best: { games: number; winRate: number; playerName: string; role: Role } | null = null;
  for (const p of roster) {
    const entry = p.champions.find((c) => c.champion === champ);
    if (entry && (!best || entry.games > best.games)) {
      best = {
        games: entry.games,
        winRate: entry.winRate,
        playerName: p.playerName,
        role: p.role,
      };
    }
  }
  return best;
}

export function discoverPatches(store: GridDataStore) {
  const counts = new Map<string, number>();
  for (const game of store.games) {
    const patch = game.patch?.trim();
    if (patch && !/^(unknown|all|latest)$/i.test(patch))
      counts.set(patch, (counts.get(patch) ?? 0) + 1);
  }
  const patches = [...counts.keys()].sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
  return { patches, latestPatch: patches[0] ?? null, countsByPatch: Object.fromEntries(counts) };
}

export function draftScope(store: GridDataStore, req: DraftEvalRequest) {
  const { latestPatch, countsByPatch } = discoverPatches(store);
  const activePatch = req.patch === "latest" ? latestPatch ?? "all" : req.patch || "all";
  const count = activePatch === "all" ? store.games.length : Object.hasOwn(countsByPatch, activePatch) ? countsByPatch[activePatch] : 0;
  const patch = count ? activePatch : "all";
  const samples: DraftEvalResponse["samples"] = { GRID: [count, store.games.length] };
  const fallbackTeams: string[] = [];
  function options(id: string, side: string) {
    const games = getTeamGames(store, id);
    const n = activePatch === "all" ? games.length : games.filter(g => g.patch?.trim() === activePatch).length;
    samples[side] = [n, games.length];
    if (!n && games.length) fallbackTeams.push(side);
    return { patch: n ? patch : "all", telemetrySeriesLimit: 10 };
  }
  return { activePatch, patch, samples, fallbackTeams,
    blue: options(req.blueTeamId, "B"), red: options(req.redTeamId, "R") };
}

export function patchSummary(result: DraftEvalResponse, lang = "en") {
  const [label, all, fallback] = lang === "zh" ? ["比赛版本", "全部版本", "使用全部版本"] :
    lang === "ko" ? ["경기 패치", "전체 패치", "전체 패치 사용"] :
    ["Match Patch", "All Patches", "Using all patches"];
  const counts = Object.entries(result.samples).map(([key, [n, total]]) => key + " n=" + n + "/" + total);
  return "**" + label + " / " + all + "** " + (result.activePatch === "all" ? all : result.activePatch)
    + " · " + counts.join(" · ") + (result.fallbackTeams.length ? " · " + fallback + " " + result.fallbackTeams.join(", ") : "");
}

export async function evaluateDraft(
  store: GridDataStore,
  req: DraftEvalRequest
): Promise<DraftEvalResponse> {
  const scope = draftScope(store, req);
  const [blueReport, redReport] = await Promise.all([
    buildTeamScoutingReport(store, req.blueTeamId, scope.blue),
    buildTeamScoutingReport(store, req.redTeamId, scope.red),
  ]);

  const blueRoster = blueReport?.roster || [];
  const redRoster = redReport?.roster || [];

  const unavailable = new Set<string>([
    ...req.fearlessLocked,
    ...req.blueBans,
    ...req.redBans,
    ...req.bluePicks,
    ...req.redPicks,
  ]);

  const blueFilled = inferFilledRoles(req.bluePicks);
  const redFilled = inferFilledRoles(req.redPicks);

  const bluePoolDepth = computePoolDepth(blueRoster, unavailable, blueFilled);
  const redPoolDepth = computePoolDepth(redRoster, unavailable, redFilled);

  const blueComp = scoreComposition(req.bluePicks);
  const redComp = scoreComposition(req.redPicks);

  // Compute transparent win probability factors
  const factors: Array<{ label: string; delta: number; detail: string }> = [];

  // 1. Historical Team Strength Baseline
  const blueBaseWR = blueReport?.record.winRate ?? 50;
  const redBaseWR = redReport?.record.winRate ?? 50;
  const baseDelta = round1((blueBaseWR - redBaseWR) * 0.22);
  factors.push({
    label: "Season Winrate Baseline",
    delta: baseDelta,
    detail: `${blueReport?.team.name || "Blue"} (${blueBaseWR}%) vs ${redReport?.team.name || "Red"} (${redBaseWR}%)`,
  });

  // 2. Side Advantage + Game Number (Fearless depth)
  const blueSideWR = blueReport?.record.blueWinRate ?? 52;
  const redSideWR = redReport?.record.redWinRate ?? 48;
  const sideDelta = round1((blueSideWR - redSideWR) * 0.12 + 1.2);
  factors.push({
    label: "Side Selection Edge",
    delta: sideDelta,
    detail: `Blue WR ${blueSideWR}% vs Red WR ${redSideWR}%`,
  });

  // 3. Roster Comfort & Mastery on Current Picks
  let blueComfortPts = 0;
  let redComfortPts = 0;
  for (const ch of req.bluePicks) {
    const c = getTeamComfortForChamp(blueRoster, ch);
    if (c) blueComfortPts += Math.min(3.5, c.games * 0.35 + (c.winRate - 50) * 0.04);
    else blueComfortPts -= 0.8;
  }
  for (const ch of req.redPicks) {
    const c = getTeamComfortForChamp(redRoster, ch);
    if (c) redComfortPts += Math.min(3.5, c.games * 0.35 + (c.winRate - 50) * 0.04);
    else redComfortPts -= 0.8;
  }
  const comfortDelta = round1(blueComfortPts - redComfortPts);
  factors.push({
    label: "Player Comfort & Mastery",
    delta: comfortDelta,
    detail: `GRID stage proficiency across ${req.bluePicks.length} Blue / ${req.redPicks.length} Red picks`,
  });

  // 4. Composition Synergy & Balance
  const compDelta = round1(
    compQualityScore(blueComp, req.bluePicks.length) -
      compQualityScore(redComp, req.redPicks.length)
  );
  factors.push({
    label: "Composition Balance",
    delta: compDelta,
    detail: "Frontline, hard engage, and AP/AD damage distribution",
  });

  // 5. Fearless Pool Pinch Pressure (Games 2-5)
  const bluePinched = bluePoolDepth.filter((d) => d.status === "Pinched").length;
  const blueThin = bluePoolDepth.filter((d) => d.status === "Thin").length;
  const redPinched = redPoolDepth.filter((d) => d.status === "Pinched").length;
  const redThin = redPoolDepth.filter((d) => d.status === "Thin").length;
  const pinchDelta = round1((redPinched * 2.8 + redThin * 1.1) - (bluePinched * 2.8 + blueThin * 1.1));
  factors.push({
    label: `Fearless Pool Pressure (G${req.gameNumber})`,
    delta: pinchDelta,
    detail: `${req.fearlessLocked.length} champs locked out · Red ${redPinched} pinched / Blue ${bluePinched} pinched`,
  });

  // 6. Real GRID Duo Synergy & Direct Matchup Counter Engine (1,697 pro games)
  const synIndex = getSynergyIndex(store, scope.patch);
  if (scope.activePatch !== "all") {
    const overall = getSynergyIndex(store);
    const addPair = (a: string, b: string, duo: boolean) => {
      const key = duo ? duoKey(a, b) : vsKey(a, b);
      const map = duo ? "duoMap" : "vsMap";
      scope.samples[a + (duo ? " + " : " × ") + b] = [
        scope.samples.GRID[0] ? synIndex[map].get(key)?.games ?? 0 : 0,
        overall[map].get(key)?.games ?? 0,
      ];
    };
    for (const team of [req.bluePicks, req.redPicks])
      team.forEach((a, i) => team.slice(i + 1).forEach(b => addPair(a, b, true)));
    req.bluePicks.forEach(a => req.redPicks.forEach(b => addPair(a, b, false)));
  }
  const activeMatchups = evaluateActiveMatchups(synIndex, req.bluePicks, req.redPicks);
  factors.push({
    label: "GRID Synergy & Counters",
    delta: activeMatchups.matchupDelta,
    detail: `${activeMatchups.blueSynergies.length} Blue duos · ${activeMatchups.redSynergies.length} Red duos · ${activeMatchups.counters.length} H2H counters`,
  });

  const totalDelta = factors.reduce((s, f) => s + f.delta, 0);
  const blueWinProb = Math.max(22, Math.min(78, round1(50 + totalDelta)));
  const redWinProb = round1(100 - blueWinProb);

  // Generate Top 5 Recommendations for active turn
  const actingRoster = req.activeTurnSide === "blue" ? blueRoster : redRoster;
  const oppRoster = req.activeTurnSide === "blue" ? redRoster : blueRoster;
  const actingReport = req.activeTurnSide === "blue" ? blueReport : redReport;
  const oppReport = req.activeTurnSide === "blue" ? redReport : blueReport;
  const actingPicks = req.activeTurnSide === "blue" ? req.bluePicks : req.redPicks;
  const oppPicks = req.activeTurnSide === "blue" ? req.redPicks : req.bluePicks;
  const actingFilled = req.activeTurnSide === "blue" ? blueFilled : redFilled;
  const oppFilled = req.activeTurnSide === "blue" ? redFilled : blueFilled;
  const oppDepth = req.activeTurnSide === "blue" ? redPoolDepth : bluePoolDepth;
  const actingComp = req.activeTurnSide === "blue" ? blueComp : redComp;

  const availableChamps = store.characters.filter((c) => !unavailable.has(c.name));
  const scored: DraftRecommendation[] = [];

  for (const ch of availableChamps) {
    const meta = getChampionMeta(ch.name);
    const picks = scope.patch === "all" ? ch.games_played : synIndex.champBase.get(ch.name)?.games ?? 0;
    const metaPopularity = scope.patch === "all" ? Math.min(15, picks / 30)
      : Math.min(15, 50 * picks / Math.max(1, synIndex.totalGames));

    if (req.activeTurnType === "ban") {
      const oppComfort = getTeamComfortForChamp(oppRoster, ch.name);
      const respectBan = oppReport?.draftTendencies.topBansAgainstTeam.find(
        (b) => b.champion === ch.name
      );
      const oppFirstPick = oppReport?.draftTendencies.firstPickPriorities.find(
        (f) => f.champion === ch.name
      );

      // Skip banning roles the opponent already locked in
      const targetsOpenRole = oppComfort ? !oppFilled.has(oppComfort.role) : meta.roles.some((r) => !oppFilled.has(r));
      if (!targetsOpenRole && req.gameNumber >= 1 && oppFilled.size >= 3) continue;

      let score = metaPopularity * 0.4;
      const reasons: string[] = [];
      const evidenceParts: string[] = [];

      if (oppComfort) {
        score += oppComfort.games * 3.8 + Math.max(0, oppComfort.winRate - 45) * 0.5;
        reasons.push(`Deny ${oppComfort.playerName}'s signature ${oppComfort.role} pick`);
        evidenceParts.push(`${oppComfort.games}g · ${oppComfort.winRate}% WR`);

        // Extra bonus if this pinches an already thin opponent role in Fearless!
        const depthInfo = oppDepth.find((d) => d.role === oppComfort.role);
        if (depthInfo && depthInfo.remainingProven <= 3 && !oppFilled.has(oppComfort.role)) {
          score += 18;
          reasons.push(`Pinches ${oppComfort.role} pool (${depthInfo.remainingProven} proven left)`);
        }
      }
      if (respectBan) {
        score += respectBan.rate * 0.45;
        evidenceParts.push(`Respect-banned in ${respectBan.rate}% of recent games`);
      }
      if (oppFirstPick) {
        score += oppFirstPick.rate * 0.4;
        reasons.push("High B1/R1 opener priority");
      }

      // Check if banning this champion breaks a deadly GRID duo with an enemy pick already locked
      const enemyDuo = oppPicks.length > 0 ? findBestSynergy(synIndex, ch.name, oppPicks, 4) : null;
      if (enemyDuo && enemyDuo.winRate >= 56) {
        score += (enemyDuo.winRate - 50) * 1.1;
        reasons.unshift(`Breaks ${enemyDuo.partner} duo (${enemyDuo.winRate}% WR)`);
        evidenceParts.unshift(`With ${enemyDuo.partner}: ${enemyDuo.winRate}% WR (${enemyDuo.games}g)`);
      }

      if (score > 8) {
        scored.push({
          champion: ch.name,
          slug: getDDragonSlug(ch.name),
          role: oppComfort?.role || meta.roles[0],
          action: "ban",
          score: round1(score),
          winRateDelta: round1(Math.min(5.2, Math.max(0.6, score / 16))),
          playerName: oppComfort?.playerName,
          reason: reasons[0] || "High pro-meta contest rate",
          evidence: evidenceParts.join(" · ") || `${picks} pro picks in GRID dataset`,
          tags: meta.tags.slice(0, 2),
          synergyTag: enemyDuo,
          counterTag: null,
        });
      }
    } else {
      // PICK recommendation
      const openRole = meta.roles.find((r) => !actingFilled.has(r));
      if (!openRole) continue; // Don't recommend duplicate roles

      const ourComfort = getTeamComfortForChamp(actingRoster, ch.name);
      const oppComfort = getTeamComfortForChamp(oppRoster, ch.name);
      let score = metaPopularity * 0.7;
      const reasons: string[] = [];
      const evidenceParts: string[] = [];

      if (ourComfort && ourComfort.role === openRole) {
        score += ourComfort.games * 4.2 + Math.max(0, ourComfort.winRate - 45) * 0.55;
        reasons.push(`${ourComfort.playerName} comfort (${openRole})`);
        evidenceParts.push(`${ourComfort.games}g · ${ourComfort.winRate}% WR`);
      } else if (ourComfort) {
        score += ourComfort.games * 2.5;
        reasons.push(`Flex comfort for ${ourComfort.playerName}`);
        evidenceParts.push(`${ourComfort.games}g · ${ourComfort.winRate}% WR`);
      }

      // Composition synergy needs
      if (actingPicks.length >= 2 && actingComp.apCount === 0 && meta.damage === "AP") {
        score += 14;
        reasons.push("Fixes missing AP damage threat");
      }
      if (actingPicks.length >= 2 && actingComp.adCount === 0 && meta.damage === "AD") {
        score += 12;
        reasons.push("Balances physical damage profile");
      }
      if (actingPicks.length >= 2 && actingComp.tankCount === 0 && meta.frontline >= 8) {
        score += 14;
        reasons.push("Adds essential frontline tankiness");
      }
      if (actingPicks.length >= 2 && actingComp.engage < 55 && meta.engage >= 8) {
        score += 12;
        reasons.push("Provides reliable hard engage");
      }

      // Takeaway value against opponent
      if (oppComfort && !oppFilled.has(oppComfort.role) && oppComfort.games >= 4) {
        score += 10;
        reasons.push(`Steals ${oppComfort.playerName} priority pick`);
      }

      // First-pick meta priority bonus in early draft
      const ourFirstPick = actingReport?.draftTendencies.firstPickPriorities.find(
        (f) => f.champion === ch.name
      );
      if (actingPicks.length === 0 && ourFirstPick) {
        score += ourFirstPick.rate * 0.35;
      }

      // Real GRID Duo Synergy with our already-picked champions
      const bestSyn = actingPicks.length > 0 ? findBestSynergy(synIndex, ch.name, actingPicks, 4) : null;
      if (bestSyn) {
        score += Math.min(20, (bestSyn.winRate - 50) * 1.15 + Math.min(6, bestSyn.games * 0.3));
        reasons.unshift(`Pro duo w/ ${bestSyn.partner} (${bestSyn.winRate}% WR)`);
        evidenceParts.unshift(`Duo ${bestSyn.partner}: ${bestSyn.winRate}% (${bestSyn.games}g)`);
      }

      // Real GRID Matchup Counter against enemy already-picked champions
      const bestCounter = oppPicks.length > 0 ? findBestCounter(synIndex, ch.name, oppPicks, 4) : null;
      if (bestCounter) {
        score += Math.min(22, (bestCounter.winRate - 50) * (bestCounter.sameRole ? 1.4 : 0.9) + Math.min(5, bestCounter.games * 0.25));
        if (bestCounter.sameRole || !bestSyn) {
          reasons.unshift(`Counters ${bestCounter.enemy} (${bestCounter.winRate}% WR)`);
        }
        evidenceParts.unshift(`vs ${bestCounter.enemy}: ${bestCounter.winRate}% (${bestCounter.games}g)`);
      }

      scored.push({
        champion: ch.name,
        slug: getDDragonSlug(ch.name),
        role: openRole,
        action: "pick",
        score: round1(score),
        winRateDelta: round1(Math.min(5.8, Math.max(0.5, score / 15))),
        playerName: ourComfort?.playerName,
        reason: reasons[0] || `Strong ${openRole} meta fit (${meta.tags[0] || "Balanced"})`,
        evidence: evidenceParts.join(" · ") || `${picks} pro picks · ${meta.damage} ${openRole}`,
        tags: meta.tags.slice(0, 2),
        synergyTag: bestSyn,
        counterTag: bestCounter,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    activePatch: scope.activePatch, samples: scope.samples, fallbackTeams: scope.fallbackTeams,
    blueWinProb,
    redWinProb,
    factors,
    blueComp,
    redComp,
    bluePoolDepth,
    redPoolDepth,
    recommendations: scored.slice(0, 5),
    matchupInsights: {
      blueSynergies: activeMatchups.blueSynergies,
      redSynergies: activeMatchups.redSynergies,
      counters: activeMatchups.counters,
    },
    roleAssignments: {
      blue: assignPicksToRoles(req.bluePicks),
      red: assignPicksToRoles(req.redPicks),
    },
  };
}

export async function generateCoachBriefMarkdown(
  store: GridDataStore,
  req: DraftEvalRequest
): Promise<{ markdown: string }> {
  const scope = draftScope(store, req);
  const [blueReport, redReport, evalRes] = await Promise.all([
    buildTeamScoutingReport(store, req.blueTeamId, scope.blue),
    buildTeamScoutingReport(store, req.redTeamId, scope.red),
    evaluateDraft(store, req),
  ]);

  const blueName = blueReport?.team.name || "Blue Team";
  const redName = redReport?.team.name || "Red Team";

  const lines: string[] = [
    `# FearlessDesk C9 — Coach Matchup & Draft Brief`,
    ``,
    patchSummary(evalRes),
    `**Matchup:** ${blueName} (Blue) vs ${redName} (Red) · **Game ${req.gameNumber} (Fearless Draft)**`,
    `**Live Win Projection:** ${blueName} **${evalRes.blueWinProb}%** — **${evalRes.redWinProb}%** ${redName}`,
    ``,
    `---`,
    ``,
    `## 1. Current Draft State`,
    `- **${blueName} Bans:** ${req.blueBans.join(", ") || "None yet"}`,
    `- **${redName} Bans:** ${req.redBans.join(", ") || "None yet"}`,
    `- **${blueName} Picks:** ${req.bluePicks.join(", ") || "None yet"}`,
    `- **${redName} Picks:** ${req.redPicks.join(", ") || "None yet"}`,
    `- **Fearless Locked Out (${req.fearlessLocked.length} champions):** ${req.fearlessLocked.join(", ") || "None (Game 1)"}`,
    ``,
    `## 2. Immediate Next-Turn Recommendations (${req.activeTurnSide.toUpperCase()} ${req.activeTurnType.toUpperCase()})`,
    ...evalRes.recommendations.map(
      (r, idx) =>
        `${idx + 1}. **${r.champion}** (${r.role}, est. +${r.winRateDelta}% WR) — ${r.reason} _[${r.evidence}]_`
    ),
    ``,
    `## 3. Fearless Pool Pinch Status`,
    `### ${blueName} Remaining Proven Picks`,
    ...evalRes.bluePoolDepth.map(
      (d) => `- **${d.role} (${d.playerName}):** ${d.remainingProven}/${d.totalProven} left [${d.status}] — ${d.topRemaining.join(", ") || "Depleted"}`
    ),
    ``,
    `### ${redName} Remaining Proven Picks`,
    ...evalRes.redPoolDepth.map(
      (d) => `- **${d.role} (${d.playerName}):** ${d.remainingProven}/${d.totalProven} left [${d.status}] — ${d.topRemaining.join(", ") || "Depleted"}`
    ),
    ``,
    `## 4. Opponent Macro & Anti-Strat Insights (${redName})`,
    `- **Playstyle:** ${redReport?.macro.playstyleTag || "N/A"} — ${redReport?.macro.playstyleSummary || ""}`,
    `- **Objective Rates (n=${redReport?.macro.gamesAnalyzed || 0}g):** First Blood ${redReport?.macro.firstBloodRate || 0}% · First Void Grubs ${redReport?.macro.firstVoidGrubRate || 0}% · First Herald ${redReport?.macro.firstHeraldRate || 0}% · First Dragon ${redReport?.macro.firstDragonRate || 0}% · Baron ${redReport?.macro.baronControlRate || 0}%`,
    ...(redReport?.insights || []).map(
      (ins) => `- **[${ins.priority} · ${ins.category}] ${ins.title}** (${ins.metric}) — ${ins.action}`
    ),
    ``,
    `---`,
    `*Generated by FearlessDesk C9 using official GRID Esports Telemetry (Sky's The Limit 2026 Hackathon).*`,
  ];

  return { markdown: lines.join("\n") };
}
