import React from "react";
import { Compass } from "lucide-react";
import { MacroProfile } from "../types";
import { useI18n } from "../i18n";

interface TacticalRiftMapProps {
  teamName: string;
  macro: MacroProfile;
}

export const TacticalRiftMap: React.FC<TacticalRiftMapProps> = ({ teamName, macro }) => {
  const { t } = useI18n();

  const grubRadius = 18 + Math.min(20, (macro.firstVoidGrubRate / 100) * 22);
  const drakeRadius = 18 + Math.min(20, (macro.firstDragonRate / 100) * 22);
  const topHot = macro.plateShareTop >= macro.plateShareBot + 2;
  const botHot = macro.plateShareBot >= macro.plateShareTop + 2;

  return (
    <div className="esports-card rounded-2xl p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
            <Compass className="w-4 h-4" />
            {t("riftMapTitle")}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">{t("riftMapSub")}</p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 shrink-0">
          {macro.playstyleTag}
        </span>
      </div>

      {/* Stylized Summoner's Rift Tactical SVG */}
      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-slate-800 bg-[#060c18]">
        <svg viewBox="0 0 480 300" className="w-full h-full">
          <defs>
            <radialGradient id="grubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#a855f7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="drakeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.7" />
              <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="blueBaseGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="redBaseGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Tactical grid backdrop */}
          <g stroke="#1e293b" strokeWidth="0.6" opacity="0.55">
            {[60, 120, 180, 240, 300, 360, 420].map((x) => (
              <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="300" />
            ))}
            {[50, 100, 150, 200, 250].map((y) => (
              <line key={`hy-${y}`} x1="0" y1={y} x2="480" y2={y} />
            ))}
          </g>

          {/* Jungle quadrants */}
          <rect x="24" y="18" width="432" height="264" rx="18" fill="#0b1526" stroke="#1e293b" strokeWidth="1.5" />

          {/* River diagonal */}
          <path d="M 90 22 Q 240 150 390 278" fill="none" stroke="#0c4a6e" strokeWidth="26" strokeLinecap="round" opacity="0.45" />
          <path d="M 90 22 Q 240 150 390 278" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.4" />

          {/* Top Lane */}
          <path
            d="M 54 252 L 54 44 L 424 44"
            fill="none"
            stroke={topHot ? "#f59e0b" : "#334155"}
            strokeWidth={topHot ? "6" : "4"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={topHot ? "0.75" : "0.6"}
          />

          {/* Mid Lane */}
          <path
            d="M 54 252 L 424 44"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Bot Lane */}
          <path
            d="M 54 252 L 424 252 L 424 44"
            fill="none"
            stroke={botHot ? "#fb7185" : "#334155"}
            strokeWidth={botHot ? "6" : "4"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={botHot ? "0.75" : "0.6"}
          />

          {/* Blue & Red Nexus */}
          <circle cx="56" cy="252" r="24" fill="url(#blueBaseGlow)" />
          <circle cx="56" cy="252" r="9" fill="#0284c7" stroke="#7dd3fc" strokeWidth="2" />
          <text x="56" y="255" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="900">B</text>

          <circle cx="424" cy="46" r="24" fill="url(#redBaseGlow)" />
          <circle cx="424" cy="46" r="9" fill="#e11d48" stroke="#fda4af" strokeWidth="2" />
          <text x="424" y="49" textAnchor="middle" fill="#ffe4e6" fontSize="8" fontWeight="900">R</text>

          {/* Void Grubs / Baron / Herald Pit (Top River) */}
          <circle cx="176" cy="96" r={grubRadius * 1.45} fill="url(#grubGlow)" />
          <circle cx="176" cy="96" r="14" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="2" />
          <text x="176" y="99" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="900">
            {Math.round(macro.firstVoidGrubRate)}%
          </text>
          <g transform="translate(176, 120)">
            <rect x="-56" y="-8" width="112" height="17" rx="5" fill="#0f172a" fillOpacity="0.92" stroke="#f59e0b" strokeOpacity="0.45" />
            <text x="0" y="3.5" textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontWeight="700">
              {t("voidGrubs")} · {t("herald")} {Math.round(macro.firstHeraldRate)}%
            </text>
          </g>

          {/* Dragon Pit (Bot River) */}
          <circle cx="308" cy="204" r={drakeRadius * 1.45} fill="url(#drakeGlow)" />
          <circle cx="308" cy="204" r="14" fill="#083344" stroke="#22d3ee" strokeWidth="2" />
          <text x="308" y="207" textAnchor="middle" fill="#cffafe" fontSize="9.5" fontWeight="900">
            {Math.round(macro.firstDragonRate)}%
          </text>
          <g transform="translate(308, 228)">
            <rect x="-56" y="-8" width="112" height="17" rx="5" fill="#0f172a" fillOpacity="0.92" stroke="#22d3ee" strokeOpacity="0.45" />
            <text x="0" y="3.5" textAnchor="middle" fill="#67e8f9" fontSize="8.5" fontWeight="700">
              {t("dragonPit")} · {macro.avgDragons}/g
            </text>
          </g>

          {/* Top Lane Plate Badge */}
          <g transform="translate(128, 34)">
            <rect x="-42" y="-11" width="84" height="20" rx="6" fill="#0f172a" fillOpacity="0.92" stroke="#f59e0b" strokeOpacity="0.6" />
            <text x="0" y="2" textAnchor="middle" fill="#fcd34d" fontSize="9" fontWeight="800">
              {t("topLane")} {macro.plateShareTop}%
            </text>
          </g>

          {/* Mid Lane Plate Badge */}
          <g transform="translate(242, 150)">
            <rect x="-40" y="-11" width="80" height="20" rx="6" fill="#0f172a" fillOpacity="0.94" stroke="#38bdf8" strokeOpacity="0.6" />
            <text x="0" y="2" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="800">
              {t("midLane")} {macro.plateShareMid}%
            </text>
          </g>

          {/* Bot Lane Plate Badge */}
          <g transform="translate(352, 266)">
            <rect x="-42" y="-11" width="84" height="20" rx="6" fill="#0f172a" fillOpacity="0.92" stroke="#fb7185" strokeOpacity="0.6" />
            <text x="0" y="2" textAnchor="middle" fill="#fda4af" fontSize="9" fontWeight="800">
              {t("botLane")} {macro.plateShareBot}%
            </text>
          </g>

          {/* Baron Control Pill (Top Left Jungle) */}
          <g transform="translate(362, 108)">
            <rect x="-50" y="-11" width="100" height="20" rx="6" fill="#1e1b4b" fillOpacity="0.9" stroke="#a855f7" strokeOpacity="0.55" />
            <text x="0" y="2" textAnchor="middle" fill="#e9d5ff" fontSize="8.5" fontWeight="700">
              {t("baronPit")} {macro.baronControlRate}%
            </text>
          </g>
        </svg>

        <div className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[10px] text-slate-300 font-semibold">
          {teamName} · n={macro.gamesAnalyzed}g
        </div>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 border border-slate-800/80 rounded-xl p-2.5">
        {macro.playstyleSummary}
      </p>
    </div>
  );
};