export type Role = "Top" | "Jungle" | "Mid" | "Bot" | "Support";

export interface TeamRecord {
  team_id: string;
  name: string;
  other_names: string;
  series_count: number;
  events: string;
  first_seen: string;
  last_seen: string;
  region: string;
}

export interface ChampionInfo {
  id: string;
  name: string;
  slug: string;
  nameZh?: string;
  nameZhTitle?: string;
  nameKo?: string;
  gamesPlayed: number;
  roles: Role[];
  primaryRole: Role;
  damage: "AD" | "AP" | "Hybrid" | "Tank";
  tags: string[];
  stats: {
    engage: number;
    frontline: number;
    early: number;
    scaling: number;
    poke: number;
    pick: number;
  };
}

export interface PlayerPoolEntry {
  champion: string;
  slug: string;
  nameZh?: string;
  nameZhTitle?: string;
  nameKo?: string;
  games: number;
  wins: number;
  winRate: number;
  g1Games: number;
  lateGames: number;
  primaryRole: Role;
}

export interface PlayerScoutingProfile {
  playerId: string;
  playerName: string;
  role: Role;
  totalGames: number;
  winRate: number;
  uniqueChampions: number;
  fearlessDepthScore: number;
  champions: PlayerPoolEntry[];
}

export interface BanStat {
  champion: string;
  slug: string;
  nameZh?: string;
  nameZhTitle?: string;
  nameKo?: string;
  count: number;
  rate: number;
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

export interface RecentSeriesGame {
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
  blueBans?: string[];
  redBans?: string[];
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
  games: RecentSeriesGame[];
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
    mostPicked: Array<{
      champion: string;
      slug: string;
  nameZh?: string;
  nameZhTitle?: string;
  nameKo?: string;
      games: number;
      wins: number;
      winRate: number;
      role: Role;
    }>;
  };
  macro: MacroProfile;
  insights: AntiStratInsight[];
  recentSeries: RecentSeriesSummary[];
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
  nameZh?: string;
  nameZhTitle?: string;
  nameKo?: string;
  role: Role;
  action: "ban" | "pick";
  score: number;
  winRateDelta: number;
  playerName?: string;
  reason: string;
  evidence: string;
  tags: string[];
  synergyTag?: { partner: string; winRate: number; games: number } | null;
  counterTag?: { enemy: string; winRate: number; games: number; sameRole: boolean } | null;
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
  matchupInsights?: {
    blueSynergies: Array<{ champA: string; champB: string; winRate: number; games: number }>;
    redSynergies: Array<{ champA: string; champB: string; winRate: number; games: number }>;
    counters: Array<{ blueChamp: string; redChamp: string; blueWinRate: number; games: number; sameRole: boolean }>;
  };
  roleAssignments?: {
    blue: Record<Role, string | null>;
    red: Record<Role, string | null>;
  };
}

export interface GameDraftState {
  gameNumber: number;
  blueBans: string[];
  redBans: string[];
  bluePicks: string[];
  redPicks: string[];
  history: Array<{ side: "blue" | "red"; type: "ban" | "pick"; champion: string; blueWinProb?: number }>;
}

export interface H2HResponse {
  teamAId: string;
  teamAName: string;
  teamBId: string;
  teamBName: string;
  totalGames: number;
  teamAWins: number;
  teamBWins: number;
  series: Array<{
    seriesId: string;
    event: string;
    stage: string;
    date: string;
    games: RecentSeriesGame[];
  }>;
}


export interface WhatIfTargetCandidate {
  champion: string;
  slug: string;
  role: Role;
  gamesWith: number;
  winRateWith: number;
  gamesWithout: number;
  winRateWithout: number;
  winRateDrop: number;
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
  winRateDelta: number;
  fearlessImpactDelta: number;
  fallbacks: WhatIfFallbackPick[];
  topCandidates: WhatIfTargetCandidate[];
  summary: string;
}

export interface TeamComparisonResponse {
  blue: {
    teamId: string;
    name: string;
    winRate: number;
    blueWinRate: number;
    redWinRate: number;
    games: number;
    macro: MacroProfile;
  };
  red: {
    teamId: string;
    name: string;
    winRate: number;
    blueWinRate: number;
    redWinRate: number;
    games: number;
    macro: MacroProfile;
  };
}