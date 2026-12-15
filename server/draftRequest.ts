import type { DraftEvalRequest } from "./analytics.ts";

export function isDraftRequest(value: unknown): value is DraftEvalRequest {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  if (d.patch !== undefined && (typeof d.patch !== "string" ||
      !/^[a-zA-Z0-9._-]{1,64}$/.test(d.patch))) return false;
  if (typeof d.blueTeamId !== "string" || typeof d.redTeamId !== "string" ||
      !d.blueTeamId.trim() || !d.redTeamId.trim() || d.blueTeamId === d.redTeamId ||
      typeof d.gameNumber !== "number" || !Number.isInteger(d.gameNumber) ||
      d.gameNumber < 1 || d.gameNumber > 5 ||
      (d.activeTurnSide !== "blue" && d.activeTurnSide !== "red") ||
      (d.activeTurnType !== "ban" && d.activeTurnType !== "pick")) return false;

  const seen = new Set<string>();
  for (const key of ["fearlessLocked", "blueBans", "redBans", "bluePicks", "redPicks"]) {
    const list = d[key];
    const limit = key === "fearlessLocked" ? (d.gameNumber - 1) * 10 : 5;
    if (!Array.isArray(list) || list.length > limit) return false;
    for (const name of list) {
      if (typeof name !== "string" || !name || name.trim() !== name || name.length > 80 ||
          seen.has(name.toLowerCase())) return false;
      seen.add(name.toLowerCase());
    }
  }
  return true;
}
