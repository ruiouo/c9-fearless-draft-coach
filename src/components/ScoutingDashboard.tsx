import React, { useEffect, useState } from "react";
import {
  Activity,
  Ban,
  Compass,
  Crosshair,
  Flame,
  Layers,
  ShieldAlert,
  TrendingDown,
  Trophy,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TeamRecord, TeamScoutingReport } from "../types";
import { ChampAvatar } from "./ChampAvatar";
import { useI18n } from "../i18n";

interface ScoutingDashboardProps {
  teams: TeamRecord[];
  selectedTeamId: string;
  onSelectTeamId: (id: string) => void;
}

const QUICK_RIVAL_NAMES = [
  "Cloud9 Kia",
  "LYON",
  "Team Liquid Alienware",
  "FlyQuest",
  "Shopify Rebellion",
  "Dignitas",
  "100 Thieves",
  "T1",
  "Gen.G Esports",
];

export const ScoutingDashboard: React.FC<ScoutingDashboardProps> = ({
  teams,
  selectedTeamId,
  onSelectTeamId,
}) => {
  const { lang, t, roleLabel, champName, bucketLabel } = useI18n();
  const [patch, setPatch] = useState("all");
  const [report, setReport] = useState<TeamScoutingReport | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPatch("all");
  }, [selectedTeamId]);

  useEffect(() => {
    if (!selectedTeamId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/scout/${selectedTeamId}?patch=${encodeURIComponent(patch)}&limit=14&lang=${lang}`)
      .then((r) => r.json())
      .then((data: TeamScoutingReport) => {
        if (!cancelled) setReport(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTeamId, patch, lang]);

  const quickTeams = teams.filter((tItem) =>
    QUICK_RIVAL_NAMES.some((n) => tItem.name.toLowerCase().includes(n.toLowerCase()))
  );

  const catLabel = (cat: string) => {
    if (cat === "Draft Target") return t("catDraftTarget");
    if (cat === "Fearless Pinch") return t("catFearlessPinch");
    if (cat === "Macro Counter") return t("catMacroCounter");
    if (cat === "Side Priority") return t("catSidePriority");
    return cat;
  };

  if (loading && !report) {
    return (
      <div className="bg-[#0D1424] border border-slate-800 rounded-xl p-12 text-center text-slate-400">
        {t("loadingScout")}
      </div>
    );
  }

  const macro = report?.macro;
  const plateChartData = macro
    ? [
        { lane: t("topPlates"), share: macro.plateShareTop, fill: "#f59e0b" },
        { lane: t("midPlates"), share: macro.plateShareMid, fill: "#38bdf8" },
        { lane: t("botPlates"), share: macro.plateShareBot, fill: "#fb7185" },
      ]
    : [];

  const splitChartData = (report?.fearlessSplits || []).map((s) => ({
    ...s,
    label: bucketLabel(s.bucket),
  }));

  return (
    <div className="space-y-4">
      <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mr-1">{t("quickScout")}</span>
          {quickTeams.map((tm) => (
            <button
              key={tm.team_id}
              onClick={() => onSelectTeamId(tm.team_id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                selectedTeamId === tm.team_id
                  ? "bg-sky-500/20 border-sky-400 text-sky-300"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {tm.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedTeamId}
            onChange={(e) => onSelectTeamId(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
          >
            {teams.map((tm) => (
              <option key={tm.team_id} value={tm.team_id}>
                {tm.name} ({tm.region} · {tm.series_count})
              </option>
            ))}
          </select>

          <select
            value={patch}
            onChange={(e) => setPatch(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
          >
            <option value="all">{t("allPatches")} ({report?.record.patches.length || 0})</option>
            {(report?.record.patches || []).map((p) => (
              <option key={p} value={p}>
                {t("patch")} {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-sky-400" /> {t("overallRecord")}
              </div>
              <div className="text-2xl font-black text-slate-100 mt-1">{report.record.winRate}%</div>
              <div className="text-[11px] text-slate-400">
                {report.record.wins}W - {report.record.games - report.record.wins}L ({report.record.games} {t("validGames")})
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{t("sideSplit")}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-black text-sky-400">{report.record.blueWinRate}%</span>
                <span className="text-xs text-slate-500">vs</span>
                <span className="text-xl font-black text-rose-400">{report.record.redWinRate}%</span>
              </div>
              <div className="text-[11px] text-slate-400">
                {t("blue")} ({report.record.blueGames}g) · {t("red")} ({report.record.redGames}g)
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-emerald-400" /> {t("macroIdentity")}
              </div>
              <div className="text-sm font-bold text-emerald-300 mt-1.5 leading-snug">{report.macro.playstyleTag}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {report.macro.avgDurationMin}m · {report.macro.gamesAnalyzed} {t("telemetryGames")}
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{t("earlyObjectives")}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-black text-amber-300">{report.macro.firstVoidGrubRate}%</span>
                <span className="text-[11px] text-slate-500">{t("grub")}</span>
                <span className="text-xl font-black text-cyan-300">{report.macro.firstDragonRate}%</span>
                <span className="text-[11px] text-slate-500">{t("drake")}</span>
              </div>
              <div className="text-[11px] text-slate-400">
                {t("firstBlood")} {report.macro.firstBloodRate}% · {t("herald")} {report.macro.firstHeraldRate}%
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{t("tempoVision")}</div>
              <div className="text-xl font-black text-slate-100 mt-1">
                {report.macro.avgGoldDiff >= 0 ? `+${report.macro.avgGoldDiff}` : report.macro.avgGoldDiff}g
              </div>
              <div className="text-[11px] text-slate-400">
                {report.macro.avgVisionPerMin} vis/m · {t("baron")} {report.macro.baronControlRate}%
              </div>
            </div>
          </div>

          <div className="bg-[#0D1424] border border-sky-500/30 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-2">
                <Crosshair className="w-4 h-4" />
                {t("antiStratTitle")} {report.team.name}
              </h3>
              <span className="text-[11px] text-slate-400">{t("antiStratSub")}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.insights.map((ins) => (
                <div
                  key={ins.id}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        {catLabel(ins.category)}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded ${
                          ins.priority === "HIGH"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {ins.priority} {t("impact")}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-100">{ins.title}</h4>
                    <div className="text-xs font-mono text-cyan-300 mt-1">{ins.metric}</div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{ins.evidence}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-800/90 text-xs text-emerald-300 font-medium">
                    {t("coachAction")} <span className="text-slate-200 font-normal">{ins.action}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                  {t("fearlessCurve")}
                </h3>
                <span className="text-[11px] text-slate-400">{t("wrAndUnique")}</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={splitChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="label" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis yAxisId="left" domain={[0, 100]} stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="winRate" name={t("winRatePct")} fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="uniqueChamps"
                      name={t("uniqueChamps")}
                      stroke="#fbbf24"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                {splitChartData.map((s) => (
                  <div key={s.bucket} className="bg-slate-900/70 rounded-lg p-1.5 border border-slate-800/80">
                    <div className="text-[10px] text-slate-400">{s.label}</div>
                    <div className="text-xs font-bold text-slate-100">{s.winRate}%</div>
                    <div className="text-[10px] text-slate-500">n={s.games}g</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    {t("macroContext")}
                  </h3>
                  <span className="text-[11px] text-slate-400">n={report.macro.gamesAnalyzed}</span>
                </div>
                <p className="text-xs text-slate-400 mb-3">{report.macro.playstyleSummary}</p>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={plateChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                      <XAxis type="number" domain={[0, 60]} stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <YAxis dataKey="lane" type="category" width={75} stroke="#475569" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                        formatter={(v: any) => [`${v}%`, t("plateShare")]}
                      />
                      <Bar dataKey="share" radius={[0, 6, 6, 0]}>
                        {plateChartData.map((entry) => (
                          <Cell key={entry.lane} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
                <div className="bg-slate-900/70 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">{t("avgGrubs")}</div>
                  <div className="text-sm font-bold text-amber-300">{report.macro.avgVoidGrubs} {t("perGame")}</div>
                </div>
                <div className="bg-slate-900/70 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">{t("avgDragons")}</div>
                  <div className="text-sm font-bold text-cyan-300">{report.macro.avgDragons} {t("perGame")}</div>
                </div>
                <div className="bg-slate-900/70 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">{t("firstTower")}</div>
                  <div className="text-sm font-bold text-emerald-300">{report.macro.firstTowerRate}%</div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 mb-3">
                <ShieldAlert className="w-4 h-4" />
                {t("respectBansAgainst")} {report.team.name}
              </h3>
              <div className="space-y-2">
                {report.draftTendencies.topBansAgainstTeam.slice(0, 7).map((b) => (
                  <div key={b.champion} className="flex items-center justify-between text-xs bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <ChampAvatar name={b.champion} slug={b.slug} size="sm" />
                      <span className="font-semibold text-slate-200">{champName(b.champion)}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-rose-300">{b.rate}%</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">({b.count}g · {b.phase1Count} P1)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-3">
                <Ban className="w-4 h-4" />
                {t("frequentBansBy")} {report.team.name}
              </h3>
              <div className="space-y-2">
                {report.draftTendencies.topBansByTeam.slice(0, 7).map((b) => (
                  <div key={b.champion} className="flex items-center justify-between text-xs bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <ChampAvatar name={b.champion} slug={b.slug} size="sm" />
                      <span className="font-semibold text-slate-200">{champName(b.champion)}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-amber-300">{b.rate}%</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">({b.count}g · {b.phase1Count} P1)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5 mb-3">
                <Flame className="w-4 h-4" />
                {t("openingPicks")}
              </h3>
              <div className="space-y-2">
                {report.draftTendencies.firstPickPriorities.slice(0, 7).map((p) => (
                  <div key={p.champion} className="flex items-center justify-between text-xs bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800/70">
                    <div className="flex items-center gap-2">
                      <ChampAvatar name={p.champion} slug={p.slug} size="sm" />
                      <span className="font-semibold text-slate-200">{champName(p.champion)}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-sky-300">{p.rate}%</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">({p.count} {t("openers")})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#0D1424] border border-slate-800/90 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                {t("rosterPools")}
              </h3>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> {t("fearlessShifts")}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {report.roster.map((player) => (
                <div
                  key={player.playerId}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="border-b border-slate-800 pb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                        {roleLabel(player.role)}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                        {t("depth")} {player.fearlessDepthScore}
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-100 mt-0.5">{player.playerName}</div>
                    <div className="text-[11px] text-slate-400">
                      {player.totalGames}g · {player.winRate}% WR · {player.uniqueChampions} {t("champs")}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {player.champions.slice(0, 6).map((c) => (
                      <div key={c.champion} className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ChampAvatar name={c.champion} slug={c.slug} role={player.role} size="sm" />
                          <span className="text-slate-200 font-medium truncate">{champName(c.champion)}</span>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className={c.winRate >= 55 ? "text-emerald-400 font-bold" : c.winRate < 45 ? "text-rose-400 font-bold" : "text-slate-300 font-semibold"}>
                            {c.winRate}%
                          </span>
                          <span className="text-[10px] text-slate-500 ml-1">({c.games}g)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
