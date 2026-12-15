import { readJson } from "../api";
﻿import React, { useEffect, useState } from "react";
import { Calendar, PlayCircle, Swords, Trophy } from "lucide-react";
import { H2HResponse, RecentSeriesGame, TeamRecord, TeamScoutingReport } from "../types";
import { ChampAvatar } from "./ChampAvatar";
import { useI18n } from "../i18n";

interface SeriesReplayTabProps {
  blueTeam: TeamRecord | undefined;
  redTeam: TeamRecord | undefined;
  onLoadSeriesIntoSimulator: (
    blueTeamId: string,
    redTeamId: string,
    games: RecentSeriesGame[],
    branchAtGameNumber: number
  ) => void;
}

export const SeriesReplayTab: React.FC<SeriesReplayTabProps> = ({
  blueTeam,
  redTeam,
  onLoadSeriesIntoSimulator,
}) => {
  const { lang, t, champName } = useI18n();
  const [h2h, setH2h] = useState<H2HResponse | null>(null);
  const [oppRecent, setOppRecent] = useState<TeamScoutingReport["recentSeries"]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!blueTeam || !redTeam) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setH2h(null); setOppRecent([]);
    Promise.all([
      fetch(`/api/h2h?teamA=${blueTeam.team_id}&teamB=${redTeam.team_id}`).then(readJson),
      fetch(`/api/scout/${redTeam.team_id}?limit=10&lang=${lang}`).then(readJson),
    ])
      .then(([h2hData, scoutData]) => {
        if (!cancelled) {
          setH2h(h2hData);
          setOppRecent(scoutData?.recentSeries || []);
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
  }, [blueTeam?.team_id, redTeam?.team_id, lang]);

  if (failed) return <p role="alert">{t("requestFailed")}</p>;
  return (
    <div className="space-y-4">
      <div className="esports-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
            <Swords className="w-4 h-4" /> {t("h2hBadge")}
          </div>
          <h2 className="text-xl font-black text-slate-100 mt-1">
            {blueTeam?.name} vs {redTeam?.name}
          </h2>
          <p className="text-xs text-slate-400 mt-1">{t("h2hSub")}</p>
        </div>

        {h2h && (
          <div className="flex items-center gap-4 bg-slate-900/90 border border-slate-800 rounded-xl px-5 py-3">
            <div className="text-center">
              <div className="text-xs text-sky-400 font-bold uppercase">{h2h.teamAName}</div>
              <div className="text-2xl font-black text-sky-300">{h2h.teamAWins}</div>
            </div>
            <div className="text-slate-600 font-black text-lg">-</div>
            <div className="text-center">
              <div className="text-xs text-rose-400 font-bold uppercase">{h2h.teamBName}</div>
              <div className="text-2xl font-black text-rose-300">{h2h.teamBWins}</div>
            </div>
            <div className="pl-3 border-l border-slate-800 text-xs text-slate-400">
              {h2h.series.length} {t("series")}
              <br />
              {h2h.totalGames} {t("games")}
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-[#0D1424] border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
          {t("loadingArchive")}
        </div>
      )}

      {h2h && h2h.series.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 px-1">
            {t("directMatchups")} ({h2h.series.length})
          </h3>
          {h2h.series.map((s) => (
            <div key={s.seriesId} className="esports-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="text-sm font-bold text-slate-100">
                    {s.event} {s.stage ? `· ${s.stage}` : ""}
                  </div>
                  <div className="text-sm text-slate-400 flex items-center gap-2 mt-0.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{s.date.slice(0, 10)}</span>
                    <span>· #{s.seriesId}</span>
                    <span>· {s.games.length} {t("games")}</span>
                  </div>
                </div>

                {s.games.length >= 2 && (
                  <button
                    onClick={() =>
                      onLoadSeriesIntoSimulator(
                        blueTeam?.team_id || s.games[0].blueTeamId,
                        redTeam?.team_id || s.games[0].redTeamId,
                        s.games,
                        Math.min(3, s.games.length + 1)
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <PlayCircle className="w-4 h-4" />
                    {t("branchInSim").replace("{n}", String(Math.min(3, s.games.length + 1)))}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {s.games.map((g) => (
                  <div key={g.gameId} className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-200">
                        G{g.gameNumber} · {t("patch")} {g.patch}
                      </span>
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <Trophy className="w-3 h-3" />
                        {g.winnerTeamId === g.blueTeamId ? g.blueTeamName : g.redTeamName}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div>
                        <div className="text-xs text-sky-400 font-semibold mb-1">{g.blueTeamName} ({t("blue")})</div>
                        <div className="flex flex-wrap gap-1">
                          {g.bluePicks.map((ch) => (
                            <span
                              key={ch}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-xs text-slate-200"
                            >
                              <ChampAvatar name={ch} size="xs" />
                              {champName(ch)}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-rose-400 font-semibold mb-1">{g.redTeamName} ({t("red")})</div>
                        <div className="flex flex-wrap gap-1">
                          {g.redPicks.map((ch) => (
                            <span
                              key={ch}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-xs text-slate-200"
                            >
                              <ChampAvatar name={ch} size="xs" />
                              {champName(ch)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {oppRecent.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 px-1">
            {t("recentSeriesOf")} {redTeam?.name}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {oppRecent.slice(0, 6).map((s) => (
              <div key={s.seriesId} className="esports-card rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-100">
                      vs {s.opponentName}{" "}
                      <span className={s.won ? "text-emerald-400" : "text-rose-400"}>
                        ({s.teamScore}-{s.opponentScore})
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {s.event} · {s.date.slice(0, 10)}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onLoadSeriesIntoSimulator(
                        blueTeam?.team_id || "47351",
                        redTeam?.team_id || s.opponentId,
                        s.games,
                        Math.min(s.games.length, 3)
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-slate-700 hover:border-sky-400/50 text-sm font-semibold transition"
                  >
                    {t("loadIntoDraft")}
                  </button>
                </div>
                <div className="text-sm text-slate-400 flex flex-wrap gap-1.5">
                  {s.games.map((g) => (
                    <span key={g.gameId} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-slate-500">G{g.gameNumber}:</span>
                      {g.bluePicks.slice(0, 2).map((ch) => (
                        <ChampAvatar key={`b-${ch}`} name={ch} size="xs" />
                      ))}
                      <span className="text-slate-600">vs</span>
                      {g.redPicks.slice(0, 2).map((ch) => (
                        <ChampAvatar key={`r-${ch}`} name={ch} size="xs" />
                      ))}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
