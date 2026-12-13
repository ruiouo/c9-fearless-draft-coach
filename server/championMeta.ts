export type Role = "Top" | "Jungle" | "Mid" | "Bot" | "Support";
export type DamageType = "AD" | "AP" | "Hybrid" | "Tank";

export interface ChampionMeta {
  name: string;
  roles: Role[];
  damage: DamageType;
  engage: number;    // 0-10
  frontline: number; // 0-10
  early: number;     // 0-10
  scaling: number;   // 0-10
  poke: number;      // 0-10
  pick: number;      // 0-10
  tags: string[];
}

const RAW_META: Record<string, Omit<ChampionMeta, "name">> = {
  // TOP
  "K'Sante": { roles: ["Top"], damage: "Tank", engage: 7, frontline: 10, early: 6, scaling: 8, poke: 2, pick: 7, tags: ["Frontline", "Warden", "Skirmish"] },
  "Rumble": { roles: ["Top", "Mid"], damage: "AP", engage: 7, frontline: 4, early: 9, scaling: 7, poke: 7, pick: 5, tags: ["Teamfight", "AP Top", "Lane Bully"] },
  "Ambessa": { roles: ["Top", "Jungle"], damage: "AD", engage: 8, frontline: 7, early: 7, scaling: 8, poke: 3, pick: 8, tags: ["Dive", "Skirmish", "Side-Lane"] },
  "Gnar": { roles: ["Top"], damage: "AD", engage: 9, frontline: 8, early: 7, scaling: 7, poke: 5, pick: 6, tags: ["Engage", "Side-Lane", "Teamfight"] },
  "Renekton": { roles: ["Top"], damage: "AD", engage: 7, frontline: 8, early: 9, scaling: 4, poke: 2, pick: 8, tags: ["Early Tempo", "Dive", "Lane Bully"] },
  "Jax": { roles: ["Top"], damage: "Hybrid", engage: 7, frontline: 7, early: 6, scaling: 9, poke: 2, pick: 7, tags: ["Splitpush", "Dive", "Scaling"] },
  "Gwen": { roles: ["Top", "Jungle"], damage: "AP", engage: 4, frontline: 5, early: 5, scaling: 10, poke: 3, pick: 4, tags: ["Tank Shred", "AP Top", "Scaling"] },
  "Jayce": { roles: ["Top", "Mid"], damage: "AD", engage: 3, frontline: 2, early: 9, scaling: 6, poke: 10, pick: 5, tags: ["Poke", "Flex", "Lane Bully"] },
  "Sion": { roles: ["Top"], damage: "Tank", engage: 8, frontline: 10, early: 6, scaling: 8, poke: 3, pick: 5, tags: ["Frontline", "Engage", "Weakside"] },
  "Ornn": { roles: ["Top"], damage: "Tank", engage: 9, frontline: 10, early: 5, scaling: 9, poke: 2, pick: 6, tags: ["Engage", "Scaling", "Weakside"] },
  "Aatrox": { roles: ["Top"], damage: "AD", engage: 6, frontline: 7, early: 8, scaling: 7, poke: 4, pick: 5, tags: ["Skirmish", "Teamfight", "Drain"] },
  "Yorick": { roles: ["Top"], damage: "AD", engage: 3, frontline: 6, early: 6, scaling: 8, poke: 5, pick: 4, tags: ["Splitpush", "Side-Lane"] },
  "Camille": { roles: ["Top"], damage: "AD", engage: 8, frontline: 5, early: 6, scaling: 9, poke: 3, pick: 10, tags: ["Pick", "Dive", "Side-Lane"] },
  "Gragas": { roles: ["Top", "Jungle", "Support"], damage: "AP", engage: 7, frontline: 8, early: 6, scaling: 7, poke: 5, pick: 7, tags: ["Disengage", "Flex", "Weakside"] },
  "Shen": { roles: ["Top", "Support"], damage: "Tank", engage: 6, frontline: 9, early: 7, scaling: 6, poke: 2, pick: 7, tags: ["Global", "Peel", "Weakside"] },
  "Cho'Gath": { roles: ["Top", "Mid"], damage: "AP", engage: 5, frontline: 9, early: 5, scaling: 8, poke: 5, pick: 6, tags: ["Frontline", "Objective Control"] },
  "Dr. Mundo": { roles: ["Top", "Jungle"], damage: "Tank", engage: 3, frontline: 10, early: 4, scaling: 9, poke: 5, pick: 3, tags: ["Frontline", "Scaling"] },
  "Olaf": { roles: ["Top", "Jungle"], damage: "AD", engage: 6, frontline: 7, early: 9, scaling: 5, poke: 4, pick: 5, tags: ["Anti-CC", "Early Tempo"] },
  "Kennen": { roles: ["Top"], damage: "AP", engage: 9, frontline: 3, early: 7, scaling: 8, poke: 6, pick: 6, tags: ["Teamfight", "AP Top", "Flank"] },
  "Malphite": { roles: ["Top"], damage: "Tank", engage: 10, frontline: 9, early: 5, scaling: 7, poke: 4, pick: 7, tags: ["Engage", "Anti-AD"] },
  "Kled": { roles: ["Top"], damage: "AD", engage: 9, frontline: 6, early: 9, scaling: 4, poke: 2, pick: 8, tags: ["Engage", "Early Tempo"] },
  "Gangplank": { roles: ["Top"], damage: "AD", engage: 3, frontline: 3, early: 6, scaling: 9, poke: 8, pick: 3, tags: ["Scaling", "Global"] },
  "Mordekaiser": { roles: ["Top"], damage: "AP", engage: 5, frontline: 8, early: 7, scaling: 7, poke: 3, pick: 7, tags: ["AP Top", "Isolate"] },
  "Vladimir": { roles: ["Top", "Mid"], damage: "AP", engage: 4, frontline: 5, early: 4, scaling: 10, poke: 4, pick: 4, tags: ["Scaling", "Teamfight"] },
  "Sett": { roles: ["Top", "Support"], damage: "AD", engage: 7, frontline: 8, early: 8, scaling: 6, poke: 2, pick: 6, tags: ["Frontline", "Teamfight"] },
  "Fiora": { roles: ["Top"], damage: "AD", engage: 3, frontline: 4, early: 7, scaling: 9, poke: 2, pick: 5, tags: ["Splitpush", "Duelist"] },
  "Irelia": { roles: ["Top", "Mid"], damage: "AD", engage: 7, frontline: 5, early: 8, scaling: 7, poke: 2, pick: 7, tags: ["Dive", "Skirmish"] },
  "Urgot": { roles: ["Top"], damage: "AD", engage: 5, frontline: 8, early: 6, scaling: 7, poke: 4, pick: 6, tags: ["Frontline", "Skirmish"] },
  "Garen": { roles: ["Top"], damage: "AD", engage: 4, frontline: 8, early: 6, scaling: 7, poke: 2, pick: 5, tags: ["Side-Lane", "Frontline"] },
  "Zaahen": { roles: ["Top", "Jungle"], damage: "AD", engage: 7, frontline: 7, early: 7, scaling: 8, poke: 3, pick: 7, tags: ["Skirmish", "Dive"] },

  // JUNGLE
  "Xin Zhao": { roles: ["Jungle"], damage: "AD", engage: 8, frontline: 7, early: 9, scaling: 5, poke: 2, pick: 7, tags: ["Early Tempo", "Skirmish", "Dive"] },
  "Vi": { roles: ["Jungle"], damage: "AD", engage: 10, frontline: 7, early: 7, scaling: 6, poke: 2, pick: 10, tags: ["Point-Click Engage", "Pick", "Dive"] },
  "Wukong": { roles: ["Jungle", "Top"], damage: "AD", engage: 9, frontline: 7, early: 7, scaling: 7, poke: 2, pick: 7, tags: ["Teamfight", "Engage", "Dive"] },
  "Pantheon": { roles: ["Jungle", "Support", "Top"], damage: "AD", engage: 8, frontline: 5, early: 9, scaling: 5, poke: 4, pick: 10, tags: ["Global", "Pick", "Early Tempo"] },
  "Sejuani": { roles: ["Jungle"], damage: "Tank", engage: 9, frontline: 10, early: 6, scaling: 7, poke: 2, pick: 8, tags: ["Frontline", "Engage", "Melee Synergy"] },
  "Skarner": { roles: ["Jungle", "Top"], damage: "Tank", engage: 9, frontline: 10, early: 7, scaling: 7, poke: 3, pick: 9, tags: ["Frontline", "Pick", "Engage"] },
  "Jarvan IV": { roles: ["Jungle"], damage: "AD", engage: 10, frontline: 7, early: 8, scaling: 6, poke: 3, pick: 8, tags: ["Engage", "Combo", "Early Tempo"] },
  "Maokai": { roles: ["Jungle", "Support"], damage: "Tank", engage: 9, frontline: 9, early: 6, scaling: 7, poke: 5, pick: 8, tags: ["Vision Control", "Engage", "Frontline"] },
  "Naafiri": { roles: ["Jungle", "Mid"], damage: "AD", engage: 7, frontline: 4, early: 8, scaling: 7, poke: 5, pick: 9, tags: ["Skirmish", "Dive", "Pick"] },
  "Trundle": { roles: ["Jungle", "Top"], damage: "AD", engage: 5, frontline: 8, early: 8, scaling: 6, poke: 2, pick: 7, tags: ["Anti-Tank", "Objective Control", "Skirmish"] },
  "Nocturne": { roles: ["Jungle"], damage: "AD", engage: 9, frontline: 5, early: 7, scaling: 6, poke: 3, pick: 10, tags: ["Global", "Dive", "Pick"] },
  "Nidalee": { roles: ["Jungle"], damage: "AP", engage: 3, frontline: 2, early: 10, scaling: 5, poke: 9, pick: 6, tags: ["Early Tempo", "AP Jungle", "Poke"] },
  "Lee Sin": { roles: ["Jungle"], damage: "AD", engage: 8, frontline: 5, early: 9, scaling: 4, poke: 3, pick: 9, tags: ["Early Tempo", "Playmaker", "Skirmish"] },
  "Lillia": { roles: ["Jungle"], damage: "AP", engage: 7, frontline: 4, early: 6, scaling: 8, poke: 6, pick: 5, tags: ["AP Jungle", "Teamfight", "Scaling"] },
  "Zyra": { roles: ["Jungle", "Support"], damage: "AP", engage: 5, frontline: 2, early: 8, scaling: 7, poke: 8, pick: 6, tags: ["AP Jungle", "Fast Clear", "Zone Control"] },
  "Viego": { roles: ["Jungle"], damage: "AD", engage: 6, frontline: 5, early: 7, scaling: 8, poke: 2, pick: 8, tags: ["Reset Carry", "Skirmish"] },
  "Elise": { roles: ["Jungle", "Support"], damage: "AP", engage: 6, frontline: 3, early: 10, scaling: 3, poke: 4, pick: 9, tags: ["Dive", "Early Tempo", "AP Jungle"] },
  "Ivern": { roles: ["Jungle"], damage: "AP", engage: 4, frontline: 4, early: 7, scaling: 8, poke: 4, pick: 6, tags: ["Enchanter", "Peel", "Carry Enable"] },
  "Rek'Sai": { roles: ["Jungle", "Top"], damage: "AD", engage: 7, frontline: 7, early: 9, scaling: 4, poke: 2, pick: 8, tags: ["Early Tempo", "Dive"] },
  "Qiyana": { roles: ["Jungle", "Mid"], damage: "AD", engage: 8, frontline: 2, early: 8, scaling: 6, poke: 4, pick: 9, tags: ["Objective Fight", "Assassin"] },
  "Volibear": { roles: ["Jungle", "Top"], damage: "Hybrid", engage: 7, frontline: 8, early: 9, scaling: 5, poke: 3, pick: 7, tags: ["Tower Dive", "Early Tempo"] },
  "Zed": { roles: ["Jungle", "Mid"], damage: "AD", engage: 4, frontline: 2, early: 7, scaling: 7, poke: 7, pick: 9, tags: ["Assassin", "Fast Clear"] },
  "Amumu": { roles: ["Jungle", "Support"], damage: "Tank", engage: 10, frontline: 8, early: 6, scaling: 7, poke: 2, pick: 8, tags: ["Engage", "AP Amp"] },
  "Brand": { roles: ["Jungle", "Support"], damage: "AP", engage: 3, frontline: 2, early: 7, scaling: 8, poke: 7, pick: 4, tags: ["AP Jungle", "Teamfight"] },
  "Kindred": { roles: ["Jungle"], damage: "AD", engage: 3, frontline: 2, early: 8, scaling: 8, poke: 5, pick: 5, tags: ["Marksman Jungle", "Anti-Dive"] },
  "Kha'Zix": { roles: ["Jungle"], damage: "AD", engage: 4, frontline: 2, early: 7, scaling: 7, poke: 5, pick: 9, tags: ["Assassin", "Pick"] },
  "Diana": { roles: ["Jungle", "Mid"], damage: "AP", engage: 8, frontline: 5, early: 7, scaling: 7, poke: 4, pick: 6, tags: ["Dive", "Combo"] },
  "Shyvana": { roles: ["Jungle"], damage: "AP", engage: 5, frontline: 5, early: 5, scaling: 8, poke: 7, pick: 3, tags: ["Objective Control", "Poke"] },

  // MID
  "Azir": { roles: ["Mid"], damage: "AP", engage: 8, frontline: 2, early: 5, scaling: 10, poke: 7, pick: 7, tags: ["Scaling", "Control Mage", "Playmaker"] },
  "Taliyah": { roles: ["Mid", "Jungle"], damage: "AP", engage: 6, frontline: 2, early: 8, scaling: 7, poke: 7, pick: 9, tags: ["Roam", "Anti-Dash", "Flex"] },
  "Ryze": { roles: ["Mid", "Top"], damage: "AP", engage: 6, frontline: 5, early: 6, scaling: 9, poke: 4, pick: 8, tags: ["Global", "Side-Lane", "Scaling"] },
  "Aurora": { roles: ["Mid", "Top"], damage: "AP", engage: 7, frontline: 3, early: 8, scaling: 8, poke: 6, pick: 7, tags: ["Teamfight", "Flex", "Skirmish"] },
  "Ahri": { roles: ["Mid"], damage: "AP", engage: 6, frontline: 2, early: 7, scaling: 7, poke: 6, pick: 10, tags: ["Pick", "Safe Blind", "Skirmish"] },
  "Viktor": { roles: ["Mid"], damage: "AP", engage: 3, frontline: 2, early: 6, scaling: 10, poke: 8, pick: 4, tags: ["Control Mage", "Scaling", "Zone"] },
  "Orianna": { roles: ["Mid"], damage: "AP", engage: 7, frontline: 2, early: 6, scaling: 9, poke: 7, pick: 6, tags: ["Control Mage", "Combo", "Safe Blind"] },
  "Yone": { roles: ["Mid", "Top"], damage: "Hybrid", engage: 8, frontline: 4, early: 5, scaling: 9, poke: 3, pick: 7, tags: ["Dive", "Scaling", "Flex"] },
  "Galio": { roles: ["Mid", "Support"], damage: "AP", engage: 9, frontline: 9, early: 7, scaling: 6, poke: 4, pick: 8, tags: ["Anti-AP", "Global", "Frontline"] },
  "Annie": { roles: ["Mid", "Support"], damage: "AP", engage: 8, frontline: 2, early: 7, scaling: 7, poke: 5, pick: 10, tags: ["Burst", "Point-Click CC", "Pick"] },
  "Sylas": { roles: ["Mid", "Top"], damage: "AP", engage: 7, frontline: 5, early: 7, scaling: 8, poke: 3, pick: 7, tags: ["Skirmish", "Ult Counter", "Dive"] },
  "Akali": { roles: ["Mid", "Top"], damage: "AP", engage: 6, frontline: 3, early: 7, scaling: 8, poke: 4, pick: 9, tags: ["Assassin", "Dive", "Skirmish"] },
  "Cassiopeia": { roles: ["Mid", "Top"], damage: "AP", engage: 5, frontline: 4, early: 7, scaling: 9, poke: 5, pick: 6, tags: ["Anti-Dive", "DPS Mage", "Scaling"] },
  "Anivia": { roles: ["Mid"], damage: "AP", engage: 4, frontline: 3, early: 5, scaling: 9, poke: 6, pick: 7, tags: ["Zone Control", "Anti-Engage"] },
  "Hwei": { roles: ["Mid", "Bot"], damage: "AP", engage: 4, frontline: 2, early: 7, scaling: 8, poke: 9, pick: 6, tags: ["Poke", "Control Mage", "Waveclear"] },
  "Syndra": { roles: ["Mid"], damage: "AP", engage: 5, frontline: 2, early: 7, scaling: 9, poke: 7, pick: 9, tags: ["Burst", "Pick", "Control Mage"] },
  "Twisted Fate": { roles: ["Mid"], damage: "AP", engage: 6, frontline: 2, early: 8, scaling: 6, poke: 5, pick: 10, tags: ["Global", "Pick", "Side-Lane"] },
  "LeBlanc": { roles: ["Mid"], damage: "AP", engage: 4, frontline: 2, early: 9, scaling: 6, poke: 7, pick: 9, tags: ["Pick", "Early Tempo", "Assassin"] },
  "Mel": { roles: ["Mid", "Support"], damage: "AP", engage: 3, frontline: 2, early: 7, scaling: 8, poke: 9, pick: 6, tags: ["Poke", "Reflect", "Control Mage"] },
  "Yasuo": { roles: ["Mid", "Bot"], damage: "AD", engage: 7, frontline: 4, early: 7, scaling: 8, poke: 3, pick: 6, tags: ["Combo", "Windwall", "Skirmish"] },
  "Zoe": { roles: ["Mid"], damage: "AP", engage: 3, frontline: 2, early: 8, scaling: 6, poke: 10, pick: 9, tags: ["Poke", "Pick"] },
  "Aurelion Sol": { roles: ["Mid"], damage: "AP", engage: 5, frontline: 3, early: 3, scaling: 10, poke: 6, pick: 4, tags: ["Hyper-Scaling", "Zone Control"] },
  "Swain": { roles: ["Mid", "Support", "Bot"], damage: "AP", engage: 6, frontline: 7, early: 6, scaling: 8, poke: 5, pick: 6, tags: ["Drain Tank", "Teamfight"] },
  "Lissandra": { roles: ["Mid"], damage: "AP", engage: 9, frontline: 4, early: 6, scaling: 6, poke: 4, pick: 10, tags: ["Anti-Carry", "Pick", "Engage"] },
  "Locke": { roles: ["Mid", "Top"], damage: "AP", engage: 6, frontline: 4, early: 7, scaling: 7, poke: 6, pick: 6, tags: ["Flex", "Skirmish"] },

  // BOT (ADC)
  "Ezreal": { roles: ["Bot"], damage: "Hybrid", engage: 2, frontline: 1, early: 8, scaling: 7, poke: 10, pick: 4, tags: ["Safe Blind", "Poke", "Mid-Game Spike"] },
  "Corki": { roles: ["Bot", "Mid"], damage: "AD", engage: 3, frontline: 2, early: 8, scaling: 7, poke: 8, pick: 4, tags: ["Flex", "Early Tempo", "Burst ADC"] },
  "Varus": { roles: ["Bot"], damage: "Hybrid", engage: 6, frontline: 1, early: 9, scaling: 6, poke: 9, pick: 8, tags: ["Lane Bully", "Poke", "Pick"] },
  "Kai'Sa": { roles: ["Bot"], damage: "Hybrid", engage: 5, frontline: 2, early: 6, scaling: 9, poke: 6, pick: 8, tags: ["Dive Synergy", "Scaling", "Hypercarry"] },
  "Jhin": { roles: ["Bot"], damage: "AD", engage: 4, frontline: 1, early: 8, scaling: 7, poke: 7, pick: 9, tags: ["Pick", "Utility ADC", "Follow-Up"] },
  "Lucian": { roles: ["Bot", "Mid"], damage: "AD", engage: 4, frontline: 1, early: 10, scaling: 5, poke: 6, pick: 6, tags: ["Lane Bully", "Early Tempo", "Enchanter Synergy"] },
  "Miss Fortune": { roles: ["Bot"], damage: "AD", engage: 4, frontline: 1, early: 8, scaling: 7, poke: 7, pick: 4, tags: ["Teamfight", "Combo", "Lane Bully"] },
  "Ashe": { roles: ["Bot", "Support"], damage: "AD", engage: 8, frontline: 1, early: 8, scaling: 6, poke: 7, pick: 9, tags: ["Engage", "Vision", "Utility ADC"] },
  "Xayah": { roles: ["Bot"], damage: "AD", engage: 3, frontline: 2, early: 6, scaling: 9, poke: 4, pick: 5, tags: ["Anti-Dive", "Scaling", "Rakan Synergy"] },
  "Yunara": { roles: ["Bot"], damage: "AD", engage: 4, frontline: 1, early: 7, scaling: 9, poke: 6, pick: 5, tags: ["Scaling", "Teamfight", "Hypercarry"] },
  "Sivir": { roles: ["Bot"], damage: "AD", engage: 6, frontline: 1, early: 6, scaling: 9, poke: 6, pick: 3, tags: ["Waveclear", "Team Speed", "Scaling"] },
  "Kalista": { roles: ["Bot"], damage: "AD", engage: 7, frontline: 1, early: 10, scaling: 4, poke: 4, pick: 6, tags: ["Lane Bully", "Objective Secure", "Early Tempo"] },
  "Caitlyn": { roles: ["Bot"], damage: "AD", engage: 2, frontline: 1, early: 9, scaling: 8, poke: 9, pick: 6, tags: ["Siege", "Lane Bully", "Plate Pressure"] },
  "Zeri": { roles: ["Bot"], damage: "AD", engage: 4, frontline: 2, early: 5, scaling: 10, poke: 5, pick: 4, tags: ["Hypercarry", "Teamfight", "Scaling"] },
  "Senna": { roles: ["Bot", "Support"], damage: "AD", engage: 3, frontline: 1, early: 7, scaling: 9, poke: 8, pick: 6, tags: ["Scaling", "Utility", "Poke"] },
  "Ziggs": { roles: ["Bot", "Mid"], damage: "AP", engage: 2, frontline: 1, early: 8, scaling: 7, poke: 10, pick: 3, tags: ["AP Bot", "Siege", "Plate Pressure"] },
  "Aphelios": { roles: ["Bot"], damage: "AD", engage: 3, frontline: 1, early: 5, scaling: 10, poke: 6, pick: 4, tags: ["Hypercarry", "Teamfight", "Scaling"] },
  "Jinx": { roles: ["Bot"], damage: "AD", engage: 2, frontline: 1, early: 5, scaling: 10, poke: 6, pick: 4, tags: ["Hypercarry", "Reset", "Scaling"] },
  "Tristana": { roles: ["Bot", "Mid"], damage: "AD", engage: 4, frontline: 1, early: 8, scaling: 8, poke: 4, pick: 5, tags: ["Siege", "Plate Pressure", "Flex"] },
  "Smolder": { roles: ["Bot", "Mid"], damage: "Hybrid", engage: 2, frontline: 1, early: 4, scaling: 10, poke: 8, pick: 3, tags: ["Hyper-Scaling", "Poke"] },
  "Draven": { roles: ["Bot"], damage: "AD", engage: 3, frontline: 1, early: 10, scaling: 5, poke: 4, pick: 5, tags: ["Snowball", "Lane Bully"] },
  "Vayne": { roles: ["Bot", "Top"], damage: "AD", engage: 2, frontline: 1, early: 4, scaling: 10, poke: 2, pick: 5, tags: ["Tank Shred", "Scaling"] },
  "Kog'Maw": { roles: ["Bot"], damage: "Hybrid", engage: 1, frontline: 1, early: 5, scaling: 10, poke: 6, pick: 2, tags: ["Hypercarry", "Tank Shred"] },

  // SUPPORT
  "Alistar": { roles: ["Support"], damage: "Tank", engage: 10, frontline: 9, early: 7, scaling: 6, poke: 1, pick: 8, tags: ["Engage", "Frontline", "Tower Dive"] },
  "Rell": { roles: ["Support"], damage: "Tank", engage: 10, frontline: 9, early: 7, scaling: 6, poke: 1, pick: 7, tags: ["Engage", "Teamfight", "Frontline"] },
  "Rakan": { roles: ["Support"], damage: "Tank", engage: 10, frontline: 6, early: 7, scaling: 7, poke: 2, pick: 9, tags: ["Engage", "Mobility", "Peel"] },
  "Nautilus": { roles: ["Support"], damage: "Tank", engage: 10, frontline: 8, early: 8, scaling: 5, poke: 1, pick: 10, tags: ["Pick", "Engage", "Early Tempo"] },
  "Neeko": { roles: ["Support", "Mid"], damage: "AP", engage: 9, frontline: 3, early: 9, scaling: 6, poke: 7, pick: 8, tags: ["Lane Bully", "Engage", "Flex"] },
  "Leona": { roles: ["Support"], damage: "Tank", engage: 10, frontline: 9, early: 8, scaling: 5, poke: 1, pick: 9, tags: ["Engage", "Frontline", "Pick"] },
  "Braum": { roles: ["Support"], damage: "Tank", engage: 5, frontline: 9, early: 6, scaling: 7, poke: 2, pick: 5, tags: ["Disengage", "Peel", "Frontline"] },
  "Poppy": { roles: ["Support", "Jungle", "Top"], damage: "Tank", engage: 7, frontline: 8, early: 8, scaling: 6, poke: 2, pick: 8, tags: ["Anti-Dash", "Flex", "Disengage"] },
  "Bard": { roles: ["Support"], damage: "AP", engage: 7, frontline: 4, early: 8, scaling: 7, poke: 5, pick: 10, tags: ["Roam", "Pick", "Playmaker"] },
  "Lulu": { roles: ["Support"], damage: "AP", engage: 2, frontline: 2, early: 7, scaling: 9, poke: 6, pick: 4, tags: ["Enchanter", "Peel", "Hypercarry Enable"] },
  "Karma": { roles: ["Support", "Mid", "Top"], damage: "AP", engage: 4, frontline: 2, early: 9, scaling: 6, poke: 9, pick: 5, tags: ["Lane Bully", "Poke", "Flex"] },
  "Nami": { roles: ["Support"], damage: "AP", engage: 6, frontline: 2, early: 8, scaling: 7, poke: 6, pick: 6, tags: ["Enchanter", "Lucian Synergy", "Peel"] },
  "Renata Glasc": { roles: ["Support"], damage: "AP", engage: 5, frontline: 3, early: 6, scaling: 9, poke: 5, pick: 5, tags: ["Disengage", "Anti-Dive", "Teamfight"] },
  "Seraphine": { roles: ["Support", "Bot", "Mid"], damage: "AP", engage: 7, frontline: 2, early: 6, scaling: 9, poke: 8, pick: 5, tags: ["Teamfight", "Enchanter", "Flex"] },
  "Milio": { roles: ["Support"], damage: "AP", engage: 2, frontline: 2, early: 6, scaling: 10, poke: 5, pick: 3, tags: ["Enchanter", "Cleanse", "Hypercarry Enable"] },
  "Blitzcrank": { roles: ["Support"], damage: "Tank", engage: 7, frontline: 6, early: 8, scaling: 4, poke: 1, pick: 10, tags: ["Hook", "Pick"] },
  "Thresh": { roles: ["Support"], damage: "Tank", engage: 7, frontline: 6, early: 7, scaling: 7, poke: 2, pick: 9, tags: ["Lantern Peel", "Pick", "Playmaker"] },
  "Pyke": { roles: ["Support"], damage: "AD", engage: 7, frontline: 2, early: 9, scaling: 3, poke: 3, pick: 10, tags: ["Roam", "Pick", "Snowball"] },
  "Tahm Kench": { roles: ["Support", "Top"], damage: "Tank", engage: 5, frontline: 9, early: 6, scaling: 7, poke: 3, pick: 4, tags: ["Peel", "Frontline"] },
  "Taric": { roles: ["Support"], damage: "Tank", engage: 5, frontline: 8, early: 5, scaling: 9, poke: 1, pick: 4, tags: ["Anti-Engage", "Teamfight"] },
  "Yuumi": { roles: ["Support"], damage: "AP", engage: 2, frontline: 1, early: 4, scaling: 9, poke: 5, pick: 2, tags: ["Enchanter", "Scaling"] },
  "Soraka": { roles: ["Support"], damage: "AP", engage: 1, frontline: 1, early: 6, scaling: 9, poke: 5, pick: 2, tags: ["Enchanter", "Sustain"] },
  "Janna": { roles: ["Support"], damage: "AP", engage: 2, frontline: 1, early: 6, scaling: 8, poke: 5, pick: 3, tags: ["Disengage", "Peel"] },
  "Morgana": { roles: ["Support", "Mid"], damage: "AP", engage: 4, frontline: 2, early: 6, scaling: 6, poke: 6, pick: 8, tags: ["Black Shield", "Pick"] },
};

const DEFAULT_META: Omit<ChampionMeta, "name"> = {
  roles: ["Mid"],
  damage: "Hybrid",
  engage: 5,
  frontline: 5,
  early: 6,
  scaling: 6,
  poke: 5,
  pick: 5,
  tags: ["Flex"],
};

export function getChampionMeta(name: string): ChampionMeta {
  const found = RAW_META[name];
  if (found) return { name, ...found };
  return { name, ...DEFAULT_META };
}

export function getPrimaryRole(name: string): Role {
  return getChampionMeta(name).roles[0];
}

export function inferPlayerRole(champCounts: Record<string, number>): Role {
  const roleScores: Record<Role, number> = {
    Top: 0,
    Jungle: 0,
    Mid: 0,
    Bot: 0,
    Support: 0,
  };
  for (const [champ, count] of Object.entries(champCounts)) {
    const meta = getChampionMeta(champ);
    meta.roles.forEach((r, idx) => {
      roleScores[r] += count * (idx === 0 ? 1.0 : 0.45);
    });
  }
  return (Object.entries(roleScores).sort((a, b) => b[1] - a[1])[0]?.[0] as Role) || "Mid";
}

export function getDDragonSlug(name: string): string {
  const overrides: Record<string, string> = {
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
  if (overrides[name]) return overrides[name];
  return name.replace(/[^a-zA-Z0-9]/g, "");
}
