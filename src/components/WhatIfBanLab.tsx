import { readJson } from "../api";
﻿import React, { useEffect, useState } from "react";
import { ArrowRight, Ban, FlaskConical, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { WhatIfBanResponse } from "../types";
import { ChampAvatar } from "./ChampAvatar";
import { useI18n } from "../i18n";

interface WhatIfBanLabProps {
  teamId: string;
  onSendBansToDraft?: (bans: string[]) => void;
}

export const WhatIfBanLab: React.FC<WhatIfBanLabProps> = ({ teamId, onSendBansToDraft }) => {
  const { lang, t, champName, roleLabel } = useI18n();
  const [selectedBans, setSelectedBans] = useState<string[]>([]);
  const [data, setData] = useState<WhatIfBanResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  // Reset selected bans when switching team
  useEffect(() => {
    setSelectedBans([]);
  }, [teamId]);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    const params = new URLSearchParams({ lang });
    if (selectedBans.length > 0) params.set("bans", selectedBans.join(","));

    fetch(`/api/whatif/${teamId}?${params.toString()}`)
      .then(readJson)
      .then((res: WhatIfBanResponse) => {
        if (!cancelled) setData(res);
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
  }, [teamId, selectedBans.join(","), lang]);

  const activeBans = selectedBans.length > 0 ? selectedBans : data?.selectedBans || [];

  const toggleBan = (champ: string) => {
    setSelectedBans((prev) => {
      const base = prev.length > 0 ? prev : data?.selectedBans || [];
      if (base.includes(champ)) {
        return base.filter((c) => c !== champ);
      }
      if (base.length >= 3) {
        return [...base.slice(1), champ];
      }
      return [...base, champ];
    });
  };

  if (failed) return <p role="alert">{t("requestFailed")}</p>;
  if (!data) return null;

  const comparable = data.withTargets.games > 0 && data.withoutTargets.games > 0;
  const isEffectiveBan = data.winRateDelta < 0;

  return (
    <div className="esports-card rounded-2xl p-4 border-indigo-500/35 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-indigo-400" />
            {t("whatIfTitle")} — {data.teamName}
          </h3>
          <p className="text-sm text-slate-400 mt-0.5">{t("whatIfSub")}</p>
        </div>

        <div className="flex items-center gap-2">
          {selectedBans.length > 0 && (
            <button
              onClick={() => setSelectedBans([])}
              className="px-2.5 py-1.5 rounded-lg text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition"
            >
              {t("clearSelection")}
            </button>
          )}
          {onSendBansToDraft && activeBans.length > 0 && (
            <button
              onClick={() => onSendBansToDraft(activeBans)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              {t("sendBansToDraft")} ({activeBans.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clickable Target Ban Chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {data.topCandidates.map((cand) => {
          const isSelected = activeBans.includes(cand.champion);
          return (
            <button
              key={cand.champion}
              onClick={() => toggleBan(cand.champion)}
              className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-2 transition cursor-pointer ${
                isSelected
                  ? "bg-rose-500/20 border-rose-400 text-rose-100 shadow-md shadow-rose-500/15"
                  : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600"
              }`}
            >
              <ChampAvatar name={cand.champion} slug={cand.slug} role={cand.role} size="xs" dimmed={isSelected} />
              <div className="text-left leading-tight">
                <div className="text-xs font-bold flex items-center gap-1">
                  <span>{champName(cand.champion)}</span>
                  {isSelected && <Ban className="w-3 h-3 text-rose-400" />}
                </div>
                <div className="text-xs text-slate-400">
                  {cand.gamesWith}g · {cand.winRateWith}%{" "}
                  <span className={cand.winRateDrop > 0 ? "text-emerald-400 font-bold" : "text-slate-500"}>
                    ({cand.winRateDrop > 0 ? `-${cand.winRateDrop}%` : `+${Math.abs(cand.winRateDrop)}%`})
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Counterfactual Split Cards + Fallbacks */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3 transition-opacity ${loading ? "opacity-60" : "opacity-100"}`}>
        {/* Split Comparison */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="bg-slate-900/85 border border-slate-800 rounded-xl p-3">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">{t("withTargetPicks")}</div>
            <div className="text-2xl font-black text-slate-100 mt-1 tabular-nums">{data.withTargets.games ? data.withTargets.winRate + "%" : "—"}</div>
            <div className="text-sm text-slate-400 mt-0.5">
              {data.withTargets.wins}W-{data.withTargets.games - data.withTargets.wins}L (n={data.withTargets.games}g)
            </div>
            <div className="text-xs text-slate-500 mt-1">
              G1: {data.withTargets.g1Games}g · G2+: {data.withTargets.g2PlusGames}g
            </div>
          </div>

          <div
            className={`rounded-xl p-3 border ${
              isEffectiveBan
                ? "bg-emerald-500/10 border-emerald-400/40"
                : "bg-amber-500/10 border-amber-400/35"
            }`}
          >
            <div className="text-xs uppercase tracking-wider text-slate-300 font-semibold flex items-center justify-between">
              <span>{t("whenDenied")}</span>
              {!comparable ? null : isEffectiveBan ? (
                <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              )}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-100 tabular-nums">{data.withoutTargets.games ? data.withoutTargets.winRate + "%" : "—"}</span>
              <span
                className={`text-xs font-black px-1.5 py-0.5 rounded ${
                  isEffectiveBan ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {!comparable ? "—" : data.winRateDelta > 0 ? `+${data.winRateDelta}%` : `${data.winRateDelta}%`}
              </span>
            </div>
            <div className="text-sm text-slate-400 mt-0.5">
              {data.withoutTargets.wins}W-{data.withoutTargets.games - data.withoutTargets.wins}L (n={data.withoutTargets.games}g)
            </div>
            <div className="text-xs text-slate-400 mt-1">{t("wrDropLabel")}</div>
          </div>

          <div className="bg-slate-900/85 border border-slate-800 rounded-xl p-3">
            <div className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">{t("fearlessG25Denied")}</div>
            <div className="text-2xl font-black text-indigo-200 mt-1 tabular-nums">{data.withoutTargets.g2PlusGames ? data.withoutTargets.g2PlusWinRate + "%" : "—"}</div>
            <div className="text-sm text-slate-400 mt-0.5">n={data.withoutTargets.g2PlusGames}g (G2–G5)</div>
            <div className="text-xs text-slate-500 mt-1">
              {t("vsTargets")} { !comparable || !data.withoutTargets.g2PlusGames ? "—" : data.fearlessImpactDelta > 0 ? `+${data.fearlessImpactDelta}%` : `${data.fearlessImpactDelta}%`}
            </div>
          </div>
        </div>

        {/* Predicted Opponent Fallback Champions */}
        <div className="lg:col-span-5 bg-slate-900/85 border border-slate-800 rounded-xl p-3">
          <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">
            {t("predictedFallbacks")}
          </div>
          <div className="space-y-1.5">
            {data.fallbacks.slice(0, 4).map((fb) => (
              <div key={fb.champion} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <ChampAvatar name={fb.champion} slug={fb.slug} role={fb.role} size="xs" />
                  <span className="font-semibold text-slate-200 truncate">{champName(fb.champion)}</span>
                  <span className="text-xs text-slate-500">{roleLabel(fb.role)}</span>
                </div>
                <div className="shrink-0 tabular-nums">
                  <span className={fb.winRate < 50 ? "text-emerald-400 font-bold" : "text-rose-300 font-bold"}>
                    {fb.winRate}%
                  </span>
                  <span className="text-xs text-slate-500 ml-1">({fb.games}g)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Natural-Language Coach Callout */}
      <div className="mt-3 p-3 rounded-xl bg-indigo-500/10 border border-indigo-400/25 text-xs text-slate-200 flex items-start gap-2 leading-relaxed">
        <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <span>{data.summary}</span>
      </div>
    </div>
  );
};