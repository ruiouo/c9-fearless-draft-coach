import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Database,
  Globe,
  History,
  Layers,
  Swords,
} from "lucide-react";
import {
  ChampionInfo,
  GameDraftState,
  RecentSeriesGame,
  TeamRecord,
} from "./types";
import { FearlessDraftRoom } from "./components/FearlessDraftRoom";
import { ScoutingDashboard } from "./components/ScoutingDashboard";
import { SeriesReplayTab } from "./components/SeriesReplayTab";
import { Lang, LanguageProvider, useI18n } from "./i18n";

type TabId = "draft" | "scout" | "replay";

interface HealthInfo {
  ok: boolean;
  gridConnected: boolean;
  ddragonVersion?: string;
  counts: {
    teams: number;
    series: number;
    validGames: number;
    champions: number;
  };
}

function createEmptySeries(count = 5): GameDraftState[] {
  return Array.from({ length: count }, (_, i) => ({
    gameNumber: i + 1,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    history: [],
  }));
}

const LANG_OPTIONS: Array<{ id: Lang; label: string }> = [
  { id: "zh", label: "中文" },
  { id: "en", label: "EN" },
  { id: "ko", label: "한국어" },
];

function AppShell({
  health,
  teams,
  champions,
  loading,
  error,
  blueTeamId,
  redTeamId,
  scoutTeamId,
  setBlueTeamId,
  setRedTeamId,
  setScoutTeamId,
}: {
  health: HealthInfo | null;
  teams: TeamRecord[];
  champions: ChampionInfo[];
  loading: boolean;
  error: string | null;
  blueTeamId: string;
  redTeamId: string;
  scoutTeamId: string;
  setBlueTeamId: (id: string) => void;
  setRedTeamId: (id: string) => void;
  setScoutTeamId: (id: string) => void;
}) {
  const { lang, setLang, t } = useI18n();
  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const demoParam = initialParams.get("demo");
  const tabParam = initialParams.get("tab");
  const [activeTab, setActiveTab] = useState<TabId>(
    tabParam === "scout" || tabParam === "replay" || tabParam === "draft" ? tabParam : "draft"
  );
  const [seriesFormat, setSeriesFormat] = useState<3 | 5>(5);
  const [activeGameIndex, setActiveGameIndex] = useState(demoParam === "g3" ? 2 : 0);
  const [seriesGames, setSeriesGames] = useState<GameDraftState[]>(() => {
    const base = createEmptySeries(5);
    if (demoParam === "g3") {
      base[0] = {
        gameNumber: 1,
        blueBans: ["Skarner", "Kalista", "Ahri", "Renekton", "Braum"],
        redBans: ["Yone", "Maokai", "Jayce", "Leona", "Jhin"],
        bluePicks: ["K'Sante", "Xin Zhao", "Azir", "Ezreal", "Rell"],
        redPicks: ["Rumble", "Vi", "Orianna", "Varus", "Alistar"],
        history: [],
      };
      base[1] = {
        gameNumber: 2,
        blueBans: ["Pantheon", "Ryze", "Miss Fortune", "Poppy", "Jax"],
        redBans: ["Jarvan IV", "Viktor", "Ashe", "Karma", "Sion"],
        bluePicks: ["Ambessa", "Wukong", "Taliyah", "Corki", "Rakan"],
        redPicks: ["Gnar", "Sejuani", "Aurora", "Kai'Sa", "Nautilus"],
        history: [],
      };
      base[2] = {
        gameNumber: 3,
        blueBans: ["Yone", "Skarner", "Kalista"],
        redBans: ["Maokai", "Jayce", "Neeko"],
        bluePicks: ["Sion", "Naafiri", "Ryze"],
        redPicks: ["Gwen", "Jarvan IV", "Ahri"],
        history: [
          { side: "blue", type: "ban", champion: "Yone", blueWinProb: 51.8 },
          { side: "red", type: "ban", champion: "Maokai", blueWinProb: 51.4 },
          { side: "blue", type: "ban", champion: "Skarner", blueWinProb: 52.1 },
          { side: "red", type: "ban", champion: "Jayce", blueWinProb: 51.7 },
          { side: "blue", type: "ban", champion: "Kalista", blueWinProb: 52.4 },
          { side: "red", type: "ban", champion: "Neeko", blueWinProb: 51.9 },
          { side: "blue", type: "pick", champion: "Sion", blueWinProb: 53.2 },
          { side: "red", type: "pick", champion: "Gwen", blueWinProb: 50.6 },
          { side: "red", type: "pick", champion: "Jarvan IV", blueWinProb: 49.4 },
          { side: "blue", type: "pick", champion: "Naafiri", blueWinProb: 52.1 },
          { side: "blue", type: "pick", champion: "Ryze", blueWinProb: 54.0 },
          { side: "red", type: "pick", champion: "Ahri", blueWinProb: 51.5 },
        ],
      };
    }
    return base;
  });

  const blueTeam = useMemo(() => teams.find((tm) => tm.team_id === blueTeamId), [teams, blueTeamId]);
  const redTeam = useMemo(() => teams.find((tm) => tm.team_id === redTeamId), [teams, redTeamId]);

  const handleSwapSides = () => {
    setBlueTeamId(redTeamId);
    setRedTeamId(blueTeamId);
  };

  const handleChangeFormat = (fmt: 3 | 5) => {
    setSeriesFormat(fmt);
    if (activeGameIndex >= fmt) setActiveGameIndex(fmt - 1);
  };

  const handleSendBansToDraft = (bans: string[], opponentTeamId: string, oppTopBans: string[] = []) => {
    setRedTeamId(opponentTeamId);
    setSeriesGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeGameIndex) return g;
        const cleanBans = bans.slice(0, 3);
        const used = new Set<string>(cleanBans);
        // Also avoid prior Fearless locked champions
        for (let i = 0; i < activeGameIndex; i++) {
          for (const ch of [...(prev[i]?.bluePicks || []), ...(prev[i]?.redPicks || [])]) used.add(ch);
        }
        const redFallbacks = [...oppTopBans, "Skarner", "Kalista", "Vi", "Rumble", "Azir"].filter((c) => !used.has(c));
        const nextHistory: GameDraftState["history"] = [];
        const blueBans: string[] = [];
        const redBans: string[] = [];

        cleanBans.forEach((b, i) => {
          blueBans.push(b);
          nextHistory.push({ side: "blue", type: "ban", champion: b, blueWinProb: 51 });
          if (i < cleanBans.length - 1 && redFallbacks[i]) {
            redBans.push(redFallbacks[i]);
            nextHistory.push({ side: "red", type: "ban", champion: redFallbacks[i], blueWinProb: 50.5 });
          }
        });
        return {
          ...g,
          blueBans,
          redBans,
          bluePicks: [],
          redPicks: [],
          history: nextHistory,
        };
      })
    );
    setActiveTab("draft");
  };

  const handleResetSeries = () => {
    setSeriesGames(createEmptySeries(5));
    setActiveGameIndex(0);
  };

  const handleLoadSeriesIntoSimulator = (
    newBlueId: string,
    newRedId: string,
    games: RecentSeriesGame[],
    branchAtGameNumber: number
  ) => {
    setBlueTeamId(newBlueId);
    setRedTeamId(newRedId);
    setScoutTeamId(newRedId);
    const targetFmt: 3 | 5 = branchAtGameNumber > 3 || games.length > 3 ? 5 : 3;
    setSeriesFormat(targetFmt);

    const nextSeries = createEmptySeries(5);
    for (const g of games) {
      const idx = g.gameNumber - 1;
      if (idx >= 0 && idx < 5 && g.gameNumber < branchAtGameNumber) {
        nextSeries[idx] = {
          gameNumber: g.gameNumber,
          blueBans: g.blueBans || [],
          redBans: g.redBans || [],
          bluePicks: g.bluePicks || [],
          redPicks: g.redPicks || [],
          history: [
            ...(g.bluePicks || []).map((c) => ({
              side: "blue" as const,
              type: "pick" as const,
              champion: c,
              blueWinProb: 50,
            })),
            ...(g.redPicks || []).map((c) => ({
              side: "red" as const,
              type: "pick" as const,
              champion: c,
              blueWinProb: 50,
            })),
          ],
        };
      }
    }
    setSeriesGames(nextSeries);
    setActiveGameIndex(Math.min(targetFmt - 1, Math.max(0, branchAtGameNumber - 1)));
    setActiveTab("draft");
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#050914]/85 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-slate-950/50">
        <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/20 font-black text-slate-950 text-sm tracking-tight">
              C9
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-100">
                  FearlessDesk <span className="text-sky-400">C9</span>
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  {t("suiteBadge")}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{t("subtitle")}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-[#0D1424] border border-slate-800 rounded-xl px-3 py-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <select
                value={blueTeamId}
                onChange={(e) => setBlueTeamId(e.target.value)}
                className="bg-transparent text-xs font-bold text-sky-300 focus:outline-none cursor-pointer"
              >
                {teams.map((tm) => (
                  <option key={tm.team_id} value={tm.team_id} className="bg-slate-900 text-slate-100">
                    {tm.name} ({tm.region})
                  </option>
                ))}
              </select>
            </div>

            <span className="text-[11px] font-black text-slate-500 px-1">VS</span>

            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              <select
                value={redTeamId}
                onChange={(e) => {
                  setRedTeamId(e.target.value);
                  setScoutTeamId(e.target.value);
                }}
                className="bg-transparent text-xs font-bold text-rose-300 focus:outline-none cursor-pointer"
              >
                {teams.map((tm) => (
                  <option key={tm.team_id} value={tm.team_id} className="bg-slate-900 text-slate-100">
                    {tm.name} ({tm.region})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav className="inline-flex rounded-xl bg-[#0D1424] p-1 border border-slate-800">
              <button
                onClick={() => setActiveTab("draft")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === "draft" ? "bg-sky-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                {t("tabDraft")}
              </button>
              <button
                onClick={() => setActiveTab("scout")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === "scout" ? "bg-sky-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                {t("tabScout")}
              </button>
              <button
                onClick={() => setActiveTab("replay")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === "replay" ? "bg-sky-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                {t("tabReplay")}
              </button>
            </nav>

            <div className="inline-flex items-center gap-0.5 rounded-xl bg-[#0D1424] p-1 border border-slate-800">
              <Globe className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setLang(opt.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                    lang === opt.id
                      ? "bg-indigo-500 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {health && (
              <div
                title={`Official GRID Data: ${health.counts.teams} teams, ${health.counts.validGames} valid games`}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300"
              >
                {health.gridConnected ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>
                  {t("gridLive")} ({health.counts.validGames}g)
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 py-4">
        {health && !health.gridConnected && (
          <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs leading-relaxed">
            <div className="font-bold text-amber-300 mb-1">Official GRID Data Repository Not Detected</div>
            Clone <code className="px-1.5 py-0.5 rounded bg-slate-900 text-sky-300">stl-hackathon-2026-grid-starter</code> next to this project folder (or set <code className="px-1.5 py-0.5 rounded bg-slate-900 text-sky-300">STL_DATA_DIR</code>) and restart the server to load all 1,697 official GRID pro matches.
          </div>
        )}

        {error && (
          <div className="mb-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-[#0D1424] border border-slate-800 rounded-xl p-16 text-center space-y-2">
            <Layers className="w-8 h-8 text-sky-400 mx-auto animate-pulse" />
            <div className="text-sm font-semibold text-slate-200">{t("loadingMeta")}</div>
          </div>
        ) : (
          <>
            {activeTab === "draft" && (
              <FearlessDraftRoom
                blueTeam={blueTeam}
                redTeam={redTeam}
                champions={champions}
                seriesGames={seriesGames}
                activeGameIndex={activeGameIndex}
                seriesFormat={seriesFormat}
                onChangeGameIndex={setActiveGameIndex}
                onChangeFormat={handleChangeFormat}
                onSwapSides={handleSwapSides}
                onUpdateSeriesGames={setSeriesGames}
                onResetSeries={handleResetSeries}
              />
            )}

            {activeTab === "scout" && (
              <ScoutingDashboard
                teams={teams}
                blueTeamId={blueTeamId}
                selectedTeamId={scoutTeamId || redTeamId}
                onSelectTeamId={setScoutTeamId}
                onSendBansToDraft={handleSendBansToDraft}
              />
            )}

            {activeTab === "replay" && (
              <SeriesReplayTab
                blueTeam={blueTeam}
                redTeam={redTeam}
                onLoadSeriesIntoSimulator={handleLoadSeriesIntoSimulator}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-3 px-4 text-center text-[11px] text-slate-500">
        {t("footer")}
      </footer>
    </div>
  );
}

export function App() {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [champions, setChampions] = useState<ChampionInfo[]>([]);
  const [blueTeamId, setBlueTeamId] = useState("47351");
  const [redTeamId, setRedTeamId] = useState("");
  const [scoutTeamId, setScoutTeamId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch("/api/health").then((r) => r.json()),
      fetch("/api/teams").then((r) => r.json()),
      fetch("/api/champions").then((r) => r.json()),
    ])
      .then(([healthRes, teamsRes, champsRes]) => {
        if (cancelled) return;
        setHealth(healthRes);
        setTeams(teamsRes.teams || []);
        setChampions(champsRes.champions || []);
        const defaultBlue = teamsRes.defaultBlueTeamId || "47351";
        const defaultRed = teamsRes.defaultRedTeamId || teamsRes.teams?.[1]?.team_id || defaultBlue;
        setBlueTeamId(defaultBlue);
        setRedTeamId(defaultRed);
        setScoutTeamId(defaultRed);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Failed to connect to FearlessDesk API");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <LanguageProvider champions={champions}>
      <AppShell
        health={health}
        teams={teams}
        champions={champions}
        loading={loading}
        error={error}
        blueTeamId={blueTeamId}
        redTeamId={redTeamId}
        scoutTeamId={scoutTeamId}
        setBlueTeamId={setBlueTeamId}
        setRedTeamId={setRedTeamId}
        setScoutTeamId={setScoutTeamId}
      />
    </LanguageProvider>
  );
}

export default App;
