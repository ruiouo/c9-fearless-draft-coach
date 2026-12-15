import { readJson } from "../api";
﻿import React, { useEffect, useState } from "react";
import {
  Ban,
  Compass,
  Crosshair,
  Flame,
  Layers,
  ShieldAlert,
  Swords,
  TrendingDown,
  Trophy,
  Users,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TeamComparisonResponse, TeamRecord, TeamScoutingReport } from "../types";
import { ChampAvatar } from "./ChampAvatar";
import { TacticalRiftMap } from "./TacticalRiftMap";
import { WhatIfBanLab } from "./WhatIfBanLab";
import { useI18n } from "../i18n";

interface ScoutingDashboardProps {
  teams: TeamRecord[];
  blueTeamId: string;
  selectedTeamId: string;
  onSelectTeamId: (id: string) => void;
  onSendBansToDraft?: (bans: string[], opponentTeamId: string, oppTopBans?: string[]) => void;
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
  blueTeamId,
  selectedTeamId,
  onSelectTeamId,
  onSendBansToDraft,
}) => {
  const { lang, t, roleLabel, champName, bucketLabel } = useI18n();
  const [patch, setPatch] = useState("all");
  const [report, setReport] = useState<TeamScoutingReport | null>(null);
  const [comparison, setComparison] = useState<TeamComparisonResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPatch("all");
  }, [selectedTeamId]);

  useEffect(() => {
    if (!selectedTeamId) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setReport(null); setComparison(null);
    const compareBlue = blueTeamId === selectedTeamId ? "47351" : blueTeamId;
    Promise.all([
      fetch(`/api/scout/${selectedTeamId}?patch=${encodeURIComponent(patch)}&limit=14&lang=${lang}`).then(readJson),
      fetch(`/api/compare?blueTeamId=${compareBlue}&redTeamId=${selectedTeamId}&lang=${lang}`).then(readJson),
    ])
      .then(([scoutData, compData]) => {
        if (!cancelled) {
          setReport(scoutData);
          if (compData?.blue && compData?.red) setComparison(compData);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTeamId, blueTeamId, patch, lang]);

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

  if (failed) return <p role="alert">{t("requestFailed")}</p>;
  if (loading && !report) {
    return (
      <div className="esports-card rounded-2xl p-14 text-center text-slate-400">
        {t("loadingScout")}
      </div>
    );
  }

  const splitChartData = (report?.fearlessSplits || []).map((s) => ({
    ...s,
    label: bucketLabel(s.bucket),
  }));

  const dnaRows = comparison
    ? [
        { label: t("overallRecord"), blue: comparison.blue.winRate, red: comparison.red.winRate, suffix: "%" },
        { label: t("firstBlood"), blue: comparison.blue.macro.firstBloodRate, red: comparison.red.macro.firstBloodRate, suffix: "%" },
        { label: t("voidGrubs"), blue: comparison.blue.macro.firstVoidGrubRate, red: comparison.red.macro.firstVoidGrubRate, suffix: "%" },
        { label: t("riftHerald"), blue: comparison.blue.macro.firstHeraldRate, red: comparison.red.macro.firstHeraldRate, suffix: "%" },
        { label: t("dragonPit"), blue: comparison.blue.macro.firstDragonRate, red: comparison.red.macro.firstDragonRate, suffix: "%" },
        { label: t("baron"), blue: comparison.blue.macro.baronControlRate, red: comparison.red.macro.baronControlRate, suffix: "%" },
      ]
    : [];

  return (
    <div className="space-y-4">
      {/* Quick Team & Patch Bar */}
      <div className="esports-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm uppercase tracking-wider font-bold text-slate-400 mr-1">{t("quickScout")}</span>
          {quickTeams.map((tm) => (
            <button
              key={tm.team_id}
              onClick={() => onSelectTeamId(tm.team_id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                selectedTeamId === tm.team_id
                  ? "bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm shadow-sky-500/20"
                  : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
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
            className="bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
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
            className="bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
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
          {/* Headline KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="esports-card rounded-2xl p-4 border-t-2 border-t-sky-400/70">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-sky-400" /> {t("overallRecord")}
              </div>
              <div className="text-3xl font-black text-slate-100 mt-1 tabular-nums">{report.record.winRate}%</div>
              <div className="text-sm text-slate-400 mt-0.5">
                {report.record.wins}W - {report.record.games - report.record.wins}L ({report.record.games} {t("validGames")})
              </div>
            </div>

            <div className="esports-card rounded-2xl p-4 border-t-2 border-t-indigo-400/70">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">{t("sideSplit")}</div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-black text-sky-400">{report.record.blueWinRate}%</span>
                <span className="text-xs text-slate-500">vs</span>
                <span className="text-2xl font-black text-rose-400">{report.record.redWinRate}%</span>
              </div>
              <div className="text-sm text-slate-400 mt-0.5">
                {t("blue")} ({report.record.blueGames}g) · {t("red")} ({report.record.redGames}g)
              </div>
            </div>

            <div className="esports-card rounded-2xl p-4 border-t-2 border-t-emerald-400/70">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400" /> {t("macroIdentity")}
              </div>
              <div className="text-sm font-black text-emerald-300 mt-2 leading-snug">{report.macro.playstyleTag}</div>
              <div className="text-sm text-slate-400 mt-1">
                {report.macro.avgDurationMin}m · {report.macro.gamesAnalyzed} {t("telemetryGames")}
              </div>
            </div>

            <div className="esports-card rounded-2xl p-4 border-t-2 border-t-amber-400/70">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">{t("earlyObjectives")}</div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-black text-amber-300">{report.macro.firstVoidGrubRate}%</span>
                <span className="text-xs text-slate-500">{t("grub")}</span>
                <span className="text-2xl font-black text-cyan-300">{report.macro.firstDragonRate}%</span>
                <span className="text-xs text-slate-500">{t("drake")}</span>
              </div>
              <div className="text-sm text-slate-400 mt-0.5">
                {t("firstBlood")} {report.macro.firstBloodRate}% · {t("herald")} {report.macro.firstHeraldRate}%
              </div>
            </div>

            <div className="esports-card rounded-2xl p-4 border-t-2 border-t-violet-400/70">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">{t("tempoVision")}</div>
              <div className="text-2xl font-black text-slate-100 mt-1 tabular-nums">
                {report.macro.avgGoldDiff >= 0 ? `+${report.macro.avgGoldDiff}` : report.macro.avgGoldDiff}g
              </div>
              <div className="text-sm text-slate-400 mt-0.5">
                {report.macro.avgVisionPerMin} vis/m · {t("baron")} {report.macro.baronControlRate}%
              </div>
            </div>
          </div>

          {/* BONUS #1: Interactive What-If Target Ban Stress Test */}
          <WhatIfBanLab
            teamId={report.team.teamId}
            onSendBansToDraft={
              onSendBansToDraft ? (bans) => onSendBansToDraft(bans, report.team.teamId, report.draftTendencies.topBansByTeam.map((b) => b.champion)) : undefined
            }
          />

          {/* BONUS #2: Summoner's Rift Tactical Pressure Map + Head-to-Head Macro DNA Tug-of-War */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TacticalRiftMap teamName={report.team.name} macro={report.macro} />

            <div className="esports-card rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                      <Swords className="w-4 h-4 text-sky-400" />
                      {t("macroDnaTitle")}
                    </h3>
                    <p className="text-sm text-slate-400 mt-0.5">{t("macroDnaSub")}</p>
                  </div>
                  {comparison && (
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <span className="text-sky-400">{comparison.blue.name}</span>
                      <span className="text-slate-600">vs</span>
                      <span className="text-rose-400">{comparison.red.name}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {dnaRows.map((row) => {
                    const total = row.blue + row.red || 1;
                    const bluePct = Math.round((row.blue / total) * 100);
                    const blueWins = row.blue >= row.red;
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className={blueWins ? "font-black text-sky-300" : "font-semibold text-slate-400"}>
                            {row.blue}{row.suffix}
                          </span>
                          <span className="text-sm font-semibold text-slate-300">{row.label}</span>
                          <span className={!blueWins ? "font-black text-rose-300" : "font-semibold text-slate-400"}>
                            {row.red}{row.suffix}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-rose-500/35 overflow-hidden flex border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-500"
                            style={{ width: `${bluePct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 mt-4 border-t border-slate-800/80 text-xs">
                <div className="bg-slate-900/75 rounded-xl p-2.5 border border-slate-800">
                  <div className="text-xs text-slate-400">{t("avgGrubs")}</div>
                  <div className="text-sm font-black text-amber-300 tabular-nums">{report.macro.avgVoidGrubs} {t("perGame")}</div>
                </div>
                <div className="bg-slate-900/75 rounded-xl p-2.5 border border-slate-800">
                  <div className="text-xs text-slate-400">{t("avgDragons")}</div>
                  <div className="text-sm font-black text-cyan-300 tabular-nums">{report.macro.avgDragons} {t("perGame")}</div>
                </div>
                <div className="bg-slate-900/75 rounded-xl p-2.5 border border-slate-800">
                  <div className="text-xs text-slate-400">{t("firstTower")}</div>
                  <div className="text-sm font-black text-emerald-300 tabular-nums">{report.macro.firstTowerRate}%</div>
                </div>
              </div>
            </div>
          </div>

          {/* Data-Backed "How to Win" Anti-Strat Blueprints */}
          <div className="esports-card rounded-2xl p-4 border-sky-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-2">
                <Crosshair className="w-4 h-4" />
                {t("antiStratTitle")} {report.team.name}
              </h3>
              <span className="text-sm text-slate-400">{t("antiStratSub")}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.insights.map((ins) => (
                <div
                  key={ins.id}
                  className="bg-slate-900/80 border border-slate-800 hover:border-sky-500/40 rounded-xl p-3.5 flex flex-col justify-between gap-2 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        {catLabel(ins.category)}
                      </span>
                      <span
                        className={`text-xs font-black px-2 py-0.5 rounded ${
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

          {/* Fearless Curve + Ban/Pick Tendencies */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 esports-card rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4 text-amber-400" />
                    {t("fearlessCurve")}
                  </h3>
                  <span className="text-sm text-slate-400">{t("wrAndUnique")}</span>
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
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                {splitChartData.map((s) => (
                  <div key={s.bucket} className="bg-slate-900/75 rounded-xl p-1.5 border border-slate-800/80">
                    <div className="text-xs text-slate-400">{s.label}</div>
                    <div className="text-xs font-black text-slate-100 tabular-nums">{s.winRate}%</div>
                    <div className="text-xs text-slate-500">n={s.games}g</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="esports-card rounded-2xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 mb-3">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t("respectBansAgainst")}</span>
                </h3>
                <div className="space-y-2">
                  {report.draftTendencies.topBansAgainstTeam.slice(0, 6).map((b) => (
                    <div key={b.champion} className="flex items-center justify-between text-xs bg-slate-900/75 px-2 py-1.5 rounded-xl border border-slate-800/70">
                      <div className="flex items-center gap-2 min-w-0">
                        <ChampAvatar name={b.champion} slug={b.slug} size="sm" />
                        <span className="font-semibold text-slate-200 truncate">{champName(b.champion)}</span>
                      </div>
                      <span className="font-black text-rose-300 tabular-nums shrink-0">{b.rate}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="esports-card rounded-2xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-3">
                  <Ban className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t("frequentBansBy")}</span>
                </h3>
                <div className="space-y-2">
                  {report.draftTendencies.topBansByTeam.slice(0, 6).map((b) => (
                    <div key={b.champion} className="flex items-center justify-between text-xs bg-slate-900/75 px-2 py-1.5 rounded-xl border border-slate-800/70">
                      <div className="flex items-center gap-2 min-w-0">
                        <ChampAvatar name={b.champion} slug={b.slug} size="sm" />
                        <span className="font-semibold text-slate-200 truncate">{champName(b.champion)}</span>
                      </div>
                      <span className="font-black text-amber-300 tabular-nums shrink-0">{b.rate}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="esports-card rounded-2xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5 mb-3">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t("openingPicks")}</span>
                </h3>
                <div className="space-y-2">
                  {report.draftTendencies.firstPickPriorities.slice(0, 6).map((p) => (
                    <div key={p.champion} className="flex items-center justify-between text-xs bg-slate-900/75 px-2 py-1.5 rounded-xl border border-slate-800/70">
                      <div className="flex items-center gap-2 min-w-0">
                        <ChampAvatar name={p.champion} slug={p.slug} size="sm" />
                        <span className="font-semibold text-slate-200 truncate">{champName(p.champion)}</span>
                      </div>
                      <span className="font-black text-sky-300 tabular-nums shrink-0">{p.rate}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 5-Man Roster Champion Pool Matrix */}
          <div className="esports-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                {t("rosterPools")}
              </h3>
              <span className="text-sm text-slate-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> {t("fearlessShifts")}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {report.roster.map((player) => (
                <div
                  key={player.playerId}
                  className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl p-3 flex flex-col gap-2 transition"
                >
                  <div className="border-b border-slate-800 pb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-sky-400">
                        {roleLabel(player.role)}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/25 text-sky-300 font-bold">
                        {t("depth")} {player.fearlessDepthScore}
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-100 mt-0.5">{player.playerName}</div>
                    <div className="text-sm text-slate-400">
                      {player.totalGames}g · {player.winRate}% WR · {player.uniqueChampions} {t("champs")}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {player.champions.slice(0, 6).map((c) => (
                      <div key={c.champion} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ChampAvatar name={c.champion} slug={c.slug} role={player.role} size="sm" />
                          <span className="text-slate-200 font-medium truncate">{champName(c.champion)}</span>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <span className={c.winRate >= 55 ? "text-emerald-400 font-bold" : c.winRate < 45 ? "text-rose-400 font-bold" : "text-slate-300 font-semibold"}>
                            {c.winRate}%
                          </span>
                          <span className="text-xs text-slate-500 ml-1">({c.games}g)</span>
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