import fs from "fs";
import path from "path";
import type { DraftEvalResponse, TeamScoutingReport, DraftEvalRequest } from "./analytics.ts";

export type Lang = "en" | "zh" | "ko";

export interface ChampLocaleEntry {
  id: string;
  en: string;
  zh: string;
  zhTitle: string;
  ko: string;
}

interface LocaleFile {
  version: string;
  byName: Record<string, ChampLocaleEntry>;
}

let cachedLocale: LocaleFile = { version: "15.24.1", byName: {} };
const localePath = path.resolve(process.cwd(), "server", "champLocaleData.json");
if (fs.existsSync(localePath)) {
  try {
    cachedLocale = JSON.parse(fs.readFileSync(localePath, "utf8")) as LocaleFile;
  } catch {
    // ignore
  }
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const normIndex = new Map<string, ChampLocaleEntry>();
for (const entry of Object.values(cachedLocale.byName)) {
  normIndex.set(norm(entry.en), entry);
  normIndex.set(norm(entry.id), entry);
}

export function getDDragonVersion(): string {
  return cachedLocale.version || "15.24.1";
}

export function getChampLocale(name: string): ChampLocaleEntry | null {
  return cachedLocale.byName[name] || normIndex.get(norm(name)) || null;
}

export function champNameInLang(enName: string, lang: Lang): string {
  if (lang === "en") return enName;
  const loc = getChampLocale(enName);
  if (!loc) return enName;
  return lang === "zh" ? loc.zh : loc.ko;
}

const ROLE_ZH: Record<string, string> = {
  Top: "上单",
  Jungle: "打野",
  Mid: "中单",
  Bot: "下路",
  Support: "辅助",
};

const ROLE_KO: Record<string, string> = {
  Top: "탑",
  Jungle: "정글",
  Mid: "미드",
  Bot: "원딜",
  Support: "서포터",
};

function roleLabel(role: string, lang: Lang): string {
  if (lang === "zh") return ROLE_ZH[role] || role;
  if (lang === "ko") return ROLE_KO[role] || role;
  return role;
}

export function localizeScoutingReport(report: TeamScoutingReport, lang: Lang): TeamScoutingReport {
  if (lang === "en") return report;
  const r = structuredClone(report);
  const m = r.macro;

  if (lang === "zh") {
    if (m.playstyleTag.includes("Top-Side")) {
      m.playstyleTag = "上半区巢虫/先锋节奏型";
      m.playstyleSummary = `偏重前期上半区河道控图（首巢虫率 ${m.firstVoidGrubRate}%，首先锋率 ${m.firstHeraldRate}%），上路镀层占比 ${m.plateShareTop}%。`;
    } else if (m.playstyleTag.includes("Bot-Side")) {
      m.playstyleTag = "下半区小龙运营型";
      m.playstyleSummary = `围绕下半区控龙运营（首小龙率 ${m.firstDragonRate}%，场均 ${m.avgDragons} 条小龙），下路镀层占比 ${m.plateShareBot}%。`;
    } else if (m.playstyleTag.includes("Fast")) {
      m.playstyleTag = "前期提速乱战型";
      m.playstyleSummary = `通过高频前期小规模团战滚雪球并快速终结比赛（场均 ${m.avgDurationMin} 分钟）。`;
    } else {
      m.playstyleTag = "均衡资源控制型";
      m.playstyleSummary = "前期打野动线与河道资源分配相对均衡，无极端单边倾斜。";
    }

    r.insights = r.insights.map((ins) => {
      if (ins.id === "fearless-dropoff") {
        const g1 = r.fearlessSplits[0];
        const g3g = r.fearlessSplits[2].games + r.fearlessSplits[3].games;
        const g3w = r.fearlessSplits[2].wins + r.fearlessSplits[3].wins;
        const g3wr = g3g ? Math.round((g3w / g3g) * 1000) / 10 : 0;
        const delta = Math.round((g3wr - g1.winRate) * 10) / 10;
        return {
          ...ins,
          title: delta <= -8 ? `针对全局 BP 后程乏力（G3–5 胜率变动 ${delta}%）` : "深局韧性强：尽早压缩核心位英雄池",
          metric: `第1局: ${g1.winRate}% (${g1.games}场) → 第3–5局: ${g3wr}% (${g3g}场)`,
          evidence: `基于 ${r.record.games} 场官方 GRID 有效对局，${r.team.name} 第 1 局胜率 ${g1.winRate}%，进入第 3–5 局变为 ${g3wr}%。`,
          action: "前两局可通过互换热门英雄加速消耗对手熟练池，第 3 局起集中 2 个 Ban 位锁死其最浅位置的剩余绝活。",
        };
      }
      if (ins.id === "draft-priority") {
        const top = r.draftTendencies.mostPicked[0];
        const topName = top ? champNameInLang(top.champion, "zh") : "";
        const ban = r.draftTendencies.topBansAgainstTeam[0];
        const banName = ban ? champNameInLang(ban.champion, "zh") : "";
        return {
          ...ins,
          title: `拆解 ${topName} 核心优先级（${top?.winRate || 0}% 胜率）`,
          metric: `出场 ${top?.games || 0} 次 · 胜率 ${top?.winRate || 0}%${ban ? ` · 头号针对Ban: ${banName} (${ban.rate}%)` : ""}`,
          evidence: `${r.team.name} 高度依赖 ${topName} 展开体系；对手在近期 ${r.draftTendencies.gamesAnalyzed} 局中对 ${banName || topName} 的禁用率达 ${ban?.rate || 0}%。`,
          action: `蓝色方建议一楼以抢代Ban直接拿走 ${topName}，红色方一轮固定禁用以打乱其开局脚本。`,
        };
      }
      if (ins.id === "macro-counter") {
        const topBias = m.firstVoidGrubRate >= m.firstDragonRate;
        return {
          ...ins,
          title: topBias
            ? `争抢前期上半区与虚空巢虫（首巢虫率 ${m.firstVoidGrubRate}%）`
            : `反制下半区控龙节奏（首小龙率 ${m.firstDragonRate}%）`,
          metric: `首巢虫 ${m.firstVoidGrubRate}% vs 首小龙 ${m.firstDragonRate}%（样本 ${m.gamesAnalyzed} 局）`,
          evidence: `${m.playstyleSummary} 场均时长 ${m.avgDurationMin} 分钟，一血率 ${m.firstBloodRate}%，大龙控制率 ${m.baronControlRate}%。`,
          action: topBias
            ? "优先拿上中推线强势组合（如兰博/杰斯/岩雀）迎战 6 分钟巢虫团，或果断置换下路越塔吃镀层。"
            : "下路选用线权+硬辅组合（如韦鲁斯/艾希+泰坦/芮尔），压制其 5 级控龙节奏并逼迫河道接团。",
        };
      }
      if (ins.id === "side-priority") {
        const diff = Math.round((r.record.blueWinRate - r.record.redWinRate) * 10) / 10;
        return {
          ...ins,
          title: diff >= 0 ? `蓝色方依赖度高（蓝方胜率高 +${diff}%）` : `红色方康特位威胁大（红方胜率高 ${Math.abs(diff)}%）`,
          metric: `蓝方 ${r.record.blueWinRate}% (${r.record.blueGames}场) · 红方 ${r.record.redWinRate}% (${r.record.redGames}场)`,
          evidence: `在 ${r.record.games} 场官方对局中，${r.team.name} 蓝方胜率 ${r.record.blueWinRate}%，红方胜率 ${r.record.redWinRate}%。`,
          action: diff >= 0 ? "我方握有选边权时优先锁定蓝色方，剥夺其一楼先抢强势英雄的主动权。" : "尊重其红方五楼康特位，蓝方前期优先拿摇摆位隐藏单人线对位。",
        };
      }
      return ins;
    });
  } else if (lang === "ko") {
    if (m.playstyleTag.includes("Top-Side")) {
      m.playstyleTag = "탑-유충/전령 템포 중심";
      m.playstyleSummary = `초반 상체 오브젝트 장악 중심 (첫 유충 ${m.firstVoidGrubRate}%, 첫 전령 ${m.firstHeraldRate}%, 탑 포탑 방패 ${m.plateShareTop}%).`;
    } else if (m.playstyleTag.includes("Bot-Side")) {
      m.playstyleTag = "바텀-드래곤 운영 중심";
      m.playstyleSummary = `바텀 주도권 기반 드래곤 스택 운영 (첫 용 ${m.firstDragonRate}%, 평균 ${m.avgDragons}용, 바텀 방패 ${m.plateShareBot}%).`;
    } else if (m.playstyleTag.includes("Fast")) {
      m.playstyleTag = "초반 교전 스노우볼형";
      m.playstyleSummary = `빠른 초반 교전과 오브젝트 압박으로 평균 ${m.avgDurationMin}분 만에 경기를 마무리합니다.`;
    } else {
      m.playstyleTag = "밸런스형 오브젝트 운영";
      m.playstyleSummary = "상/하체 동선과 오브젝트 비중이 균형 잡힌 운영을 보여줍니다.";
    }
  }
  return r;
}

export function localizeDraftEval(data: DraftEvalResponse, lang: Lang): DraftEvalResponse {
  if (lang === "en") return data;
  const d = structuredClone(data);

  const translateWarning = (w: string): string => {
    if (lang === "zh") {
      if (w.includes("Full AD")) return "纯物理伤害阵容 — 容易被对手堆护甲针对";
      if (w.includes("Heavy AP")) return "纯法术伤害阵容 — 容易被对手堆魔抗针对";
      if (w.includes("No primary frontline")) return "缺乏主坦前排 — 资源团战难以承伤占视野";
      if (w.includes("Low hard-engage")) return "缺少稳定强开手段 — 需依赖拉扯或反手体系";
    }
    if (lang === "ko") {
      if (w.includes("Full AD")) return "올 AD 조합 — 방어력 아이템에 취약";
      if (w.includes("Heavy AP")) return "올 AP 조합 — 마법 저항력에 취약";
      if (w.includes("No primary frontline")) return "메인 탱커/앞라인 부족 — 오브젝트 한타 부담";
      if (w.includes("Low hard-engage")) return "확정 이니시에이팅 부족 — 포킹/받아치기 의존";
    }
    return w;
  };

  d.blueComp.warnings = d.blueComp.warnings.map(translateWarning);
  d.redComp.warnings = d.redComp.warnings.map(translateWarning);

  d.factors = d.factors.map((f) => {
    if (lang === "zh") {
      if (f.label.includes("Season Winrate")) return { ...f, label: "赛季基础胜率" };
      if (f.label.includes("Side Selection")) return { ...f, label: "蓝红方选边优势" };
      if (f.label.includes("Player Comfort")) return { ...f, label: "选手熟练度加成" };
      if (f.label.includes("Composition Balance")) return { ...f, label: "阵容结构平衡" };
      if (f.label.includes("Fearless Pool")) return { ...f, label: f.label.replace("Fearless Pool Pressure", "全局英雄池压力") };
      if (f.label.includes("GRID Synergy")) return { ...f, label: "赛场组合协同与康特" };
    } else if (lang === "ko") {
      if (f.label.includes("Season Winrate")) return { ...f, label: "시즌 기본 승률" };
      if (f.label.includes("Side Selection")) return { ...f, label: "진영 선택 우위" };
      if (f.label.includes("Player Comfort")) return { ...f, label: "선수 숙련도" };
      if (f.label.includes("Composition Balance")) return { ...f, label: "조합 밸런스" };
      if (f.label.includes("Fearless Pool")) return { ...f, label: f.label.replace("Fearless Pool Pressure", "피어리스 풀 압박") };
      if (f.label.includes("GRID Synergy")) return { ...f, label: "GRID 시너지 & 카운터" };
    }
    return f;
  });

  d.recommendations = d.recommendations.map((rec) => {
    const rText = roleLabel(rec.role, lang);
    if (lang === "zh") {
      let reason = rec.reason;
      if (reason.startsWith("Counters ") && rec.counterTag) reason = `克制 ${champNameInLang(rec.counterTag.enemy, "zh")}（对位 ${rec.counterTag.winRate}% 胜率）`;
      else if (reason.startsWith("Pro duo") && rec.synergyTag) reason = `与 ${champNameInLang(rec.synergyTag.partner, "zh")} 强协同（${rec.synergyTag.winRate}% 胜率）`;
      else if (reason.startsWith("Breaks ") && rec.synergyTag) reason = `拆散对手 ${champNameInLang(rec.synergyTag.partner, "zh")} 强组合（${rec.synergyTag.winRate}%）`;
      else if (reason.startsWith("Deny ")) reason = `封锁 ${rec.playerName || "对手"} 的招牌${rText}英雄`;
      else if (reason.includes("Pinches")) reason = `压缩对手${rText}剩余英雄池`;
      else if (reason.includes("opener priority")) reason = "对手高优先级一抢开局英雄";
      else if (reason.includes("comfort")) reason = `${rec.playerName || "选手"} 招牌熟练（${rText}）`;
      else if (reason.includes("missing AP")) reason = "补足阵容急需的 AP 伤害";
      else if (reason.includes("physical damage")) reason = "平衡阵容物理输出构成";
      else if (reason.includes("frontline")) reason = "补足关键前排坦度";
      else if (reason.includes("hard engage")) reason = "提供稳定开团先手";
      else if (reason.includes("Steals")) reason = `以抢代Ban截胡对手${rText}绝活`;
      else if (reason.includes("Strong ")) reason = `版本强势${rText}适配选择`;
      else if (reason.includes("pro-meta")) reason = "职业赛场高优先级版本英雄";
      return { ...rec, reason };
    }
    if (lang === "ko") {
      let reason = rec.reason;
      if (reason.startsWith("Counters ") && rec.counterTag) reason = `${champNameInLang(rec.counterTag.enemy, "ko")} 카운터 (${rec.counterTag.winRate}% 승률)`;
      else if (reason.startsWith("Pro duo") && rec.synergyTag) reason = `${champNameInLang(rec.synergyTag.partner, "ko")} 시너지 (${rec.synergyTag.winRate}% 승률)`;
      else if (reason.startsWith("Breaks ") && rec.synergyTag) reason = `상대 ${champNameInLang(rec.synergyTag.partner, "ko")} 시너지 차단`;
      else if (reason.startsWith("Deny ")) reason = `${rec.playerName || "상대"} 시그니처 ${rText} 픽 견제`;
      else if (reason.includes("comfort")) reason = `${rec.playerName || "선수"} 주력 숙련 픽 (${rText})`;
      else if (reason.includes("missing AP")) reason = "부족한 AP 딜링 보완";
      else if (reason.includes("frontline")) reason = "핵심 앞라인 탱커 보강";
      else if (reason.includes("hard engage")) reason = "확정 이니시 보강";
      return { ...rec, reason };
    }
    return rec;
  });

  return d;
}

export function formatLocalizedBrief(
  lang: Lang,
  blueName: string,
  redName: string,
  req: DraftEvalRequest,
  evalRes: DraftEvalResponse,
  redReport: TeamScoutingReport | null
): string {
  const c = (name: string) => champNameInLang(name, lang);
  if (lang === "ko") {
    const result = localizeDraftEval(evalRes, lang);
    const scout = redReport && localizeScoutingReport(redReport, lang);
    const list = (names: string[]) => names.map(c).join(", ") || "없음";
    return [
      `# FearlessDesk C9 — 피어리스 밴픽 브리핑 · ${req.gameNumber}세트`,
      `블루 ${blueName} ${result.blueWinProb}% vs 레드 ${redName} ${result.redWinProb}%`,
      `- 블루 밴 ${list(req.blueBans)} / 픽 ${list(req.bluePicks)}`,
      `- 레드 밴 ${list(req.redBans)} / 픽 ${list(req.redPicks)}`,
      `- 이전 세트 사용 챔피언 ${list(req.fearlessLocked)}`,
      "## 추천 " + (req.activeTurnType === "ban" ? "밴" : "픽"),
      ...result.recommendations.map(r => `- ${c(r.champion)} (${roleLabel(r.role, lang)}) — ${r.reason}`),
      "## 남은 챔피언 풀",
      ...[...result.bluePoolDepth, ...result.redPoolDepth].map(d =>
        `- ${d.playerName} (${d.remainingProven}/${d.totalProven}) — ${list(d.topRemaining)}`),
      "## 상대 팀 분석",
      ...(scout?.insights || []).map(i => `- ${i.title} — ${i.action}`),
    ].join("\n");
  }
  if (lang === "zh") {
    const locEval = localizeDraftEval(evalRes, "zh");
    const locRed = redReport ? localizeScoutingReport(redReport, "zh") : null;
    const turnStr = `${req.activeTurnSide === "blue" ? "蓝色方" : "红色方"} ${req.activeTurnType === "ban" ? "禁用" : "选用"}`;
    return [
      `# FearlessDesk C9 — 教练组全局 BP 战术简报`,
      ``,
      `**对阵双方：** ${blueName}（蓝） vs ${redName}（红） · **第 ${req.gameNumber} 局（全局 BP）**`,
      `**实时胜率预测：** ${blueName} **${locEval.blueWinProb}%** — **${locEval.redWinProb}%** ${redName}`,
      ``,
      `---`,
      ``,
      `## 1. 当前禁选进度`,
      `- **${blueName} 禁用：** ${req.blueBans.map(c).join("、") || "暂无"}`,
      `- **${redName} 禁用：** ${req.redBans.map(c).join("、") || "暂无"}`,
      `- **${blueName} 选用：** ${req.bluePicks.map(c).join("、") || "暂无"}`,
      `- **${redName} 选用：** ${req.redPicks.map(c).join("、") || "暂无"}`,
      `- **全局 BP 已锁定（${req.fearlessLocked.length} 个英雄）：** ${req.fearlessLocked.map(c).join("、") || "无（第 1 局）"}`,
      ``,
      `## 2. 当前回合核心推荐（${turnStr}）`,
      ...locEval.recommendations.map(
        (r, i) => `${i + 1}. **${c(r.champion)}**（${roleLabel(r.role, "zh")}，预计 +${r.winRateDelta}% 胜率）— ${r.reason}`
      ),
      ``,
      `## 3. 全局 BP 英雄池剩余深度`,
      `### ${blueName} 剩余熟练英雄`,
      ...locEval.bluePoolDepth.map(
        (d) => `- **${roleLabel(d.role, "zh")}（${d.playerName}）：** 剩余 ${d.remainingProven}/${d.totalProven} [${d.status}] — ${d.topRemaining.map(c).join("、") || "已枯竭"}`
      ),
      ``,
      `### ${redName} 剩余熟练英雄`,
      ...locEval.redPoolDepth.map(
        (d) => `- **${roleLabel(d.role, "zh")}（${d.playerName}）：** 剩余 ${d.remainingProven}/${d.totalProven} [${d.status}] — ${d.topRemaining.map(c).join("、") || "已枯竭"}`
      ),
      ``,
      `## 4. 对手宏观特征与反制方案（${redName}）`,
      `- **队伍风格：** ${locRed?.macro.playstyleTag || "暂无"} — ${locRed?.macro.playstyleSummary || ""}`,
      ...(locRed?.insights || []).map((ins) => `- **[${ins.priority}] ${ins.title}**（${ins.metric}）— ${ins.action}`),
      ``,
      `---`,
      `*由 FearlessDesk C9 基于官方 GRID 职业赛事遥测数据自动生成。*`,
    ].join("\n");
  }
  return "";
}
