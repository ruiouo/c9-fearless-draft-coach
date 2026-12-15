import { GridDataStore } from "./gridLoader.ts";
import { getChampionMeta } from "./championMeta.ts";

export interface PairStat {
  games: number;
  wins: number;
}

export interface SynergyIndex {
  totalGames: number;
  champBase: Map<string, PairStat>;
  duoMap: Map<string, PairStat>; // key: "A|||B" (A < B)
  vsMap: Map<string, PairStat>;  // key: "A>>>B" (wins = A beat B)
}

export interface SynergyTag {
  partner: string;
  winRate: number;
  games: number;
}

export interface CounterTag {
  enemy: string;
  winRate: number;
  games: number;
  sameRole: boolean;
}

export interface ActiveDraftSynergy {
  champA: string;
  champB: string;
  winRate: number;
  games: number;
}

export interface ActiveDraftCounter {
  blueChamp: string;
  redChamp: string;
  blueWinRate: number;
  games: number;
  sameRole: boolean;
}

const cache = new WeakMap<GridDataStore, Map<string, SynergyIndex>>();

export function duoKey(a: string, b: string): string {
  return a < b ? `${a}|||${b}` : `${b}|||${a}`;
}

export function vsKey(a: string, b: string): string {
  return `${a}>>>${b}`;
}

function pct(wins: number, games: number): number {
  if (!games) return 50;
  return Math.round((wins / games) * 1000) / 10;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function shareRole(a: string, b: string): boolean {
  const ra = getChampionMeta(a).roles;
  const rb = getChampionMeta(b).roles;
  return ra.some((r) => rb.includes(r));
}

export function getSynergyIndex(store: GridDataStore, patch = "all"): SynergyIndex {
  const indexes = cache.get(store) ?? new Map<string, SynergyIndex>();
  const existing = indexes.get(patch);
  if (existing) return existing;

  const champBase = new Map<string, PairStat>();
  const duoMap = new Map<string, PairStat>();
  const vsMap = new Map<string, PairStat>();

  let totalGames = 0;
  for (const g of store.games) {
    if (patch !== "all" && g.patch?.trim() !== patch) continue;
    totalGames++;
    const roster = store.rostersByGame.get(g.game_id);
    if (!roster || roster.length < 10) continue;

    const blueChamps: string[] = [];
    const redChamps: string[] = [];
    let blueTeamId = "";
    let redTeamId = "";

    for (const r of roster) {
      if (r.side === "blue") {
        blueChamps.push(r.character_name);
        if (!blueTeamId) blueTeamId = r.team_id;
      } else {
        redChamps.push(r.character_name);
        if (!redTeamId) redTeamId = r.team_id;
      }
    }

    const blueWon = g.winner_team_id === blueTeamId;
    const redWon = g.winner_team_id === redTeamId;

    // Base champ winrates
    for (const c of blueChamps) {
      const st = champBase.get(c) || { games: 0, wins: 0 };
      st.games++;
      if (blueWon) st.wins++;
      champBase.set(c, st);
    }
    for (const c of redChamps) {
      const st = champBase.get(c) || { games: 0, wins: 0 };
      st.games++;
      if (redWon) st.wins++;
      champBase.set(c, st);
    }

    // Same-team Duo Synergies
    const addTeamDuos = (champs: string[], won: boolean) => {
      for (let i = 0; i < champs.length; i++) {
        for (let j = i + 1; j < champs.length; j++) {
          const k = duoKey(champs[i], champs[j]);
          const st = duoMap.get(k) || { games: 0, wins: 0 };
          st.games++;
          if (won) st.wins++;
          duoMap.set(k, st);
        }
      }
    };
    addTeamDuos(blueChamps, blueWon);
    addTeamDuos(redChamps, redWon);

    // Opposite-team Head-to-Head Counters
    for (const bc of blueChamps) {
      for (const rc of redChamps) {
        if (bc === rc) continue;
        const kb = vsKey(bc, rc);
        const stb = vsMap.get(kb) || { games: 0, wins: 0 };
        stb.games++;
        if (blueWon) stb.wins++;
        vsMap.set(kb, stb);

        const kr = vsKey(rc, bc);
        const str = vsMap.get(kr) || { games: 0, wins: 0 };
        str.games++;
        if (redWon) str.wins++;
        vsMap.set(kr, str);
      }
    }
  }

  const idx: SynergyIndex = {
    totalGames,
    champBase,
    duoMap,
    vsMap,
  };
  if (totalGames || patch === "all") indexes.set(patch, idx);
  cache.set(store, indexes);
  return idx;
}

export function findBestSynergy(
  index: SynergyIndex,
  candidate: string,
  allies: string[],
  minGames = 4
): SynergyTag | null {
  let best: SynergyTag | null = null;
  let bestWeight = 0;

  for (const ally of allies) {
    if (ally === candidate) continue;
    const st = index.duoMap.get(duoKey(candidate, ally));
    if (!st || st.games < minGames) continue;
    const wr = pct(st.wins, st.games);
    if (wr < 53) continue;
    const weight = (wr - 50) * Math.min(2.2, Math.log2(st.games + 1) / 2);
    if (weight > bestWeight) {
      bestWeight = weight;
      best = { partner: ally, winRate: wr, games: st.games };
    }
  }
  return best;
}

export function findBestCounter(
  index: SynergyIndex,
  candidate: string,
  enemies: string[],
  minGames = 4
): CounterTag | null {
  let best: CounterTag | null = null;
  let bestWeight = 0;

  for (const enemy of enemies) {
    if (enemy === candidate) continue;
    const st = index.vsMap.get(vsKey(candidate, enemy));
    if (!st || st.games < minGames) continue;
    const wr = pct(st.wins, st.games);
    if (wr < 54) continue;
    const isSame = shareRole(candidate, enemy);
    const weight = (wr - 50) * (isSame ? 1.8 : 1.0) * Math.min(2.0, Math.log2(st.games + 1) / 2);
    if (weight > bestWeight) {
      bestWeight = weight;
      best = { enemy, winRate: wr, games: st.games, sameRole: isSame };
    }
  }
  return best;
}

export function evaluateActiveMatchups(
  index: SynergyIndex,
  bluePicks: string[],
  redPicks: string[]
): {
  blueSynergies: ActiveDraftSynergy[];
  redSynergies: ActiveDraftSynergy[];
  counters: ActiveDraftCounter[];
  matchupDelta: number;
} {
  const collectDuos = (picks: string[]): ActiveDraftSynergy[] => {
    const out: ActiveDraftSynergy[] = [];
    for (let i = 0; i < picks.length; i++) {
      for (let j = i + 1; j < picks.length; j++) {
        const st = index.duoMap.get(duoKey(picks[i], picks[j]));
        if (!st || st.games < 3) continue;
        const wr = pct(st.wins, st.games);
        if (Math.abs(wr - 50) >= 4 || st.games >= 12) {
          out.push({ champA: picks[i], champB: picks[j], winRate: wr, games: st.games });
        }
      }
    }
    return out.sort((a, b) => Math.abs(b.winRate - 50) * b.games - Math.abs(a.winRate - 50) * a.games).slice(0, 4);
  };

  const blueSynergies = collectDuos(bluePicks);
  const redSynergies = collectDuos(redPicks);

  const counters: ActiveDraftCounter[] = [];
  for (const bc of bluePicks) {
    for (const rc of redPicks) {
      const st = index.vsMap.get(vsKey(bc, rc));
      if (!st || st.games < 4) continue;
      const wr = pct(st.wins, st.games);
      const isSame = shareRole(bc, rc);
      if (isSame || Math.abs(wr - 50) >= 7) {
        counters.push({
          blueChamp: bc,
          redChamp: rc,
          blueWinRate: wr,
          games: st.games,
          sameRole: isSame,
        });
      }
    }
  }
  counters.sort((a, b) => {
    const wa = (a.sameRole ? 2.2 : 1) * Math.abs(a.blueWinRate - 50) * Math.min(20, a.games);
    const wb = (b.sameRole ? 2.2 : 1) * Math.abs(b.blueWinRate - 50) * Math.min(20, b.games);
    return wb - wa;
  });

  // Compute balanced net delta for Blue win probability (-5.5 to +5.5)
  let rawDelta = 0;
  for (const s of blueSynergies) rawDelta += ((s.winRate - 50) / 14) * Math.min(1.5, s.games / 8);
  for (const s of redSynergies) rawDelta -= ((s.winRate - 50) / 14) * Math.min(1.5, s.games / 8);
  for (const c of counters.slice(0, 5)) {
    rawDelta += ((c.blueWinRate - 50) / 12) * (c.sameRole ? 1.25 : 0.6) * Math.min(1.5, c.games / 8);
  }
  const matchupDelta = Math.max(-5.5, Math.min(5.5, round1(rawDelta)));

  return {
    blueSynergies,
    redSynergies,
    counters: counters.slice(0, 5),
    matchupDelta,
  };
}