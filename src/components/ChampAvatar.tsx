import React, { useEffect, useState } from "react";
import { Role } from "../types";
import { useI18n } from "../i18n";

interface ChampAvatarProps {
  name: string;
  slug?: string;
  role?: Role;
  size?: "xs" | "sm" | "md" | "lg";
  dimmed?: boolean;
  locked?: boolean;
  className?: string;
}

const SIZE_CLASS = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-[11px]",
  md: "w-10 h-10 text-xs",
  lg: "w-12 h-12 text-sm",
};

const ROLE_RING: Record<Role, string> = {
  Top: "border-amber-400/70",
  Jungle: "border-emerald-400/70",
  Mid: "border-sky-400/70",
  Bot: "border-rose-400/70",
  Support: "border-violet-400/70",
};

function hashGradient(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 37 + name.charCodeAt(i)) % 360;
  const h2 = (h + 38) % 360;
  return `linear-gradient(135deg, hsl(${h}, 52%, 24%), hsl(${h2}, 58%, 16%))`;
}

export const ChampAvatar: React.FC<ChampAvatarProps> = ({
  name,
  slug,
  role,
  size = "md",
  dimmed = false,
  locked = false,
  className = "",
}) => {
  const { champName, champSlug, t } = useI18n();
  const resolvedSlug = slug || champSlug(name);
  const displayName = champName(name);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setAttempt(0);
  }, [resolvedSlug, name]);

  const handleImgError = () => {
    if (attempt < 1) {
      setTimeout(() => setAttempt((a) => a + 1), 500);
    } else {
      setFailed(true);
    }
  };

  const words = name.replace(/'/g, " ").split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();

  const ringClass = role ? ROLE_RING[role] : "border-slate-600/80";
  const iconUrl = `/api/icon/${encodeURIComponent(resolvedSlug || name)}?v=2${attempt > 0 ? `&r=${attempt}` : ""}`;

  return (
    <div
      style={failed ? { background: hashGradient(name) } : undefined}
      className={`${SIZE_CLASS[size]} rounded-lg overflow-hidden flex items-center justify-center font-extrabold tracking-tight text-slate-100 border ${ringClass} shrink-0 relative select-none bg-slate-900 shadow-inner ${className}`}
      title={displayName !== name ? `${displayName} (${name})` : name}
    >
      {!failed ? (
        <img
          src={iconUrl}
          alt={displayName}
          decoding="async"
          onError={handleImgError}
          className={`w-full h-full object-cover scale-105 ${dimmed ? "opacity-35 grayscale" : ""}`}
        />
      ) : (
        <span className={dimmed ? "opacity-40" : ""}>{initials}</span>
      )}
      {locked && (
        <span className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-[9px] font-black text-amber-400 tracking-wider">
          {t("lockedTag")}
        </span>
      )}
    </div>
  );
};