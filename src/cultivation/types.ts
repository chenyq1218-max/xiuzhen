export type SectDoctrineId = 'sword' | 'alchemy' | 'commerce';

export type BuildingId = 'hall' | 'garden' | 'mine' | 'alchemy' | 'forge' | 'arena' | 'gate';

export type DiscipleClass = 'sword' | 'alchemy' | 'talisman' | 'guardian';

export type DiscipleTier = 'servant' | 'outer' | 'inner'; // 杂役 / 外门 / 内门

export type SectTitle = 'saint_son' | 'saint_daughter' | 'elder'; // 圣子 / 圣女 / 长老

export type ArtifactCategory = 'weapon' | 'armor' | 'treasure'; // 法兵 / 法衣 / 法宝

export type ArtifactRarity = '凡品' | '灵品' | '宝品' | '仙品';

export type RootGrade = '天灵根' | '单灵根' | '双灵根' | '三灵根' | '伪灵根';

export type RealmIndex = 0 | 1 | 2 | 3 | 4 | 5;
// 0: 炼气期, 1: 筑基期, 2: 金丹期, 3: 元婴期, 4: 化神期, 5: 渡劫飞升

export type SeasonIndex = 0 | 1 | 2 | 3; // 春 夏 秋 冬

export type NavTab = 'map' | 'disciples' | 'alchemy' | 'expedition';

export type GameSpeed = 0 | 1 | 2;

export interface SectDoctrine {
  id: SectDoctrineId;
  name: string;
  subtitle: string;
  description: string;
  bonusSummary: string;
}

export interface BuildingConfig {
  id: BuildingId;
  name: string;
  englishMark: string;
  roleLabel: string;
  description: string;
  maxLevel: number;
  baseUpgradeStones: number;
  baseUpgradeHerbs: number;
  maxWorkersBase: number;
  preferredClass: DiscipleClass;
  // Exact percentage coordinates on the painted mountain map
  mapX: number;
  mapY: number;
}

export interface BuildingState {
  level: number;
}

export interface DiscipleTrait {
  name: string;
  effectText: string;
  cultivationMult?: number;
  powerBonus?: number;
  yieldMult?: number;
  breakthroughBonus?: number;
  lifespanBonus?: number;
  negative?: boolean;
}

export interface ArtifactSkill {
  name: string;
  description: string;
  classAffinity?: DiscipleClass;
  classPowerBonusPct?: number; // e.g. 0.15 -> +15% power if matching class
  injuryProtect?: boolean;     // halves injury risk in expeditions
  extraStonesPerSeason?: number;
}

export interface Artifact {
  id: string;
  name: string;
  category: ArtifactCategory;
  rarity: ArtifactRarity;
  powerBonus: number;
  cultivationBonusPct: number;  // e.g. 0.15 => +15%
  yieldBonusPct: number;        // e.g. 0.20 => +20%
  breakthroughBonusPct: number; // e.g. 0.08 => +8%
  lifespanBonus: number;        // years added while equipped
  skill?: ArtifactSkill;
  forgedYear: number;
  smeltValue: number;
}

export interface Disciple {
  id: string;
  name: string;
  gender: '男' | '女';
  classType: DiscipleClass;
  tier: DiscipleTier;
  title?: SectTitle | null;
  rootGrade: RootGrade;
  element: '金' | '木' | '水' | '火' | '土';
  realm: RealmIndex;
  stage: number; // 1..3 (初期/中期/圆满)
  exp: number;
  maxExp: number;
  age: number;
  maxAge: number;
  loyalty: number; // 0..100
  power: number;
  assignedBuilding: BuildingId | 'meditate';
  traits: DiscipleTrait[];
  equipment: Artifact[]; // Max 3 equipped artifacts
  partnerId?: string;
  partnerName?: string;
  injuredSeasons: number;
  joinedYear: number;
  biography: string;
}

export interface CandidateRecruit {
  id: string;
  name: string;
  gender: '男' | '女';
  classType: DiscipleClass;
  rootGrade: RootGrade;
  element: '金' | '木' | '水' | '火' | '土';
  age: number;
  maxAge: number;
  traits: DiscipleTrait[];
  recruitCost: number;
  intro: string;
}

export interface SectResources {
  spiritStones: number;    // 灵石
  spiritHerbs: number;     // 灵草
  qiPills: number;         // 聚气丹
  foundationPills: number; // 筑基破境丹
  longevityPills: number;  // 延寿丹
  prestige: number;        // 宗门声望
}

export interface MapYieldPopup {
  id: string;
  buildingId: BuildingId;
  text: string;
  tone: 'gold' | 'jade' | 'crimson';
}

export interface ChronicleEntry {
  id: string;
  year: number;
  season: SeasonIndex;
  category: 'SECT' | 'BREAKTHROUGH' | 'ROMANCE' | 'EXPEDITION' | 'CRISIS' | 'FORGE';
  text: string;
}

export interface SectEventChoice {
  id: string;
  label: string;
  hint: string;
  costStones?: number;
  costHerbs?: number;
}

export interface ActiveSectEvent {
  id: string;
  kind:
    | 'ROMANCE_PROPOSAL'
    | 'DEMON_RAID'
    | 'ANCIENT_RECIPE'
    | 'SPIRIT_VEIN_SURGE'
    | 'WANDERING_GENIUS'
    | 'DISCIPLE_QUARREL'
    | 'AUCTION_HERB'
    | 'MOUNTAIN_ENLIGHTENMENT';
  title: string;
  subtitle: string;
  description: string;
  involvedDiscipleIds: string[];
  recommendedPower?: number;
  choices: SectEventChoice[];
}

export interface SecretRealmConfig {
  id: 'qingyun' | 'chiyan' | 'taixu';
  name: string;
  dangerLabel: string;
  recommendedPower: number;
  entryCostStones: number;
  description: string;
  rewardPreview: string;
}

export interface ExpeditionReport {
  realmName: string;
  victory: boolean;
  squadNames: string[];
  narrative: string;
  gainedStones: number;
  gainedHerbs: number;
  gainedPills: number;
  gainedPrestige: number;
  gainedArtifactName?: string;
  injuredName?: string;
}

export interface SectGameState {
  sectName: string;
  patriarchName: string;
  doctrine: SectDoctrineId;
  year: number;
  season: SeasonIndex;
  rankIndex: number; // 0: 不入流, 1: 三流仙门, 2: 二流宗门, 3: 一流大派, 4: 仙道圣地
  resources: SectResources;
  buildings: Record<BuildingId, BuildingState>;
  disciples: Disciple[];
  artifacts: Artifact[]; // Unequipped sect armory inventory
  candidates: CandidateRecruit[];
  chronicle: ChronicleEntry[];
  activeEvent: ActiveSectEvent | null;
  lastExpeditionReport: ExpeditionReport | null;
  ascendedCount: number;
  totalBreakthroughs: number;
  expeditionCooldown: number; // seasons remaining
}
