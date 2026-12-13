import React, { createContext, useContext, useMemo, useState } from "react";
import { ChampionInfo, Role } from "./types";

export type Lang = "en" | "zh" | "ko";

const DICT: Record<Lang, Record<string, string>> = {
  en: {
    suiteBadge: "LoL Coaching Suite",
    subtitle: "Macro Scouting & Fearless Draft System · Sky's The Limit 2026",
    tabDraft: "Fearless Draft",
    tabScout: "Macro Scout",
    tabReplay: "Series Archive",
    gridLive: "GRID Live",
    loadingMeta: "Loading Official GRID Esports Metadata (LCK / LEC / LCS / LTA)...",
    footer: "FearlessDesk C9 · Built with JetBrains WebStorm & Official GRID Esports Telemetry · Cloud9 x JetBrains Sky's The Limit Hackathon 2026",
    game: "Game",
    hardFearless: "Hard Fearless",
    lockedCount: "locked",
    demoGame3: "Demo Game 3 Fearless",
    swapSides: "Swap Sides",
    undo: "Undo",
    resetGame: "Reset",
    coachBrief: "Coach Brief",
    generating: "Generating...",
    blueSide: "Blue Side",
    redSide: "Red Side",
    turn: "Turn",
    ban: "Ban",
    pick: "Pick",
    draftComplete: "Draft Complete",
    recalculating: "Recalculating...",
    bans: "Bans",
    picks: "Picks",
    selectingBluePick: "Selecting Blue Pick...",
    selectingRedPick: "Selecting Red Pick...",
    bluePick: "Blue Pick",
    redPick: "Red Pick",
    remainingPool: "Remaining Proven Pool (Fearless)",
    oppRemainingPool: "Opponent Remaining Pool (Pinch Targets)",
    coachRecs: "GRID-Backed Coach Recommendations",
    autoLock: "Auto-Lock #1",
    fearlessLockoutTitle: "Fearless Series Lockout",
    unavailableInGame: "champions unavailable in",
    clearLocks: "Clear All Series Locks",
    searchPlaceholder: "Search champion, Chinese/Korean name, tag...",
    allRoles: "All",
    lockedTag: "Locked",
    compRadar: "Team Composition Profile Radar",
    winProbTitle: "Live Win-Probability Trajectory (Blue %)",
    winProbSub: "Updates after every Ban & Pick",
    briefModalTitle: "Coach Matchup & Fearless Draft Brief",
    downloadMd: "Download .md",
    close: "Close",
    engage: "Engage",
    frontline: "Frontline",
    early: "Early",
    scaling: "Scaling",
    poke: "Poke",
    pickStat: "Pick",
    quickScout: "Quick Scout:",
    allPatches: "All Patches",
    patch: "Patch",
    loadingScout: "Streaming official GRID telemetry & building scouting dossier...",
    overallRecord: "Overall Record",
    validGames: "valid games",
    sideSplit: "Side Split",
    blue: "Blue",
    red: "Red",
    macroIdentity: "Macro Identity",
    telemetryGames: "telemetry games",
    earlyObjectives: "Early Objectives",
    grub: "Grub",
    drake: "Drake",
    firstBlood: "First Blood",
    herald: "Herald",
    tempoVision: "Tempo & Vision",
    baron: "Baron",
    antiStratTitle: "Data-Backed \"How to Win\" Anti-Strat Blueprint vs",
    antiStratSub: "Auto-synthesized from GRID games & full event feeds",
    coachAction: "Coach Action:",
    fearlessCurve: "Fearless Series Depth Curve (Game 1 → Game 4-5)",
    wrAndUnique: "Winrate % & Unique Champions",
    winRatePct: "Win Rate %",
    uniqueChamps: "Unique Champions",
    macroContext: "Supporting Macro Context — Lane Pressure & Objectives",
    topPlates: "Top Plates",
    midPlates: "Mid Plates",
    botPlates: "Bot Plates",
    plateShare: "Plate Share",
    avgGrubs: "Avg Void Grubs",
    avgDragons: "Avg Dragons",
    firstTower: "First Tower",
    perGame: "/ game",
    respectBansAgainst: "Top Respect Bans AGAINST",
    frequentBansBy: "Most Frequent Bans BY",
    openingPicks: "Opening Pick Priorities (B1 / R1)",
    openers: "openers",
    rosterPools: "Active Roster Champion Pools & Fearless Resilience",
    fearlessShifts: "Shows Game 1 vs Game 3+ Fearless shifts",
    depth: "Depth",
    champs: "champs",
    h2hBadge: "Official GRID Head-to-Head Archive",
    h2hSub: "Load any real pro series directly into the Fearless Draft Simulator to branch Game 2, Game 3, or Game 4 with authentic lockouts.",
    series: "series",
    games: "games",
    loadingArchive: "Loading GRID series history...",
    directMatchups: "Direct Matchups",
    branchInSim: "Branch Game {n} in Fearless Simulator",
    recentSeriesOf: "Recent Official Series —",
    loadIntoDraft: "Load into Draft",
    impact: "IMPACT",
    catDraftTarget: "Draft Target",
    catFearlessPinch: "Fearless Pinch",
    catMacroCounter: "Macro Counter",
    catSidePriority: "Side Priority",
  },
  zh: {
    suiteBadge: "LoL 职业教练工作台",
    subtitle: "宏观侦察与全局 BP 管理系统 · Sky's The Limit 2026",
    tabDraft: "全局 BP 沙盘",
    tabScout: "宏观侦察",
    tabReplay: "历史系列赛",
    gridLive: "GRID 实时数据",
    loadingMeta: "正在加载官方 GRID 职业赛事数据（LCK / LEC / LCS / LTA）...",
    footer: "FearlessDesk C9 · 基于 JetBrains WebStorm 与官方 GRID 赛事遥测数据构建 · Cloud9 x JetBrains 2026 黑客松",
    game: "第",
    hardFearless: "全局 BP 锁定",
    lockedCount: "已禁用",
    demoGame3: "一键体验第3局全局BP",
    swapSides: "蓝红换边",
    undo: "撤销",
    resetGame: "重置本局",
    coachBrief: "导出教练简报",
    generating: "生成中...",
    blueSide: "蓝色方",
    redSide: "红色方",
    turn: "第",
    ban: "禁用",
    pick: "选用",
    draftComplete: "本局 BP 已完成",
    recalculating: "实时计算胜率中...",
    bans: "禁用位 (Bans)",
    picks: "选用阵容 (Picks)",
    selectingBluePick: "蓝色方正在选人...",
    selectingRedPick: "红色方正在选人...",
    bluePick: "蓝方选位",
    redPick: "红方选位",
    remainingPool: "我方剩余熟练池（全局 BP）",
    oppRemainingPool: "对手剩余熟练池（针对压缩目标）",
    coachRecs: "GRID 数据驱动 AI 教练推荐",
    autoLock: "一键锁定首选",
    fearlessLockoutTitle: "全局 BP 跨局锁定池",
    unavailableInGame: "个英雄本局不可再选",
    clearLocks: "清空全部系列赛锁定",
    searchPlaceholder: "搜索英雄中文名 / 称号 / 英文 / 标签...",
    allRoles: "全部",
    lockedTag: "锁定",
    compRadar: "双方阵容六维能力雷达图",
    winProbTitle: "实时胜率走势曲线（蓝色方 %）",
    winProbSub: "每次禁选后实时刷新",
    briefModalTitle: "教练组对位与全局 BP 战术简报",
    downloadMd: "下载 .md 简报",
    close: "关闭",
    engage: "开团先手",
    frontline: "前排坦度",
    early: "前期节奏",
    scaling: "后期发力",
    poke: "远程消耗",
    pickStat: "抓单控制",
    quickScout: "快捷侦察：",
    allPatches: "全部版本",
    patch: "版本",
    loadingScout: "正在流式解析官方 GRID 赛事数据并生成侦察档案...",
    overallRecord: "总体战绩",
    validGames: "场有效局",
    sideSplit: "蓝红方胜率",
    blue: "蓝方",
    red: "红方",
    macroIdentity: "宏观打法画像",
    telemetryGames: "场遥测详单",
    earlyObjectives: "前期资源优先率",
    grub: "巢虫",
    drake: "小龙",
    firstBlood: "一血率",
    herald: "先锋",
    tempoVision: "经济差与视野",
    baron: "大龙控率",
    antiStratTitle: "数据驱动「制胜反制蓝图」— 针对",
    antiStratSub: "基于官方 GRID 比赛与完整事件流自动提炼",
    coachAction: "教练组执行建议：",
    fearlessCurve: "全局 BP 局数深度曲线（第1局 → 第4-5局）",
    wrAndUnique: "胜率 % 与独立英雄数",
    winRatePct: "胜率 %",
    uniqueChamps: "出场英雄数",
    macroContext: "宏观背景支撑 — 三路镀层分布与资源控制",
    topPlates: "上路镀层",
    midPlates: "中路镀层",
    botPlates: "下路镀层",
    plateShare: "镀层占比",
    avgGrubs: "场均虚空巢虫",
    avgDragons: "场均元素亚龙",
    firstTower: "一塔率",
    perGame: "/ 局",
    respectBansAgainst: "对手重点针对禁用（Ban 掉）",
    frequentBansBy: "本队最高频主动禁用",
    openingPicks: "一轮首选开局优先级（B1 / R1）",
    openers: "次首抢",
    rosterPools: "现役五人英雄池与全局 BP 抗压深度",
    fearlessShifts: "展示第 1 局与第 3 局+ 全局 BP 选人变化",
    depth: "池深",
    champs: "英雄",
    h2hBadge: "官方 GRID 历史交手档案",
    h2hSub: "可将任意真实职业系列赛一键导入全局 BP 沙盘，带着真实前几局锁定池分支推演第 2/3/4 局。",
    series: "轮系列赛",
    games: "小局",
    loadingArchive: "正在加载 GRID 历史系列赛...",
    directMatchups: "直接交手记录",
    branchInSim: "导入沙盘并从第 {n} 局分支推演",
    recentSeriesOf: "近期官方系列赛 —",
    loadIntoDraft: "导入沙盘",
    impact: "优先级",
    catDraftTarget: "BP 针对目标",
    catFearlessPinch: "全局池压缩",
    catMacroCounter: "宏观反制",
    catSidePriority: "选边博弈",
  },
  ko: {
    suiteBadge: "LoL 코칭 스위트",
    subtitle: "매크로 스카우팅 & 피어리스 드래프트 시스템 · Sky's The Limit 2026",
    tabDraft: "피어리스 드래프트",
    tabScout: "매크로 스카우팅",
    tabReplay: "시리즈 아카이브",
    gridLive: "GRID 실시간",
    loadingMeta: "공식 GRID 이스포츠 메타데이터 로딩 중 (LCK / LEC / LCS / LTA)...",
    footer: "FearlessDesk C9 · JetBrains WebStorm 및 공식 GRID 텔레메트리 기반 · Cloud9 x JetBrains 2026",
    game: "세트",
    hardFearless: "하드 피어리스",
    lockedCount: "잠김",
    demoGame3: "3세트 피어리스 데모",
    swapSides: "진영 교체",
    undo: "되돌리기",
    resetGame: "초기화",
    coachBrief: "코치 브리핑",
    generating: "생성 중...",
    blueSide: "블루 진영",
    redSide: "레드 진영",
    turn: "턴",
    ban: "밴",
    pick: "픽",
    draftComplete: "드래프트 완료",
    recalculating: "승률 재계산 중...",
    bans: "밴 (Bans)",
    picks: "픽 (Picks)",
    selectingBluePick: "블루 픽 선택 중...",
    selectingRedPick: "레드 픽 선택 중...",
    bluePick: "블루 픽",
    redPick: "레드 픽",
    remainingPool: "잔여 숙련 챔피언 풀 (피어리스)",
    oppRemainingPool: "상대 잔여 풀 (집중 견제 대상)",
    coachRecs: "GRID 데이터 기반 AI 코치 추천",
    autoLock: "1순위 자동 선택",
    fearlessLockoutTitle: "피어리스 시리즈 사용 불가 풀",
    unavailableInGame: "챔피언 사용 불가",
    clearLocks: "전체 잠금 해제",
    searchPlaceholder: "챔피언 한국어/영어 이름, 태그 검색...",
    allRoles: "전체",
    lockedTag: "잠김",
    compRadar: "양 팀 조합 밸런스 레이더",
    winProbTitle: "실시간 승리 확률 추이 (블루 %)",
    winProbSub: "매 밴픽마다 즉시 업데이트",
    briefModalTitle: "코치 매치업 & 피어리스 드래프트 브리핑",
    downloadMd: ".md 다운로드",
    close: "닫기",
    engage: "이니시",
    frontline: "앞라인",
    early: "초반",
    scaling: "후반",
    poke: "포킹",
    pickStat: "변수/픽",
    quickScout: "빠른 스카우팅:",
    allPatches: "전체 패치",
    patch: "패치",
    loadingScout: "공식 GRID 텔레메트리 스트리밍 및 리포트 생성 중...",
    overallRecord: "통산 전적",
    validGames: "유효 경기",
    sideSplit: "진영별 승률",
    blue: "블루",
    red: "레드",
    macroIdentity: "매크로 성향",
    telemetryGames: "텔레메트리 경기",
    earlyObjectives: "초반 오브젝트",
    grub: "유충",
    drake: "드래곤",
    firstBlood: "퍼블",
    herald: "전령",
    tempoVision: "골드 격차 & 시야",
    baron: "바론",
    antiStratTitle: "데이터 기반 필승 전략 블루프린트 vs",
    antiStratSub: "공식 GRID 경기 및 이벤트 피드 자동 분석",
    coachAction: "코치 권장 액션:",
    fearlessCurve: "피어리스 세트별 승률 곡선 (1세트 → 4-5세트)",
    wrAndUnique: "승률 % 및 고유 챔피언 수",
    winRatePct: "승률 %",
    uniqueChamps: "사용 챔피언 수",
    macroContext: "매크로 배경 — 라인별 포탑 방패 및 오브젝트",
    topPlates: "탑 방패",
    midPlates: "미드 방패",
    botPlates: "바텀 방패",
    plateShare: "방패 비중",
    avgGrubs: "평균 공허 유충",
    avgDragons: "평균 드래곤",
    firstTower: "첫 포탑",
    perGame: "/ 경기",
    respectBansAgainst: "상대 집중 견제 밴",
    frequentBansBy: "팀 최다 밴",
    openingPicks: "1픽 우선순위 (B1 / R1)",
    openers: "회 선픽",
    rosterPools: "주전 로스터 챔피언 풀 & 피어리스 내성",
    fearlessShifts: "1세트 vs 3세트+ 피어리스 변화",
    depth: "풀 점수",
    champs: "챔프",
    h2hBadge: "공식 GRID 상대 전적 아카이브",
    h2hSub: "실제 프로 시리즈를 피어리스 시뮬레이터로 불러와 2/3/4세트를 분기 시뮬레이션하세요.",
    series: "시리즈",
    games: "세트",
    loadingArchive: "GRID 시리즈 기록 로딩 중...",
    directMatchups: "직접 맞대결",
    branchInSim: "{n}세트 피어리스 시뮬레이션 시작",
    recentSeriesOf: "최근 공식 시리즈 —",
    loadIntoDraft: "시뮬레이터 불러오기",
    impact: "중요도",
    catDraftTarget: "밴픽 타겟",
    catFearlessPinch: "피어리스 압박",
    catMacroCounter: "매크로 카운터",
    catSidePriority: "진영 전략",
  },
};

const ROLE_MAP: Record<Lang, Record<Role, string>> = {
  en: { Top: "Top", Jungle: "Jungle", Mid: "Mid", Bot: "Bot", Support: "Support" },
  zh: { Top: "上单", Jungle: "打野", Mid: "中单", Bot: "下路", Support: "辅助" },
  ko: { Top: "탑", Jungle: "정글", Mid: "미드", Bot: "원딜", Support: "서포터" },
};

const DAMAGE_MAP: Record<Lang, Record<string, string>> = {
  en: { AD: "AD", AP: "AP", Hybrid: "Hybrid", Tank: "Tank" },
  zh: { AD: "物理", AP: "法术", Hybrid: "混伤", Tank: "坦克" },
  ko: { AD: "AD", AP: "AP", Hybrid: "하이브리드", Tank: "탱커" },
};

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  roleLabel: (role: Role) => string;
  damageLabel: (dmg: string) => string;
  champName: (enName: string) => string;
  champSlug: (enName: string) => string;
  bucketLabel: (bucket: string) => string;
  matchesChampQuery: (c: ChampionInfo, q: string) => boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LanguageProvider: React.FC<{
  champions: ChampionInfo[];
  children: React.ReactNode;
}> = ({ champions, children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem("fearlessdesk_lang");
      if (saved === "zh" || saved === "ko" || saved === "en") return saved;
      const nav = (navigator.language || "").toLowerCase();
      if (nav.startsWith("zh")) return "zh";
      if (nav.startsWith("ko")) return "ko";
    } catch {
      // ignore
    }
    return "en";
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("fearlessdesk_lang", l);
    } catch {
      // ignore
    }
  };

  const champMap = useMemo(() => {
    const m = new Map<string, ChampionInfo>();
    for (const c of champions) m.set(c.name, c);
    return m;
  }, [champions]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: (key: string) => DICT[lang][key] || DICT.en[key] || key,
      roleLabel: (role: Role) => ROLE_MAP[lang][role] || role,
      damageLabel: (dmg: string) => DAMAGE_MAP[lang][dmg] || dmg,
      champName: (enName: string) => {
        if (lang === "en") return enName;
        const info = champMap.get(enName);
        if (!info) return enName;
        if (lang === "zh") return info.nameZh || enName;
        if (lang === "ko") return info.nameKo || enName;
        return enName;
      },
      champSlug: (enName: string) => champMap.get(enName)?.slug || enName,
      bucketLabel: (bucket: string) => {
        if (lang === "zh") {
          if (bucket === "Game 1") return "第1局";
          if (bucket === "Game 2") return "第2局";
          if (bucket === "Game 3") return "第3局";
          if (bucket === "Game 4-5") return "第4-5局";
        }
        if (lang === "ko") {
          if (bucket === "Game 1") return "1세트";
          if (bucket === "Game 2") return "2세트";
          if (bucket === "Game 3") return "3세트";
          if (bucket === "Game 4-5") return "4-5세트";
        }
        return bucket;
      },
      matchesChampQuery: (c: ChampionInfo, q: string) => {
        const s = q.trim().toLowerCase();
        if (!s) return true;
        return (
          c.name.toLowerCase().includes(s) ||
          (c.nameZh || "").toLowerCase().includes(s) ||
          (c.nameZhTitle || "").toLowerCase().includes(s) ||
          (c.nameKo || "").toLowerCase().includes(s) ||
          c.tags.some((tag) => tag.toLowerCase().includes(s))
        );
      },
    }),
    [lang, champMap]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}
