import fs from "fs";
import path from "path";
import zlib from "zlib";
import readline from "readline";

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

export interface SeriesRecord {
  series_id: string;
  event: string;
  stage: string;
  scheduled_start: string;
  teams: string;
  file: string;
}

export interface GameRecord {
  series_id: string;
  game_id: string;
  game_number: number;
  patch: string;
  started_at: string;
  finished: boolean;
  winner_team_id: string;
  team1_id: string;
  team1_name: string;
  team1_side: "blue" | "red";
  team1_score: number;
  team2_id: string;
  team2_name: string;
  team2_side: "blue" | "red";
  team2_score: number;
  session: number;
  session_valid: boolean;
}

export interface RosterRecord {
  series_id: string;
  game_id: string;
  game_number: number;
  team_id: string;
  team_name: string;
  side: "blue" | "red";
  player_id: string;
  player_name: string;
  character_id: string;
  character_name: string;
  session: number;
}

export interface CharacterRecord {
  character_id: string;
  name: string;
  games_played: number;
}

export interface ParsedDraftAction {
  sequenceNumber: number;
  type: "ban" | "pick";
  teamId: string;
  champion: string;
}

export interface ParsedTeamGameTelemetry {
  teamId: string;
  name: string;
  side: "blue" | "red";
  won: boolean;
  kills: number;
  deaths: number;
  netWorth: number;
  moneyDifference: number;
  moneyPerMinute: number;
  damagePerMinute: number;
  visionScorePerMinute: number;
  forwardPercentage: number;
  firstKill: boolean;
  voidGrubs: number;
  firstVoidGrub: boolean;
  riftHerald: number;
  firstRiftHerald: boolean;
  dragons: number;
  firstDragon: boolean;
  barons: number;
  firstBaron: boolean;
  towers: number;
  firstTower: boolean;
  platesTop: number;
  platesMid: number;
  platesBot: number;
}

export interface ParsedSeriesTelemetry {
  seriesId: string;
  games: Array<{
    gameId: string;
    gameNumber: number;
    durationSeconds: number;
    draftActions: ParsedDraftAction[];
    teams: ParsedTeamGameTelemetry[];
  }>;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function readCsvObjects(filePath: string): Record<string, string>[] {
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const obj: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = cols[j] ?? "";
    }
    rows.push(obj);
  }
  return rows;
}

function inferRegion(events: string): string {
  if (events.includes("LCS") || events.includes("LTA North")) return "LCS / LTA North";
  if (events.includes("LCK")) return "LCK";
  if (events.includes("LEC")) return "LEC";
  if (events.includes("LTA South")) return "LTA South";
  return "International";
}

export function resolveGridDataDir(): string | null {
  const candidates = [
    process.env.STL_DATA_DIR,
    path.resolve(process.cwd(), "../stl-hackathon-2026-grid-starter"),
    path.resolve(process.cwd(), "../c9-grid-starter"),
    "E:/03_Projects/c9-grid-starter",
    "E:/03_Projects/stl-hackathon-2026-grid-starter",
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "meta", "games.csv"))) {
      return dir;
    }
  }
  return null;
}

export class GridDataStore {
  public readonly dataDir: string | null;
  public readonly cacheDir: string;
  public teams: TeamRecord[] = [];
  public teamById = new Map<string, TeamRecord>();
  public series: SeriesRecord[] = [];
  public seriesById = new Map<string, SeriesRecord>();
  public games: GameRecord[] = [];
  public gamesBySeries = new Map<string, GameRecord[]>();
  public rosters: RosterRecord[] = [];
  public rostersByGame = new Map<string, RosterRecord[]>();
  public characters: CharacterRecord[] = [];
  private telemetryCache = new Map<string, ParsedSeriesTelemetry>();

  constructor() {
    this.dataDir = resolveGridDataDir();
    this.cacheDir = path.resolve(process.cwd(), ".grid-cache");
    if (this.dataDir) {
      this.loadMetadata();
    }
  }

  private loadMetadata() {
    if (!this.dataDir) return;
    const metaDir = path.join(this.dataDir, "meta");

    this.teams = readCsvObjects(path.join(metaDir, "teams.csv"))
      .filter((r) => r.title === "lol")
      .map((r) => ({
        team_id: r.team_id,
        name: r.name.trim(),
        other_names: r.other_names,
        series_count: Number(r.series_count) || 0,
        events: r.events,
        first_seen: r.first_seen,
        last_seen: r.last_seen,
        region: inferRegion(r.events),
      }))
      .sort((a, b) => {
        if (a.team_id === "47351") return -1;
        if (b.team_id === "47351") return 1;
        return b.series_count - a.series_count;
      });
    for (const t of this.teams) this.teamById.set(t.team_id, t);

    this.series = readCsvObjects(path.join(this.dataDir, "lol", "series.csv")).map((r) => ({
      series_id: r.series_id,
      event: r.event,
      stage: r.stage,
      scheduled_start: r.scheduled_start,
      teams: r.teams,
      file: r.file,
    }));
    for (const s of this.series) this.seriesById.set(s.series_id, s);

    this.games = readCsvObjects(path.join(metaDir, "games.csv"))
      .filter((r) => r.title === "lol" && r.session_valid === "True" && r.finished === "True")
      .map((r) => ({
        series_id: r.series_id,
        game_id: r.game_id,
        game_number: Number(r.game_number) || 1,
        patch: r.patch || "unknown",
        started_at: r.started_at,
        finished: r.finished === "True",
        winner_team_id: r.winner_team_id,
        team1_id: r.team1_id,
        team1_name: r.team1_name.trim(),
        team1_side: (r.team1_side === "red" ? "red" : "blue") as "blue" | "red",
        team1_score: Number(r.team1_score) || 0,
        team2_id: r.team2_id,
        team2_name: r.team2_name.trim(),
        team2_side: (r.team2_side === "red" ? "red" : "blue") as "blue" | "red",
        team2_score: Number(r.team2_score) || 0,
        session: Number(r.session) || 1,
        session_valid: true,
      }));

    for (const g of this.games) {
      const list = this.gamesBySeries.get(g.series_id) || [];
      list.push(g);
      this.gamesBySeries.set(g.series_id, list);
    }
    for (const list of this.gamesBySeries.values()) {
      list.sort((a, b) => a.game_number - b.game_number);
    }

    const validGameIds = new Set(this.games.map((g) => g.game_id));
    this.rosters = readCsvObjects(path.join(metaDir, "rosters.csv"))
      .filter((r) => r.title === "lol" && validGameIds.has(r.game_id))
      .map((r) => ({
        series_id: r.series_id,
        game_id: r.game_id,
        game_number: Number(r.game_number) || 1,
        team_id: r.team_id,
        team_name: r.team_name.trim(),
        side: (r.side === "red" ? "red" : "blue") as "blue" | "red",
        player_id: r.player_id,
        player_name: r.player_name.trim(),
        character_id: r.character_id,
        character_name: r.character_name.trim(),
        session: Number(r.session) || 1,
      }));

    for (const r of this.rosters) {
      const list = this.rostersByGame.get(r.game_id) || [];
      list.push(r);
      this.rostersByGame.set(r.game_id, list);
    }

    this.characters = readCsvObjects(path.join(metaDir, "characters.csv"))
      .filter((r) => r.title === "lol")
      .map((r) => ({
        character_id: r.character_id,
        name: r.name.trim(),
        games_played: Number(r.games_played) || 0,
      }))
      .sort((a, b) => b.games_played - a.games_played);
  }

  private pending = new Map<string, Promise<ParsedSeriesTelemetry | null>>();

  public getSeriesTelemetry(seriesId: string): Promise<ParsedSeriesTelemetry | null> {
    const existing = this.pending.get(seriesId);
    if (existing) return existing;
    const task = this.loadTelemetry(seriesId).finally(() => this.pending.delete(seriesId));
    this.pending.set(seriesId, task);
    return task;
  }

  private async loadTelemetry(seriesId: string): Promise<ParsedSeriesTelemetry | null> {
    if (!this.dataDir) return null;
    if (this.telemetryCache.has(seriesId)) {
      return this.telemetryCache.get(seriesId)!;
    }

    const diskCachePath = path.join(this.cacheDir, `series_${seriesId}.json`);
    if (fs.existsSync(diskCachePath)) {
      try {
        const cached = JSON.parse(fs.readFileSync(diskCachePath, "utf8")) as ParsedSeriesTelemetry;
        this.telemetryCache.set(seriesId, cached);
        return cached;
      } catch {
        // Re-extract if corrupted
      }
    }

    const sRec = this.seriesById.get(seriesId);
    if (!sRec) return null;
    const zstPath = path.join(this.dataDir, sRec.file);
    if (!fs.existsSync(zstPath)) return null;

    const decoder = zlib.createZstdDecompress();
    const source = fs.createReadStream(zstPath);
    source.on("error", error => decoder.destroy(error));
    decoder.once("close", () => source.destroy());
    const rl = readline.createInterface({
      input: source.pipe(decoder),
      crlfDelay: Infinity,
    });

    let lastFullState: any = null;
    for await (const line of rl) {
      if (!line.trim()) continue;
      // Fast pre-check before full JSON.parse to skip huge non-full-state lines
      if (!line.includes('"includesFullState":true') && !line.includes('"includesFullState": true')) {
        continue;
      }
      try {
        const env = JSON.parse(line);
        for (const ev of env.events || []) {
          if (ev.includesFullState && ev.seriesState) {
            lastFullState = ev.seriesState;
          }
        }
      } catch {
        // ignore malformed line
      }
    }

    if (!lastFullState || !Array.isArray(lastFullState.games)) {
      return null;
    }

    const parsed: ParsedSeriesTelemetry = {
      seriesId,
      games: lastFullState.games
        .filter((g: any) => g.finished)
        .map((g: any, idx: number) => {
          const draftActions: ParsedDraftAction[] = (g.draftActions || []).map((d: any) => ({
            sequenceNumber: Number(d.sequenceNumber) || 0,
            type: d.type === "ban" ? "ban" : "pick",
            teamId: String(d.drafter?.id || ""),
            champion: String(d.draftable?.name || "").trim(),
          }));

          const teams: ParsedTeamGameTelemetry[] = (g.teams || []).map((t: any) => {
            const objs: any[] = Array.isArray(t.objectives) ? t.objectives : [];
            const findObj = (type: string) => objs.find((o) => o.type === type);
            const sumPlates = (prefix: string) =>
              objs
                .filter((o) => typeof o.type === "string" && o.type.startsWith(prefix))
                .reduce((acc, o) => acc + (Number(o.completionCount) || 0), 0);

            const grub = findObj("slayVoidGrub");
            const herald = findObj("slayRiftHerald");
            const drake = findObj("slayDragon");
            const baron = findObj("slayBaron");
            const tower = findObj("destroyTower");

            return {
              teamId: String(t.id || ""),
              name: String(t.name || "").trim(),
              side: t.side === "red" ? "red" : "blue",
              won: Boolean(t.won),
              kills: Number(t.kills) || 0,
              deaths: Number(t.deaths) || 0,
              netWorth: Number(t.netWorth) || 0,
              moneyDifference: Number(t.moneyDifference) || 0,
              moneyPerMinute: Number(t.moneyPerMinute) || 0,
              damagePerMinute: Number(t.damagePerMinute) || 0,
              visionScorePerMinute: Number(t.visionScorePerMinute) || 0,
              forwardPercentage: Number(t.forwardPercentage) || 0,
              firstKill: Boolean(t.firstKill),
              voidGrubs: Number(grub?.completionCount) || 0,
              firstVoidGrub: Boolean(grub?.completedFirst),
              riftHerald: Number(herald?.completionCount) || 0,
              firstRiftHerald: Boolean(herald?.completedFirst),
              dragons: Number(drake?.completionCount) || 0,
              firstDragon: Boolean(drake?.completedFirst),
              barons: Number(baron?.completionCount) || 0,
              firstBaron: Boolean(baron?.completedFirst),
              towers: Number(tower?.completionCount) || 0,
              firstTower: Boolean(tower?.completedFirst),
              platesTop: sumPlates("destroyTurretPlateTop"),
              platesMid: sumPlates("destroyTurretPlateMid"),
              platesBot: sumPlates("destroyTurretPlateBot"),
            };
          });

          const durSeconds =
            Number(g.clock?.currentSeconds) ||
            (typeof g.duration === "string" ? parseIsoDuration(g.duration) : 1900);

          return {
            gameId: String(g.id),
            gameNumber: Number(g.sequenceNumber) || idx + 1,
            durationSeconds: durSeconds,
            draftActions,
            teams,
          };
        }),
    };

    this.telemetryCache.set(seriesId, parsed);
    try {
      fs.mkdirSync(this.cacheDir, { recursive: true });
      fs.writeFileSync(diskCachePath, JSON.stringify(parsed));
    } catch {
      // cache write optional
    }
    return parsed;
  }
}

function parseIsoDuration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/);
  if (!m) return 1900;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Math.round(Number(m[3] || 0));
}

