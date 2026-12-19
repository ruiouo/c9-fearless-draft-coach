import { readJson } from "../api";
﻿import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Download,
  Crosshair,
  Link2,
  Lock,
  Play,
  Square,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Undo2,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChampionInfo,
  DraftEvalResponse,
  GameDraftState,
  Role,
  TeamRecord,
} from "../types";
import { ChampAvatar } from "./ChampAvatar";
import { useI18n } from "../i18n";

export const PRO_DRAFT_SEQUENCE: Array<{ side: "blue" | "red"; type: "ban" | "pick"; code: string }> = [
  { side: "blue", type: "ban", code: "B1" },
  { side: "red", type: "ban", code: "R1" },
  { side: "blue", type: "ban", code: "B2" },
  { side: "red", type: "ban", code: "R2" },
  { side: "blue", type: "ban", code: "B3" },
  { side: "red", type: "ban", code: "R3" },
  { side: "blue", type: "pick", code: "B1" },
  { side: "red", type: "pick", code: "R1" },
  { side: "red", type: "pick", code: "R2" },
  { side: "blue", type: "pick", code: "B2" },
  { side: "blue", type: "pick", code: "B3" },
  { side: "red", type: "pick", code: "R3" },
  { side: "red", type: "ban", code: "R4" },
  { side: "blue", type: "ban", code: "B4" },
  { side: "red", type: "ban", code: "R5" },
  { side: "blue", type: "ban", code: "B5" },
  { side: "red", type: "pick", code: "R4" },
  { side: "blue", type: "pick", code: "B4" },
  { side: "blue", type: "pick", code: "B5" },
  { side: "red", type: "pick", code: "R5" },
];

const ROLES: Array<"All" | Role> = ["All", "Top", "Jungle", "Mid", "Bot", "Support"];

interface FearlessDraftRoomProps {
  blueTeam: TeamRecord | undefined;
  redTeam: TeamRecord | undefined;
  champions: ChampionInfo[];
  seriesGames: GameDraftState[];
  activeGameIndex: number;
  seriesFormat: 3 | 5;
  onChangeGameIndex: (idx: number) => void;
  onChangeFormat: (fmt: 3 | 5) => void;
  onSwapSides: () => void;
  onUpdateSeriesGames: (updater: (prev: GameDraftState[]) => GameDraftState[]) => void;
  onResetSeries: () => void;
}

export const FearlessDraftRoom: React.FC<FearlessDraftRoomProps> = ({
  blueTeam,
  redTeam,
  champions,
  seriesGames,
  activeGameIndex,
  seriesFormat,
  onChangeGameIndex,
  onChangeFormat,
  onSwapSides,
  onUpdateSeriesGames,
  onResetSeries,
}) => {
  const { lang, t, roleLabel, damageLabel, champName, matchesChampQuery } = useI18n();
  const [roleFilter, setRoleFilter] = useState<"All" | Role>("All");
  const [search, setSearch] = useState("");
  const [hardFearless, setHardFearless] = useState(true);
  const [patch, setPatch] = useState("all");
  const [versions, setVersions] = useState<{
    patches: string[]; latestPatch: string | null; countsByPatch: Record<string, number>; ddragonVersion: string;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/patches", { signal: controller.signal }).then(readJson)
      .then(setVersions).catch(() => {});
    return () => controller.abort();
  }, []);

  const [evalData, setEvalData] = useState<DraftEvalResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [briefModal, setBriefModal] = useState<string | null>(null);
  const [exportingBrief, setExportingBrief] = useState(false);
  const [autoDrafting, setAutoDrafting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const currentGame = seriesGames[activeGameIndex] || {
    gameNumber: activeGameIndex + 1,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    history: [],
  };

  const snapshot = currentGame.history.length === 0 &&
    currentGame.bluePicks.length === 5 && currentGame.redPicks.length === 5;
  const stepIdx = snapshot ? PRO_DRAFT_SEQUENCE.length : currentGame.history.length;
  const isDraftComplete = stepIdx >= PRO_DRAFT_SEQUENCE.length;
  const activeStep = PRO_DRAFT_SEQUENCE[Math.min(stepIdx, PRO_DRAFT_SEQUENCE.length - 1)];
  const activeStepLabel = `${activeStep.code} ${t(activeStep.type)}`;

  const formatGameTitle = (n: number) =>
    lang === "zh" ? `第 ${n} 局` : lang === "ko" ? `${n}세트` : `Game ${n}`;
  const [showAdvanced, setShowAdvanced] = useState(false);

  const fearlessLockMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!hardFearless) return map;
    for (let i = 0; i < activeGameIndex; i++) {
      const g = seriesGames[i];
      if (!g) continue;
      for (const ch of [...g.bluePicks, ...g.redPicks]) {
        if (!map.has(ch)) map.set(ch, g.gameNumber);
      }
    }
    return map;
  }, [seriesGames, activeGameIndex, hardFearless]);

  const fearlessLockedList = useMemo(() => [...fearlessLockMap.keys()], [fearlessLockMap]);

  const currentUnavailable = useMemo(() => {
    return new Set([
      ...fearlessLockedList,
      ...currentGame.blueBans,
      ...currentGame.redBans,
      ...currentGame.bluePicks,
      ...currentGame.redPicks,
    ]);
  }, [fearlessLockedList, currentGame]);

  const champByName = useMemo(() => {
    const m = new Map<string, ChampionInfo>();
    for (const c of champions) m.set(c.name, c);
    return m;
  }, [champions]);

  const buildAssignedRoleMap = (
    picks: string[],
    serverAssignments?: Record<Role, string | null>
  ): Map<string, Role> => {
    const out = new Map<string, Role>();
    const order: Role[] = ["Top", "Jungle", "Mid", "Bot", "Support"];
    const used = new Set<Role>();
    if (serverAssignments) {
      for (const r of order) {
        const ch = serverAssignments[r];
        if (ch) {
          out.set(ch, r);
          used.add(r);
        }
      }
    }
    for (const ch of picks) {
      if (out.has(ch)) continue;
      const roles = champByName.get(ch)?.roles || [];
      const free = roles.find((r) => !used.has(r)) || order.find((r) => !used.has(r));
      if (free) {
        out.set(ch, free);
        used.add(free);
      }
    }
    return out;
  };

  const blueAssignedRoles = useMemo(
    () => buildAssignedRoleMap(currentGame.bluePicks, evalData?.roleAssignments?.blue),
    [currentGame.bluePicks, evalData, champByName]
  );
  const redAssignedRoles = useMemo(
    () => buildAssignedRoleMap(currentGame.redPicks, evalData?.roleAssignments?.red),
    [currentGame.redPicks, evalData, champByName]
  );

  useEffect(() => {
    if (!blueTeam || !redTeam) return;
    let cancelled = false;
    setEvaluating(true);
    setFailed(false);
    setEvalData(null);

    fetch("/api/draft/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang, patch,
        blueTeamId: blueTeam.team_id,
        redTeamId: redTeam.team_id,
        gameNumber: activeGameIndex + 1,
        fearlessLocked: fearlessLockedList,
        blueBans: currentGame.blueBans,
        redBans: currentGame.redBans,
        bluePicks: currentGame.bluePicks,
        redPicks: currentGame.redPicks,
        activeTurnSide: activeStep.side,
        activeTurnType: activeStep.type,
      }),
    })
      .then(readJson)
      .then((data: DraftEvalResponse) => {
        if (!cancelled) setEvalData(data);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          setAutoDrafting(false);
        }
      })
      .finally(() => {
        if (!cancelled) setEvaluating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    lang, patch,
    blueTeam?.team_id,
    redTeam?.team_id,
    activeGameIndex,
    fearlessLockedList.join(","),
    currentGame.blueBans.join(","),
    currentGame.redBans.join(","),
    currentGame.bluePicks.join(","),
    currentGame.redPicks.join(","),
    activeStep.side,
    activeStep.type,
  ]);

  // Animated AI Auto-Draft Remaining: locks top live recommendation step by step
  useEffect(() => {
    if (!autoDrafting) return;
    if (isDraftComplete) {
      setAutoDrafting(false);
      return;
    }
    if (evaluating) return;
    if (!evalData?.recommendations?.length) {
      setAutoDrafting(false);
      return;
    }
    const topRec = evalData.recommendations.find((r) => !currentUnavailable.has(r.champion));
    if (!topRec) {
      setAutoDrafting(false);
      return;
    }
    const timer = setTimeout(() => {
      handleSelectChampion(topRec.champion);
    }, 340);
    return () => clearTimeout(timer);
  }, [autoDrafting, isDraftComplete, evaluating, evalData, stepIdx]);

  // Stop auto-drafting when switching game tabs
  useEffect(() => {
    setAutoDrafting(false);
  }, [activeGameIndex]);

  // Keyboard shortcuts: Ctrl+Z Undo, / Focus Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isInput) {
        e.preventDefault();
        setAutoDrafting(false);
        handleUndo();
      } else if (e.key === "/" && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentGame.history.length, activeGameIndex]);
  const handleSelectChampion = (champNameEn: string) => {
    if (isDraftComplete || currentUnavailable.has(champNameEn)) return;
    const step = PRO_DRAFT_SEQUENCE[stepIdx];
    const currentWinProb = evalData?.blueWinProb ?? 50;

    onUpdateSeriesGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeGameIndex) return g;
        const next: GameDraftState = {
          ...g,
          blueBans: [...g.blueBans],
          redBans: [...g.redBans],
          bluePicks: [...g.bluePicks],
          redPicks: [...g.redPicks],
          history: [
            ...g.history,
            { side: step.side, type: step.type, champion: champNameEn, blueWinProb: currentWinProb },
          ],
        };
        if (step.side === "blue" && step.type === "ban") next.blueBans.push(champNameEn);
        if (step.side === "red" && step.type === "ban") next.redBans.push(champNameEn);
        if (step.side === "blue" && step.type === "pick") next.bluePicks.push(champNameEn);
        if (step.side === "red" && step.type === "pick") next.redPicks.push(champNameEn);
        return next;
      })
    );
  };

  const handleUndo = () => {
    if (currentGame.history.length === 0) return;
    onUpdateSeriesGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeGameIndex) return g;
        const last = g.history[g.history.length - 1];
        const next: GameDraftState = {
          ...g,
          blueBans: [...g.blueBans],
          redBans: [...g.redBans],
          bluePicks: [...g.bluePicks],
          redPicks: [...g.redPicks],
          history: g.history.slice(0, -1),
        };
        if (last.side === "blue" && last.type === "ban") next.blueBans.pop();
        if (last.side === "red" && last.type === "ban") next.redBans.pop();
        if (last.side === "blue" && last.type === "pick") next.bluePicks.pop();
        if (last.side === "red" && last.type === "pick") next.redPicks.pop();
        return next;
      })
    );
  };

  const handleResetGame = () => {
    onUpdateSeriesGames((prev) =>
      prev.map((g, idx) =>
        idx === activeGameIndex
          ? { gameNumber: idx + 1, blueBans: [], redBans: [], bluePicks: [], redPicks: [], history: [] }
          : g
      )
    );
  };

  const handleAutoStepAI = () => {
    if (isDraftComplete || !evalData?.recommendations?.[0]) return;
    handleSelectChampion(evalData.recommendations[0].champion);
  };

  const handleDemoGame3 = () => {
    const g1Blue = ["K'Sante", "Xin Zhao", "Azir", "Ezreal", "Rell"];
    const g1Red = ["Rumble", "Vi", "Orianna", "Varus", "Alistar"];
    const g2Blue = ["Ambessa", "Wukong", "Taliyah", "Corki", "Rakan"];
    const g2Red = ["Gnar", "Sejuani", "Aurora", "Kai'Sa", "Nautilus"];
    onUpdateSeriesGames((prev) =>
      prev.map((g, idx) => {
        if (idx === 0) {
          return {
            gameNumber: 1,
            blueBans: ["Skarner", "Kalista", "Ahri", "Renekton", "Braum"],
            redBans: ["Yone", "Maokai", "Jayce", "Leona", "Jhin"],
            bluePicks: g1Blue,
            redPicks: g1Red,
            history: [],
          };
        }
        if (idx === 1) {
          return {
            gameNumber: 2,
            blueBans: ["Pantheon", "Ryze", "Miss Fortune", "Poppy", "Jax"],
            redBans: ["Jarvan IV", "Viktor", "Ashe", "Karma", "Sion"],
            bluePicks: g2Blue,
            redPicks: g2Red,
            history: [],
          };
        }
        if (idx === 2) {
          return { gameNumber: 3, blueBans: [], redBans: [], bluePicks: [], redPicks: [], history: [] };
        }
        return g;
      })
    );
    onChangeGameIndex(2);
  };

  const handleExportBrief = async () => {
    if (!blueTeam || !redTeam) return;
    setFailed(false);
    setExportingBrief(true);
    try {
      const res = await fetch("/api/coach/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang, patch,
          blueTeamId: blueTeam.team_id,
          redTeamId: redTeam.team_id,
          gameNumber: activeGameIndex + 1,
          fearlessLocked: fearlessLockedList,
          blueBans: currentGame.blueBans,
          redBans: currentGame.redBans,
          bluePicks: currentGame.bluePicks,
          redPicks: currentGame.redPicks,
          activeTurnSide: activeStep.side,
          activeTurnType: activeStep.type,
        }),
      });
      const data = await readJson(res);
      setBriefModal(data.markdown || "");
    } catch {
      setFailed(true);
    } finally {
      setExportingBrief(false);
    }
  };

  const downloadBriefFile = () => {
    if (!briefModal) return;
    const blob = new Blob([briefModal], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FearlessDesk_G${activeGameIndex + 1}_${blueTeam?.name || "Blue"}_vs_${redTeam?.name || "Red"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredChampions = useMemo(() => {
    return champions.filter((c) => {
      if (roleFilter !== "All" && !c.roles.includes(roleFilter)) return false;
      return matchesChampQuery(c, search);
    });
  }, [champions, roleFilter, search, matchesChampQuery]);

  const radarData = useMemo(() => {
    const b = evalData?.blueComp;
    const r = evalData?.redComp;
    return [
      { metric: t("engage"), Blue: b?.engage || 0, Red: r?.engage || 0 },
      { metric: t("frontline"), Blue: b?.frontline || 0, Red: r?.frontline || 0 },
      { metric: t("early"), Blue: b?.early || 0, Red: r?.early || 0 },
      { metric: t("scaling"), Blue: b?.scaling || 0, Red: r?.scaling || 0 },
      { metric: t("poke"), Blue: b?.poke || 0, Red: r?.poke || 0 },
      { metric: t("pickStat"), Blue: b?.pick || 0, Red: r?.pick || 0 },
    ];
  }, [evalData, t]);

  const trajectoryData = useMemo(() => {
    const pts = currentGame.history.map((h, i) => ({
      step: `${i + 1}`,
      action: `${h.side === "blue" ? t("blue") : t("red")} ${t(h.type)} ${champName(h.champion)}`,
      blueWinProb: h.blueWinProb ?? 50,
    }));
    pts.push({
      step: "Now",
      action: lang === "zh" ? "当前状态" : lang === "ko" ? "현재 상태" : "Current State",
      blueWinProb: evalData?.blueWinProb ?? 50,
    });
    return pts;
  }, [currentGame.history, evalData?.blueWinProb, champName, lang, t]);

  const blueProb = evalData?.blueWinProb ?? 50;
  const redProb = evalData?.redWinProb ?? 50;

  return (
    <div className="space-y-4">
      {failed && <p role="alert">{t("requestFailed")}</p>}
      <div className="esports-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full flex-wrap items-center gap-3 text-xs text-slate-300">
          <label className="flex items-center gap-2 font-semibold">
            {t("matchPatch")}
            <select value={patch} disabled={!versions || exportingBrief}
              onChange={e => setPatch(e.target.value)}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-sm text-white">
              {versions?.latestPatch && <option value="latest">{t("latestPatch")} ({versions.latestPatch})</option>}
              {versions?.patches.map(v => <option key={v} value={v}>{v} · {versions.countsByPatch[v]} {t("games")}</option>)}
              <option value="all">{t("allPatches")}</option>
            </select>
          </label>
          {versions && <span className="rounded-full bg-slate-800 px-2.5 py-1 font-mono">DDragon v{versions.ddragonVersion}</span>}
          {evalData && evalData.activePatch !== "all" && <>
            <span>{t("matchPatch")} / {t("allPatches")} · GRID n={evalData.samples.GRID.join("/")} · 🔵 {blueTeam?.name} n={evalData.samples.B.join("/")} · 🔴 {redTeam?.name} n={evalData.samples.R.join("/")}</span>
            {!!evalData.fallbackTeams.length && <span className="text-amber-300">{t("patchFallback")} · {evalData.fallbackTeams.map(side => side === "B" ? blueTeam?.name : redTeam?.name).join(", ")}</span>}
            {Object.keys(evalData.samples).length > 3 && <details className="w-full">
              <summary className="cursor-pointer">{t("matchPatch")} / {t("allPatches")} · n</summary>
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">{Object.entries(evalData.samples).slice(3).map(([pair, counts]) =>
                <span key={pair}>{pair} n={counts.join("/")}</span>)}</div>
            </details>}
          </>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
            {([3, 5] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => onChangeFormat(fmt)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${
                  seriesFormat === fmt
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                BO{fmt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {Array.from({ length: seriesFormat }, (_, i) => {
              const g = seriesGames[i];
              const picksCount = (g?.bluePicks.length || 0) + (g?.redPicks.length || 0);
              return (
                <button
                  key={i}
                  onClick={() => onChangeGameIndex(i)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    activeGameIndex === i
                      ? "bg-sky-500/15 border-sky-400 text-sky-300 shadow-sm shadow-sky-500/10"
                      : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  <span>{formatGameTitle(i + 1)}</span>
                  {picksCount === 10 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hardFearless}
              onChange={(e) => setHardFearless(e.target.checked)}
              className="accent-amber-400"
            />
            <Lock className="w-3.5 h-3.5" />
            <span>
              {t("hardFearless")} ({fearlessLockedList.length} {t("lockedCount")})
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDemoGame3}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 flex items-center gap-1.5 transition"
          >
            <Zap className="w-3.5 h-3.5" />
            {t("demoGame3")}
          </button>
          <button
            onClick={onSwapSides}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {t("swapSides")}
          </button>
          <button
            onClick={handleUndo}
            disabled={currentGame.history.length === 0}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 border border-slate-700 flex items-center gap-1 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
            {t("undo")}
          </button>
          <button
            onClick={handleResetGame}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t("resetGame")}
          </button>
          <button
            onClick={handleExportBrief}
            disabled={exportingBrief}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingBrief ? t("generating") : t("coachBrief")}
          </button>
        </div>
      </div>

      <div className="esports-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-bold text-sky-400">
              {blueTeam?.name || t("blueSide")} ({t("blue")})
            </span>
            <span className="text-2xl font-black text-sky-300 tabular-nums">{blueProb}%</span>
          </div>

          <div className="flex items-center gap-2">
            {!isDraftComplete ? (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                  activeStep.side === "blue"
                    ? "bg-sky-500/15 border-sky-400/50 text-sky-300"
                    : "bg-rose-500/15 border-rose-400/50 text-rose-300"
                }`}
              >
                {activeStep.type === "ban" ? <Ban className="w-3.5 h-3.5" /> : <Swords className="w-3.5 h-3.5" />}
                {lang === "zh" ? `第 ${stepIdx + 1}/20 手` : `${t("turn")} ${stepIdx + 1}/20`} · {activeStepLabel}
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                {formatGameTitle(activeGameIndex + 1)} {t("draftComplete")}
              </span>
            )}
            {evaluating && <span className="text-sm text-slate-400 animate-pulse">{t("recalculating")}</span>}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-rose-300 tabular-nums">{redProb}%</span>
            <span className="text-xs uppercase tracking-wider font-bold text-rose-400">
              ({t("red")}) {redTeam?.name || t("redSide")}
            </span>
          </div>
        </div>

        <div className="h-3 w-full rounded-full bg-rose-500/35 overflow-hidden border border-slate-700/80 relative">
          <div
            className="h-full bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 transition-all duration-500"
            style={{ width: `${blueProb}%` }}
          />
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-slate-200/70" />
        </div>

        {/* 20-Step Pro Draft Phase Timeline */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 flex-wrap">
            {PRO_DRAFT_SEQUENCE.map((st, idx) => {
              const done = idx < stepIdx;
              const isCurrent = idx === stepIdx && !isDraftComplete;
              const phaseSep = idx === 6 || idx === 12 || idx === 16;
              return (
                <React.Fragment key={idx}>
                  {phaseSep && <span className="w-1.5 h-3 border-r border-slate-700 mx-0.5" />}
                  <div
                    title={`${idx + 1}. ${st.code} ${t(st.type)}`}
                    className={`h-2.5 rounded-full transition-all ${
                      isCurrent
                        ? st.side === "blue"
                          ? "w-6 bg-sky-400 shadow-sm shadow-sky-400"
                          : "w-6 bg-rose-400 shadow-sm shadow-rose-400"
                        : done
                        ? st.side === "blue"
                          ? "w-2.5 bg-sky-500/75"
                          : "w-2.5 bg-rose-500/75"
                        : st.type === "ban"
                        ? "w-2 bg-slate-800 border border-slate-700"
                        : "w-2.5 bg-slate-800/90 border border-slate-600/80"
                    }`}
                  />
                </React.Fragment>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
            <span className={stepIdx < 6 ? "text-sky-300" : ""}>1. {t("phase1Bans")}</span>
            <span className={stepIdx >= 6 && stepIdx < 12 ? "text-sky-300" : ""}>2. {t("phase1Picks")}</span>
            <span className={stepIdx >= 12 && stepIdx < 16 ? "text-sky-300" : ""}>3. {t("phase2Bans")}</span>
            <span className={stepIdx >= 16 && stepIdx < 20 ? "text-sky-300" : ""}>4. {t("phase2Picks")}</span>
          </div>
        </div>

        {evalData && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {evalData.factors.map((f) => (
              <div
                key={f.label}
                title={f.detail}
                className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-sm flex items-center gap-1.5"
              >
                <span className="text-slate-400">{f.label}:</span>
                <span
                  className={`font-bold tabular-nums ${
                    f.delta > 0 ? "text-sky-400" : f.delta < 0 ? "text-rose-400" : "text-slate-300"
                  }`}
                >
                  {f.delta > 0 ? `+${f.delta}%` : `${f.delta}%`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-3 esports-card-blue rounded-2xl p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-sky-400">{t("blueSide")}</div>
              <div className="text-sm font-bold text-slate-100">{blueTeam?.name || t("blueSide")}</div>
            </div>
            <span className="text-xs font-mono text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/30">
              {currentGame.bluePicks.length}/5
            </span>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">{t("bans")}</div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }, (_, i) => {
                const name = currentGame.blueBans[i];
                const info = name ? champByName.get(name) : undefined;
                const isNext = !isDraftComplete && activeStep.side === "blue" && activeStep.type === "ban" && i === currentGame.blueBans.length;
                return (
                  <div
                    key={i}
                    className={`h-14 rounded-lg border flex flex-col items-center justify-center p-1 text-center ${
                      isNext
                        ? "border-sky-400 bg-sky-500/20 active-slot-blue"
                        : name
                        ? "border-slate-700 bg-slate-900/90"
                        : "border-slate-800/80 bg-slate-950/50"
                    }`}
                  >
                    {name ? (
                      <>
                        <ChampAvatar name={name} slug={info?.slug} role={info?.primaryRole} size="sm" dimmed />
                        <span className="text-xs text-slate-400 truncate w-full mt-0.5 line-through">{champName(name)}</span>
                      </>
                    ) : (
                      <span className="text-xs text-slate-600">B{i + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">{t("picks")}</div>
            {Array.from({ length: 5 }, (_, i) => {
              const name = currentGame.bluePicks[i];
              const info = name ? champByName.get(name) : undefined;
              const assignedRole = name ? (blueAssignedRoles.get(name) || info?.primaryRole) : undefined;
              const isNext = !isDraftComplete && activeStep.side === "blue" && activeStep.type === "pick" && i === currentGame.bluePicks.length;
              return (
                <div
                  key={i}
                  className={`p-2 rounded-lg border flex items-center gap-2.5 transition ${
                    isNext
                      ? "border-sky-400 bg-sky-500/15 active-slot-blue"
                      : name
                      ? "border-sky-500/30 bg-slate-900/90"
                      : "border-slate-800/80 bg-slate-950/40"
                  }`}
                >
                  {name ? (
                    <>
                      <ChampAvatar name={name} slug={info?.slug} role={assignedRole} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {champName(name)}
                          {lang !== "en" && <span className="text-xs text-slate-500 font-normal ml-1">{name}</span>}
                        </div>
                        <div className="text-xs text-slate-400">
                          {info && assignedRole ? `${roleLabel(assignedRole)} · ${damageLabel(info.damage)}` : ""}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-10 flex items-center text-xs text-slate-500">
                      {isNext ? t("selectingBluePick") : `${t("bluePick")} ${i + 1}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {evalData && (
            <div className="pt-2 border-t border-slate-800/80">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                {t("remainingPool")}
              </div>
              <div className="space-y-1">
                {evalData.bluePoolDepth.map((d) => (
                  <div
                    key={d.role}
                    title={d.topRemaining.map(champName).join(", ") || "—"}
                    className="flex items-center justify-between text-sm bg-slate-900/70 px-2 py-1 rounded border border-slate-800/70"
                  >
                    <span className="text-slate-300 font-medium truncate">
                      {roleLabel(d.role)} <span className="text-slate-500">({d.playerName})</span>
                    </span>
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded text-xs ${
                        d.status === "Pinched"
                          ? "bg-rose-500/20 text-rose-300"
                          : d.status === "Thin"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {d.remainingProven}/{d.totalProven}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {evalData && evalData.blueComp.warnings.length > 0 && (
            <div className="space-y-1">
              {evalData.blueComp.warnings.map((w) => (
                <div key={w} className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 space-y-3">
          <div className="esports-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {t("coachRecs")} —{" "}
                  <span className={activeStep.side === "blue" ? "text-sky-400" : "text-rose-400"}>
                    {activeStepLabel}
                  </span>
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAutoDrafting((v) => !v)}
                  disabled={isDraftComplete}
                  className={`px-2.5 py-1 rounded-md text-sm font-bold border flex items-center gap-1 transition cursor-pointer disabled:opacity-40 ${
                    autoDrafting
                      ? "bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse"
                      : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-300"
                  }`}
                >
                  {autoDrafting ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                  {autoDrafting ? t("stopAutoDraft") : t("autoDraftAll")}
                </button>
                <button
                  onClick={handleAutoStepAI}
                  disabled={isDraftComplete || autoDrafting || !evalData?.recommendations?.length}
                  className="px-2.5 py-1 rounded-md text-sm font-semibold bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 text-sky-300 border border-sky-500/30 transition cursor-pointer"
                >
                  {t("autoLock")}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {(evalData?.recommendations || []).map((rec, idx) => (
                <button
                  key={rec.champion}
                  disabled={isDraftComplete}
                  onClick={() => handleSelectChampion(rec.champion)}
                  className={`text-left p-2 rounded-lg border transition group ${
                    idx === 0
                      ? "bg-sky-500/10 border-sky-400/50 hover:bg-sky-500/20"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <ChampAvatar name={rec.champion} slug={rec.slug} role={rec.role} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 break-words">{champName(rec.champion)}</div>
                      <div className="text-xs font-bold text-emerald-400">+{rec.winRateDelta}% WR</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 leading-tight">{rec.reason}</div>
                  {(rec.synergyTag || rec.counterTag) && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {rec.counterTag && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-xs font-bold text-emerald-300 whitespace-normal leading-tight max-w-full">
                          <Crosshair className="w-2.5 h-2.5 shrink-0" />
                          {t("counterBadge")} {champName(rec.counterTag.enemy)} {rec.counterTag.winRate}%
                        </span>
                      )}
                      {rec.synergyTag && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-xs font-bold text-sky-300 whitespace-normal leading-tight max-w-full">
                          <Link2 className="w-2.5 h-2.5 shrink-0" />
                          {rec.action === "ban" ? t("breaksDuoBadge") : t("synergyBadge")} {champName(rec.synergyTag.partner)} {rec.synergyTag.winRate}%
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-xs text-slate-400 mt-1 leading-snug">{rec.evidence}</div>
                </button>
              ))}
            </div>
          </div>

          {fearlessLockedList.length > 0 && (
            <div className="bg-amber-500/5 border border-amber-500/25 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  {t("fearlessLockoutTitle")} · {fearlessLockedList.length} {t("unavailableInGame")}
                </div>
                <button
                  onClick={onResetSeries}
                  className="text-xs text-amber-300/80 hover:text-amber-200 underline"
                >
                  {t("clearLocks")}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {fearlessLockedList.map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 border border-amber-500/30 text-xs text-amber-200/90"
                  >
                    <ChampAvatar name={ch} slug={champByName.get(ch)?.slug} size="xs" dimmed />
                    <span>{champName(ch)}</span>
                    <span className="text-amber-500/80">G{fearlessLockMap.get(ch)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="esports-card rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                      roleFilter === r
                        ? "bg-sky-500 text-slate-950"
                        : "bg-slate-900 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {r === "All" ? t("allRoles") : roleLabel(r)}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 min-w-[180px] max-w-[260px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredChampions.map((c) => {
                const lockedGame = fearlessLockMap.get(c.name);
                const isTaken = currentUnavailable.has(c.name);
                return (
                  <button
                    key={c.id}
                    disabled={isTaken || isDraftComplete}
                    onClick={() => handleSelectChampion(c.name)}
                    className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition relative ${
                      lockedGame
                        ? "border-amber-500/30 bg-slate-950/70 opacity-55 cursor-not-allowed"
                        : isTaken
                        ? "border-slate-800 bg-slate-950/70 opacity-35 cursor-not-allowed"
                        : "border-slate-800 bg-slate-900/70 hover:border-sky-400/70 hover:bg-slate-800/90 cursor-pointer"
                    }`}
                  >
                    <ChampAvatar
                      name={c.name}
                      slug={c.slug}
                      role={c.primaryRole}
                      size="lg"
                      dimmed={isTaken}
                      locked={Boolean(lockedGame)}
                    />
                    <span className="text-sm font-semibold text-slate-200 truncate w-full text-center">
                      {champName(c.name)}
                    </span>
                    <span className="text-xs text-slate-500 truncate w-full text-center">
                      {lockedGame ? `G${lockedGame} ${t("lockedTag")}` : `${c.gamesPlayed}g · ${roleLabel(c.primaryRole)}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="xl:col-span-3 esports-card-red rounded-2xl p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-rose-400">{t("redSide")}</div>
              <div className="text-sm font-bold text-slate-100">{redTeam?.name || t("redSide")}</div>
            </div>
            <span className="text-xs font-mono text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
              {currentGame.redPicks.length}/5
            </span>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">{t("bans")}</div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }, (_, i) => {
                const name = currentGame.redBans[i];
                const info = name ? champByName.get(name) : undefined;
                const isNext = !isDraftComplete && activeStep.side === "red" && activeStep.type === "ban" && i === currentGame.redBans.length;
                return (
                  <div
                    key={i}
                    className={`h-14 rounded-lg border flex flex-col items-center justify-center p-1 text-center ${
                      isNext
                        ? "border-rose-400 bg-rose-500/20 active-slot-red"
                        : name
                        ? "border-slate-700 bg-slate-900/90"
                        : "border-slate-800/80 bg-slate-950/50"
                    }`}
                  >
                    {name ? (
                      <>
                        <ChampAvatar name={name} slug={info?.slug} role={info?.primaryRole} size="sm" dimmed />
                        <span className="text-xs text-slate-400 truncate w-full mt-0.5 line-through">{champName(name)}</span>
                      </>
                    ) : (
                      <span className="text-xs text-slate-600">R{i + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">{t("picks")}</div>
            {Array.from({ length: 5 }, (_, i) => {
              const name = currentGame.redPicks[i];
              const info = name ? champByName.get(name) : undefined;
              const assignedRole = name ? (redAssignedRoles.get(name) || info?.primaryRole) : undefined;
              const isNext = !isDraftComplete && activeStep.side === "red" && activeStep.type === "pick" && i === currentGame.redPicks.length;
              return (
                <div
                  key={i}
                  className={`p-2 rounded-lg border flex items-center gap-2.5 transition ${
                    isNext
                      ? "border-rose-400 bg-rose-500/15 active-slot-red"
                      : name
                      ? "border-rose-500/30 bg-slate-900/90"
                      : "border-slate-800/80 bg-slate-950/40"
                  }`}
                >
                  {name ? (
                    <>
                      <ChampAvatar name={name} slug={info?.slug} role={assignedRole} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {champName(name)}
                          {lang !== "en" && <span className="text-xs text-slate-500 font-normal ml-1">{name}</span>}
                        </div>
                        <div className="text-xs text-slate-400">
                          {info && assignedRole ? `${roleLabel(assignedRole)} · ${damageLabel(info.damage)}` : ""}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-10 flex items-center text-xs text-slate-500">
                      {isNext ? t("selectingRedPick") : `${t("redPick")} ${i + 1}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {evalData && (
            <div className="pt-2 border-t border-slate-800/80">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                {t("oppRemainingPool")}
              </div>
              <div className="space-y-1">
                {evalData.redPoolDepth.map((d) => (
                  <div
                    key={d.role}
                    title={d.topRemaining.map(champName).join(", ") || "—"}
                    className="flex items-center justify-between text-sm bg-slate-900/70 px-2 py-1 rounded border border-slate-800/70"
                  >
                    <span className="text-slate-300 font-medium truncate">
                      {roleLabel(d.role)} <span className="text-slate-500">({d.playerName})</span>
                    </span>
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded text-xs ${
                        d.status === "Pinched"
                          ? "bg-rose-500/20 text-rose-300"
                          : d.status === "Thin"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {d.remainingProven}/{d.totalProven}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {evalData && evalData.redComp.warnings.length > 0 && (
            <div className="space-y-1">
              {evalData.redComp.warnings.map((w) => (
                <div key={w} className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 transition"
        >
          {showAdvanced
            ? (lang === "zh" ? "▲ 收起高级分析图表（阵容雷达与胜率曲线）" : lang === "ko" ? "▲ 고급 분석 차트 접기" : "▲ Hide Advanced Charts (Comp Radar & Win Trajectory)")
            : (lang === "zh" ? "▼ 展开高级分析图表（阵容雷达与胜率曲线）" : lang === "ko" ? "▼ 고급 분석 차트 펼치기" : "▼ Show Advanced Charts (Comp Radar & Win Trajectory)")}
        </button>
      </div>

      {showAdvanced && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="esports-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-sky-400" />
              {t("compRadar")}
            </h3>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-sky-400">
                {t("blue")}: {evalData?.blueComp.adCount || 0} AD / {evalData?.blueComp.apCount || 0} AP / {evalData?.blueComp.tankCount || 0} {damageLabel("Tank")}
              </span>
              <span className="text-rose-400">
                {t("red")}: {evalData?.redComp.adCount || 0} AD / {evalData?.redComp.apCount || 0} AP / {evalData?.redComp.tankCount || 0} {damageLabel("Tank")}
              </span>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Radar name={blueTeam?.name || t("blue")} dataKey="Blue" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.28} />
                <Radar name={redTeam?.name || t("red")} dataKey="Red" stroke="#fb7185" fill="#fb7185" fillOpacity={0.22} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="esports-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">{t("winProbTitle")}</h3>
            <span className="text-sm text-slate-400">{t("winProbSub")}</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trajectoryData}>
                <defs>
                  <linearGradient id="winProbGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="step" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                <YAxis domain={[25, 75]} stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                  formatter={(v) => [`${v}%`, t("blue")]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.action || ""}
                />
                <Area type="monotone" dataKey="blueWinProb" stroke="#38bdf8" strokeWidth={2} fill="url(#winProbGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {briefModal !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1424] border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-100 text-sm">{t("briefModalTitle")}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={downloadBriefFile}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t("downloadMd")}
                </button>
                <button
                  onClick={() => setBriefModal(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  {t("close")}
                </button>
              </div>
            </div>
            <pre className="p-5 text-xs text-slate-300 whitespace-pre-wrap overflow-y-auto font-mono leading-relaxed">
              {briefModal}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
