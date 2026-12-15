import { GridDataStore } from "./gridLoader.ts";
import { buildTeamScoutingReport, getTeamGames } from "./analytics.ts";
import { getChampionMeta, getDDragonSlug, Role } from "./championMeta.ts";
import { Lang, champNameInLang, localizeScoutingReport } from "./i18nServer.ts";

export interface WhatIfTargetCandidate {
  champion: string;
  slug: string;
  role: Role;
  gamesWith: number;
  winRateWith: number;
  gamesWithout: number;
  winRateWithout: number;
  winRateDrop: number; // positive = opponent gets WORSE when denied (good for C9!)
  g1PickRate: number;
}

export interface WhatIfFallbackPick {
  champion: string;
  slug: string;
  role: Role;
  games: number;
  wins: number;
  winRate: number;
}

export interface WhatIfBanResponse {
  teamId: string;
  teamName: string;
  selectedBans: string[];
  totalGames: number;
  withTargets: {
    games: number;
    wins: number;
    winRate: number;
    g1Games: number;
    g2PlusGames: number;
  };
  withoutTargets: {
    games: number;
    wins: number;
    winRate: number;
    g2PlusGames: number;
    g2PlusWinRate: number;
  };
  winRateDelta: number; // withoutWR - withWR (negative = opponent hurts when banned)
  fearlessImpactDelta: number;
  fallbacks: WhatIfFallbackPick[];
  topCandidates: WhatIfTargetCandidate[];
  summary: string;
}

function pct(num: number, den: number): number {
  if (!den) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function computeWhatIfBanImpact(
  store: GridDataStore,
  teamId: string,
  requestedBans: string[],
  lang: Lang
): WhatIfBanResponse | null {
  const team = store.teamById.get(teamId);
  if (!team) return null;

  const games = getTeamGames(store, teamId).filter(g =>
    store.rostersByGame.get(g.game_id)?.some(r => r.team_id === teamId)
  );
  const totalGames = games.length;
  const g1Total = games.filter((g) => g.game_number === 1).length || 1;

  // Map gameId -> set of champions picked by this team
  const gameChamps = new Map<string, Set<string>>();
  const champStats = new Map<string, { games: number; wins: number; g1: number }>();

  for (const g of games) {
    const roster = (store.rostersByGame.get(g.game_id) || []).filter((r) => r.team_id === teamId);
    const set = new Set<string>();
    const won = g.winner_team_id === teamId;
    for (const r of roster) {
      set.add(r.character_name);
      const st = champStats.get(r.character_name) || { games: 0, wins: 0, g1: 0 };
      st.games++;
      if (won) st.wins++;
      if (g.game_number === 1) st.g1++;
      champStats.set(r.character_name, st);
    }
    gameChamps.set(g.game_id, set);
  }

  // Compute all high-leverage candidate bans (>= 4 games played)
  const candidates: WhatIfTargetCandidate[] = [];
  for (const [champ, st] of champStats.entries()) {
    if (st.games < 4) continue;
    let woGames = 0;
    let woWins = 0;
    for (const g of games) {
      const set = gameChamps.get(g.game_id);
      if (!set || !set.has(champ)) {
        woGames++;
        if (g.winner_team_id === teamId) woWins++;
      }
    }
    if (!woGames) continue;
    const wrWith = pct(st.wins, st.games);
    const wrWithout = pct(woWins, woGames);
    const drop = round1(wrWith - wrWithout);
    candidates.push({
      champion: champ,
      slug: getDDragonSlug(champ),
      role: getChampionMeta(champ).roles[0],
      gamesWith: st.games,
      winRateWith: wrWith,
      gamesWithout: woGames,
      winRateWithout: wrWithout,
      winRateDrop: drop,
      g1PickRate: pct(st.g1, g1Total),
    });
  }

  // Sort candidates by leverage (combination of WR drop & sample volume)
  candidates.sort((a, b) => {
    const scoreA = a.winRateDrop * 1.4 + Math.min(18, a.gamesWith) * 0.9;
    const scoreB = b.winRateDrop * 1.4 + Math.min(18, b.gamesWith) * 0.9;
    return scoreB - scoreA;
  });

  const topCandidates = candidates.slice(0, 8);
  const selectedBans =
    requestedBans.length > 0
      ? [...new Set(requestedBans)].slice(0, 3)
      : topCandidates[0]
      ? [topCandidates[0].champion]
      : [];

  const targetSet = new Set(selectedBans);
  const targetRoles = new Set<Role>();
  for (const ch of selectedBans) {
    targetRoles.add(getChampionMeta(ch).roles[0]);
  }

  let withGames = 0,
    withWins = 0,
    withG1 = 0,
    withG2Plus = 0;
  let withoutGames = 0,
    withoutWins = 0,
    withoutG2Plus = 0,
    withoutG2PlusWins = 0;

  const fallbackAgg = new Map<string, { games: number; wins: number; role: Role }>();

  for (const g of games) {
    const set = gameChamps.get(g.game_id) || new Set<string>();
    const won = g.winner_team_id === teamId;
    const hasAnyTarget = selectedBans.some((b) => set.has(b));

    if (hasAnyTarget) {
      withGames++;
      if (won) withWins++;
      if (g.game_number === 1) withG1++;
      else withG2Plus++;
    } else {
      withoutGames++;
      if (won) withoutWins++;
      if (g.game_number >= 2) {
        withoutG2Plus++;
        if (won) withoutG2PlusWins++;
      }
      // Track fallback champions in the targeted role(s)
      for (const ch of set) {
        const role = getChampionMeta(ch).roles[0];
        if (targetRoles.size === 0 || targetRoles.has(role)) {
          const fb = fallbackAgg.get(ch) || { games: 0, wins: 0, role };
          fb.games++;
          if (won) fb.wins++;
          fallbackAgg.set(ch, fb);
        }
      }
    }
  }

  const withWR = pct(withWins, withGames);
  const withoutWR = pct(withoutWins, withoutGames);
  const withoutG2WR = pct(withoutG2PlusWins, withoutG2Plus);
  const winRateDelta = withGames && withoutGames ? round1(withoutWR - withWR) : 0;
  const fearlessImpactDelta = withGames && withoutG2Plus ? round1(withoutG2WR - withWR) : 0;

  const fallbacks: WhatIfFallbackPick[] = [...fallbackAgg.entries()]
    .map(([champion, st]) => ({
      champion,
      slug: getDDragonSlug(champion),
      role: st.role,
      games: st.games,
      wins: st.wins,
      winRate: pct(st.wins, st.games),
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 5);

  const banLabels = selectedBans.map((b) => champNameInLang(b, lang));
  const targets = banLabels.join(" + ");
  const summary = !withGames || !withoutGames
    ? { en: "Insufficient games to compare both groups.", zh: "对照样本不足，无法比较。", ko: "두 그룹을 비교할 경기 수가 부족합니다." }[lang]
    : {
        en: `${team.name} picked ${targets} (any) in ${withGames} games (${withWR}% WR) and none in ${withoutGames} (${withoutWR}% WR). Absence does not establish a ban effect.`,
        zh: `${team.name} 选用 ${targets} 中至少一位时胜率为 ${withWR}%（${withGames} 局），均未选用时为 ${withoutWR}%（${withoutGames} 局）。差异不能直接归因于禁用。`,
        ko: `${team.name}의 ${targets} 중 하나 이상 선택 시 승률은 ${withWR}%(${withGames}경기), 미선택 시 ${withoutWR}%(${withoutGames}경기)입니다. 차이를 밴 효과로 단정할 수 없습니다.`,
      }[lang];

  return {
    teamId,
    teamName: team.name,
    selectedBans,
    totalGames,
    withTargets: {
      games: withGames,
      wins: withWins,
      winRate: withWR,
      g1Games: withG1,
      g2PlusGames: withG2Plus,
    },
    withoutTargets: {
      games: withoutGames,
      wins: withoutWins,
      winRate: withoutWR,
      g2PlusGames: withoutG2Plus,
      g2PlusWinRate: withoutG2WR,
    },
    winRateDelta,
    fearlessImpactDelta,
    fallbacks,
    topCandidates,
    summary,
  };
}

export async function buildTeamComparison(
  store: GridDataStore,
  blueTeamId: string,
  redTeamId: string,
  lang: Lang
) {
  const [rawBlue, rawRed] = await Promise.all([
    buildTeamScoutingReport(store, blueTeamId, { telemetrySeriesLimit: 12 }),
    buildTeamScoutingReport(store, redTeamId, { telemetrySeriesLimit: 12 }),
  ]);
  if (!rawBlue || !rawRed) return null;

  const blue = localizeScoutingReport(rawBlue, lang);
  const red = localizeScoutingReport(rawRed, lang);

  return {
    blue: {
      teamId: blue.team.teamId,
      name: blue.team.name,
      winRate: blue.record.winRate,
      blueWinRate: blue.record.blueWinRate,
      redWinRate: blue.record.redWinRate,
      games: blue.record.games,
      macro: blue.macro,
    },
    red: {
      teamId: red.team.teamId,
      name: red.team.name,
      winRate: red.record.winRate,
      blueWinRate: red.record.blueWinRate,
      redWinRate: red.record.redWinRate,
      games: red.record.games,
      macro: red.macro,
    },
  };
}