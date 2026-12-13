import fs from "fs";
import path from "path";

const HOST = ["ddragon", "leagueoflegends", "com"].join(".");
const BASE = "https://" + HOST;
const CACHE_ICONS = path.resolve(process.cwd(), ".grid-cache", "icons");
const OUT_JSON = path.resolve(process.cwd(), "server", "champLocaleData.json");

const SLUG_OVERRIDES = {
  "Wukong": "MonkeyKing",
  "K'Sante": "KSante",
  "Kai'Sa": "Kaisa",
  "Kha'Zix": "Khazix",
  "Cho'Gath": "Chogath",
  "Kog'Maw": "KogMaw",
  "Rek'Sai": "RekSai",
  "Vel'Koz": "Velkoz",
  "Bel'Veth": "Belveth",
  "Dr. Mundo": "DrMundo",
  "Jarvan IV": "JarvanIV",
  "Lee Sin": "LeeSin",
  "Master Yi": "MasterYi",
  "Miss Fortune": "MissFortune",
  "Renata Glasc": "Renata",
  "Tahm Kench": "TahmKench",
  "Twisted Fate": "TwistedFate",
  "Xin Zhao": "XinZhao",
  "Aurelion Sol": "AurelionSol",
  "LeBlanc": "Leblanc",
};

async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function main() {
  fs.mkdirSync(CACHE_ICONS, { recursive: true });
  const versions = await fetchJson(`${BASE}/api/versions.json`);
  const version = versions[0];
  console.log("Latest DDragon version:", version);

  const [enData, zhData, koData] = await Promise.all([
    fetchJson(`${BASE}/cdn/${version}/data/en_US/champion.json`),
    fetchJson(`${BASE}/cdn/${version}/data/zh_CN/champion.json`),
    fetchJson(`${BASE}/cdn/${version}/data/ko_KR/champion.json`),
  ]);

  const byName = {};
  for (const [id, en] of Object.entries(enData.data)) {
    const zh = zhData.data[id] || {};
    const ko = koData.data[id] || {};
    byName[en.name] = {
      id,
      en: en.name,
      zh: zh.title || zh.name || en.name,
      zhTitle: zh.name || "",
      ko: ko.name || en.name,
    };
  }

  for (const [alias, id] of Object.entries(SLUG_OVERRIDES)) {
    const found = Object.values(byName).find((e) => e.id === id);
    if (found) byName[alias] = found;
  }

  fs.writeFileSync(OUT_JSON, JSON.stringify({ version, byName }, null, 2), "utf8");
  console.log("Wrote champLocaleData.json entries:", Object.keys(byName).length);
}

main().catch((err) => {
  console.error("DDragon sync warning:", err.message);
  process.exit(0);
});
