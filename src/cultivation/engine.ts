import {
  ALCHEMY_MASTERY_RANKS,
  ARTIFACT_CATEGORY_META,
  ARTIFACT_NAME_BASES,
  ARTIFACT_NAME_PREFIXES,
  ARTIFACT_QUALITY_META,
  ARTIFACT_RARITY_META,
  ARTIFACT_RARITY_ORDER,
  ARTIFACT_SKILL_POOL,
  ARTIFACT_TEMPER_STEPS,
  BUILDINGS,
  CLASS_META,
  FEMALE_GIVEN_NAMES,
  FORGE_MASTERY_RANKS,
  FORGE_TIERS,
  HEAVEN_SKILL_POOL,
  INITIAL_PEAK_RELATIONS,
  LUCK_PENALTY_BETRAYAL,
  LUCK_PENALTY_DEATH,
  MALE_GIVEN_NAMES,
  MAX_ARTIFACT_REFINE_LEVEL,
  MAX_EQUIPMENT_SLOTS,
  PATRIARCH_REALM_CONFIG,
  PEAK_CONFIGS,
  PEAK_IDS,
  PILL_RECIPES,
  REALM_DATA,
  ROOT_MULTIPLIER,
  ROOT_UPGRADE_ORDER,
  SEASONS,
  SECRET_REALMS,
  SECT_RANKS,
  SECT_RANK_LUCK_COEFF,
  SPECIAL_DESTINIES,
  SPIRIT_FLAME_TIERS,
  STAGE_LABELS,
  SURNAMES,
  TIER_META,
  TITLE_META,
  TRAIT_POOL,
} from './data';
import {
  ActiveSectEvent,
  Artifact,
  ArtifactCategory,
  ArtifactQuality,
  ArtifactRarity,
  BornChildInfo,
  BuildingId,
  CandidateRecruit,
  ChronicleEntry,
  CraftingProgressState,
  Disciple,
  DiscipleClass,
  DiscipleLifeEvent,
  DiscipleTier,
  DiscipleTrait,
  ExpeditionReport,
  ForgeTierId,
  GateChallengerInfo,
  IdleExpeditionLoot,
  IdleExpeditionState,
  MapYieldPopup,
  MortalMirrorRecord,
  MortalMirrorSession,
  MortalRealmId,
  PatriarchState,
  PeakConflictEventData,
  PeakId,
  PeakRelation,
  PeakState,
  PeakTournamentBout,
  PeakTournamentRecord,
  PillType,
  RealmIndex,
  RootGrade,
  SeasonIndex,
  SecretRealmConfig,
  SectDoctrineId,
  SectGameState,
  SectLuckBreakdown,
  SectTitle,
  SpecialDestinyId,
} from './types';
import { generateUniquePortrait, getPortraitSignature } from './portrait';
import {
  MORTAL_MIRROR_COOLDOWN_SEASONS,
  MORTAL_MIRROR_STONE_COST,
  MORTAL_REALMS,
  formatMortalText,
} from './mortalMirror';

const SAVE_KEY = 'cultivation_sect_scroll_save_v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pushLifeEvent(
  events: DiscipleLifeEvent[] | undefined,
  year: number,
  season: SeasonIndex,
  text: string
): DiscipleLifeEvent[] {
  const entry: DiscipleLifeEvent = {
    id: uid('life'),
    year,
    season,
    text,
  };
  return [entry, ...(events ?? [])].slice(0, 30);
}

function createDefaultPatriarchState(): PatriarchState {
  return {
    realm: 0,
    exp: 0,
    maxExp: PATRIARCH_REALM_CONFIG[0].maxExp,
    ascended: false,
    ascensionAcknowledged: false,
  };
}

function grantPatriarchExp(patriarch: PatriarchState, amount: number): PatriarchState {
  if (amount <= 0 || patriarch.realm >= 5 || patriarch.ascended) return patriarch;
  const maxExp = PATRIARCH_REALM_CONFIG[patriarch.realm].maxExp;
  const nextExp = Math.min(maxExp, patriarch.exp + Math.round(amount));
  return {
    ...patriarch,
    maxExp,
    exp: nextExp,
  };
}

function inferLogImportance(entry: ChronicleEntry): 'major' | 'minor' {
  if (entry.importance) return entry.importance;
  const t = entry.text;
  if (
    t.includes('开山立号') ||
    t.includes('正式晋升为') ||
    t.includes('白日飞升') ||
    t.includes('飞升仙尊') ||
    t.includes('成功突破至') ||
    t.includes('渡劫受挫') ||
    t.includes('坐化') ||
    t.includes('叛逃') ||
    t.includes('圣子') ||
    t.includes('圣女') ||
    t.includes('长老') ||
    t.includes('道侣') ||
    t.includes('天阶') ||
    t.includes('地阶') ||
    t.includes('测灵大典异象') ||
    t.includes('天灵根') ||
    t.includes('仙嗣') ||
    t.includes('子嗣') ||
    entry.category === 'ROMANCE' ||
    entry.category === 'EXPEDITION'
  ) {
    return 'major';
  }
  return 'minor';
}

function appendSectRecords(
  state: SectGameState,
  entries: ChronicleEntry[]
): { chronicle: ChronicleEntry[]; sectLogs: ChronicleEntry[] } {
  const existingLogs = Array.isArray(state.sectLogs) ? state.sectLogs : state.chronicle;
  if (entries.length === 0) {
    return { chronicle: state.chronicle, sectLogs: existingLogs };
  }
  const normalized = entries.map((e) => ({
    ...e,
    importance: e.importance ?? 'minor',
  }));
  const majorEntries = normalized.filter((e) => e.importance === 'major');
  return {
    chronicle:
      majorEntries.length > 0
        ? [...majorEntries, ...state.chronicle].slice(0, 100)
        : state.chronicle,
    sectLogs: [...normalized, ...existingLogs].slice(0, 160),
  };
}

function collectPortraitSignatures(
  disciples: Pick<Disciple, 'gender' | 'portrait'>[],
  candidates: Pick<CandidateRecruit, 'gender' | 'portrait'>[] = []
): Set<string> {
  const sigs = new Set<string>();
  for (const d of disciples) {
    if (d.portrait) sigs.add(getPortraitSignature(d.gender, d.portrait));
  }
  for (const c of candidates) {
    if (c.portrait) sigs.add(getPortraitSignature(c.gender, c.portrait));
  }
  return sigs;
}

const ROOT_GRADE_ORDER: RootGrade[] = ['伪灵根', '三灵根', '双灵根', '单灵根', '天灵根'];

function normalizeArtifactRarity(r: string): ArtifactRarity {
  if (r === '凡品' || r === '黄阶') return '黄阶';
  if (r === '灵品' || r === '玄阶') return '玄阶';
  if (r === '宝品' || r === '地阶') return '地阶';
  if (r === '仙品' || r === '天阶') return '天阶';
  return '玄阶';
}

function upgradeRootGrade(grade: RootGrade, steps = 1): RootGrade {
  const idx = ROOT_GRADE_ORDER.indexOf(grade);
  if (idx < 0) return grade;
  return ROOT_GRADE_ORDER[Math.min(ROOT_GRADE_ORDER.length - 1, idx + steps)];
}

function rollSpecialDestiny(
  rootGrade: RootGrade,
  gender: '男' | '女',
  classType?: DiscipleClass
): SpecialDestinyId | null {
  if (Math.random() > 0.68) return null;
  const pool: SpecialDestinyId[] = [];
  if (rootGrade === '伪灵根' || rootGrade === '三灵根') {
    pool.push(
      'underdog',
      'underdog',
      'broken_engagement',
      'broken_engagement',
      'sign_in_blessed',
      'transmigrator',
      'system_host',
      'hidden_boss',
      'lucky_koi',
      'steady_old_six',
      'rebel_bone',
      'demonic_seed',
      'revenge_returner',
      'lone_star'
    );
    if (gender === '女') pool.push('femme_fatale', 'celestial_cauldron');
  } else if (rootGrade === '天灵根' || rootGrade === '单灵根') {
    pool.push(
      'heaven_chosen',
      'heaven_chosen',
      'ancient_reincarnate',
      'reborn_emperor',
      'supreme_bone',
      'chaos_body',
      'innate_sword_embryo',
      'alchemy_saint_reborn',
      'system_host',
      'ruthless_dao',
      'villain_heir',
      'rebel_bone',
      'demonic_seed',
      'transmigrator'
    );
    if (gender === '女') pool.push('femme_fatale', 'ice_fairy', 'ice_fairy', 'celestial_cauldron');
  } else {
    pool.push(
      'heaven_chosen',
      'underdog',
      'broken_engagement',
      'sign_in_blessed',
      'transmigrator',
      'system_host',
      'ancient_reincarnate',
      'reborn_emperor',
      'hidden_boss',
      'revenge_returner',
      'supreme_bone',
      'chaos_body',
      'innate_sword_embryo',
      'alchemy_saint_reborn',
      'lucky_koi',
      'ruthless_dao',
      'rebel_bone',
      'demonic_seed',
      'steady_old_six',
      'lone_star',
      'villain_heir'
    );
    if (gender === '女') pool.push('femme_fatale', 'ice_fairy', 'celestial_cauldron');
  }

  if (classType === 'sword') pool.push('innate_sword_embryo', 'ruthless_dao');
  if (classType === 'alchemy') pool.push('alchemy_saint_reborn', 'lucky_koi');
  if (classType === 'guardian') pool.push('chaos_body', 'hidden_boss');
  if (classType === 'talisman') pool.push('transmigrator', 'steady_old_six');

  return pick(pool);
}

function appendUniqueTrait(traits: DiscipleTrait[], newTrait: DiscipleTrait): DiscipleTrait[] {
  if (traits.some((t) => t.name === newTrait.name)) return traits;
  return [...traits, newTrait];
}

export function getEffectiveMaxAge(d: Disciple): number {
  const equipBonus = (d.equipment ?? []).reduce((sum, a) => sum + a.lifespanBonus, 0);
  const destinyLifespan = d.specialDestiny
    ? (SPECIAL_DESTINIES[d.specialDestiny]?.lifespanBonus ?? 0)
    : 0;
  return d.maxAge + equipBonus + destinyLifespan;
}

export function getElderCap(state: SectGameState): number {
  const hallLv = state.buildings.hall.level;
  // 随着宗门大殿提升，护法长老席位从 4 席扩至 8 席，供每年四峰峰主大比角逐
  return Math.min(8, 3 + hallLv);
}

export function getDiscipleCap(state: SectGameState): number {
  // 门人总上限 = 8 + 宗门大殿等级 × 20
  return 8 + state.buildings.hall.level * 20;
}

export function getTierCaps(state: SectGameState): Record<DiscipleTier, number> {
  // 杂役 : 外门 : 内门 = 4 : 3 : 3，且三者之和严格等于门人总上限
  const total = getDiscipleCap(state);
  const outer = Math.round(total * 0.3);
  const inner = Math.round(total * 0.3);
  const servant = total - outer - inner;
  return { servant, outer, inner };
}

export function getBuildingWorkerCap(state: SectGameState, bId: BuildingId): number {
  const cfg = BUILDINGS[bId];
  return cfg.maxWorkersBase + (state.buildings[bId].level - 1);
}

export function getUpgradeCost(bId: BuildingId, currentLevel: number): { stones: number; herbs: number } {
  const cfg = BUILDINGS[bId];
  const scale = Math.pow(1.62, currentLevel - 1);
  return {
    stones: Math.round(cfg.baseUpgradeStones * scale),
    herbs: Math.round(cfg.baseUpgradeHerbs * scale),
  };
}

/**
 * 不含尊位倍率的基础综合战力，用于圣子/圣女/长老的公平战力排序，避免尊位加成造成循环震荡
 */
export function computeDiscipleBasePower(
  d: Disciple,
  doctrine: SectDoctrineId,
  arenaLevel: number
): number {
  const realmBase = REALM_DATA[d.realm].basePower;
  const stageMult = 1 + (d.stage - 1) * 0.24;
  const classMult = d.classType === 'sword' ? 1.2 : d.classType === 'guardian' ? 1.12 : 0.96;
  const rootMult = 0.85 + ROOT_MULTIPLIER[d.rootGrade] * 0.2;
  const traitFlat = d.traits.reduce((acc, t) => acc + (t.powerBonus ?? 0), 0);

  const equipment = d.equipment ?? [];
  const equipFlat = equipment.reduce((acc, a) => acc + a.powerBonus, 0);
  const equipClassSkillMult = equipment.reduce((mult, a) => {
    if (a.skill?.classAffinity === d.classType && a.skill.classPowerBonusPct) {
      return mult + a.skill.classPowerBonusPct;
    }
    return mult;
  }, 1);

  const arenaBonus = 1 + (arenaLevel - 1) * 0.06;
  const doctrineMult = doctrine === 'sword' ? 1.2 : 1.0;
  const destinyPowerMult = d.specialDestiny
    ? (SPECIAL_DESTINIES[d.specialDestiny]?.powerMult ?? 1)
    : 1;
  const injuryMult = d.injuredSeasons > 0 ? 0.65 : 1.0;

  const bonusBase = d.bonusBasePower ?? 0;

  return Math.round(
    (realmBase * stageMult * classMult * rootMult + traitFlat + equipFlat + bonusBase) *
      equipClassSkillMult *
      destinyPowerMult *
      arenaBonus *
      doctrineMult *
      injuryMult
  );
}

export function computeDisciplePower(
  d: Disciple,
  doctrine: SectDoctrineId,
  arenaLevel: number
): number {
  const base = computeDiscipleBasePower(d, doctrine, arenaLevel);
  const titleMult =
    d.title === 'saint_son' || d.title === 'saint_daughter'
      ? 1.25
      : d.title === 'elder'
        ? 1.2
        : 1.0;

  return Math.round(base * titleMult);
}

/**
 * 按真实综合战力（不含尊位倍率）自动评定并替换 宗门圣子(1) / 宗门圣女(1) / 护法长老(elderCap)
 */
export function reconcileSectTitles(
  state: SectGameState,
  logChanges = true
): { nextState: SectGameState; changes: string[] } {
  const arenaLv = state.buildings.arena.level;
  const elderCap = getElderCap(state);

  const basePowerMap = new Map<string, number>();
  for (const d of state.disciples) {
    basePowerMap.set(d.id, computeDiscipleBasePower(d, state.doctrine, arenaLv));
  }

  const compareByStrength = (preferredTitle: SectTitle) => (a: Disciple, b: Disciple) => {
    const bpDiff = (basePowerMap.get(b.id) ?? 0) - (basePowerMap.get(a.id) ?? 0);
    if (bpDiff !== 0) return bpDiff;
    if (b.realm !== a.realm) return b.realm - a.realm;
    if (b.stage !== a.stage) return b.stage - a.stage;
    // Tie-breaker: keep incumbent to avoid flicker
    if (a.title === preferredTitle && b.title !== preferredTitle) return -1;
    if (b.title === preferredTitle && a.title !== preferredTitle) return 1;
    return 0;
  };

  const innerMales = state.disciples
    .filter((d) => d.tier === 'inner' && d.gender === '男')
    .sort(compareByStrength('saint_son'));
  const saintSonId = innerMales[0]?.id ?? null;

  const innerFemales = state.disciples
    .filter((d) => d.tier === 'inner' && d.gender === '女')
    .sort(compareByStrength('saint_daughter'));
  const saintDaughterId = innerFemales[0]?.id ?? null;

  const elderCandidates = state.disciples
    .filter(
      (d) =>
        d.tier === 'inner' &&
        d.realm >= 1 &&
        d.id !== saintSonId &&
        d.id !== saintDaughterId
    )
    .sort(compareByStrength('elder'));
  const elderIds = new Set(elderCandidates.slice(0, elderCap).map((d) => d.id));

  const prevSaintSon = state.disciples.find((d) => d.title === 'saint_son') ?? null;
  const prevSaintDaughter = state.disciples.find((d) => d.title === 'saint_daughter') ?? null;
  const prevElderIds = new Set(state.disciples.filter((d) => d.title === 'elder').map((d) => d.id));

  const changes: string[] = [];
  let anyChanged = false;

  const nextDisciples = state.disciples.map((d) => {
    const nextTitle: SectTitle | null =
      d.id === saintSonId
        ? 'saint_son'
        : d.id === saintDaughterId
          ? 'saint_daughter'
          : elderIds.has(d.id)
            ? 'elder'
            : null;
    if (nextTitle !== d.title) {
      anyChanged = true;
    }
    let lifeEvents = d.lifeEvents ?? [];
    if (logChanges && nextTitle !== d.title) {
      if (nextTitle) {
        lifeEvents = pushLifeEvent(
          lifeEvents,
          state.year,
          state.season,
          `战力冠绝同门，自动荣登【${TITLE_META[nextTitle].label}】尊位！`
        );
      } else if (d.title) {
        lifeEvents = pushLifeEvent(
          lifeEvents,
          state.year,
          state.season,
          `被战力更胜一筹的同门超越，卸下【${TITLE_META[d.title].label}】之位。`
        );
      }
    }
    const updated: Disciple = { ...d, title: nextTitle, lifeEvents };
    updated.power = computeDisciplePower(updated, state.doctrine, arenaLv);
    return updated;
  });

  if (logChanges && anyChanged) {
    const newSaintSon = nextDisciples.find((d) => d.id === saintSonId) ?? null;
    if (newSaintSon && newSaintSon.id !== prevSaintSon?.id) {
      changes.push(
        prevSaintSon
          ? `尊位更迭：${newSaintSon.name} 战力超群，自动接替 ${prevSaintSon.name} 荣登【宗门圣子】之位！`
          : `尊位册立：内门翘楚 ${newSaintSon.name} 战力冠绝男修，自动继任【宗门圣子】！`
      );
    }

    const newSaintDaughter = nextDisciples.find((d) => d.id === saintDaughterId) ?? null;
    if (newSaintDaughter && newSaintDaughter.id !== prevSaintDaughter?.id) {
      changes.push(
        prevSaintDaughter
          ? `尊位更迭：${newSaintDaughter.name} 战力卓绝，自动接替 ${prevSaintDaughter.name} 荣登【宗门圣女】之位！`
          : `尊位册立：内门才女 ${newSaintDaughter.name} 战力冠绝女修，自动继任【宗门圣女】！`
      );
    }

    for (const eId of elderIds) {
      if (!prevElderIds.has(eId)) {
        const newbie = nextDisciples.find((d) => d.id === eId);
        if (newbie) {
          const replaced = state.disciples.find(
            (d) => d.title === 'elder' && !elderIds.has(d.id) && d.id !== saintSonId && d.id !== saintDaughterId
          );
          changes.push(
            replaced
              ? `长老更迭：${newbie.name} 实力压倒同侪，自动替换 ${replaced.name} 晋升【护法长老】！`
              : `长老晋升：${newbie.name} 筑基有成且战力出众，自动入选【护法长老】团！`
          );
        }
      }
    }
  }

  const newLogs: ChronicleEntry[] = changes.map((text) => ({
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'major',
    text,
  }));

  const nextState: SectGameState = {
    ...state,
    disciples: nextDisciples,
    ...appendSectRecords(state, newLogs),
  };

  return { nextState, changes };
}

export function computeSectTotalPower(state: SectGameState): number {
  return state.disciples.reduce(
    (sum, d) => sum + computeDisciplePower(d, state.doctrine, state.buildings.arena.level),
    0
  );
}

export function getTopTenDisciples(
  state: SectGameState
): Array<{ rank: number; rankLabel: string; disciple: Disciple; cultBonusPct: number }> {
  const labels = [
    '首席大弟子',
    '次席真传',
    '第三真传',
    '第四真传',
    '第五真传',
    '第六真传',
    '第七真传',
    '第八真传',
    '第九真传',
    '第十真传',
  ];
  const sorted = [...state.disciples].sort((a, b) => {
    if (b.realm !== a.realm) return b.realm - a.realm;
    if (b.power !== a.power) return b.power - a.power;
    return b.stage - a.stage;
  });

  return sorted.slice(0, 10).map((d, idx) => ({
    rank: idx + 1,
    rankLabel: labels[idx],
    disciple: d,
    cultBonusPct: idx === 0 ? 20 : idx < 3 ? 15 : 10,
  }));
}

export function getTopTenRankOf(state: SectGameState, discipleId: string): number | null {
  const list = getTopTenDisciples(state);
  const found = list.find((item) => item.disciple.id === discipleId);
  return found ? found.rank : null;
}

export function getRealmDisplay(realm: RealmIndex, stage: number): string {
  if (realm === 5) return REALM_DATA[5].name;
  return `${REALM_DATA[realm].name}${STAGE_LABELS[Math.min(stage - 1, 2)]}`;
}

export function createDefaultCraftingState(): CraftingProgressState {
  return {
    forgeMasteryExp: 0,
    forgeMasteryRank: 0,
    alchemyMasteryExp: 0,
    alchemyMasteryRank: 0,
    spiritFlameLevel: 1,
    totalForged: 0,
    totalTempered: 0,
    totalBrewed: 0,
  };
}

export function getCraftingState(state: SectGameState): CraftingProgressState {
  return state.crafting ?? createDefaultCraftingState();
}

export function computeForgeMasteryRank(exp: number): number {
  let rank = 0;
  for (const row of FORGE_MASTERY_RANKS) {
    if (exp >= row.expReq) rank = row.rank;
  }
  return rank;
}

export function computeAlchemyMasteryRank(exp: number): number {
  let rank = 0;
  for (const row of ALCHEMY_MASTERY_RANKS) {
    if (exp >= row.expReq) rank = row.rank;
  }
  return rank;
}

export function getSpiritFlameConfig(level: number) {
  const idx = Math.max(0, Math.min(SPIRIT_FLAME_TIERS.length - 1, level - 1));
  return SPIRIT_FLAME_TIERS[idx];
}

export function getAlchemyCritRates(state: SectGameState): {
  doubleChance: number;
  tripleChance: number;
  potencyMult: number;
  costDiscount: number;
} {
  const crafting = getCraftingState(state);
  const rankCfg = ALCHEMY_MASTERY_RANKS[crafting.alchemyMasteryRank] ?? ALCHEMY_MASTERY_RANKS[0];
  const flameCfg = getSpiritFlameConfig(crafting.spiritFlameLevel);
  const alchemyWorkers = state.disciples.filter((d) => d.assignedBuilding === 'alchemy').length;
  const buildingDiscount = Math.min(0.32, (state.buildings.alchemy.level - 1) * 0.08);
  const totalDiscount = Math.min(0.48, buildingDiscount + rankCfg.costDiscount);
  const doubleChance = Math.min(
    0.85,
    rankCfg.bonusYieldChance + flameCfg.alchemyCritBonus + alchemyWorkers * 0.04
  );
  const tripleChance = Math.min(
    0.35,
    Math.max(0, (doubleChance - 0.32) * 0.45 + (crafting.spiritFlameLevel >= 4 ? 0.08 : 0))
  );
  return {
    doubleChance,
    tripleChance,
    potencyMult: rankCfg.potencyMult,
    costDiscount: totalDiscount,
  };
}

export function getPillRecipeCosts(
  state: SectGameState,
  pillType: PillType
): { stones: number; herbs: number; essence: number } {
  const recipe = PILL_RECIPES.find((r) => r.id === pillType) ?? PILL_RECIPES[0];
  const { costDiscount } = getAlchemyCritRates(state);
  const mult = 1 - costDiscount;
  return {
    stones: Math.max(8, Math.round(recipe.stones * mult)),
    herbs: Math.max(8, Math.round(recipe.herbs * mult)),
    essence: recipe.essence,
  };
}

export function getBreakthroughChance(
  state: SectGameState,
  d: Disciple,
  pillMode: boolean | 'none' | 'foundation' | 'tribulation'
): number {
  if (d.realm >= 5) return 1;
  const resolvedMode =
    pillMode === true ? 'foundation' : pillMode === false ? 'none' : pillMode;
  const base = REALM_DATA[d.realm].breakthroughBaseChance;
  const rootBonus = (ROOT_MULTIPLIER[d.rootGrade] - 1) * 0.14;
  const traitBonus = d.traits.reduce((acc, t) => acc + (t.breakthroughBonus ?? 0), 0);
  const destinyBonus = d.specialDestiny
    ? (SPECIAL_DESTINIES[d.specialDestiny]?.breakthroughBonus ?? 0)
    : 0;
  const equipBonus = (d.equipment ?? []).reduce((acc, a) => acc + a.breakthroughBonusPct, 0);
  const titleBonus = d.title === 'saint_son' || d.title === 'saint_daughter' ? 0.1 : 0;
  const masterPeakId = getDisciplePeakMasterOf(state, d.id);
  const peakMasterBonus = masterPeakId ? PEAK_CONFIGS[masterPeakId].masterBreakthroughBonus : 0;
  const elderCount = state.disciples.filter((x) => x.title === 'elder').length;
  const elderAuraBonus = elderCount * 0.05;
  const doctrineBonus = state.doctrine === 'alchemy' ? 0.12 : 0;
  const alchemyBonus = (state.buildings.alchemy.level - 1) * 0.04;
  const { potencyMult } = getAlchemyCritRates(state);
  const pillBonus =
    resolvedMode === 'tribulation'
      ? Math.min(0.62, 0.48 * (1 + (potencyMult - 1) * 0.5))
      : resolvedMode === 'foundation'
        ? Math.min(0.42, 0.28 * (1 + (potencyMult - 1) * 0.5))
        : 0;
  return Math.max(
    0.15,
    Math.min(
      0.99,
      base +
        rootBonus +
        traitBonus +
        destinyBonus +
        equipBonus +
        titleBonus +
        peakMasterBonus +
        elderAuraBonus +
        doctrineBonus +
        alchemyBonus +
        pillBonus
    )
  );
}

function rollArtifactQuality(qualityLuckBonus = 0, minQuality?: ArtifactQuality): ArtifactQuality {
  const order: ArtifactQuality[] = ['凡品', '良品', '珍品', '绝品', '神品'];
  const roll = Math.random() + qualityLuckBonus;
  let rolled: ArtifactQuality = '凡品';
  if (roll > 1.32) rolled = '神品';
  else if (roll > 1.05) rolled = '绝品';
  else if (roll > 0.78) rolled = '珍品';
  else if (roll > 0.46) rolled = '良品';
  else rolled = '凡品';

  if (minQuality && order.indexOf(rolled) < order.indexOf(minQuality)) {
    return minQuality;
  }
  return rolled;
}

export function getArtifactSmeltRewards(art: Artifact): { stones: number; essence: number } {
  const quality = art.quality ?? '凡品';
  const refineLevel = art.refineLevel ?? 0;
  const baseEssence =
    art.rarity === '天阶' ? 18 : art.rarity === '地阶' ? 7 : art.rarity === '玄阶' ? 3 : 1;
  const qualityEssence = ARTIFACT_QUALITY_META[quality].essenceYieldBonus;
  const refineEssenceRefund = refineLevel * 2;
  const stones = Math.round(art.smeltValue * (1 + refineLevel * 0.25));
  return {
    stones,
    essence: baseEssence + qualityEssence + refineEssenceRefund,
  };
}

export function generateArtifact(
  rarity: ArtifactRarity,
  year: number,
  forcedCategory?: ArtifactCategory,
  options?: { qualityLuckBonus?: number; minQuality?: ArtifactQuality }
): Artifact {
  const categories: ArtifactCategory[] = ['weapon', 'armor', 'treasure'];
  const category = forcedCategory ?? pick(categories);
  const rarityMult = ARTIFACT_RARITY_META[rarity].multiplier;
  const quality = rollArtifactQuality(options?.qualityLuckBonus ?? 0, options?.minQuality);
  const qualityMult = ARTIFACT_QUALITY_META[quality].multiplier;
  const mult = rarityMult * qualityMult;

  const prefix = pick(ARTIFACT_NAME_PREFIXES[rarity]);
  const baseName = pick(ARTIFACT_NAME_BASES[category]);
  const name = `${prefix}${baseName}`;

  const jitter = 0.92 + Math.random() * 0.2;

  let powerBonus = 0;
  let cultivationBonusPct = 0;
  let yieldBonusPct = 0;
  let breakthroughBonusPct = 0;
  let lifespanBonus = 0;

  if (category === 'weapon') {
    powerBonus = Math.round(32 * mult * jitter);
    cultivationBonusPct = Number(
      ((rarity === '天阶' ? 0.16 : rarity === '地阶' ? 0.08 : rarity === '玄阶' ? 0.03 : 0) *
        (0.85 + qualityMult * 0.15)).toFixed(2)
    );
    breakthroughBonusPct = Number(
      ((rarity === '天阶' ? 0.06 : rarity === '地阶' ? 0.02 : 0) * qualityMult).toFixed(2)
    );
  } else if (category === 'armor') {
    powerBonus = Math.round(20 * mult * jitter);
    lifespanBonus = Math.round(
      (rarity === '天阶' ? 45 : rarity === '地阶' ? 24 : rarity === '玄阶' ? 12 : 5) *
        qualityMult *
        jitter
    );
    breakthroughBonusPct = Number(
      ((rarity === '天阶' ? 0.08 : rarity === '地阶' ? 0.04 : rarity === '玄阶' ? 0.01 : 0) *
        qualityMult).toFixed(2)
    );
  } else {
    powerBonus = Math.round(14 * mult * jitter);
    cultivationBonusPct = Number(
      ((rarity === '天阶' ? 0.24 : rarity === '地阶' ? 0.15 : rarity === '玄阶' ? 0.09 : 0.04) *
        qualityMult *
        jitter).toFixed(2)
    );
    yieldBonusPct = Number(
      ((rarity === '天阶' ? 0.3 : rarity === '地阶' ? 0.2 : rarity === '玄阶' ? 0.12 : 0.06) *
        qualityMult *
        jitter).toFixed(2)
    );
    breakthroughBonusPct = Number(
      ((rarity === '天阶' ? 0.1 : rarity === '地阶' ? 0.06 : rarity === '玄阶' ? 0.03 : 0) *
        qualityMult).toFixed(2)
    );
    lifespanBonus = rarity === '天阶' ? Math.round(18 * qualityMult) : 0;
  }

  // Skills attach on 玄阶 (50% chance, guaranteed if 珍品+), 地阶 (100% standard), 天阶 (100% supreme HEAVEN_SKILL_POOL)
  let skill = undefined;
  if (rarity === '天阶') {
    skill = pick(HEAVEN_SKILL_POOL[category]);
  } else if (
    rarity === '地阶' ||
    (rarity === '玄阶' && (quality !== '凡品' || Math.random() < 0.5))
  ) {
    skill = pick(ARTIFACT_SKILL_POOL[category]);
  }

  const baseSmelt =
    rarity === '天阶' ? 260 : rarity === '地阶' ? 125 : rarity === '玄阶' ? 50 : 20;
  const smeltValue = Math.round(baseSmelt * qualityMult);

  return {
    id: uid('art'),
    name,
    category,
    rarity,
    quality,
    refineLevel: 0,
    temperPity: 0,
    powerBonus,
    cultivationBonusPct,
    yieldBonusPct,
    breakthroughBonusPct,
    lifespanBonus,
    skill,
    forgedYear: year,
    smeltValue,
  };
}

export function migrateSectState(raw: SectGameState): SectGameState {
  const buildings = {
    hall: raw.buildings?.hall ?? { level: 1 },
    garden: raw.buildings?.garden ?? { level: 1 },
    mine: raw.buildings?.mine ?? { level: 1 },
    alchemy: raw.buildings?.alchemy ?? { level: 1 },
    forge: raw.buildings?.forge ?? { level: 1 },
    arena: raw.buildings?.arena ?? { level: 1 },
    gate: raw.buildings?.gate ?? { level: 1 },
  };

  const starterDestinyMap: Record<string, SpecialDestinyId> = {
    沈清风: 'heaven_chosen',
    林知微: 'femme_fatale',
    苏若水: 'ancient_reincarnate',
    陆寒渊: 'rebel_bone',
    许阿牛: 'underdog',
  };

  const normalizeArtifact = (a: Artifact): Artifact => ({
    ...a,
    rarity: normalizeArtifactRarity(a.rarity),
    quality: a.quality ?? '良品',
    refineLevel: typeof a.refineLevel === 'number' ? a.refineLevel : 0,
    temperPity: typeof a.temperPity === 'number' ? a.temperPity : 0,
  });

  const usedPortraitSigs = new Set<string>();

  const disciples: Disciple[] = (raw.disciples ?? []).map((d) => {
    const inferredTier: DiscipleTier =
      d.tier ??
      (d.realm >= 1 || d.rootGrade === '天灵根' || d.rootGrade === '单灵根'
        ? 'inner'
        : d.rootGrade === '伪灵根' || d.rootGrade === '三灵根'
          ? 'servant'
          : 'outer');
    const existingEvents = Array.isArray(d.lifeEvents) ? d.lifeEvents : [];
    const backfilledEvents: DiscipleLifeEvent[] =
      existingEvents.length > 0
        ? existingEvents
        : [
            ...(raw.chronicle ?? [])
              .filter((c) => c.text.includes(d.name))
              .slice(0, 6)
              .map((c) => ({
                id: uid('life'),
                year: c.year,
                season: c.season,
                text: c.text,
              })),
            {
              id: uid('life'),
              year: d.joinedYear || 1,
              season: 0 as SeasonIndex,
              text: d.biography || `拜入山门，开启漫漫修仙长生路。`,
            },
          ];
    const specialDestiny: SpecialDestinyId | null =
      d.specialDestiny !== undefined
        ? d.specialDestiny
        : (starterDestinyMap[d.name] ?? rollSpecialDestiny(d.rootGrade, d.gender, d.classType));

    let portrait = d.portrait;
    if (!portrait || usedPortraitSigs.has(getPortraitSignature(d.gender, portrait))) {
      portrait = generateUniquePortrait(usedPortraitSigs, `${d.id}:${d.name}`, d.gender, d.classType);
    } else {
      usedPortraitSigs.add(getPortraitSignature(d.gender, portrait));
    }

    const migrated: Disciple = {
      ...d,
      tier: inferredTier,
      title: d.title ?? null,
      peakId: d.peakId ?? getDefaultPeakForClass(d.classType),
      specialDestiny,
      equipment: Array.isArray(d.equipment) ? d.equipment.map(normalizeArtifact) : [],
      lifeEvents: backfilledEvents,
      portrait,
    };
    migrated.power = computeDisciplePower(migrated, raw.doctrine, buildings.arena.level);
    return migrated;
  });

  const artifacts: Artifact[] = Array.isArray(raw.artifacts)
    ? raw.artifacts.map(normalizeArtifact)
    : [generateArtifact('玄阶', raw.year || 1, 'weapon')];

  const candidates: CandidateRecruit[] = (raw.candidates ?? []).map((c) => {
    let portrait = c.portrait;
    if (!portrait || usedPortraitSigs.has(getPortraitSignature(c.gender, portrait))) {
      portrait = generateUniquePortrait(usedPortraitSigs, `${c.id}:${c.name}`, c.gender, c.classType);
    } else {
      usedPortraitSigs.add(getPortraitSignature(c.gender, portrait));
    }
    return {
      ...c,
      hasSpiritRoot: c.hasSpiritRoot !== undefined ? c.hasSpiritRoot : true,
      tested: c.tested !== undefined ? c.tested : false,
      specialDestiny:
        c.specialDestiny !== undefined
          ? c.specialDestiny
          : rollSpecialDestiny(c.rootGrade, c.gender, c.classType),
      portrait,
    };
  });

  const rawPatriarch = raw.patriarch;
  const patriarchRealm: RealmIndex =
    rawPatriarch && typeof rawPatriarch.realm === 'number'
      ? (Math.max(0, Math.min(5, rawPatriarch.realm)) as RealmIndex)
      : 0;
  const patriarchMaxExp = PATRIARCH_REALM_CONFIG[patriarchRealm].maxExp;
  const patriarch: PatriarchState = rawPatriarch
    ? {
        realm: patriarchRealm,
        exp: Math.min(patriarchMaxExp, Math.max(0, rawPatriarch.exp ?? 0)),
        maxExp: patriarchMaxExp,
        ascended: Boolean(rawPatriarch.ascended || patriarchRealm >= 5),
        ascendedYear: rawPatriarch.ascendedYear,
        ascensionAcknowledged: Boolean(rawPatriarch.ascensionAcknowledged),
      }
    : createDefaultPatriarchState();

  const hasSectLogs = Array.isArray(raw.sectLogs);
  const migratedSectLogs: ChronicleEntry[] = (hasSectLogs ? raw.sectLogs : (raw.chronicle ?? [])).map(
    (entry) => ({
      ...entry,
      importance: inferLogImportance(entry),
    })
  );
  const migratedChronicle: ChronicleEntry[] = hasSectLogs
    ? (raw.chronicle ?? []).map((entry) => ({
        ...entry,
        importance: entry.importance ?? 'major',
      }))
    : migratedSectLogs.filter((entry) => entry.importance === 'major');

  const rawRes = raw.resources;
  const migratedResources = {
    spiritStones: rawRes?.spiritStones ?? 400,
    spiritHerbs: rawRes?.spiritHerbs ?? 100,
    artifactEssence: typeof rawRes?.artifactEssence === 'number' ? rawRes.artifactEssence : 6,
    qiPills: rawRes?.qiPills ?? 3,
    foundationPills: rawRes?.foundationPills ?? 1,
    spiritCorePills: typeof rawRes?.spiritCorePills === 'number' ? rawRes.spiritCorePills : 0,
    longevityPills: rawRes?.longevityPills ?? 0,
    marrowWashPills: typeof rawRes?.marrowWashPills === 'number' ? rawRes.marrowWashPills : 0,
    tribulationPills: typeof rawRes?.tribulationPills === 'number' ? rawRes.tribulationPills : 0,
    enlightenmentPills:
      typeof rawRes?.enlightenmentPills === 'number' ? rawRes.enlightenmentPills : 0,
    prestige: rawRes?.prestige ?? 60,
  };

  const rawCraft = raw.crafting;
  const migratedCrafting: CraftingProgressState = rawCraft
    ? {
        forgeMasteryExp: rawCraft.forgeMasteryExp ?? 0,
        forgeMasteryRank: computeForgeMasteryRank(rawCraft.forgeMasteryExp ?? 0),
        alchemyMasteryExp: rawCraft.alchemyMasteryExp ?? 0,
        alchemyMasteryRank: computeAlchemyMasteryRank(rawCraft.alchemyMasteryExp ?? 0),
        spiritFlameLevel: Math.max(1, Math.min(5, rawCraft.spiritFlameLevel ?? 1)),
        totalForged: rawCraft.totalForged ?? 0,
        totalTempered: rawCraft.totalTempered ?? 0,
        totalBrewed: rawCraft.totalBrewed ?? 0,
      }
    : createDefaultCraftingState();

  const validIdleSquad = (raw.idleExpedition?.squadIds ?? []).filter((id) =>
    disciples.some((d) => d.id === id)
  );
  const seededIdleSquad =
    validIdleSquad.length > 0
      ? validIdleSquad.slice(0, 3)
      : disciples
          .slice()
          .sort((a, b) => b.power - a.power)
          .slice(0, Math.min(3, disciples.length))
          .map((d) => d.id);
  const rawIdleLoot = raw.idleExpedition?.pendingLoot;
  const migratedIdleExpedition: IdleExpeditionState = {
    realmId: raw.idleExpedition?.realmId ?? 'qingyun',
    squadIds: seededIdleSquad,
    running: raw.idleExpedition?.running ?? seededIdleSquad.length > 0,
    wavesCleared: raw.idleExpedition?.wavesCleared ?? 0,
    pendingLoot: {
      spiritStones: rawIdleLoot?.spiritStones ?? 0,
      spiritHerbs: rawIdleLoot?.spiritHerbs ?? 0,
      artifactEssence: rawIdleLoot?.artifactEssence ?? 0,
      qiPills: rawIdleLoot?.qiPills ?? 0,
      foundationPills: rawIdleLoot?.foundationPills ?? 0,
      prestige: rawIdleLoot?.prestige ?? 0,
      discipleExp: rawIdleLoot?.discipleExp ?? 0,
      artifactNames: Array.isArray(rawIdleLoot?.artifactNames) ? rawIdleLoot.artifactNames : [],
    },
    recentLogs: Array.isArray(raw.idleExpedition?.recentLogs)
      ? raw.idleExpedition.recentLogs.slice(0, 10)
      : [],
  };

  const migratedState: SectGameState = {
    ...raw,
    dailyLuck: typeof raw.dailyLuck === 'number' ? Math.max(1, Math.min(100, raw.dailyLuck)) : rollDailyLuck(),
    patriarch,
    luckPenalty: typeof raw.luckPenalty === 'number' ? raw.luckPenalty : 0,
    deathCount: typeof raw.deathCount === 'number' ? raw.deathCount : 0,
    betrayalCount: typeof raw.betrayalCount === 'number' ? raw.betrayalCount : 0,
    resources: migratedResources,
    crafting: migratedCrafting,
    buildings,
    disciples,
    artifacts,
    candidates,
    annualTrialPending: Boolean(raw.annualTrialPending),
    idleExpedition: migratedIdleExpedition,
    peaks: normalizePeaksState(raw.peaks, disciples),
    peakRelations: normalizePeakRelations(raw.peakRelations),
    annualPeakTournamentPending: Boolean(raw.annualPeakTournamentPending),
    lastPeakTournamentYear: typeof raw.lastPeakTournamentYear === 'number' ? raw.lastPeakTournamentYear : 0,
    peakTournamentHistory: Array.isArray(raw.peakTournamentHistory)
      ? raw.peakTournamentHistory.slice(0, 20)
      : [],
    activeMortalSession: raw.activeMortalSession ?? null,
    mortalMirrorCooldown: typeof raw.mortalMirrorCooldown === 'number' ? raw.mortalMirrorCooldown : 0,
    mortalMirrorHistory: Array.isArray(raw.mortalMirrorHistory) ? raw.mortalMirrorHistory : [],
    chronicle: migratedChronicle.slice(0, 100),
    sectLogs: migratedSectLogs.slice(0, 160),
  };
  return reconcileSectTitles(migratedState, false).nextState;
}

export function saveSectState(state: SectGameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSectState(): SectGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SectGameState;
    if (!parsed || !parsed.sectName || !Array.isArray(parsed.disciples)) return null;
    return migrateSectState(parsed);
  } catch {
    return null;
  }
}

export function clearSectSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

function rollRootGrade(gateLevel: number): RootGrade {
  const roll = Math.random() + (gateLevel - 1) * 0.06;
  if (roll > 1.06) return '天灵根';
  if (roll > 0.86) return '单灵根';
  if (roll > 0.56) return '双灵根';
  if (roll > 0.24) return '三灵根';
  return '伪灵根';
}

function generateName(gender: '男' | '女', usedNames: Set<string>): string {
  for (let i = 0; i < 18; i++) {
    const candidate = `${pick(SURNAMES)}${pick(gender === '男' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES)}`;
    if (!usedNames.has(candidate)) return candidate;
  }
  return `${pick(SURNAMES)}${pick(gender === '男' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES)}`;
}

export function getAnnualTrialCount(gateLevel: number): number {
  return Math.min(6, 4 + Math.floor((gateLevel - 1) / 2));
}

export function generateCandidates(
  gateLevel: number,
  doctrine: SectDoctrineId,
  existingNames: Set<string>,
  count = 4,
  usedPortraitSigs?: Set<string>
): CandidateRecruit[] {
  const classes: DiscipleClass[] = ['sword', 'alchemy', 'talisman', 'guardian'];
  const elements: Array<'金' | '木' | '水' | '火' | '土'> = ['金', '木', '水', '火', '土'];
  const list: CandidateRecruit[] = [];
  const used = new Set(existingNames);
  const sigs = usedPortraitSigs ? new Set(usedPortraitSigs) : new Set<string>();
  const mortalChance = Math.max(0.08, 0.18 - (gateLevel - 1) * 0.02);

  for (let i = 0; i < count; i++) {
    const classType =
      i === 0 && doctrine === 'sword'
        ? 'sword'
        : i === 0 && doctrine === 'alchemy'
          ? 'alchemy'
          : pick(classes);
    const gender: '男' | '女' =
      classType === 'alchemy' || classType === 'talisman' ? '女' : '男';
    const name = generateName(gender, used);
    used.add(name);

    // 至少保证首位候选人拥有灵根，其余按概率出现无灵根凡胎
    const hasSpiritRoot = i === 0 ? true : Math.random() >= mortalChance;
    const rootGrade = rollRootGrade(gateLevel);
    const t1 = pick(TRAIT_POOL);
    let t2 = pick(TRAIT_POOL);
    if (t2.name === t1.name) {
      t2 = TRAIT_POOL[(TRAIT_POOL.indexOf(t1) + 1) % TRAIT_POOL.length];
    }
    const traits = !hasSpiritRoot
      ? []
      : rootGrade === '天灵根' || rootGrade === '单灵根'
        ? [t1, t2]
        : [t1];
    const age = 15 + Math.floor(Math.random() * 12);
    const maxAge = 85 + traits.reduce((a, t) => a + (t.lifespanBonus ?? 0), 0);

    const baseCost = !hasSpiritRoot
      ? 0
      : rootGrade === '天灵根'
        ? 220
        : rootGrade === '单灵根'
          ? 140
          : rootGrade === '双灵根'
            ? 80
            : rootGrade === '三灵根'
              ? 45
              : 25;
    const recruitCost = doctrine === 'commerce' ? Math.round(baseCost * 0.8) : baseCost;

    const intros: Record<DiscipleClass, string> = {
      sword: '背负青锋踏雾而来，眉目如剑，愿求无上剑道。',
      alchemy: '腰悬青铜药葫，通晓百草药理，慕名来投丹阁。',
      talisman: '袖藏灵符阵图，灵觉敏锐，欲借宗门藏经参悟天机。',
      guardian: '筋骨夯实如铁，不辞辛劳，愿为宗门开山炼器护法。',
    };

    const specialDestiny = hasSpiritRoot ? rollSpecialDestiny(rootGrade, gender, classType) : null;
    const candId = uid('cand');
    const portrait = generateUniquePortrait(sigs, `${candId}:${name}`, gender, classType);

    list.push({
      id: candId,
      name,
      gender,
      classType,
      hasSpiritRoot,
      tested: false,
      rootGrade,
      element: pick(elements),
      age,
      maxAge,
      traits,
      specialDestiny,
      recruitCost,
      intro: intros[classType],
      portrait,
    });
  }
  return list;
}

function makeStarterDisciple(
  params: {
    name: string;
    gender: '男' | '女';
    classType: DiscipleClass;
    tier: DiscipleTier;
    title?: SectTitle | null;
    rootGrade: RootGrade;
    element: '金' | '木' | '水' | '火' | '土';
    realm: RealmIndex;
    stage: number;
    age: number;
    assignedBuilding: BuildingId | 'meditate';
    traitNames: string[];
    specialDestiny?: SpecialDestinyId | null;
    equipment?: Artifact[];
    biography: string;
  },
  doctrine: SectDoctrineId
): Disciple {
  const traits = params.traitNames
    .map((n) => TRAIT_POOL.find((t) => t.name === n))
    .filter((t): t is DiscipleTrait => Boolean(t));
  const maxAge =
    88 +
    REALM_DATA[params.realm].lifespanGain +
    traits.reduce((a, t) => a + (t.lifespanBonus ?? 0), 0);
  const initEvents: DiscipleLifeEvent[] = [
    {
      id: uid('life'),
      year: 1,
      season: 0,
      text: params.biography,
    },
  ];
  if (params.specialDestiny) {
    initEvents.unshift({
      id: uid('life'),
      year: 1,
      season: 0,
      text: `天生异象！身负特殊命格【${SPECIAL_DESTINIES[params.specialDestiny].name}】。`,
    });
  }
  if (params.equipment && params.equipment.length > 0) {
    initEvents.unshift({
      id: uid('life'),
      year: 1,
      season: 0,
      text: `开山大典获赐【${params.equipment[0].rarity} · ${params.equipment[0].name}】随身护道。`,
    });
  }
  const d: Disciple = {
    id: uid('disc'),
    name: params.name,
    gender: params.gender,
    classType: params.classType,
    tier: params.tier,
    title: params.title ?? null,
    rootGrade: params.rootGrade,
    element: params.element,
    realm: params.realm,
    stage: params.stage,
    exp: Math.round(REALM_DATA[params.realm].baseMaxExp * 0.35),
    maxExp: REALM_DATA[params.realm].baseMaxExp,
    age: params.age,
    maxAge,
    loyalty: 86,
    power: 0,
    assignedBuilding: params.assignedBuilding,
    traits,
    specialDestiny: params.specialDestiny ?? null,
    equipment: params.equipment ?? [],
    injuredSeasons: 0,
    joinedYear: 1,
    biography: params.biography,
    lifeEvents: initEvents,
  };
  d.power = computeDisciplePower(d, doctrine, 1);
  return d;
}

export function createInitialSectState(
  sectName: string,
  patriarchName: string,
  doctrine: SectDoctrineId
): SectGameState {
  const cleanSect = sectName.trim() || '青云问道宗';
  const cleanPatriarch = patriarchName.trim() || '玄微子';

  const starterSword = generateArtifact('玄阶', 1, 'weapon');
  const starterTreasure = generateArtifact('玄阶', 1, 'treasure');

  const starters: Disciple[] = [
    makeStarterDisciple(
      {
        name: '沈清风',
        gender: '男',
        classType: 'sword',
        tier: 'inner',
        title: 'saint_son',
        rootGrade: '单灵根',
        element: '金',
        realm: 1,
        stage: 1,
        age: 22,
        assignedBuilding: 'arena',
        traitNames: ['天生剑骨', '勤勉苦修'],
        specialDestiny: 'heaven_chosen',
        equipment: [starterSword],
        biography: '随掌门开山的大师兄，初封宗门圣子，佩青云剑镇守演武剑坪。',
      },
      doctrine
    ),
    makeStarterDisciple(
      {
        name: '林知微',
        gender: '女',
        classType: 'talisman',
        tier: 'inner',
        title: 'saint_daughter',
        rootGrade: '天灵根',
        element: '火',
        realm: 0,
        stage: 3,
        age: 18,
        assignedBuilding: 'hall',
        traitNames: ['玲珑阵心', '风流倜傥'],
        specialDestiny: 'femme_fatale',
        biography: '天灵根绝世奇才，初封宗门圣女，距筑基境仅一步之遥。',
      },
      doctrine
    ),
    makeStarterDisciple(
      {
        name: '苏若水',
        gender: '女',
        classType: 'alchemy',
        tier: 'outer',
        rootGrade: '双灵根',
        element: '木',
        realm: 0,
        stage: 2,
        age: 19,
        assignedBuilding: 'garden',
        traitNames: ['丹心通明'],
        specialDestiny: 'ancient_reincarnate',
        biography: '精通百草药理的外门师妹，打理聚灵药园井井有条。',
      },
      doctrine
    ),
    makeStarterDisciple(
      {
        name: '陆寒渊',
        gender: '男',
        classType: 'guardian',
        tier: 'outer',
        rootGrade: '双灵根',
        element: '土',
        realm: 0,
        stage: 2,
        age: 24,
        assignedBuilding: 'forge',
        traitNames: ['体魄如山'],
        specialDestiny: 'rebel_bone',
        biography: '沉稳厚重的体修，常驻百炼器阁看守地火熔炉。',
      },
      doctrine
    ),
    makeStarterDisciple(
      {
        name: '许阿牛',
        gender: '男',
        classType: 'guardian',
        tier: 'servant',
        rootGrade: '三灵根',
        element: '土',
        realm: 0,
        stage: 1,
        age: 21,
        assignedBuilding: 'mine',
        traitNames: ['贪财好宝'],
        specialDestiny: 'underdog',
        biography: '勤快踏实的杂役弟子，在灵脉矿洞采石效率极高。',
      },
      doctrine
    ),
    makeStarterDisciple(
      {
        name: '白采薇',
        gender: '女',
        classType: 'alchemy',
        tier: 'servant',
        rootGrade: '三灵根',
        element: '木',
        realm: 0,
        stage: 1,
        age: 18,
        assignedBuilding: 'garden',
        traitNames: ['勤勉苦修'],
        specialDestiny: 'lucky_koi',
        biography: '每日清晨浇灌灵草的杂役师妹，福缘深厚，憧憬有朝一日晋升外门。',
      },
      doctrine
    ),
  ];

  const starterSigs = new Set<string>();
  const startersWithPortraits: Disciple[] = starters.map((d) => ({
    ...d,
    peakId: getDefaultPeakForClass(d.classType),
    portrait: generateUniquePortrait(starterSigs, `starter:${d.name}`, d.gender, d.classType),
  }));

  const usedNames = new Set(startersWithPortraits.map((d) => d.name));
  const candidates = generateCandidates(1, doctrine, usedNames, 4, starterSigs);

  const initial: SectGameState = {
    sectName: cleanSect,
    patriarchName: cleanPatriarch,
    doctrine,
    year: 1,
    season: 0,
    rankIndex: 0,
    dailyLuck: rollDailyLuck(),
    patriarch: createDefaultPatriarchState(),
    luckPenalty: 0,
    deathCount: 0,
    betrayalCount: 0,
    resources: {
      spiritStones: doctrine === 'commerce' ? 680 : 420,
      spiritHerbs: doctrine === 'alchemy' ? 160 : 110,
      artifactEssence: 6,
      qiPills: 5,
      foundationPills: doctrine === 'alchemy' ? 3 : 2,
      spiritCorePills: doctrine === 'alchemy' ? 1 : 0,
      longevityPills: 1,
      marrowWashPills: 0,
      tribulationPills: 0,
      enlightenmentPills: 0,
      prestige: 80,
    },
    crafting: createDefaultCraftingState(),
    buildings: {
      hall: { level: 1 },
      garden: { level: 1 },
      mine: { level: 1 },
      alchemy: { level: 1 },
      forge: { level: 1 },
      arena: { level: 1 },
      gate: { level: 1 },
    },
    disciples: startersWithPortraits,
    artifacts: [starterTreasure, generateArtifact('黄阶', 1, 'armor')],
    candidates,
    annualTrialPending: false,
    chronicle: [
      {
        id: uid('log'),
        year: 1,
        season: 0,
        category: 'SECT',
        importance: 'major',
        text: `太初元年春，掌门「${cleanPatriarch}」开山立号「${cleanSect}」，册封沈清风为圣子、林知微为圣女，百炼器阁地火初燃！`,
      },
    ],
    sectLogs: [
      {
        id: uid('log'),
        year: 1,
        season: 0,
        category: 'SECT',
        importance: 'major',
        text: `太初元年春，掌门「${cleanPatriarch}」开山立号「${cleanSect}」，册封沈清风为圣子、林知微为圣女，百炼器阁地火初燃！`,
      },
      {
        id: uid('log'),
        year: 1,
        season: 0,
        category: 'FORGE',
        importance: 'minor',
        text: '宗门库房已备好初阶法器；前往「百炼器阁」可锻造黄、玄、地、天四阶法宝，升境与秘境亦可能触发特殊命格奇遇。',
      },
    ],
    activeEvent: null,
    lastExpeditionReport: null,
    idleExpedition: createDefaultIdleExpedition(startersWithPortraits),
    peaks: createDefaultPeaks(),
    peakRelations: createInitialPeakRelations(),
    annualPeakTournamentPending: false,
    lastPeakTournamentYear: 0,
    peakTournamentHistory: [],
    activeMortalSession: null,
    mortalMirrorCooldown: 0,
    mortalMirrorHistory: [],
    ascendedCount: 0,
    totalBreakthroughs: 0,
    expeditionCooldown: 0,
  };

  const syncedInitial = reconcileSectTitles(initial, false).nextState;
  saveSectState(syncedInitial);
  return syncedInitial;
}

export function calculateSeasonalRates(state: SectGameState): {
  stonesPerSeason: number;
  herbsPerSeason: number;
  prestigePerSeason: number;
} {
  const mineWorkers = state.disciples.filter((d) => d.assignedBuilding === 'mine');
  const gardenWorkers = state.disciples.filter((d) => d.assignedBuilding === 'garden');
  const hallWorkers = state.disciples.filter((d) => d.assignedBuilding === 'hall');

  const calcWorkerOutput = (workers: Disciple[], preferred: DiscipleClass, basePerWorker: number) =>
    workers.reduce((sum, d) => {
      const matchMult = d.classType === preferred ? 1.35 : 1.0;
      const tierMult = TIER_META[d.tier].yieldMult;
      const traitMult = d.traits.reduce((m, t) => m * (t.yieldMult ?? 1), 1);
      const destinyYieldMult = d.specialDestiny
        ? (SPECIAL_DESTINIES[d.specialDestiny]?.yieldMult ?? 1)
        : 1;
      const equipYieldMult = 1 + (d.equipment ?? []).reduce((a, eq) => a + eq.yieldBonusPct, 0);
      const realmMult = 1 + d.realm * 0.28;
      const injMult = d.injuredSeasons > 0 ? 0.5 : 1;
      return (
        sum +
        basePerWorker *
          matchMult *
          tierMult *
          traitMult *
          destinyYieldMult *
          equipYieldMult *
          realmMult *
          injMult
      );
    }, 0);

  // Passive stones from equipped artifacts with '点石成金' / '聚灵天枢'
  const artifactExtraStones = state.disciples.reduce(
    (sum, d) =>
      sum +
      (d.equipment ?? []).reduce((s, a) => s + (a.skill?.extraStonesPerSeason ?? 0), 0),
    0
  );

  const peaks = getPeaksState(state);
  const jianMasterStoneBonus = peaks.jian.masterId ? 18 : 0;
  const danMasterHerbBonus = peaks.dan.masterId ? 14 : 0;
  const lingMasterPrestigeBonus = peaks.ling.masterId ? 15 : 0;

  const mineBase = 34 + state.buildings.mine.level * 26;
  const mineWorkerBonus = calcWorkerOutput(mineWorkers, 'guardian', 26);
  const stonesRaw =
    (mineBase + mineWorkerBonus) * (state.doctrine === 'commerce' ? 1.3 : 1.0) +
    artifactExtraStones +
    jianMasterStoneBonus;

  const gardenBase = 18 + state.buildings.garden.level * 14;
  const gardenWorkerBonus = calcWorkerOutput(gardenWorkers, 'alchemy', 15);
  const herbsRaw =
    (gardenBase + gardenWorkerBonus) * (state.doctrine === 'alchemy' ? 1.25 : 1.0) +
    danMasterHerbBonus;

  const saintPrestige = state.disciples.reduce(
    (sum, d) =>
      sum +
      (d.title === 'saint_son' || d.title === 'saint_daughter' ? 18 : d.title === 'elder' ? 8 : 0) +
      (d.specialDestiny ? (SPECIAL_DESTINIES[d.specialDestiny]?.prestigeBonus ?? 0) : 0),
    0
  );

  const prestigeRaw =
    8 +
    state.buildings.hall.level * 7 +
    hallWorkers.length * 6 +
    saintPrestige +
    lingMasterPrestigeBonus +
    state.disciples.filter((d) => d.realm >= 2).length * 8;

  return {
    stonesPerSeason: Math.round(stonesRaw),
    herbsPerSeason: Math.round(herbsRaw),
    prestigePerSeason: Math.round(prestigeRaw),
  };
}

/**
 * 修真经典小概率特殊事件：老爷爷苏醒 / 随身空间 / 上古传承 / 堕入魔道 / 红颜祸水 / 废柴逆袭
 * 在角色升境界（大破境/小阶段晋升）及秘境历练时触发，角色特殊命格大幅提高对应桥段触发率
 */
function maybeTriggerSpecialDestinyEvent(
  state: SectGameState,
  disciple: Disciple,
  trigger: 'breakthrough_success' | 'breakthrough_fail' | 'minor_stage' | 'expedition',
  contextLabel?: string
): ActiveSectEvent | null {
  if (state.activeEvent) return null;

  const baseChance =
    trigger === 'expedition'
      ? 0.24
      : trigger === 'breakthrough_fail'
        ? 0.22
        : trigger === 'breakthrough_success'
          ? 0.2
          : 0.06;
  const destinyBoost = disciple.specialDestiny ? 0.2 : 0;
  if (Math.random() > baseChance + destinyBoost) return null;

  type SpecialKind =
    | 'GRANDPA_RING'
    | 'PORTABLE_SPACE'
    | 'ANCIENT_INHERITANCE'
    | 'FALL_INTO_DEMON'
    | 'BEAUTY_CALAMITY'
    | 'UNDERDOG_AWAKENING'
    | 'BROKEN_ENGAGEMENT'
    | 'SIGN_IN_FORTUNE';

  const DESTINY_EVENT_POOL: Record<SpecialDestinyId, SpecialKind[]> = {
    heaven_chosen: ['GRANDPA_RING', 'PORTABLE_SPACE', 'ANCIENT_INHERITANCE', 'SIGN_IN_FORTUNE'],
    underdog: ['UNDERDOG_AWAKENING', 'UNDERDOG_AWAKENING', 'BROKEN_ENGAGEMENT', 'GRANDPA_RING'],
    broken_engagement: ['BROKEN_ENGAGEMENT', 'BROKEN_ENGAGEMENT', 'UNDERDOG_AWAKENING', 'GRANDPA_RING'],
    sign_in_blessed: ['SIGN_IN_FORTUNE', 'SIGN_IN_FORTUNE', 'PORTABLE_SPACE'],
    transmigrator: ['SIGN_IN_FORTUNE', 'PORTABLE_SPACE', 'ANCIENT_INHERITANCE'],
    system_host: ['SIGN_IN_FORTUNE', 'SIGN_IN_FORTUNE', 'GRANDPA_RING', 'ANCIENT_INHERITANCE'],
    ancient_reincarnate: ['ANCIENT_INHERITANCE', 'ANCIENT_INHERITANCE', 'GRANDPA_RING'],
    reborn_emperor: ['ANCIENT_INHERITANCE', 'BROKEN_ENGAGEMENT', 'SIGN_IN_FORTUNE'],
    hidden_boss: ['ANCIENT_INHERITANCE', 'SIGN_IN_FORTUNE', 'PORTABLE_SPACE'],
    revenge_returner: ['BROKEN_ENGAGEMENT', 'FALL_INTO_DEMON', 'ANCIENT_INHERITANCE'],
    supreme_bone: ['ANCIENT_INHERITANCE', 'UNDERDOG_AWAKENING', 'BEAUTY_CALAMITY'],
    chaos_body: ['UNDERDOG_AWAKENING', 'UNDERDOG_AWAKENING', 'ANCIENT_INHERITANCE'],
    innate_sword_embryo: ['ANCIENT_INHERITANCE', 'GRANDPA_RING', 'SIGN_IN_FORTUNE'],
    alchemy_saint_reborn: ['GRANDPA_RING', 'GRANDPA_RING', 'PORTABLE_SPACE'],
    lucky_koi: ['PORTABLE_SPACE', 'SIGN_IN_FORTUNE', 'SIGN_IN_FORTUNE'],
    femme_fatale: ['BEAUTY_CALAMITY', 'BEAUTY_CALAMITY', 'PORTABLE_SPACE'],
    ice_fairy: ['BEAUTY_CALAMITY', 'ANCIENT_INHERITANCE', 'PORTABLE_SPACE'],
    celestial_cauldron: ['BEAUTY_CALAMITY', 'BEAUTY_CALAMITY', 'PORTABLE_SPACE'],
    ruthless_dao: ['FALL_INTO_DEMON', 'ANCIENT_INHERITANCE', 'ANCIENT_INHERITANCE'],
    rebel_bone: ['FALL_INTO_DEMON', 'FALL_INTO_DEMON', 'BROKEN_ENGAGEMENT'],
    demonic_seed: ['FALL_INTO_DEMON', 'FALL_INTO_DEMON', 'FALL_INTO_DEMON', 'ANCIENT_INHERITANCE'],
    steady_old_six: ['PORTABLE_SPACE', 'SIGN_IN_FORTUNE', 'PORTABLE_SPACE'],
    lone_star: ['FALL_INTO_DEMON', 'ANCIENT_INHERITANCE', 'UNDERDOG_AWAKENING'],
    villain_heir: ['BROKEN_ENGAGEMENT', 'BEAUTY_CALAMITY', 'FALL_INTO_DEMON'],
  };

  const dest = disciple.specialDestiny;
  const pool: SpecialKind[] = dest ? [...DESTINY_EVENT_POOL[dest]] : ['GRANDPA_RING', 'PORTABLE_SPACE', 'ANCIENT_INHERITANCE', 'SIGN_IN_FORTUNE'];
  if (!dest) {
    if (trigger === 'breakthrough_fail' || trigger === 'expedition') {
      pool.push('FALL_INTO_DEMON');
    }
    if (disciple.rootGrade === '伪灵根' || disciple.rootGrade === '三灵根') {
      pool.push('UNDERDOG_AWAKENING', 'BROKEN_ENGAGEMENT');
    }
  }

  const chosenKind = pick(pool);
  const destinyBadge = dest ? `【${SPECIAL_DESTINIES[dest].name}】` : '';
  const sceneText =
    trigger === 'expedition'
      ? `在「${contextLabel ?? '秘境'}」历练归途`
      : trigger === 'breakthrough_fail'
        ? `冲击「${contextLabel ?? '高境'}」受挫心神震荡之际`
        : `修为破境晋升「${contextLabel ?? getRealmDisplay(disciple.realm, disciple.stage)}」之时`;

  if (chosenKind === 'GRANDPA_RING') {
    return {
      id: uid('evt'),
      kind: 'GRANDPA_RING',
      title: '奇遇 · 残戒老爷爷苏醒',
      subtitle: `天命奇缘 · ${destinyBadge || '罕世机缘'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，佩于指间的一枚黯淡古戒骤然吸纳天地灵气，一缕白须苍苍的上古残魂飘然而出，轻抚长须笑道：“小家伙灵脉颇合老夫眼缘，可愿拜入老夫门下，借我药道丹火为你洗髓伐骨？”`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'accept_master',
          label: '诚心拜师并奉上温魂灵石（消耗 80 灵石）',
          hint: `${disciple.name} 灵根蜕变升阶、获「药老亲传」特性、修为 +120，并得古戒遗宝 ×1`,
          costStones: 80,
        },
        {
          id: 'trade_secret',
          label: '虚与委蛇，先请教一卷上古炼丹秘录',
          hint: '不耗灵石，宗门立即获 筑基破境丹 ×2、声望 +35，该弟子修为 +55',
        },
        {
          id: 'seal_ring',
          label: '谨防夺舍隐患，以宗门镇魂符封印古戒',
          hint: '稳妥护道，忠心 +15、修为 +40，并将古戒炼化得 90 灵石',
        },
      ],
    };
  }

  if (chosenKind === 'PORTABLE_SPACE') {
    return {
      id: uid('evt'),
      kind: 'PORTABLE_SPACE',
      title: '奇遇 · 觉醒随身灵田空间',
      subtitle: `天命奇缘 · ${destinyBadge || '须弥芥子'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，一滴精血无意渗入贴身玉坠，竟于识海辟出一方十亩「须弥灵田空间」！空间内灵泉叮咚、流速远胜外界，遍地皆是年份惊人的千年灵药！`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'cultivate_space',
          label: '投入灵草温养灵泉，彻底炼化空间（消耗 40 灵草）',
          hint: `宗门获 灵草 +160、延寿丹 ×1；${disciple.name} 获「随身灵境」特性、寿元 +20`,
          costHerbs: 40,
        },
        {
          id: 'harvest_quiet',
          label: '低调采摘初生仙草上缴宗门宝库',
          hint: '不耗资源，立即收获 灵草 +95、灵石 +120，该弟子修为 +65',
        },
      ],
    };
  }

  if (chosenKind === 'ANCIENT_INHERITANCE') {
    return {
      id: uid('evt'),
      kind: 'ANCIENT_INHERITANCE',
      title: '奇遇 · 获上古大能传承',
      subtitle: `大道机缘 · ${destinyBadge || '古圣遗泽'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，灵台共鸣竟引动埋藏地底万年的上古洞府禁制！一座刻满星河道纹的石碑浮现眼前，内藏大能毕生道统与一柄尘封古兵！`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'inherit_full',
          label: '布阵护法，令其独承上古完整道统（消耗 120 灵石）',
          hint: `${disciple.name} 获「上古道统」特性、修为 +140，并夺【地阶/天阶】古宝 ×1`,
          costStones: 120,
        },
        {
          id: 'share_sect',
          label: '拓印石碑道纹入藏经阁，惠泽全宗',
          hint: '不耗资源，全宗门人修为 +45，宗门声望 +60，另获 筑基破境丹 ×1',
        },
      ],
    };
  }

  if (chosenKind === 'FALL_INTO_DEMON') {
    return {
      id: uid('evt'),
      kind: 'FALL_INTO_DEMON',
      title: '劫难 · 心魔噬魂，堕入魔道',
      subtitle: `心魔大劫 · ${destinyBadge || '正邪一线'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，双瞳骤然化作血红，滚滚黑煞魔气冲破静室屋瓦！其神魂正被太古心魔蛊惑，咆哮着“顺我者昌，逆天成魔”，正邪抉择仅在一念之间！`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'embrace_demon',
          label: '顺应魔心，许其以杀证道化作魔道护法',
          hint: `获「太古魔躯」特性（战力大增）、修为 +150，但忠诚 -18 且宗门声望 -35`,
        },
        {
          id: 'suppress_demon',
          label: '掌门亲赴护法，耗灵石布清心阵斩魔（消耗 100 灵石）',
          hint: `斩灭心魔！获「斩魔道心」特性（破境 +10%）、忠诚拉满、修为 +60`,
          costStones: 100,
        },
        {
          id: 'let_meditate',
          label: '暂封灵脉，送入思过崖面壁自省',
          hint: '不耗灵石，虽负伤调养 2 季，但守住本心不堕魔道，声望 +15',
        },
      ],
    };
  }

  if (chosenKind === 'BEAUTY_CALAMITY') {
    const sectPower = computeSectTotalPower(state);
    const enemyPower = Math.round(Math.max(280, sectPower * 0.92));
    return {
      id: uid('evt'),
      kind: 'BEAUTY_CALAMITY',
      title: '奇缘 · 红颜劫起，强敌登门',
      subtitle: `红尘情劫 · ${destinyBadge || '倾城风波'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，绝世容颜与仙姿灵韵远播千里！邻域「合欢霸主宗」纨绔少主竟携众堵门，嚣张掷下聘书欲强纳为道侣！（来敌预估战力 ${enemyPower}，我宗战力 ${sectPower}）`,
      involvedDiscipleIds: [disciple.id],
      recommendedPower: enemyPower,
      choices: [
        {
          id: 'defend_sect',
          label: `护短到底！全宗亮剑迎战登门恶客（我宗战力 ${sectPower}）`,
          hint:
            sectPower >= enemyPower
              ? '战力占优：大败强敌夺得地阶法器 ×1、灵石 +220、声望 +85，忠心拉满'
              : '强敌势大：奋力击退但消耗颇重，该弟子感激奋进修为 +70、声望 +30',
        },
        {
          id: 'negotiate_gift',
          label: '长老出面周旋，以厚礼退婚化解恩怨（消耗 90 灵石）',
          hint: '避免血战，换回延寿丹 ×1 与 灵草 +70，山门相安无事',
          costStones: 90,
        },
        {
          id: 'cold_refuse',
          label: '令其闭死关谢客，冷颜断绝红尘',
          hint: `${disciple.name} 顿悟「红颜剑心」特性、修为 +90，但宗门暂损声望 -15`,
        },
      ],
    };
  }

  if (chosenKind === 'BROKEN_ENGAGEMENT') {
    return {
      id: uid('evt'),
      kind: 'BROKEN_ENGAGEMENT',
      title: '逆袭 · 豪门退婚，立下三年之约',
      subtitle: `退婚打脸 · ${destinyBadge || '莫欺少年穷'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，昔日指腹为婚的世家天骄竟携重礼登门退婚，言辞轻蔑称二人仙凡殊途！满座宾客窃窃私语，${disciple.name} 紧握双拳，正待掌门定夺！`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'three_year_oath',
          label: '当众撕毁婚书！立下三年之约誓必打脸',
          hint: `${disciple.name} 战意焚天获「三年之约」特性（战力 +45 · 修炼 +20%）、修为 +120，宗门声望 +55`,
        },
        {
          id: 'demand_compensation',
          label: '狮子大开口，索要天价退婚赔礼',
          hint: '实惠至上！当场获赔 灵石 +220 与 【地阶】法器 ×1，该弟子修为 +50',
        },
        {
          id: 'silent_resolve',
          label: '冷笑收书，叮嘱其韬光养晦厚积薄发',
          hint: `${disciple.name} 道心大定，忠诚拉满、修为 +110，灵根稳固提升 1 阶`,
        },
      ],
    };
  }

  if (chosenKind === 'SIGN_IN_FORTUNE') {
    return {
      id: uid('evt'),
      kind: 'SIGN_IN_FORTUNE',
      title: '奇遇 · 禁地签到，天道赐宝',
      subtitle: `气运打卡 · ${destinyBadge || '天降横财'}`,
      description: `${disciple.name}${destinyBadge}${sceneText}，途经一处灵气稀薄的破败古碑，心血来潮驻足一拜，冥冥中竟响起天道玄音“此地签到成功”，半空凭空落下万丈瑞霞与一只紫金宝箱！`,
      involvedDiscipleIds: [disciple.id],
      choices: [
        {
          id: 'claim_treasure',
          label: '令其现场炼化天道宝箱（消耗 60 灵石护法）',
          hint: `${disciple.name} 获「天道眷顾」特性、修为 +120，并开出【地阶/天阶】法宝 ×1`,
          costStones: 60,
        },
        {
          id: 'donate_sect',
          label: '将天道瑞气引入护山大阵，资源尽归宗门',
          hint: '不耗灵石，宗门立即获 灵石 +180、灵草 +120、筑基丹 ×2、声望 +55',
        },
      ],
    };
  }

  return {
    id: uid('evt'),
    kind: 'UNDERDOG_AWAKENING',
    title: '逆袭 · 三十年河东，废柴洗髓',
    subtitle: `逆天改命 · ${destinyBadge || '莫欺少年穷'}`,
    description: `${disciple.name}${destinyBadge}${sceneText}，昔日遭人轻视的驳杂经脉骤然发出雷鸣！体内尘封的荒古战血竟在绝境中彻底沸腾，隐有逆天洗髓、一飞冲天之势！`,
    involvedDiscipleIds: [disciple.id],
    choices: [
      {
        id: 'ignite_bloodline',
        label: '倾力相助！引动灵石灵液为其引雷洗髓（消耗 90 灵石）',
        hint: `${disciple.name} 灵根连升 2 阶！获「逆天改命」特性、寿元 +15、修为直逼圆满`,
        costStones: 90,
      },
      {
        id: 'steady_temper',
        label: '戒骄戒躁，循序渐进稳固新血脉',
        hint: `不耗灵石，灵根提升 1 阶、修为 +100、忠诚 +15、宗门声望 +40`,
      },
    ],
  };
}

function createChildBirthEvent(
  state: SectGameState,
  parentA: Disciple,
  parentB: Disciple
): ActiveSectEvent {
  const father = parentA.gender === '男' ? parentA : parentB.gender === '男' ? parentB : parentA;
  const surname = father.name.slice(0, 1) || pick(SURNAMES);
  const gender: '男' | '女' = Math.random() < 0.5 ? '男' : '女';
  const usedNames = new Set(state.disciples.map((d) => d.name));

  let childName = `${surname}${pick(gender === '男' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES)}`;
  for (let i = 0; i < 15; i++) {
    const cand = `${surname}${pick(gender === '男' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES)}`;
    if (!usedNames.has(cand)) {
      childName = cand;
      break;
    }
  }

  const classes: DiscipleClass[] = ['sword', 'alchemy', 'talisman', 'guardian'];
  const classPool: DiscipleClass[] = [parentA.classType, parentB.classType, ...classes];
  const classType = pick(classPool);
  const elements: Array<'金' | '木' | '水' | '火' | '土'> = ['金', '木', '水', '火', '土'];
  const element = pick([parentA.element, parentB.element, ...elements]);

  // Determine whether the newborn has a spirit root (~62% base, up to ~78% for gifted parents)
  const parentRootAvg = (ROOT_MULTIPLIER[parentA.rootGrade] + ROOT_MULTIPLIER[parentB.rootGrade]) / 2;
  const spiritRootChance = Math.min(0.78, Math.max(0.55, 0.56 + (parentRootAvg - 0.9) * 0.16));
  const hasSpiritRoot = Math.random() < spiritRootChance;

  let rootGrade: RootGrade | undefined;
  let traits: DiscipleTrait[] = [];
  let specialDestiny: SpecialDestinyId | null = null;

  if (hasSpiritRoot) {
    const geneticBoost = Math.max(0, (parentRootAvg - 1.0) * 0.14);
    const roll = Math.random() + geneticBoost;
    if (roll > 1.02) rootGrade = '天灵根';
    else if (roll > 0.82) rootGrade = '单灵根';
    else if (roll > 0.52) rootGrade = '双灵根';
    else if (roll > 0.24) rootGrade = '三灵根';
    else rootGrade = '伪灵根';

    const t1 = pick(TRAIT_POOL);
    let t2 = pick(TRAIT_POOL);
    if (t2.name === t1.name) {
      t2 = TRAIT_POOL[(TRAIT_POOL.indexOf(t1) + 1) % TRAIT_POOL.length];
    }
    traits = rootGrade === '天灵根' || rootGrade === '单灵根' ? [t1, t2] : [t1];
    specialDestiny = rollSpecialDestiny(rootGrade, gender, classType);
  }

  const childSigs = collectPortraitSignatures(state.disciples, state.candidates);
  const childData: BornChildInfo = {
    name: childName,
    gender,
    classType,
    element,
    hasSpiritRoot,
    rootGrade,
    traits,
    specialDestiny,
    parentNames: [parentA.name, parentB.name],
    parentIds: [parentA.id, parentB.id],
    portrait: generateUniquePortrait(childSigs, `child:${childName}:${state.year}`, gender, classType),
  };

  const childWord = gender === '男' ? '麟儿' : '千金';

  if (hasSpiritRoot && rootGrade) {
    const destinyLabel = specialDestiny
      ? `，更显露罕世命格【${SPECIAL_DESTINIES[specialDestiny].name}】`
      : '';
    const traitLabel = traits.map((t) => t.name).join(' · ');
    const isFull = state.disciples.length >= getDiscipleCap(state);

    return {
      id: uid('evt'),
      kind: 'CHILD_BIRTH',
      title: `宗门喜讯 · 道侣喜得${childWord}`,
      subtitle: '宗门轶事 · 血脉测灵',
      description: `喜鹊登枝！道侣 ${parentA.name} 与 ${parentB.name} 诞下一名${childWord}，取名「${childName}」。经大殿测灵碑检验，此子竟身怀「${rootGrade}（${element}）」且天生契合${CLASS_META[classType].label}（词条：${traitLabel}）${destinyLabel}！掌门是否将其留在门派内悉心培养？`,
      involvedDiscipleIds: [parentA.id, parentB.id],
      childData,
      choices: [
        {
          id: 'keep_in_sect',
          label: isFull
            ? `编制已满，暂记仙籍送往附庸仙族寄养（${childName} · ${rootGrade}）`
            : `收入山门悉心培养！（${childName} · ${rootGrade} · 6岁入道）`,
          hint: isFull
            ? '当前门人已达上限，暂寄附庸仙族并获宗门声望 +35、父母忠心 +10'
            : `立即作为本门幼徒加入宗门（属性已随机生成），父母忠心拉满，宗门声望 +25`,
        },
        {
          id: 'send_away',
          label: '不入仙途，送往世俗凡间自生自灭',
          hint: '不占用宗门编制，该子嗣归入凡尘，父母心中略生唏嘘',
        },
      ],
    };
  }

  return {
    id: uid('evt'),
    kind: 'CHILD_BIRTH',
    title: '仙凡殊途 · 道侣诞下凡胎',
    subtitle: '宗门轶事 · 测灵无果',
    description: `道侣 ${parentA.name} 与 ${parentB.name} 喜得一名${childWord}，取名「${childName}」。然抱至宗门测灵碑前，碑面却黯淡无光——竟是无灵根凡胎，此生无缘引气入体、注定无法修仙。掌门将如何处置？`,
    involvedDiscipleIds: [parentA.id, parentB.id],
    childData,
    choices: [
      {
        id: 'leave_to_fate',
        label: '仙门不留凡人，送下山门任其自生自灭',
        hint: '不耗灵石，无灵根孩童离山入凡尘，父母略感怅然（忠心 -4）',
      },
      {
        id: 'give_allowance',
        label: '赐些凡俗盘缠送下山安顿田宅（消耗 20 灵石）',
        hint: '无灵根孩童离山入世安享富贵，父母感念掌门仁厚（忠心 +8，声望 +10）',
        costStones: 20,
      },
    ],
  };
}

function createDemonRaidEvent(state: SectGameState): ActiveSectEvent {
  const totalPower = computeSectTotalPower(state);
  const raidPower = Math.round(Math.max(240, totalPower * (0.78 + Math.random() * 0.36)));
  const odds = evaluateDemonRaidOdds(state, raidPower);
  const enemyFactions = [
    { name: '黑风教', leader: '血煞长老', title: '魔道叩山 · 黑风教来犯' },
    { name: '幽冥鬼宗', leader: '白骨护法', title: '阴云压境 · 幽冥鬼宗叩关' },
    { name: '赤血魔门', leader: '赤炼堂主', title: '外敌入侵 · 赤血魔门掠脉' },
  ];
  const foe = pick(enemyFactions);
  const winPct = Math.round(odds.winChance * 100);
  return {
    id: uid('evt'),
    kind: 'DEMON_RAID',
    title: foe.title,
    subtitle: '外敌入侵 · 护山之战',
    description: `黑云压境！魔道「${foe.name}」${foe.leader}率众围堵接引山门，叫嚣若不献上灵石供奉，便要踏平「${state.sectName}」夺取灵脉！胜负将综合全宗战力、门人平均忠诚度与今日天机运势判定。`,
    involvedDiscipleIds: [],
    recommendedPower: raidPower,
    choices: [
      {
        id: 'fight',
        label: `开启护山剑阵，全宗迎战（预估胜率 ${winPct}%）`,
        hint: `综合战力 ${odds.effectivePower} vs 敌军 ${raidPower}（忠诚 ${
          odds.loyaltyBonusPct >= 0 ? `+${odds.loyaltyBonusPct}%` : `${odds.loyaltyBonusPct}%`
        } · 运势 ${odds.luckBonusPct >= 0 ? `+${odds.luckBonusPct}%` : `${odds.luckBonusPct}%`}）`,
      },
      {
        id: 'pay',
        label: '暂避锋芒，交出 140 灵石买路钱',
        hint: '保全门人平安，但宗门声望 -25，门人略感憋屈（忠心 -2）',
        costStones: 140,
      },
    ],
  };
}

function createGateChallengeEvent(state: SectGameState): ActiveSectEvent {
  const sorted = state.disciples
    .slice()
    .sort((a, b) => computeDisciplePower(b, state.doctrine, state.buildings.arena.level) - computeDisciplePower(a, state.doctrine, state.buildings.arena.level));
  const topDisc = sorted[0];
  const topPower = topDisc
    ? computeDisciplePower(topDisc, state.doctrine, state.buildings.arena.level)
    : 120;

  const rivalTemplates: Array<{
    sectName: string;
    title: string;
    classType: DiscipleClass;
    element: '金' | '木' | '水' | '火' | '土';
    gender: '男' | '女';
    taunt: string;
  }> = [
    {
      sectName: '天剑阁',
      title: '真传剑首',
      classType: 'sword',
      element: '金',
      gender: '男',
      taunt: `「听闻『${state.sectName}』近来颇有些名头？今日我持三尺青锋登门踢馆，可敢遣一门人与我演武台上一较高下！」`,
    },
    {
      sectName: '血刀门',
      title: '狂刀少主',
      classType: 'guardian',
      element: '火',
      gender: '男',
      taunt: `「区区小派也敢自立山门？若无人敢接我三刀，今日便请掌门亲手摘下山门匾额！」`,
    },
    {
      sectName: '玄阴谷',
      title: '寒月圣女',
      classType: 'talisman',
      element: '水',
      gender: '女',
      taunt: `「久仰贵宗术法精妙，特来讨教一二。若是门下无人敢应战，往后见我玄阴谷弟子还请退避三舍。」`,
    },
    {
      sectName: '烈阳宗',
      title: '赤炎真传',
      classType: 'alchemy',
      element: '火',
      gender: '男',
      taunt: `「同辈论道，胜者为尊！贵宗若能接住我一式离火诀，我便奉上灵石精金赔罪！」`,
    },
    {
      sectName: '青冥剑派',
      title: '冷月剑姬',
      classType: 'sword',
      element: '木',
      gender: '女',
      taunt: `「山门碑石虽新，不知门下剑锋利否？请贵宗择一得意门生登台印证大道！」`,
    },
  ];
  const tpl = pick(rivalTemplates);
  const surname = pick(SURNAMES);
  const given = tpl.gender === '男' ? pick(MALE_GIVEN_NAMES) : pick(FEMALE_GIVEN_NAMES);
  const name = `${surname}${given}`;
  const realmIdx = topDisc ? topDisc.realm : 0;
  const stageIdx = topDisc ? topDisc.stage : 2;
  const challengerPower = Math.round(Math.max(85, topPower * (0.76 + Math.random() * 0.36)));

  const portrait = generateUniquePortrait(
    collectPortraitSignatures(state.disciples, state.candidates),
    `challenger:${name}:${state.year}:${state.season}`,
    tpl.gender,
    tpl.classType
  );

  const challengerData: GateChallengerInfo = {
    name,
    sectName: tpl.sectName,
    title: tpl.title,
    realmLabel: getRealmDisplay(realmIdx, stageIdx),
    gender: tpl.gender,
    classType: tpl.classType,
    element: tpl.element,
    power: challengerPower,
    taunt: tpl.taunt,
    portrait,
  };

  return {
    id: uid('evt'),
    kind: 'GATE_CHALLENGE',
    title: `踢山门 · ${tpl.sectName}${tpl.title}叫阵`,
    subtitle: '宗门挑战 · 择徒应战',
    description: `山门钟声骤响！「${tpl.sectName}」${tpl.title}【${name}】（${challengerData.realmLabel} · 战力 ${challengerPower}）孤身立于山门石阶之上，掷下战书高呼踢馆。请掌门挑选一名弟子登台迎战，扬我宗威！`,
    involvedDiscipleIds: topDisc ? [topDisc.id] : [],
    recommendedPower: challengerPower,
    challengerData,
    choices: [
      {
        id: 'accept_duel',
        label: '择选门下弟子登台迎战',
        hint: '胜出可得巨额声望、灵石、器魂精金与弟子永久战力精进；落败则弟子负伤且折损声望',
      },
      {
        id: 'decline',
        label: '紧闭山门，暂避锋芒',
        hint: '免于流血负伤，但宗门沦为笑柄（声望 -30，全体忠心 -3）',
      },
    ],
  };
}

function maybeTriggerSectEvent(state: SectGameState): ActiveSectEvent | null {
  if (state.activeEvent) return state.activeEvent;
  if (state.year === 1 && state.season < 2) return null;

  // 1. 外敌入侵概率提升 +20%（独立判定，确保整体触发频率显著高于旧版 ~5%）
  if (Math.random() < 0.25) {
    return createDemonRaidEvent(state);
  }

  // 2. 踢山门挑战事件（独立判定 ~15%）
  if (state.disciples.length > 0 && Math.random() < 0.15) {
    return createGateChallengeEvent(state);
  }

  // 3. 诸峰爱恨情仇矛盾事件（两峰关系越紧张触发概率越高）
  const relations = getPeakRelations(state);
  const hasTensePeaks = relations.some((r) => r.affinity <= -15);
  if (state.disciples.length >= 2 && Math.random() < (hasTensePeaks ? 0.18 : 0.1)) {
    const peakEvt = createPeakConflictEvent(state);
    if (peakEvt) return peakEvt;
  }

  if (Math.random() > 0.3) return null;

  // Check married couples for childbirth event first
  const seenCouples = new Set<string>();
  const couples: Array<[Disciple, Disciple]> = [];
  for (const d of state.disciples) {
    if (!d.partnerId) continue;
    const partner = state.disciples.find((x) => x.id === d.partnerId);
    if (!partner) continue;
    const key = [d.id, partner.id].sort().join(':');
    if (seenCouples.has(key)) continue;
    seenCouples.add(key);
    couples.push([d, partner]);
  }

  if (couples.length > 0 && Math.random() < 0.34) {
    const [pA, pB] = pick(couples);
    return createChildBirthEvent(state, pA, pB);
  }

  const aliveSingles = state.disciples.filter((d) => !d.partnerId && d.realm < 5);

  if (aliveSingles.length >= 2 && Math.random() < 0.28) {
    const a = aliveSingles[0];
    const b = aliveSingles.find((d) => d.id !== a.id && d.gender !== a.gender) ?? aliveSingles[1];
    return {
      id: uid('evt'),
      kind: 'ROMANCE_PROPOSAL',
      title: '红尘情缘 · 弟子私定终身',
      subtitle: '宗门轶事 · 掌门裁决',
      description: `月下灵田旁，${a.name} 与 ${b.name} 互赠定情玉佩，今日鼓起勇气跪于大殿之外，恳请掌门准许二人结为道侣，共参大道！`,
      involvedDiscipleIds: [a.id, b.id],
      choices: [
        {
          id: 'bless',
          label: '准奏并赐丹贺喜（消耗 60 灵石）',
          hint: '二人结为道侣，彼此忠心拉满，此后每季双修修为 +25%，宗门传为美谈',
          costStones: 60,
        },
        {
          id: 'forbid',
          label: '棒打鸳鸯，责令分峰面壁',
          hint: '二人心境震荡忠心下降，但断绝杂念后各自修为立即 +45',
        },
        {
          id: 'allow_quiet',
          label: '顺其自然，准许结缘',
          hint: '不耗灵石，二人结为道侣，修为稳步共进',
        },
      ],
    };
  }

  const roll = Math.random();
  if (roll < 0.52) {
    return {
      id: uid('evt'),
      kind: 'ANCIENT_RECIPE',
      title: '云游器师 · 兜售上古玉匣',
      subtitle: '坊市奇遇 · 机缘抉择',
      description:
        '一位白发游方器师行至山门，奉上一只篆刻古纹的灵匣，称内藏两枚「筑基破境丹」与一件尘封灵宝，愿以 160 灵石结缘。',
      involvedDiscipleIds: [],
      choices: [
        {
          id: 'buy',
          label: '倾囊买下（消耗 160 灵石）',
          hint: '立即获得 筑基丹 ×2 与 随机地阶法器 ×1',
          costStones: 160,
        },
        {
          id: 'decline',
          label: '婉言谢绝，赠茶相送',
          hint: '保留灵石，器师赞你宗门有礼，声望 +15',
        },
      ],
    };
  }

  const lucky = pick(state.disciples);
  return {
    id: uid('evt'),
    kind: 'MOUNTAIN_ENLIGHTENMENT',
    title: '紫气东来 · 仙峰顿悟异象',
    subtitle: '天降祥瑞 · 宗门奇遇',
    description: `清晨云海翻涌，一道紫气垂落演武剑坪！${lucky.name} 似有所感，周身灵气剧烈沸腾，隐有顿悟之兆。`,
    involvedDiscipleIds: [lucky.id],
    choices: [
      {
        id: 'focus_one',
        label: `以灵草聚阵，全力护法助 ${lucky.name} 顿悟（消耗 35 灵草）`,
        hint: `${lucky.name} 修为暴涨 +110，声望 +25`,
        costHerbs: 35,
      },
      {
        id: 'share_all',
        label: '敲响晨钟，令全宗弟子共沐紫气',
        hint: '不耗资源，全体弟子修为 +32，声望 +15',
      },
    ],
  };
}

export function advanceSeason(state: SectGameState): {
  nextState: SectGameState;
  popups: MapYieldPopup[];
} {
  const nextSeasonRaw = state.season + 1;
  const isNewYear = nextSeasonRaw >= 4;
  const nextYear = isNewYear ? state.year + 1 : state.year;
  const nextSeason = (isNewYear ? 0 : nextSeasonRaw) as SeasonIndex;

  const rates = calculateSeasonalRates(state);
  const newLogs: ChronicleEntry[] = [];
  const popups: MapYieldPopup[] = [
    { id: uid('pop'), buildingId: 'mine', text: `+${rates.stonesPerSeason} 灵石`, tone: 'gold' },
    { id: uid('pop'), buildingId: 'garden', text: `+${rates.herbsPerSeason} 灵草`, tone: 'jade' },
    { id: uid('pop'), buildingId: 'hall', text: `+${rates.prestigePerSeason} 声望`, tone: 'gold' },
  ];

  const arenaSpeedBonus = 1 + (state.buildings.arena.level - 1) * 0.14;
  const hallSpeedBonus = 1 + (state.buildings.hall.level - 1) * 0.08;
  const elderCount = state.disciples.filter((d) => d.title === 'elder').length;
  const elderSectCultMult = 1 + elderCount * 0.08;

  const topTenMap = new Map<string, number>();
  getTopTenDisciples(state).forEach((entry) => {
    topTenMap.set(entry.disciple.id, entry.cultBonusPct / 100);
  });

  // Auto-brew Qi Pill (or Spirit Core Pill at Lv.3+) occasionally if alchemy has workers
  const alchemyWorkers = state.disciples.filter((d) => d.assignedBuilding === 'alchemy');
  const craftingState = getCraftingState(state);
  let bonusQiPills = 0;
  let bonusSpiritCorePills = 0;
  let herbsUsedByAlchemy = 0;
  if (alchemyWorkers.length > 0 && state.resources.spiritHerbs + rates.herbsPerSeason >= 25) {
    if (Math.random() < 0.45 + state.buildings.alchemy.level * 0.08) {
      if (state.buildings.alchemy.level >= 3 && Math.random() < 0.32) {
        bonusSpiritCorePills = 1;
        herbsUsedByAlchemy = 32;
        popups.push({ id: uid('pop'), buildingId: 'alchemy', text: '成丹 凝元金丹 +1', tone: 'jade' });
      } else {
        bonusQiPills = 1;
        herbsUsedByAlchemy = 18;
        popups.push({ id: uid('pop'), buildingId: 'alchemy', text: '成丹 聚气丹 +1', tone: 'jade' });
      }
    }
  }

  // Forge workers passively refine Artifact Essence & occasionally forge a free bonus artifact!
  const forgeWorkers = state.disciples.filter((d) => d.assignedBuilding === 'forge');
  const passiveEssenceGain =
    forgeWorkers.length > 0
      ? Math.max(1, Math.round(forgeWorkers.length * 0.75 + state.buildings.forge.level * 0.45))
      : 0;
  if (passiveEssenceGain > 0) {
    popups.push({
      id: uid('pop'),
      buildingId: 'forge',
      text: `淬炼精金 +${passiveEssenceGain}`,
      tone: 'gold',
    });
  }
  const newlyAutoForged: Artifact[] = [];
  if (forgeWorkers.length > 0 && Math.random() < 0.18 + state.buildings.forge.level * 0.05) {
    const autoRarity: ArtifactRarity =
      state.buildings.forge.level >= 4 && Math.random() < 0.34
        ? '地阶'
        : Math.random() < 0.65
          ? '玄阶'
          : '黄阶';
    const flameCfg = getSpiritFlameConfig(craftingState.spiritFlameLevel);
    const forgeRankCfg =
      FORGE_MASTERY_RANKS[craftingState.forgeMasteryRank] ?? FORGE_MASTERY_RANKS[0];
    const art = generateArtifact(autoRarity, nextYear, undefined, {
      qualityLuckBonus: forgeRankCfg.qualityBonus + flameCfg.forgeQualityBonus,
    });
    newlyAutoForged.push(art);
    popups.push({ id: uid('pop'), buildingId: 'forge', text: `成器 ${art.name}`, tone: 'gold' });
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'FORGE',
      importance: autoRarity === '地阶' ? 'major' : 'minor',
      text: `百炼器阁驻守弟子借地火余温锻成【${art.rarity}·${art.quality ?? '良品'}·${art.name}】，已收入宗门宝库！`,
    });
  }

  const updatedDisciples: Disciple[] = [];
  const minorAdvancedIds: string[] = [];
  let diedCount = 0;
  let betrayedCount = 0;
  let stolenStones = 0;
  let patriarchExpGain = 0;
  const recoveredArtifacts: Artifact[] = [];

  for (const d of state.disciples) {
    const nextAge = isNewYear ? d.age + 1 : d.age;
    const effectiveMaxAge = getEffectiveMaxAge(d);
    if (d.realm < 5 && nextAge >= effectiveMaxAge) {
      diedCount += 1;
      if (d.equipment && d.equipment.length > 0) {
        recoveredArtifacts.push(...d.equipment);
      }
      popups.push({
        id: uid('pop'),
        buildingId: 'hall',
        text: `${d.name} 坐化 · 气运-${LUCK_PENALTY_DEATH}`,
        tone: 'crimson',
      });
      newLogs.push({
        id: uid('log'),
        year: nextYear,
        season: nextSeason,
        category: 'CRISIS',
        importance: 'major',
        text: `噩耗：${d.name}（${getRealmDisplay(d.realm, d.stage)}）寿元耗尽坐化，随身法器已妥善回收，宗门气运受损 -${LUCK_PENALTY_DEATH}。`,
      });
      continue;
    }

    // 桀骜命格无尊位且未结缘时略有异心波动
    let nextLoyalty = d.loyalty;
    if (
      (d.specialDestiny === 'rebel_bone' || d.specialDestiny === 'demonic_seed') &&
      !d.title &&
      !d.partnerId &&
      nextLoyalty > 42 &&
      Math.random() < 0.35
    ) {
      nextLoyalty = Math.max(30, nextLoyalty - 3);
    }

    // 低忠诚弟子叛逃判定（宗门至少保留1名弟子）
    const remainingPool = state.disciples.length - diedCount - betrayedCount;
    if (remainingPool > 1 && nextLoyalty <= 55) {
      const baseBetrayChance =
        nextLoyalty <= 35 ? 0.24 : nextLoyalty <= 46 ? 0.12 : 0.05;
      const destinyRisk =
        d.specialDestiny === 'rebel_bone' || d.specialDestiny === 'demonic_seed' ? 0.08 : 0;
      if (Math.random() < baseBetrayChance + destinyRisk) {
        betrayedCount += 1;
        const stolen = Math.min(
          Math.max(0, state.resources.spiritStones - stolenStones),
          40 + d.realm * 35
        );
        stolenStones += stolen;
        popups.push({
          id: uid('pop'),
          buildingId: 'gate',
          text: `${d.name} 叛逃 · 气运-${LUCK_PENALTY_BETRAYAL}`,
          tone: 'crimson',
        });
        newLogs.push({
          id: uid('log'),
          year: nextYear,
          season: nextSeason,
          category: 'CRISIS',
          importance: 'major',
          text: `叛门之祸！${d.name}（${getRealmDisplay(d.realm, d.stage)}）忠心尽失叛逃出宗${stolen > 0 ? `，趁夜卷走 ${stolen} 灵石` : ''}，致使宗门气运骤降 -${LUCK_PENALTY_BETRAYAL}！`,
        });
        continue;
      }
    }

    const workFocusMult =
      d.assignedBuilding === 'meditate'
        ? 1.55
        : d.assignedBuilding === 'arena'
          ? 1.35 * arenaSpeedBonus
          : 0.92;
    const rootMult = ROOT_MULTIPLIER[d.rootGrade];
    const tierMult = TIER_META[d.tier].cultivationMult;
    const titleMult = d.title === 'saint_son' || d.title === 'saint_daughter' ? 1.35 : 1.0;
    const top10Bonus = 1 + (topTenMap.get(d.id) ?? 0);
    const equipCultMult = 1 + (d.equipment ?? []).reduce((a, eq) => a + eq.cultivationBonusPct, 0);
    const traitMult = d.traits.reduce((m, t) => m * (t.cultivationMult ?? 1), 1);
    const destinyCultMult = d.specialDestiny
      ? (SPECIAL_DESTINIES[d.specialDestiny]?.cultivationMult ?? 1)
      : 1;
    const partnerMult = d.partnerId ? 1.2 : 1.0;
    const peakCultMult = 1 + getPeakCultivationBonusForDisciple(state, d).totalBonusPct;

    const expGain =
      d.realm >= 5
        ? 0
        : Math.round(
            16 *
              workFocusMult *
              rootMult *
              tierMult *
              titleMult *
              peakCultMult *
              top10Bonus *
              equipCultMult *
              elderSectCultMult *
              traitMult *
              destinyCultMult *
              partnerMult *
              hallSpeedBonus
          );

    let exp = d.exp + expGain;
    let stage = d.stage;
    const maxExp = d.maxExp;
    let lifeEvents = d.lifeEvents ?? [];

    if (d.realm < 5 && exp >= maxExp && stage < 3) {
      exp = Math.round((exp - maxExp) * 0.5);
      stage += 1;
      minorAdvancedIds.push(d.id);
      patriarchExpGain += 28 + d.realm * 22;
      const realmText = getRealmDisplay(d.realm, stage);
      newLogs.push({
        id: uid('log'),
        year: nextYear,
        season: nextSeason,
        category: 'BREAKTHROUGH',
        importance: 'minor',
        text: `${d.name} 灵力充盈，晋升「${realmText}」！`,
      });
      lifeEvents = pushLifeEvent(
        lifeEvents,
        nextYear,
        nextSeason,
        `潜心吐纳，灵力充盈，修为晋升至「${realmText}」。`
      );
    } else if (stage === 3 && exp > maxExp) {
      exp = maxExp;
    }

    const nextDisc: Disciple = {
      ...d,
      age: nextAge,
      loyalty: nextLoyalty,
      exp,
      stage,
      injuredSeasons: Math.max(0, d.injuredSeasons - 1),
      lifeEvents,
    };
    nextDisc.power = computeDisciplePower(nextDisc, state.doctrine, state.buildings.arena.level);
    updatedDisciples.push(nextDisc);
  }

  if (diedCount > 0 || betrayedCount > 0) {
    const aliveSet = new Set(updatedDisciples.map((x) => x.id));
    updatedDisciples.forEach((x) => {
      if (x.partnerId && !aliveSet.has(x.partnerId)) {
        x.partnerId = undefined;
        x.partnerName = undefined;
      }
    });
  }

  const nextPatriarch = grantPatriarchExp(state.patriarch, patriarchExpGain);
  if (patriarchExpGain > 0 && !state.patriarch.ascended) {
    popups.push({
      id: uid('pop'),
      buildingId: 'hall',
      text: `宗主反哺修为 +${patriarchExpGain}`,
      tone: 'jade',
    });
  }

  const peaksNow = getPeaksState(state);
  const qiMasterEssenceBonus = peaksNow.qi.masterId ? 2 : 0;

  const nextResources = {
    ...state.resources,
    spiritStones: Math.max(0, state.resources.spiritStones + rates.stonesPerSeason - stolenStones),
    spiritHerbs: Math.max(0, state.resources.spiritHerbs + rates.herbsPerSeason - herbsUsedByAlchemy),
    artifactEssence: (state.resources.artifactEssence ?? 0) + passiveEssenceGain + qiMasterEssenceBonus,
    qiPills: state.resources.qiPills + bonusQiPills,
    spiritCorePills: (state.resources.spiritCorePills ?? 0) + bonusSpiritCorePills,
    prestige: state.resources.prestige + rates.prestigePerSeason,
  };

  let nextCandidates = state.candidates;
  let annualTrialPending = state.annualTrialPending;
  let annualPeakTournamentPending = Boolean(state.annualPeakTournamentPending);
  if (isNewYear) {
    const usedNames = new Set(updatedDisciples.map((d) => d.name));
    const usedSigs = collectPortraitSignatures(updatedDisciples);
    const trialCount = getAnnualTrialCount(state.buildings.gate.level);
    nextCandidates = generateCandidates(
      state.buildings.gate.level,
      state.doctrine,
      usedNames,
      trialCount,
      usedSigs
    );
    annualTrialPending = true;
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'SECT',
      importance: 'minor',
      text: `太初 ${nextYear} 年春至，年度开山收徒大典启幕！${trialCount} 位求道少年云集山门，静候掌门亲自主持测灵选拔。`,
    });
  }

  // 每年秋季召开年度长老峰主大比，选拔四峰峰主
  if (nextSeason === 2 && (state.lastPeakTournamentYear ?? 0) < nextYear) {
    annualPeakTournamentPending = true;
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'SECT',
      importance: 'major',
      text: `太初 ${nextYear} 年秋高气爽，一年一度的【长老峰主大比】钟声鸣响！诸峰长老齐聚演武台，静候掌门主持大比决出新一任四峰峰主！`,
    });
  }

  let nextRankIndex = state.rankIndex;
  for (let idx = SECT_RANKS.length - 1; idx >= 0; idx--) {
    const req = SECT_RANKS[idx];
    if (nextResources.prestige >= req.prestigeReq && state.buildings.hall.level >= req.hallReq) {
      nextRankIndex = idx;
      break;
    }
  }
  if (nextRankIndex > state.rankIndex) {
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'SECT',
      importance: 'major',
      text: `普天同庆！「${state.sectName}」声名远播，正式晋升为【${SECT_RANKS[nextRankIndex].name}】！`,
    });
  }

  const interimState: SectGameState = {
    ...state,
    year: nextYear,
    season: nextSeason,
    rankIndex: nextRankIndex,
    dailyLuck: rollDailyLuck(),
    patriarch: nextPatriarch,
    luckPenalty:
      (state.luckPenalty ?? 0) +
      diedCount * LUCK_PENALTY_DEATH +
      betrayedCount * LUCK_PENALTY_BETRAYAL,
    deathCount: (state.deathCount ?? 0) + diedCount,
    betrayalCount: (state.betrayalCount ?? 0) + betrayedCount,
    resources: nextResources,
    disciples: updatedDisciples,
    artifacts: [...newlyAutoForged, ...recoveredArtifacts, ...state.artifacts],
    candidates: nextCandidates,
    annualTrialPending,
    peaks: normalizePeaksState(state.peaks, updatedDisciples),
    annualPeakTournamentPending,
    expeditionCooldown: Math.max(0, state.expeditionCooldown - 1),
    mortalMirrorCooldown: Math.max(0, (state.mortalMirrorCooldown ?? 0) - 1),
    ...appendSectRecords(state, newLogs),
  };

  // 若秘境挂机正在运行，则每过一季也自动结算一波挂机收益，确保离线切屏时同样持续产出
  const idleAfterSeason =
    interimState.idleExpedition?.running &&
    interimState.idleExpedition.squadIds.some((id) =>
      interimState.disciples.some((d) => d.id === id)
    )
      ? settleIdleExpeditionWave(interimState, false, true).nextState
      : interimState;

  const { nextState: titledState } = reconcileSectTitles(idleAfterSeason, true);

  let triggeredEvent: ActiveSectEvent | null = titledState.activeEvent;
  if (!triggeredEvent && minorAdvancedIds.length > 0) {
    const advancedDisciples = titledState.disciples.filter((d) => minorAdvancedIds.includes(d.id));
    const priorityDisc =
      advancedDisciples.find((d) => d.specialDestiny) ?? advancedDisciples[0];
    if (priorityDisc) {
      triggeredEvent = maybeTriggerSpecialDestinyEvent(
        titledState,
        priorityDisc,
        'minor_stage',
        getRealmDisplay(priorityDisc.realm, priorityDisc.stage)
      );
    }
  }
  if (!triggeredEvent) {
    triggeredEvent = maybeTriggerSectEvent(titledState);
  }

  const finalState: SectGameState = {
    ...titledState,
    activeEvent: triggeredEvent,
  };

  saveSectState(finalState);
  return { nextState: finalState, popups };
}

export function upgradeBuilding(state: SectGameState, bId: BuildingId): {
  nextState: SectGameState;
  error?: string;
} {
  const cfg = BUILDINGS[bId];
  const currentLevel = state.buildings[bId].level;
  if (currentLevel >= cfg.maxLevel) {
    return { nextState: state, error: `${cfg.name}已达满级。` };
  }
  const cost = getUpgradeCost(bId, currentLevel);
  if (state.resources.spiritStones < cost.stones || state.resources.spiritHerbs < cost.herbs) {
    return { nextState: state, error: `资源不足，需要 ${cost.stones} 灵石与 ${cost.herbs} 灵草。` };
  }

  const nextBuildings = {
    ...state.buildings,
    [bId]: { level: currentLevel + 1 },
  };
  const nextResources = {
    ...state.resources,
    spiritStones: state.resources.spiritStones - cost.stones,
    spiritHerbs: state.resources.spiritHerbs - cost.herbs,
    prestige: state.resources.prestige + 35 * currentLevel,
  };

  const updatedDisciples = state.disciples.map((d) => ({
    ...d,
    power: computeDisciplePower(d, state.doctrine, nextBuildings.arena.level),
  }));

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'minor',
    text: `耗费 ${cost.stones} 灵石与 ${cost.herbs} 灵草，将【${cfg.name}】修葺至 Lv.${currentLevel + 1}！`,
  };

  const rawNextState: SectGameState = {
    ...state,
    buildings: nextBuildings,
    resources: nextResources,
    disciples: updatedDisciples,
    ...appendSectRecords(state, [log]),
  };
  const { nextState } = reconcileSectTitles(rawNextState, true);
  saveSectState(nextState);
  return { nextState };
}

// ==========================================
// 1. ARTIFACT FORGING & EQUIPMENT SYSTEM
// ==========================================

export function getForgeTierCosts(
  state: SectGameState,
  tierId: ForgeTierId
): { stones: number; herbs: number; essence: number } {
  const tier = FORGE_TIERS.find((t) => t.id === tierId) ?? FORGE_TIERS[0];
  const forgeLevel = state.buildings.forge.level;
  const discount = Math.max(0.72, 1 - (forgeLevel - 1) * 0.06);
  return {
    stones: Math.round(tier.stones * discount),
    herbs: Math.round(tier.herbs * discount),
    essence: tier.essence,
  };
}

export function forgeArtifact(
  state: SectGameState,
  tierId: ForgeTierId,
  category?: ArtifactCategory
): { nextState: SectGameState; artifact?: Artifact; error?: string } {
  const tier = FORGE_TIERS.find((t) => t.id === tierId);
  if (!tier) return { nextState: state, error: '未知锻造方案。' };

  const forgeLevel = state.buildings.forge.level;
  if (forgeLevel < tier.minForgeLevel) {
    return {
      nextState: state,
      error: `需将【百炼器阁】升级至 Lv.${tier.minForgeLevel} 方可开启「${tier.name}」。`,
    };
  }

  const { stones: stoneCost, herbs: herbCost, essence: essenceCost } = getForgeTierCosts(
    state,
    tierId
  );

  if (
    state.resources.spiritStones < stoneCost ||
    state.resources.spiritHerbs < herbCost ||
    (state.resources.artifactEssence ?? 0) < essenceCost
  ) {
    return {
      nextState: state,
      error: `材料不足，需 ${stoneCost} 灵石、${herbCost} 灵草${
        essenceCost > 0 ? `与 ${essenceCost} 器魂精金` : ''
      }。`,
    };
  }

  const crafting = getCraftingState(state);
  const rankCfg = FORGE_MASTERY_RANKS[crafting.forgeMasteryRank] ?? FORGE_MASTERY_RANKS[0];
  const flameCfg = getSpiritFlameConfig(crafting.spiritFlameLevel);
  const forgeWorkerCount = state.disciples.filter((d) => d.assignedBuilding === 'forge').length;
  const luckBonus =
    (forgeLevel - 1) * 0.05 +
    forgeWorkerCount * 0.05 +
    rankCfg.rarityBonus +
    flameCfg.forgeQualityBonus * 0.35;
  const roll = Math.random() + luckBonus;

  let rarity: ArtifactRarity = '玄阶';
  let minQuality: ArtifactQuality | undefined;
  if (tierId === 'immortal') {
    rarity = '天阶';
    minQuality = Math.random() < 0.35 + rankCfg.qualityBonus * 0.5 ? '神品' : '绝品';
  } else if (tierId === 'star') {
    rarity = roll > 0.56 ? '天阶' : '地阶';
    minQuality = '珍品';
  } else if (tierId === 'refined') {
    rarity = roll > 0.85 ? '天阶' : '地阶';
    minQuality = '良品';
  } else if (tierId === 'spirit') {
    rarity = roll > 1.15 ? '天阶' : roll > 0.72 ? '地阶' : '玄阶';
  } else {
    rarity = roll > 1.02 ? '地阶' : roll > 0.42 ? '玄阶' : '黄阶';
  }

  const qualityLuckBonus =
    rankCfg.qualityBonus + flameCfg.forgeQualityBonus + forgeWorkerCount * 0.05 + (tier.tierIndex - 1) * 0.1;

  const artifact = generateArtifact(rarity, state.year, category, {
    qualityLuckBonus,
    minQuality,
  });

  const nextExp = crafting.forgeMasteryExp + tier.masteryExp;
  const nextRank = computeForgeMasteryRank(nextExp);
  const rankUp = nextRank > crafting.forgeMasteryRank;

  const logs: ChronicleEntry[] = [
    {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'FORGE',
      importance:
        rarity === '天阶' || rarity === '地阶' || artifact.quality === '神品' ? 'major' : 'minor',
      text: `百炼器阁炉火冲天！成功锻成【${artifact.rarity}·${artifact.quality ?? '凡品'}·${artifact.name}】（${ARTIFACT_CATEGORY_META[artifact.category].label}，战力 +${artifact.powerBonus}）！`,
    },
  ];

  if (rankUp) {
    logs.push({
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'FORGE',
      importance: 'major',
      text: `器道大成！百炼器阁造诣突破至【${FORGE_MASTERY_RANKS[nextRank].title}】，极品率与淬炼成功率全面飞跃！`,
    });
  }

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - stoneCost,
      spiritHerbs: state.resources.spiritHerbs - herbCost,
      artifactEssence: (state.resources.artifactEssence ?? 0) - essenceCost,
      prestige:
        state.resources.prestige +
        (rarity === '天阶' ? 75 : rarity === '地阶' ? 32 : rarity === '玄阶' ? 12 : 5),
    },
    crafting: {
      ...crafting,
      forgeMasteryExp: nextExp,
      forgeMasteryRank: nextRank,
      totalForged: crafting.totalForged + 1,
    },
    artifacts: [artifact, ...state.artifacts],
    ...appendSectRecords(state, logs),
  };

  saveSectState(nextState);
  return { nextState, artifact };
}

export function smeltArtifact(
  state: SectGameState,
  artifactId: string
): { nextState: SectGameState; message?: string; error?: string } {
  const art = state.artifacts.find((a) => a.id === artifactId);
  if (!art) return { nextState: state, error: '未在库房找到该法器。' };

  const rewards = getArtifactSmeltRewards(art);
  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones + rewards.stones,
      artifactEssence: (state.resources.artifactEssence ?? 0) + rewards.essence,
    },
    artifacts: state.artifacts.filter((a) => a.id !== artifactId),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `已熔炼「${art.name}」，回收灵石 +${rewards.stones}、器魂精金 +${rewards.essence}！`,
  };
}

export function batchSmeltLowArtifacts(
  state: SectGameState,
  maxRarity: '黄阶' | '玄阶'
): { nextState: SectGameState; message: string; error?: string } {
  const maxIdx = ARTIFACT_RARITY_ORDER.indexOf(maxRarity);
  const targets = state.artifacts.filter(
    (a) => ARTIFACT_RARITY_ORDER.indexOf(a.rarity) <= maxIdx && (a.refineLevel ?? 0) === 0
  );
  if (targets.length === 0) {
    return {
      nextState: state,
      message: '',
      error: `库房中没有可批量熔炼的未淬炼 ${maxRarity} 及以下闲置法器。`,
    };
  }
  const targetIds = new Set(targets.map((a) => a.id));
  let totalStones = 0;
  let totalEssence = 0;
  for (const a of targets) {
    const r = getArtifactSmeltRewards(a);
    totalStones += r.stones;
    totalEssence += r.essence;
  }

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones + totalStones,
      artifactEssence: (state.resources.artifactEssence ?? 0) + totalEssence,
    },
    artifacts: state.artifacts.filter((a) => !targetIds.has(a.id)),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `批量熔炼 ${targets.length} 件法器，共回收灵石 +${totalStones}、器魂精金 +${totalEssence}！`,
  };
}

export function getArtifactTemperPreview(
  state: SectGameState,
  art: Artifact
): {
  isMax: boolean;
  nextLevel: number;
  stoneCost: number;
  essenceCost: number;
  successChance: number;
  pityBonusPct: number;
  masteryExp: number;
} {
  const currentLv = art.refineLevel ?? 0;
  if (currentLv >= MAX_ARTIFACT_REFINE_LEVEL) {
    return {
      isMax: true,
      nextLevel: MAX_ARTIFACT_REFINE_LEVEL,
      stoneCost: 0,
      essenceCost: 0,
      successChance: 0,
      pityBonusPct: 0,
      masteryExp: 0,
    };
  }
  const step = ARTIFACT_TEMPER_STEPS[currentLv];
  const rarityCostMult =
    art.rarity === '天阶' ? 1.85 : art.rarity === '地阶' ? 1.4 : art.rarity === '玄阶' ? 1.1 : 0.85;
  const crafting = getCraftingState(state);
  const rankCfg = FORGE_MASTERY_RANKS[crafting.forgeMasteryRank] ?? FORGE_MASTERY_RANKS[0];
  const flameCfg = getSpiritFlameConfig(crafting.spiritFlameLevel);
  const forgeWorkers = state.disciples.filter((d) => d.assignedBuilding === 'forge').length;
  const pityBonus = (art.temperPity ?? 0) * 0.1;

  const successChance = Math.min(
    1,
    step.baseSuccess +
      (state.buildings.forge.level - 1) * 0.03 +
      rankCfg.temperBonus +
      flameCfg.temperBonus +
      forgeWorkers * 0.02 +
      pityBonus
  );

  return {
    isMax: false,
    nextLevel: step.targetLevel,
    stoneCost: Math.round(step.baseStones * rarityCostMult),
    essenceCost: Math.max(1, Math.round(step.baseEssence * (rarityCostMult * 0.85))),
    successChance,
    pityBonusPct: Math.round(pityBonus * 100),
    masteryExp: step.masteryExp,
  };
}

function applyArtifactUpdate(
  state: SectGameState,
  artifactId: string,
  ownerDiscipleId: string | undefined,
  updater: (art: Artifact) => Artifact
): { disciples: Disciple[]; artifacts: Artifact[]; updatedArt?: Artifact } {
  let updatedArt: Artifact | undefined;
  if (ownerDiscipleId) {
    const disciples = state.disciples.map((d) => {
      if (d.id !== ownerDiscipleId) return d;
      const nextEq = d.equipment.map((a) => {
        if (a.id !== artifactId) return a;
        updatedArt = updater(a);
        return updatedArt;
      });
      const updatedD: Disciple = { ...d, equipment: nextEq };
      updatedD.power = computeDisciplePower(updatedD, state.doctrine, state.buildings.arena.level);
      return updatedD;
    });
    return { disciples, artifacts: state.artifacts, updatedArt };
  }
  const artifacts = state.artifacts.map((a) => {
    if (a.id !== artifactId) return a;
    updatedArt = updater(a);
    return updatedArt;
  });
  return { disciples: state.disciples, artifacts, updatedArt };
}

function findArtifactWithOwner(
  state: SectGameState,
  artifactId: string,
  ownerDiscipleId?: string
): { art?: Artifact; owner?: Disciple } {
  if (ownerDiscipleId) {
    const owner = state.disciples.find((d) => d.id === ownerDiscipleId);
    const art = owner?.equipment.find((a) => a.id === artifactId);
    return { art, owner };
  }
  const vaultArt = state.artifacts.find((a) => a.id === artifactId);
  if (vaultArt) return { art: vaultArt };
  for (const d of state.disciples) {
    const eq = d.equipment.find((a) => a.id === artifactId);
    if (eq) return { art: eq, owner: d };
  }
  return {};
}

export function temperArtifact(
  state: SectGameState,
  artifactId: string,
  ownerDiscipleId?: string
): { nextState: SectGameState; success: boolean; message: string; error?: string } {
  const { art, owner } = findArtifactWithOwner(state, artifactId, ownerDiscipleId);
  if (!art) return { nextState: state, success: false, message: '', error: '未找到指定法器。' };

  const preview = getArtifactTemperPreview(state, art);
  if (preview.isMax) {
    return {
      nextState: state,
      success: false,
      message: '',
      error: `「${art.name}」已淬炼至极境 +${MAX_ARTIFACT_REFINE_LEVEL}！`,
    };
  }
  if (
    state.resources.spiritStones < preview.stoneCost ||
    (state.resources.artifactEssence ?? 0) < preview.essenceCost
  ) {
    return {
      nextState: state,
      success: false,
      message: '',
      error: `材料不足，淬炼至 +${preview.nextLevel} 需 ${preview.stoneCost} 灵石与 ${preview.essenceCost} 器魂精金。`,
    };
  }

  const crafting = getCraftingState(state);
  const success = Math.random() < preview.successChance;
  const gainedExp = success ? preview.masteryExp : Math.round(preview.masteryExp * 0.5);
  const nextExp = crafting.forgeMasteryExp + gainedExp;
  const nextRank = computeForgeMasteryRank(nextExp);

  const { disciples, artifacts, updatedArt } = applyArtifactUpdate(
    state,
    artifactId,
    owner?.id,
    (target) => {
      if (!success) {
        return { ...target, temperPity: (target.temperPity ?? 0) + 1 };
      }
      const nextLv = (target.refineLevel ?? 0) + 1;
      // Scale stats smoothly relative to current level so each +1 adds ~18% base power!
      const prevMult = 1 + (nextLv - 1) * 0.18;
      const nextMult = 1 + nextLv * 0.18;
      const ratio = nextMult / prevMult;
      const nextPower = Math.max(target.powerBonus + 6, Math.round(target.powerBonus * ratio));
      const nextCult =
        target.cultivationBonusPct > 0
          ? Number((target.cultivationBonusPct * (1 + 0.1 / (1 + (nextLv - 1) * 0.1))).toFixed(2))
          : 0;
      const nextYield =
        target.yieldBonusPct > 0
          ? Number((target.yieldBonusPct * (1 + 0.1 / (1 + (nextLv - 1) * 0.1))).toFixed(2))
          : 0;
      const nextBreak =
        nextLv % 2 === 0 || target.breakthroughBonusPct > 0
          ? Number((target.breakthroughBonusPct + (nextLv % 2 === 0 ? 0.01 : 0)).toFixed(2))
          : target.breakthroughBonusPct;
      const nextLife =
        target.lifespanBonus > 0
          ? Math.max(target.lifespanBonus + 2, Math.round(target.lifespanBonus * 1.1))
          : 0;

      return {
        ...target,
        refineLevel: nextLv,
        temperPity: 0,
        powerBonus: nextPower,
        cultivationBonusPct: nextCult,
        yieldBonusPct: nextYield,
        breakthroughBonusPct: nextBreak,
        lifespanBonus: nextLife,
      };
    }
  );

  const logs: ChronicleEntry[] = [];
  if (success && (updatedArt?.refineLevel ?? 0) >= 7) {
    logs.push({
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'FORGE',
      importance: 'major',
      text: `器鸣九霄！【${art.rarity}·${art.name}】成功淬炼至 +${updatedArt?.refineLevel}，威能直逼仙兵（战力 +${updatedArt?.powerBonus}）！`,
    });
  }
  if (nextRank > crafting.forgeMasteryRank) {
    logs.push({
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'FORGE',
      importance: 'major',
      text: `器道大成！百炼器阁造诣突破至【${FORGE_MASTERY_RANKS[nextRank].title}】！`,
    });
  }

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - preview.stoneCost,
      artifactEssence: (state.resources.artifactEssence ?? 0) - preview.essenceCost,
    },
    crafting: {
      ...crafting,
      forgeMasteryExp: nextExp,
      forgeMasteryRank: nextRank,
      totalTempered: crafting.totalTempered + (success ? 1 : 0),
    },
    disciples,
    artifacts,
    ...appendSectRecords(state, logs),
  };

  const { nextState, changes } = owner
    ? reconcileSectTitles(rawNext, true)
    : { nextState: rawNext, changes: [] };
  saveSectState(nextState);

  const msg = success
    ? `淬炼成功！「${art.name}」晋升至 +${updatedArt?.refineLevel}（战力 +${updatedArt?.powerBonus}）！${
        changes.length > 0 ? ` ${changes[0]}` : ''
      }`
    : `火候稍欠，淬炼未成！法器完好无损，并凝聚器灵祝福（下次成功率 +${((art.temperPity ?? 0) + 1) * 10}%）！`;

  return { nextState, success, message: msg };
}

export function getArtifactAscendPreview(
  art: Artifact
): {
  canAscend: boolean;
  reason?: string;
  nextRarity?: ArtifactRarity;
  stoneCost: number;
  essenceCost: number;
} {
  const curIdx = ARTIFACT_RARITY_ORDER.indexOf(art.rarity);
  if (curIdx >= ARTIFACT_RARITY_ORDER.length - 1) {
    return { canAscend: false, reason: '已达最高品阶「天阶」', stoneCost: 0, essenceCost: 0 };
  }
  const nextRarity = ARTIFACT_RARITY_ORDER[curIdx + 1];
  const stoneCost = curIdx === 0 ? 260 : curIdx === 1 ? 680 : 1650;
  const essenceCost = curIdx === 0 ? 8 : curIdx === 1 ? 20 : 48;
  if ((art.refineLevel ?? 0) < 5) {
    return {
      canAscend: false,
      reason: `需先淬炼至 +5 以上方可升阶为${nextRarity}`,
      nextRarity,
      stoneCost,
      essenceCost,
    };
  }
  return { canAscend: true, nextRarity, stoneCost, essenceCost };
}

export function ascendArtifactRarity(
  state: SectGameState,
  artifactId: string,
  ownerDiscipleId?: string
): { nextState: SectGameState; message: string; error?: string } {
  const { art, owner } = findArtifactWithOwner(state, artifactId, ownerDiscipleId);
  if (!art) return { nextState: state, message: '', error: '未找到指定法器。' };

  const preview = getArtifactAscendPreview(art);
  if (!preview.canAscend || !preview.nextRarity) {
    return { nextState: state, message: '', error: preview.reason ?? '无法升阶。' };
  }
  if (
    state.resources.spiritStones < preview.stoneCost ||
    (state.resources.artifactEssence ?? 0) < preview.essenceCost
  ) {
    return {
      nextState: state,
      message: '',
      error: `升阶至【${preview.nextRarity}】需 ${preview.stoneCost} 灵石与 ${preview.essenceCost} 器魂精金。`,
    };
  }

  const nextRarity = preview.nextRarity;
  const curMult = ARTIFACT_RARITY_META[art.rarity].multiplier;
  const nextMult = ARTIFACT_RARITY_META[nextRarity].multiplier;
  const upgradeRatio = (nextMult / curMult) * 1.06;
  const retainedRefine = Math.max(0, (art.refineLevel ?? 5) - 3);
  const newPrefix = pick(ARTIFACT_NAME_PREFIXES[nextRarity]);
  const baseName = art.name.length > 2 ? art.name.slice(2) : art.name;
  const newName = `${newPrefix}${baseName}`;

  const crafting = getCraftingState(state);
  const expGain = nextRarity === '天阶' ? 140 : nextRarity === '地阶' ? 85 : 50;
  const nextExp = crafting.forgeMasteryExp + expGain;
  const nextRank = computeForgeMasteryRank(nextExp);

  const { disciples, artifacts, updatedArt } = applyArtifactUpdate(
    state,
    artifactId,
    owner?.id,
    (target) => ({
      ...target,
      name: newName,
      rarity: nextRarity,
      refineLevel: retainedRefine,
      temperPity: 0,
      powerBonus: Math.round(target.powerBonus * upgradeRatio),
      cultivationBonusPct: Number((target.cultivationBonusPct * 1.25 + (nextRarity === '天阶' ? 0.05 : 0.02)).toFixed(2)),
      yieldBonusPct:
        target.yieldBonusPct > 0
          ? Number((target.yieldBonusPct * 1.25 + 0.03).toFixed(2))
          : target.category === 'treasure'
            ? 0.1
            : 0,
      breakthroughBonusPct: Number((target.breakthroughBonusPct + (nextRarity === '天阶' ? 0.04 : 0.02)).toFixed(2)),
      lifespanBonus:
        target.lifespanBonus > 0
          ? Math.round(target.lifespanBonus * 1.35)
          : nextRarity === '天阶'
            ? 15
            : 0,
      skill:
        nextRarity === '天阶'
          ? pick(HEAVEN_SKILL_POOL[target.category])
          : target.skill ?? pick(ARTIFACT_SKILL_POOL[target.category]),
      smeltValue: Math.round(target.smeltValue * 1.9),
    })
  );

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'FORGE',
    importance: nextRarity === '天阶' || nextRarity === '地阶' ? 'major' : 'minor',
    text: `法器蜕变！「${art.name}」熔铸精金逆天升阶，蜕变为【${nextRarity}·${updatedArt?.name}】（+${retainedRefine}，战力 +${updatedArt?.powerBonus}）！`,
  };

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - preview.stoneCost,
      artifactEssence: (state.resources.artifactEssence ?? 0) - preview.essenceCost,
      prestige: state.resources.prestige + (nextRarity === '天阶' ? 90 : nextRarity === '地阶' ? 40 : 18),
    },
    crafting: {
      ...crafting,
      forgeMasteryExp: nextExp,
      forgeMasteryRank: nextRank,
    },
    disciples,
    artifacts,
    ...appendSectRecords(state, [log]),
  };

  const { nextState, changes } = owner
    ? reconcileSectTitles(rawNext, true)
    : { nextState: rawNext, changes: [] };
  saveSectState(nextState);
  return {
    nextState,
    message: `升阶成功！「${art.name}」蜕变为【${nextRarity} · ${updatedArt?.name}】(+${retainedRefine})！${
      changes.length > 0 ? ` ${changes[0]}` : ''
    }`,
  };
}

export function getArtifactReforgePreview(art: Artifact): {
  canReforge: boolean;
  reason?: string;
  stoneCost: number;
  essenceCost: number;
} {
  if (art.rarity === '黄阶') {
    return { canReforge: false, reason: '黄阶初器无法铭刻器技，请先升阶至玄阶', stoneCost: 0, essenceCost: 0 };
  }
  const stoneCost = art.rarity === '天阶' ? 280 : art.rarity === '地阶' ? 140 : 75;
  const essenceCost = art.rarity === '天阶' ? 6 : art.rarity === '地阶' ? 3 : 2;
  return { canReforge: true, stoneCost, essenceCost };
}

export function reforgeArtifactSkill(
  state: SectGameState,
  artifactId: string,
  ownerDiscipleId?: string
): { nextState: SectGameState; message: string; error?: string } {
  const { art, owner } = findArtifactWithOwner(state, artifactId, ownerDiscipleId);
  if (!art) return { nextState: state, message: '', error: '未找到指定法器。' };

  const preview = getArtifactReforgePreview(art);
  if (!preview.canReforge) {
    return { nextState: state, message: '', error: preview.reason ?? '无法洗练器技。' };
  }
  if (
    state.resources.spiritStones < preview.stoneCost ||
    (state.resources.artifactEssence ?? 0) < preview.essenceCost
  ) {
    return {
      nextState: state,
      message: '',
      error: `铭纹洗练需 ${preview.stoneCost} 灵石与 ${preview.essenceCost} 器魂精金。`,
    };
  }

  const pool =
    art.rarity === '天阶' ? HEAVEN_SKILL_POOL[art.category] : ARTIFACT_SKILL_POOL[art.category];
  const alternatives = pool.filter((s) => s.name !== art.skill?.name);
  const newSkill = alternatives.length > 0 ? pick(alternatives) : pick(pool);

  const crafting = getCraftingState(state);
  const nextExp = crafting.forgeMasteryExp + 24;
  const nextRank = computeForgeMasteryRank(nextExp);

  const { disciples, artifacts } = applyArtifactUpdate(state, artifactId, owner?.id, (target) => ({
    ...target,
    skill: newSkill,
  }));

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - preview.stoneCost,
      artifactEssence: (state.resources.artifactEssence ?? 0) - preview.essenceCost,
    },
    crafting: {
      ...crafting,
      forgeMasteryExp: nextExp,
      forgeMasteryRank: nextRank,
    },
    disciples,
    artifacts,
  };

  const { nextState } = owner ? reconcileSectTitles(rawNext, true) : { nextState: rawNext };
  saveSectState(nextState);
  return {
    nextState,
    message: `铭纹洗练功成！「${art.name}」领悟新器技【${newSkill.name}】！`,
  };
}

export function upgradeSpiritFlame(
  state: SectGameState
): { nextState: SectGameState; message: string; error?: string } {
  const crafting = getCraftingState(state);
  if (crafting.spiritFlameLevel >= SPIRIT_FLAME_TIERS.length) {
    return { nextState: state, message: '', error: '宗门异火已达极境「混沌净世炎」！' };
  }
  const nextFlame = SPIRIT_FLAME_TIERS[crafting.spiritFlameLevel];
  if (
    state.resources.spiritStones < nextFlame.upgradeStones ||
    state.resources.spiritHerbs < nextFlame.upgradeHerbs ||
    (state.resources.artifactEssence ?? 0) < nextFlame.upgradeEssence
  ) {
    return {
      nextState: state,
      message: '',
      error: `温养晋升【${nextFlame.name}】需 ${nextFlame.upgradeStones} 灵石、${nextFlame.upgradeHerbs} 灵草与 ${nextFlame.upgradeEssence} 器魂精金。`,
    };
  }

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'major',
    text: `天地异象！掌门吞纳地脉灵焰，宗门炉火晋升为【${nextFlame.name}】，丹器两道品阶与成率大增！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - nextFlame.upgradeStones,
      spiritHerbs: state.resources.spiritHerbs - nextFlame.upgradeHerbs,
      artifactEssence: (state.resources.artifactEssence ?? 0) - nextFlame.upgradeEssence,
      prestige: state.resources.prestige + 45 * nextFlame.level,
    },
    crafting: {
      ...crafting,
      spiritFlameLevel: nextFlame.level,
    },
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `异火晋阶成功！宗门炉火已升华至【${nextFlame.name}】！`,
  };
}

export function equipArtifact(
  state: SectGameState,
  discipleId: string,
  artifactId: string
): { nextState: SectGameState; error?: string; message?: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, error: '未找到该弟子。' };
  if (disc.equipment.length >= MAX_EQUIPMENT_SLOTS) {
    return { nextState: state, error: `每人最多佩戴 ${MAX_EQUIPMENT_SLOTS} 件法器，请先卸下一件。` };
  }
  const art = state.artifacts.find((a) => a.id === artifactId);
  if (!art) return { nextState: state, error: '库房中已无此法器。' };

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    const updated: Disciple = {
      ...d,
      equipment: [...d.equipment, art],
      lifeEvents: pushLifeEvent(
        d.lifeEvents,
        state.year,
        state.season,
        `获掌门赐宝，佩戴【${art.rarity} · ${art.name}】（战力 +${art.powerBonus}）。`
      ),
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  const rawNext: SectGameState = {
    ...state,
    disciples,
    artifacts: state.artifacts.filter((a) => a.id !== artifactId),
  };
  const { nextState, changes } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return {
    nextState,
    message: `${disc.name} 已佩戴【${art.rarity} · ${art.name}】！${changes.length > 0 ? ` ${changes[0]}` : ''}`,
  };
}

export function unequipArtifact(
  state: SectGameState,
  discipleId: string,
  artifactId: string
): { nextState: SectGameState; message?: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state };
  const art = disc.equipment.find((a) => a.id === artifactId);
  if (!art) return { nextState: state };

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    const updated: Disciple = {
      ...d,
      equipment: d.equipment.filter((a) => a.id !== artifactId),
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  const rawNext: SectGameState = {
    ...state,
    disciples,
    artifacts: [art, ...state.artifacts],
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState, message: `已为 ${disc.name} 卸下「${art.name}」并放回库房。` };
}

export function autoEquipBestForDisciple(
  state: SectGameState,
  discipleId: string
): { nextState: SectGameState; message: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, message: '未找到该弟子。' };

  const pool: Artifact[] = [...disc.equipment, ...state.artifacts];
  if (pool.length === 0) {
    return { nextState: state, message: '库房暂无闲置法器，请前往百炼器阁锻造。' };
  }

  const currentIds = new Set(disc.equipment.map((a) => a.id));

  // Score artifacts across both currently equipped & warehouse pools by power, rarity, class synergy, and bonuses
  const score = (art: Artifact) =>
    art.powerBonus +
    ARTIFACT_RARITY_META[art.rarity].multiplier * 30 +
    (art.skill?.classAffinity === disc.classType ? 80 : 0) +
    art.cultivationBonusPct * 120 +
    art.breakthroughBonusPct * 100 +
    art.yieldBonusPct * 60 +
    art.lifespanBonus * 0.5;

  const sorted = [...pool].sort((a, b) => {
    const diff = score(b) - score(a);
    if (Math.abs(diff) > 1e-6) return diff;
    return (currentIds.has(b.id) ? 1 : 0) - (currentIds.has(a.id) ? 1 : 0);
  });

  const picked = sorted.slice(0, MAX_EQUIPMENT_SLOTS);
  const pickedIds = new Set(picked.map((a) => a.id));

  const unequipped = disc.equipment.filter((a) => !pickedIds.has(a.id));
  const newlyEquipped = picked.filter((a) => !currentIds.has(a.id));

  if (newlyEquipped.length === 0 && unequipped.length === 0) {
    return {
      nextState: state,
      message: `${disc.name} 当前已穿戴最优法器组合，无需更换。`,
    };
  }

  const remainingVault = [
    ...unequipped,
    ...state.artifacts.filter((a) => !pickedIds.has(a.id)),
  ];

  const eventText =
    unequipped.length > 0
      ? `卸下 ${unequipped.map((u) => `【${u.name}】`).join('、')}，换装更强法器 ${newlyEquipped.map((p) => `【${p.rarity}·${p.name}】`).join('、')}。`
      : `得宗门宝库武装，佩戴 ${newlyEquipped.map((p) => `【${p.rarity}·${p.name}】`).join('、')}。`;

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    const updated: Disciple = {
      ...d,
      equipment: picked,
      lifeEvents: pushLifeEvent(d.lifeEvents, state.year, state.season, eventText),
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  const rawNext: SectGameState = {
    ...state,
    disciples,
    artifacts: remainingVault,
  };
  const { nextState, changes } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);

  const summaryMsg =
    unequipped.length > 0
      ? `已为 ${disc.name} 自动卸下 ${unequipped.map((u) => u.name).join('、')}，并换装 ${newlyEquipped.map((p) => p.name).join('、')}！`
      : `已为 ${disc.name} 一键佩戴 ${newlyEquipped.map((p) => p.name).join('、')}！`;

  return {
    nextState,
    message: `${summaryMsg}${changes.length > 0 ? ` ${changes[0]}` : ''}`,
  };
}

// ==========================================
// 2. RECRUITMENT & DISCIPLE TIER / BATCH OPS
// ==========================================

export function testCandidateRoot(
  state: SectGameState,
  candidateId: string
): {
  nextState: SectGameState;
  candidate?: CandidateRecruit;
  message: string;
  error?: string;
} {
  const target = state.candidates.find((c) => c.id === candidateId);
  if (!target) return { nextState: state, message: '', error: '未找到该候补弟子。' };
  if (target.tested) {
    return { nextState: state, candidate: target, message: `${target.name} 已完成测灵。` };
  }

  const testedCandidate: CandidateRecruit = { ...target, tested: true };
  const candidates = state.candidates.map((c) => (c.id === candidateId ? testedCandidate : c));
  const newLogs: ChronicleEntry[] = [];

  let message = '';
  if (!testedCandidate.hasSpiritRoot) {
    message = `测灵碑黯淡无光！${testedCandidate.name} 乃凡胎无灵根，恐难踏入仙途。`;
  } else if (testedCandidate.rootGrade === '天灵根' || testedCandidate.rootGrade === '单灵根') {
    const aura = testedCandidate.rootGrade === '天灵根' ? '紫气冲霄、灵碑震鸣' : '鎏金华光冲天';
    message = `测灵异象！${aura}，${testedCandidate.name} 测出【${testedCandidate.element}系 · ${testedCandidate.rootGrade}】${
      testedCandidate.specialDestiny
        ? `，更身负【${SPECIAL_DESTINIES[testedCandidate.specialDestiny].name}】！`
        : '！'
    }`;
    newLogs.push({
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'SECT',
      importance: 'major',
      text: `开山测灵大典异象生！${testedCandidate.name} 触碰测灵碑，竟显【${testedCandidate.element}系${testedCandidate.rootGrade}】绝佳资质！`,
    });
  } else {
    message = `测灵显现：${testedCandidate.name} 拥有【${testedCandidate.element}系 · ${testedCandidate.rootGrade}】${
      testedCandidate.specialDestiny
        ? ` · 命格【${SPECIAL_DESTINIES[testedCandidate.specialDestiny].name}】`
        : ''
    }，请决断是否录入及分派阶层。`;
  }

  const nextState: SectGameState = {
    ...state,
    candidates,
    ...appendSectRecords(state, newLogs),
  };
  saveSectState(nextState);
  return { nextState, candidate: testedCandidate, message };
}

export function testAllCandidatesRoot(state: SectGameState): {
  nextState: SectGameState;
  testedCount: number;
  message: string;
} {
  const untested = state.candidates.filter((c) => !c.tested);
  if (untested.length === 0) {
    return { nextState: state, testedCount: 0, message: '本届所有候补弟子皆已完成测灵。' };
  }

  const newLogs: ChronicleEntry[] = [];
  let eliteCount = 0;
  let mortalCount = 0;

  const candidates = state.candidates.map((c) => {
    if (c.tested) return c;
    if (!c.hasSpiritRoot) {
      mortalCount += 1;
    } else if (c.rootGrade === '天灵根' || c.rootGrade === '单灵根') {
      eliteCount += 1;
      newLogs.push({
        id: uid('log'),
        year: state.year,
        season: state.season,
        category: 'SECT',
        importance: 'major',
        text: `开山测灵大典异象生！${c.name} 测出【${c.element}系${c.rootGrade}】上佳灵根！`,
      });
    }
    return { ...c, tested: true };
  });

  const nextState: SectGameState = {
    ...state,
    candidates,
    ...appendSectRecords(state, newLogs),
  };
  saveSectState(nextState);

  const message = `已为 ${untested.length} 位求道者测验灵根：发现 ${untested.length - mortalCount} 位有灵根者${
    eliteCount > 0 ? `（含 ${eliteCount} 位天/单灵根奇才！）` : ''
  }${mortalCount > 0 ? `，另有 ${mortalCount} 位凡胎无灵根。` : '。'}`;
  return { nextState, testedCount: untested.length, message };
}

export function rejectCandidate(
  state: SectGameState,
  candidateId: string
): {
  nextState: SectGameState;
  message: string;
  error?: string;
} {
  const target = state.candidates.find((c) => c.id === candidateId);
  if (!target) return { nextState: state, message: '', error: '该候补弟子已离去。' };

  const remaining = state.candidates.filter((c) => c.id !== candidateId);
  const prestigeBonus = target.tested && !target.hasSpiritRoot ? 2 : 0;
  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      prestige: state.resources.prestige + prestigeBonus,
    },
    candidates: remaining,
    annualTrialPending: remaining.length > 0 ? state.annualTrialPending : false,
  };
  saveSectState(nextState);
  return {
    nextState,
    message:
      prestigeBonus > 0
        ? `已赠予盘缠婉拒凡胎 ${target.name} 下山，仁名微扬（声望 +${prestigeBonus}）。`
        : `已礼辞 ${target.name} 离山，未予录入门墙。`,
  };
}

export function closeAnnualTrial(
  state: SectGameState,
  dismissRemaining = false
): SectGameState {
  const nextState: SectGameState = {
    ...state,
    candidates: dismissRemaining ? [] : state.candidates,
    annualTrialPending: false,
  };
  saveSectState(nextState);
  return nextState;
}

export function recruitCandidate(
  state: SectGameState,
  candidateId: string,
  initialTier?: DiscipleTier
): {
  nextState: SectGameState;
  error?: string;
} {
  const cap = getDiscipleCap(state);
  if (state.disciples.length >= cap) {
    return { nextState: state, error: `宗门门人已满（${cap}人），请先升级【宗门大殿】扩容。` };
  }
  const cand = state.candidates.find((c) => c.id === candidateId);
  if (!cand) return { nextState: state, error: '该散修已离去。' };
  if (!cand.tested) {
    return {
      nextState: state,
      error: `请先为 ${cand.name} 测验灵根，查明资质后再决定是否录入与归入何阶。`,
    };
  }
  if (!cand.hasSpiritRoot) {
    return {
      nextState: state,
      error: `${cand.name} 乃凡胎无灵根，无法引气入体踏入仙途，请婉拒遣返。`,
    };
  }
  if (state.resources.spiritStones < cand.recruitCost) {
    return { nextState: state, error: `灵石不足，拜山安家费需 ${cand.recruitCost} 灵石。` };
  }

  const tierCaps = getTierCaps(state);
  const tierCounts: Record<DiscipleTier, number> = {
    servant: state.disciples.filter((d) => d.tier === 'servant').length,
    outer: state.disciples.filter((d) => d.tier === 'outer').length,
    inner: state.disciples.filter((d) => d.tier === 'inner').length,
  };

  if (initialTier && tierCounts[initialTier] >= tierCaps[initialTier]) {
    return {
      nextState: state,
      error: `【${TIER_META[initialTier].label}】名额已满（${tierCounts[initialTier]}/${tierCaps[initialTier]}），请改选其他阶层或升级宗门大殿扩容。`,
    };
  }

  const preferredTier: DiscipleTier =
    initialTier ??
    (cand.rootGrade === '天灵根' || cand.rootGrade === '单灵根'
      ? 'inner'
      : cand.rootGrade === '双灵根'
        ? 'outer'
        : 'servant');

  // If no explicit tier was chosen (e.g. batch recruit), gracefully fall back when preferred cap is full
  const fallbackOrder: Record<DiscipleTier, DiscipleTier[]> = {
    inner: ['inner', 'outer', 'servant'],
    outer: ['outer', 'servant', 'inner'],
    servant: ['servant', 'outer', 'inner'],
  };
  const resolvedTier =
    initialTier ??
    (fallbackOrder[preferredTier].find((t) => tierCounts[t] < tierCaps[t]) ?? preferredTier);

  const initialLoyalty = resolvedTier === 'inner' ? 86 : resolvedTier === 'outer' ? 80 : 74;
  const joinBio = `${state.year}年${SEASONS[state.season]}季经测灵大典验明【${cand.rootGrade}】，以「${TIER_META[resolvedTier].label}」身份拜入山门，${cand.intro}`;
  const newDisc: Disciple = {
    id: uid('disc'),
    name: cand.name,
    gender: cand.gender,
    classType: cand.classType,
    tier: resolvedTier,
    title: null,
    peakId: getDefaultPeakForClass(cand.classType),
    rootGrade: cand.rootGrade,
    element: cand.element,
    realm: 0,
    stage: 1,
    exp: 0,
    maxExp: REALM_DATA[0].baseMaxExp,
    age: cand.age,
    maxAge: cand.maxAge,
    loyalty: initialLoyalty,
    power: 0,
    assignedBuilding: resolvedTier === 'servant' ? 'mine' : 'meditate',
    traits: cand.traits,
    specialDestiny: cand.specialDestiny ?? null,
    equipment: [],
    injuredSeasons: 0,
    joinedYear: state.year,
    biography: joinBio,
    lifeEvents: [
      ...(cand.specialDestiny
        ? [
            {
              id: uid('life'),
              year: state.year,
              season: state.season,
              text: `测灵大典显露异象：身负特殊命格【${SPECIAL_DESTINIES[cand.specialDestiny].name}】！`,
            },
          ]
        : []),
      {
        id: uid('life'),
        year: state.year,
        season: state.season,
        text: `经测灵验明【${cand.element}系 · ${cand.rootGrade}】，由掌门亲定入籍「${TIER_META[resolvedTier].label}」，${cand.intro}`,
      },
    ],
    portrait:
      cand.portrait ??
      generateUniquePortrait(
        collectPortraitSignatures(state.disciples, state.candidates),
        `disc:${cand.id}:${cand.name}`,
        cand.gender,
        cand.classType
      ),
  };
  newDisc.power = computeDisciplePower(newDisc, state.doctrine, state.buildings.arena.level);

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: cand.rootGrade === '天灵根' ? 'major' : 'minor',
    text: `开山收徒喜添新血！【${TIER_META[resolvedTier].shortLabel} · ${cand.rootGrade}${
      cand.specialDestiny ? ` · ${SPECIAL_DESTINIES[cand.specialDestiny].name}` : ''
    }】${cand.name} 经测灵录入门墙。`,
  };

  const remainingCandidates = state.candidates.filter((c) => c.id !== candidateId);
  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - cand.recruitCost,
      prestige: state.resources.prestige + (cand.rootGrade === '天灵根' ? 40 : 12),
    },
    disciples: [newDisc, ...state.disciples],
    candidates: remainingCandidates,
    annualTrialPending: remainingCandidates.length > 0 ? state.annualTrialPending : false,
    ...appendSectRecords(state, [log]),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState };
}

export function batchRecruitAllCandidates(state: SectGameState): {
  nextState: SectGameState;
  message: string;
} {
  const eligible = state.candidates.filter((c) => c.tested && c.hasSpiritRoot);
  if (eligible.length === 0) {
    return {
      nextState: state,
      message: '请先对候补弟子进行【测灵根】，再批量录入有灵根者。',
    };
  }
  let curr = state;
  let hired = 0;
  for (const cand of eligible) {
    const res = recruitCandidate(curr, cand.id);
    if (!res.error) {
      curr = res.nextState;
      hired += 1;
    }
  }
  if (hired === 0) {
    return { nextState: state, message: '灵石不足或门人名额已满，未能批量收徒。' };
  }
  return {
    nextState: curr,
    message: `已将 ${hired} 位已测灵的有缘散修按灵根自动分编录入山门！`,
  };
}

export function refreshCandidatesNow(state: SectGameState): {
  nextState: SectGameState;
  error?: string;
} {
  const cost = 45;
  if (state.resources.spiritStones < cost) {
    return { nextState: state, error: `灵石不足，张贴招徒榜需 ${cost} 灵石。` };
  }
  const usedNames = new Set(state.disciples.map((d) => d.name));
  const usedSigs = collectPortraitSignatures(state.disciples);
  const trialCount = getAnnualTrialCount(state.buildings.gate.level);
  const candidates = generateCandidates(
    state.buildings.gate.level,
    state.doctrine,
    usedNames,
    trialCount,
    usedSigs
  );
  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - cost,
    },
    candidates,
  };
  saveSectState(nextState);
  return { nextState };
}

export function setDiscipleTier(
  state: SectGameState,
  discipleId: string,
  newTier: DiscipleTier
): { nextState: SectGameState; message: string; error?: string } {
  const target = state.disciples.find((d) => d.id === discipleId);
  if (!target) return { nextState: state, message: '未找到该弟子。', error: '未找到该弟子。' };
  if (target.tier === newTier) {
    return { nextState: state, message: `${target.name} 当前已是【${TIER_META[newTier].label}】。` };
  }

  const tierCaps = getTierCaps(state);
  const currentInNewTier = state.disciples.filter((d) => d.tier === newTier).length;
  if (currentInNewTier >= tierCaps[newTier]) {
    const err = `【${TIER_META[newTier].label}】名额已满（${currentInNewTier}/${tierCaps[newTier]}人，按 4:3:3 编制），请先升级宗门大殿或调出名额。`;
    return { nextState: state, message: err, error: err };
  }

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    const title = newTier === 'inner' ? d.title : null;
    const updated: Disciple = {
      ...d,
      tier: newTier,
      title,
      loyalty: Math.min(
        100,
        Math.max(30, d.loyalty + (newTier === 'inner' ? 8 : newTier === 'servant' ? -6 : 0))
      ),
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  const { nextState, changes } = reconcileSectTitles({ ...state, disciples }, true);
  saveSectState(nextState);
  return {
    nextState,
    message: `${target.name} 已调整为【${TIER_META[newTier].label}】。${changes.length > 0 ? ` ${changes[0]}` : ''}`,
  };
}

export function batchSetTier(
  state: SectGameState,
  discipleIds: string[],
  newTier: DiscipleTier
): { nextState: SectGameState; message: string } {
  // Strictly protect inner disciples from accidental bulk tier changes unless promoting into inner
  const eligible = state.disciples.filter(
    (d) => discipleIds.includes(d.id) && d.tier !== 'inner' && d.tier !== newTier
  );
  if (eligible.length === 0) {
    return { nextState: state, message: '没有可批量变更阶层的杂役/外门弟子（内门弟子受独立保护）。' };
  }

  const tierCaps = getTierCaps(state);
  const currentInNewTier = state.disciples.filter((d) => d.tier === newTier).length;
  const freeSlots = tierCaps[newTier] - currentInNewTier;
  if (freeSlots <= 0) {
    return {
      nextState: state,
      message: `【${TIER_META[newTier].label}】编制已满（${currentInNewTier}/${tierCaps[newTier]}人），请先升级宗门大殿扩容。`,
    };
  }

  // Promote strongest first when moving up; demote weakest first when moving to servant
  const sortedEligible = [...eligible].sort((a, b) =>
    newTier === 'servant' ? a.power - b.power : b.power - a.power
  );
  const toMove = sortedEligible.slice(0, freeSlots);
  const moveIds = new Set(toMove.map((d) => d.id));
  const skipped = eligible.length - toMove.length;

  const disciples = state.disciples.map((d) =>
    moveIds.has(d.id)
      ? {
          ...d,
          tier: newTier,
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `奉掌门敕令，调整阶层编入【${TIER_META[newTier].label}】。`
          ),
        }
      : d
  );

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'minor',
    text: `掌门下达门规敕令：批量将 ${toMove.length} 名弟子编入【${TIER_META[newTier].label}】。`,
  };

  const rawNext: SectGameState = {
    ...state,
    disciples,
    ...appendSectRecords(state, [log]),
  };
  const { nextState, changes } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return {
    nextState,
    message: `已批量将 ${toMove.length} 名弟子编入【${TIER_META[newTier].label}】${
      skipped > 0 ? `（其余 ${skipped} 人因该阶层编制已满未变更）` : ''
    }！${changes.length > 0 ? ` ${changes[0]}` : ''}`,
  };
}

export function batchAutoAssignNonInner(
  state: SectGameState,
  scopeIds?: string[]
): { nextState: SectGameState; message: string } {
  // Auto-assign non-inner disciples to fill mine -> garden -> forge -> alchemy -> arena -> meditate
  const targetSet = scopeIds
    ? new Set(scopeIds)
    : new Set(state.disciples.filter((d) => d.tier !== 'inner').map((d) => d.id));

  const nonInnerTargets = state.disciples.filter(
    (d) => targetSet.has(d.id) && d.tier !== 'inner'
  );
  if (nonInnerTargets.length === 0) {
    return { nextState: state, message: '当前没有可批量调配的杂役或外门弟子（内门保持独立）。' };
  }

  // Count how many INNER disciples already occupy each building
  const counts: Record<BuildingId, number> = {
    hall: 0,
    garden: 0,
    mine: 0,
    alchemy: 0,
    forge: 0,
    arena: 0,
    gate: 0,
  };
  state.disciples.forEach((d) => {
    if (!targetSet.has(d.id) || d.tier === 'inner') {
      if (d.assignedBuilding !== 'meditate') {
        counts[d.assignedBuilding] += 1;
      }
    }
  });

  const assignments = new Map<string, BuildingId | 'meditate'>();

  // Order servants first for resource production, then outer for forge/arena/meditate
  const ordered = [...nonInnerTargets].sort((a, b) => {
    if (a.tier === 'servant' && b.tier !== 'servant') return -1;
    if (a.tier !== 'servant' && b.tier === 'servant') return 1;
    return 0;
  });

  for (const d of ordered) {
    const preferredOrder: BuildingId[] =
      d.tier === 'servant'
        ? d.classType === 'alchemy'
          ? ['garden', 'alchemy', 'mine', 'forge']
          : d.classType === 'guardian'
            ? ['mine', 'forge', 'garden', 'arena']
            : ['mine', 'garden', 'forge', 'alchemy']
        : d.classType === 'sword'
          ? ['arena', 'mine', 'forge']
          : d.classType === 'alchemy'
            ? ['alchemy', 'garden', 'hall']
            : d.classType === 'guardian'
              ? ['forge', 'mine', 'arena']
              : ['hall', 'arena', 'garden'];

    let placed: BuildingId | 'meditate' = 'meditate';
    for (const bId of preferredOrder) {
      if (counts[bId] < getBuildingWorkerCap(state, bId)) {
        counts[bId] += 1;
        placed = bId;
        break;
      }
    }
    assignments.set(d.id, placed);
  }

  const disciples = state.disciples.map((d) =>
    assignments.has(d.id) ? { ...d, assignedBuilding: assignments.get(d.id)! } : d
  );

  const nextState: SectGameState = { ...state, disciples };
  saveSectState(nextState);
  return {
    nextState,
    message: `已为 ${nonInnerTargets.length} 名杂役/外门弟子一键按职业契合度智能分配仙峰差事！`,
  };
}

export function batchFeedQiPillsNonInner(
  state: SectGameState,
  scopeIds?: string[]
): { nextState: SectGameState; message: string } {
  const candidates = state.disciples.filter(
    (d) =>
      d.tier !== 'inner' &&
      d.realm < 5 &&
      !(d.stage === 3 && d.exp >= d.maxExp) &&
      (!scopeIds || scopeIds.includes(d.id))
  );
  if (candidates.length === 0) {
    return { nextState: state, message: '暂无需要服用聚气丹的杂役/外门弟子。' };
  }
  if (state.resources.qiPills < 1) {
    return { nextState: state, message: '库存聚气丹不足，请先前往炼丹阁炼制。' };
  }

  let curr = state;
  let fedCount = 0;
  for (const d of candidates) {
    if (curr.resources.qiPills < 1) break;
    const res = feedDisciplePill(curr, d.id, 'qi');
    if (!res.error) {
      curr = res.nextState;
      fedCount += 1;
    }
  }
  return { nextState: curr, message: `已批量为 ${fedCount} 名杂役/外门弟子分发聚气丹，修为齐增！` };
}

export function batchBreakthroughNonInner(
  state: SectGameState,
  scopeIds?: string[]
): { nextState: SectGameState; message: string } {
  const readyList = state.disciples.filter(
    (d) =>
      d.tier !== 'inner' &&
      d.realm < 5 &&
      d.stage === 3 &&
      d.exp >= d.maxExp &&
      (!scopeIds || scopeIds.includes(d.id))
  );
  if (readyList.length === 0) {
    return { nextState: state, message: '当前没有修为圆满可破境的杂役/外门弟子。' };
  }

  let curr = state;
  let successCount = 0;
  let failCount = 0;
  for (const d of readyList) {
    const res = attemptBreakthrough(curr, d.id, false);
    if (res.error) break;
    curr = res.nextState;
    if (res.success) successCount += 1;
    else failCount += 1;
  }

  if (successCount + failCount === 0) {
    return { nextState: state, message: '灵石不足以护法破境。' };
  }
  return {
    nextState: curr,
    message: `批量破境结算：${successCount} 人成功晋升大境，${failCount} 人渡劫受挫调养中。`,
  };
}

export function batchExpelNonInner(
  state: SectGameState,
  scopeIds: string[]
): { nextState: SectGameState; message: string } {
  const targets = state.disciples.filter(
    (d) => scopeIds.includes(d.id) && d.tier !== 'inner' && !d.title
  );
  if (targets.length === 0) {
    return { nextState: state, message: '未选中可遣散的杂役/外门弟子（内门与尊位弟子受保护）。' };
  }
  if (state.disciples.length - targets.length < 1) {
    return { nextState: state, message: '宗门至少需保留 1 名弟子传承香火。' };
  }

  const removeIds = new Set(targets.map((d) => d.id));
  const recoveredArtifacts: Artifact[] = [];
  targets.forEach((d) => {
    if (d.equipment?.length) recoveredArtifacts.push(...d.equipment);
  });

  const remaining = state.disciples
    .filter((d) => !removeIds.has(d.id))
    .map((d) =>
      d.partnerId && removeIds.has(d.partnerId)
        ? { ...d, partnerId: undefined, partnerName: undefined }
        : d
    );

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'minor',
    text: `宗门整肃门风：批量礼送 ${targets.length} 名杂役/外门弟子下山，随身法器悉数回收。`,
  };

  const nextState: SectGameState = {
    ...state,
    disciples: remaining,
    artifacts: [...recoveredArtifacts, ...state.artifacts],
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return { nextState, message: `已批量精简 ${targets.length} 名弟子并回收全部佩戴法器。` };
}

// ==========================================
// 3. SECT TITLES: 圣子 / 圣女 / 长老
// ==========================================

export function appointSectTitle(
  state: SectGameState,
  discipleId: string,
  title: SectTitle | null
): { nextState: SectGameState; error?: string; message?: string } {
  const target = state.disciples.find((d) => d.id === discipleId);
  if (!target) return { nextState: state, error: '未找到该弟子。' };

  if (title === null) {
    const prevLabel = target.title ? TITLE_META[target.title].label : '尊位';
    const disciples = state.disciples.map((d) => {
      if (d.id !== discipleId) return d;
      const updated = { ...d, title: null };
      updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
      return updated;
    });
    const nextState: SectGameState = { ...state, disciples };
    saveSectState(nextState);
    return { nextState, message: `已卸任 ${target.name} 的「${prevLabel}」尊位。` };
  }

  if (target.tier !== 'inner') {
    return { nextState: state, error: '唯有【内门弟子】方可受封圣子、圣女或护法长老！' };
  }
  if (title === 'saint_son' && target.gender !== '男') {
    return { nextState: state, error: '【宗门圣子】须由内门男弟子担任。' };
  }
  if (title === 'saint_daughter' && target.gender !== '女') {
    return { nextState: state, error: '【宗门圣女】须由内门女弟子担任。' };
  }
  if (title === 'elder') {
    if (target.realm < 1) {
      return { nextState: state, error: '受封【护法长老】境界须至少达到筑基期。' };
    }
    const elderCap = getElderCap(state);
    const currentElders = state.disciples.filter((d) => d.title === 'elder' && d.id !== discipleId);
    if (currentElders.length >= elderCap) {
      return {
        nextState: state,
        error: `护法长老席位已满（${elderCap}位），升级宗门大殿可增设长老席位，或先卸任一位。`,
      };
    }
  }

  const disciples = state.disciples.map((d) => {
    // If appointing Saint Son or Saint Daughter, replace previous holder automatically
    if (d.id !== discipleId && (title === 'saint_son' || title === 'saint_daughter') && d.title === title) {
      const demoted = { ...d, title: null };
      demoted.power = computeDisciplePower(demoted, state.doctrine, state.buildings.arena.level);
      return demoted;
    }
    if (d.id === discipleId) {
      const promoted = { ...d, title, loyalty: Math.min(100, d.loyalty + 12) };
      promoted.power = computeDisciplePower(promoted, state.doctrine, state.buildings.arena.level);
      return promoted;
    }
    return d;
  });

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'major',
    text: `宗门大典诏告四方：正式册封内门天骄 ${target.name} 为【${TITLE_META[title].label}】！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      prestige: state.resources.prestige + 25,
    },
    disciples,
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `册封大典礼成！${target.name} 正式受封【${TITLE_META[title].label}】！`,
  };
}

// ==========================================
// 4. EXISTING ACTIONS (UPDATED FOR ARTIFACTS)
// ==========================================

export function assignDiscipleRole(
  state: SectGameState,
  discipleId: string,
  target: BuildingId | 'meditate'
): { nextState: SectGameState; error?: string } {
  if (target !== 'meditate') {
    const cap = getBuildingWorkerCap(state, target);
    const currentCount = state.disciples.filter(
      (d) => d.assignedBuilding === target && d.id !== discipleId
    ).length;
    if (currentCount >= cap) {
      return {
        nextState: state,
        error: `${BUILDINGS[target].name}驻守位已满（${cap}人），请升级建筑或替换其他弟子。`,
      };
    }
  }
  const disciples = state.disciples.map((d) =>
    d.id === discipleId ? { ...d, assignedBuilding: target } : d
  );
  const nextState: SectGameState = { ...state, disciples };
  saveSectState(nextState);
  return { nextState };
}

export function brewPill(
  state: SectGameState,
  pillType: PillType,
  batchCount = 1
): { nextState: SectGameState; error?: string; message?: string } {
  const recipe = PILL_RECIPES.find((r) => r.id === pillType);
  if (!recipe) return { nextState: state, error: '未知丹方。' };

  const alchemyLv = state.buildings.alchemy.level;
  if (alchemyLv < recipe.minAlchemyLevel) {
    return {
      nextState: state,
      error: `需将【九转炼丹阁】升级至 Lv.${recipe.minAlchemyLevel} 方可炼制「${recipe.name}」。`,
    };
  }

  const count = Math.max(1, Math.min(10, Math.floor(batchCount)));
  const unitCost = getPillRecipeCosts(state, pillType);
  const totalStones = unitCost.stones * count;
  const totalHerbs = unitCost.herbs * count;
  const totalEssence = unitCost.essence * count;

  if (
    state.resources.spiritStones < totalStones ||
    state.resources.spiritHerbs < totalHerbs ||
    (state.resources.artifactEssence ?? 0) < totalEssence
  ) {
    return {
      nextState: state,
      error: `材料不足，炼制「${recipe.name}」×${count} 需 ${totalStones} 灵石、${totalHerbs} 灵草${
        totalEssence > 0 ? `与 ${totalEssence} 器魂精金` : ''
      }。`,
    };
  }

  const crafting = getCraftingState(state);
  const { doubleChance, tripleChance } = getAlchemyCritRates(state);

  let produced = 0;
  let doubleHits = 0;
  let tripleHits = 0;
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    if (r < tripleChance) {
      produced += 3;
      tripleHits += 1;
    } else if (r < doubleChance) {
      produced += 2;
      doubleHits += 1;
    } else {
      produced += 1;
    }
  }

  const nextExp = crafting.alchemyMasteryExp + recipe.masteryExp * count;
  const nextRank = computeAlchemyMasteryRank(nextExp);
  const rankUp = nextRank > crafting.alchemyMasteryRank;

  const nextResources = {
    ...state.resources,
    spiritStones: state.resources.spiritStones - totalStones,
    spiritHerbs: state.resources.spiritHerbs - totalHerbs,
    artifactEssence: (state.resources.artifactEssence ?? 0) - totalEssence,
    [recipe.resourceKey]: ((state.resources[recipe.resourceKey] as number) ?? 0) + produced,
    prestige: state.resources.prestige + (recipe.tierIndex >= 5 ? 15 * count : 0),
  };

  const critText =
    tripleHits > 0
      ? `（九彩丹纹降世，暴击成丹共 ${produced} 枚！）`
      : doubleHits > 0
        ? `（丹云聚顶，一炉双丹共得 ${produced} 枚！）`
        : '';

  const logs: ChronicleEntry[] = [
    {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'SECT',
      importance: recipe.tierIndex >= 6 || tripleHits > 0 ? 'major' : 'minor',
      text: `九转炼丹阁丹香四溢！开炉 ${count} 次炼成【${recipe.name}】×${produced}${critText}`,
    },
  ];
  if (rankUp) {
    logs.push({
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'SECT',
      importance: 'major',
      text: `丹道通神！九转炼丹阁品阶晋升为【${ALCHEMY_MASTERY_RANKS[nextRank].title}】，成丹丹纹爆击率与药效大幅攀升！`,
    });
  }

  const nextState: SectGameState = {
    ...state,
    resources: nextResources,
    crafting: {
      ...crafting,
      alchemyMasteryExp: nextExp,
      alchemyMasteryRank: nextRank,
      totalBrewed: crafting.totalBrewed + produced,
    },
    ...appendSectRecords(state, logs),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `成功炼成【${recipe.name}】×${produced}${critText}${
      rankUp ? ` 丹道晋升【${ALCHEMY_MASTERY_RANKS[nextRank].title}】！` : ''
    }`,
  };
}

export function offerPillToPatriarch(
  state: SectGameState,
  pillType: 'tribulation' | 'enlightenment'
): { nextState: SectGameState; error?: string; message?: string } {
  if (state.patriarch.ascended) {
    return { nextState: state, error: '宗主已白日飞升，无需再服仙丹。' };
  }
  const recipe = PILL_RECIPES.find((r) => r.id === pillType)!;
  const stock = (state.resources[recipe.resourceKey] as number) ?? 0;
  if (stock < 1) {
    return { nextState: state, error: `库存【${recipe.name}】不足，请前往九转炼丹阁炼制。` };
  }
  const { potencyMult } = getAlchemyCritRates(state);
  const baseGain = pillType === 'enlightenment' ? 320 : 180;
  const expGain = Math.round(baseGain * potencyMult);
  const nextPatriarch = grantPatriarchExp(state.patriarch, expGain);

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'BREAKTHROUGH',
    importance: 'major',
    text: `掌门「${state.patriarchName}」闭关吞服【${recipe.name}】，大道感悟奔涌，宗主修为暴涨 +${expGain}！`,
  };

  const nextState: SectGameState = {
    ...state,
    patriarch: nextPatriarch,
    resources: {
      ...state.resources,
      [recipe.resourceKey]: stock - 1,
    },
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `宗主服下【${recipe.name}】，修为精进 +${expGain}！`,
  };
}

export function feedDisciplePill(
  state: SectGameState,
  discipleId: string,
  pillType: PillType
): { nextState: SectGameState; error?: string; message?: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, error: '未找到该弟子。' };

  const recipe = PILL_RECIPES.find((r) => r.id === pillType);
  if (!recipe) return { nextState: state, error: '未知丹药。' };

  const stock = (state.resources[recipe.resourceKey] as number) ?? 0;
  if (stock < 1) {
    return { nextState: state, error: `库存【${recipe.name}】不足，请前往炼丹阁炼制。` };
  }

  const { potencyMult } = getAlchemyCritRates(state);

  // 1. 修为丹药：聚气丹 / 凝元金丹 / 太初悟道圣丹
  if (pillType === 'qi' || pillType === 'spiritCore' || pillType === 'enlightenment') {
    if (disc.realm >= 5 && pillType !== 'enlightenment') {
      return { nextState: state, error: '该弟子已飞升成仙，无需再服修为丹。' };
    }
    const baseExp = pillType === 'enlightenment' ? 750 : pillType === 'spiritCore' ? 240 : 55;
    const gain = Math.round(baseExp * ROOT_MULTIPLIER[disc.rootGrade] * potencyMult);
    let exp = disc.exp + gain;
    let stage = disc.stage;
    let stagesAdvanced = 0;
    while (disc.realm < 5 && exp >= disc.maxExp && stage < 3) {
      exp = Math.round((exp - disc.maxExp) * 0.5);
      stage += 1;
      stagesAdvanced += 1;
    }
    if (disc.realm < 5 && stage === 3 && exp > disc.maxExp) {
      exp = disc.maxExp;
    }

    const extraLife = pillType === 'enlightenment' ? Math.round(30 * potencyMult) : 0;
    const extraBasePower = pillType === 'enlightenment' ? Math.round(80 * potencyMult) : 0;
    const loyaltyGain = pillType === 'enlightenment' ? 15 : pillType === 'spiritCore' ? 6 : 4;
    const patriarchFeedback =
      (stagesAdvanced > 0 ? stagesAdvanced * (28 + disc.realm * 22) : 0) +
      (pillType === 'enlightenment' ? Math.round(240 * potencyMult) : 0);
    const nextPatriarch = grantPatriarchExp(state.patriarch, patriarchFeedback);

    const disciples = state.disciples.map((d) => {
      if (d.id !== discipleId) return d;
      const updated: Disciple = {
        ...d,
        exp: d.realm >= 5 ? d.exp : exp,
        stage: d.realm >= 5 ? d.stage : stage,
        maxAge: d.maxAge + extraLife,
        bonusBasePower: (d.bonusBasePower ?? 0) + extraBasePower,
        loyalty: Math.min(100, d.loyalty + loyaltyGain),
        lifeEvents:
          pillType === 'enlightenment'
            ? pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `获赐绝世圣药【太初悟道圣丹】，顿悟大道，修为暴涨 +${gain}、根基战力 +${extraBasePower}、寿元 +${extraLife} 年！`
              )
            : d.lifeEvents,
      };
      updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
      return updated;
    });

    const extraLogs: ChronicleEntry[] =
      pillType === 'enlightenment'
        ? [
            {
              id: uid('log'),
              year: state.year,
              season: state.season,
              category: 'BREAKTHROUGH',
              importance: 'major',
              text: `圣丹赐道！${disc.name} 服下【太初悟道圣丹】，根基战力永久 +${extraBasePower}，反哺宗主修为 +${patriarchFeedback}！`,
            },
          ]
        : [];

    const rawNext: SectGameState = {
      ...state,
      patriarch: nextPatriarch,
      resources: {
        ...state.resources,
        [recipe.resourceKey]: stock - 1,
        prestige: state.resources.prestige + (pillType === 'enlightenment' ? 40 : 0),
      },
      disciples,
      ...appendSectRecords(state, extraLogs),
    };
    const { nextState, changes } = reconcileSectTitles(rawNext, true);
    saveSectState(nextState);
    return {
      nextState,
      message: `${disc.name} 服下【${recipe.name}】，修为精进 +${gain}${
        extraBasePower > 0 ? `、永久根基战力 +${extraBasePower}、寿元 +${extraLife}年` : ''
      }！${
        patriarchFeedback > 0 && !state.patriarch.ascended
          ? ` 反哺宗主修为 +${patriarchFeedback}！`
          : ''
      }${changes.length > 0 ? ` ${changes[0]}` : ''}`,
    };
  }

  // 2. 紫府洗髓丹：永久升阶灵根！
  if (pillType === 'marrowWash') {
    const curRootIdx = ROOT_UPGRADE_ORDER.indexOf(disc.rootGrade);
    const isAlreadyMaxRoot = curRootIdx >= ROOT_UPGRADE_ORDER.length - 1;
    const nextRoot = isAlreadyMaxRoot ? disc.rootGrade : ROOT_UPGRADE_ORDER[curRootIdx + 1];
    const extraPower = isAlreadyMaxRoot ? Math.round(55 * potencyMult) : 0;

    const disciples = state.disciples.map((d) => {
      if (d.id !== discipleId) return d;
      const updated: Disciple = {
        ...d,
        rootGrade: nextRoot,
        bonusBasePower: (d.bonusBasePower ?? 0) + extraPower,
        loyalty: Math.min(100, d.loyalty + 12),
        lifeEvents: pushLifeEvent(
          d.lifeEvents,
          state.year,
          state.season,
          isAlreadyMaxRoot
            ? `服下【紫府洗髓丹】重塑仙骨，天灵根愈发纯粹，永久根基战力 +${extraPower}！`
            : `服下【紫府洗髓丹】伐毛洗髓，灵根逆天蜕变，由「${d.rootGrade}」晋升为「${nextRoot}」！`
        ),
      };
      updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
      return updated;
    });

    const log: ChronicleEntry = {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'BREAKTHROUGH',
      importance: 'major',
      text: isAlreadyMaxRoot
        ? `洗髓重铸！${disc.name} 吞服【紫府洗髓丹】，仙骨蜕变，永久根基战力 +${extraPower}！`
        : `逆天改命！${disc.name} 吞服【紫府洗髓丹】，灵根由「${disc.rootGrade}」永久升阶为【${nextRoot}】！`,
    };

    const rawNext: SectGameState = {
      ...state,
      resources: {
        ...state.resources,
        marrowWashPills: stock - 1,
        prestige: state.resources.prestige + 25,
      },
      disciples,
      ...appendSectRecords(state, [log]),
    };
    const { nextState, changes } = reconcileSectTitles(rawNext, true);
    saveSectState(nextState);
    return {
      nextState,
      message: isAlreadyMaxRoot
        ? `${disc.name} 已为天灵根，服下紫府洗髓丹后永久根基战力 +${extraPower}！${changes[0] ?? ''}`
        : `洗髓大成！${disc.name} 灵根由【${disc.rootGrade}】永久晋升为【${nextRoot}】！${changes[0] ?? ''}`,
    };
  }

  // 3. 九转延寿丹
  if (pillType === 'longevity') {
    const lifeGain = Math.round(45 * potencyMult);
    const disciples = state.disciples.map((d) =>
      d.id === discipleId
        ? {
            ...d,
            maxAge: d.maxAge + lifeGain,
            loyalty: Math.min(100, d.loyalty + 8),
            injuredSeasons: 0,
            lifeEvents: pushLifeEvent(
              d.lifeEvents,
              state.year,
              state.season,
              `蒙掌门厚爱获赐九转延寿金丹，寿元暴增 ${lifeGain} 年且旧伤尽愈！`
            ),
          }
        : d
    );
    const log: ChronicleEntry = {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'SECT',
      importance: 'minor',
      text: `掌门赐下珍贵延寿金丹，${disc.name} 寿元暴增 ${lifeGain} 年且旧伤尽愈！`,
    };
    const rawNext: SectGameState = {
      ...state,
      resources: { ...state.resources, longevityPills: stock - 1 },
      disciples,
      ...appendSectRecords(state, [log]),
    };
    const { nextState } = reconcileSectTitles(rawNext, true);
    saveSectState(nextState);
    return { nextState, message: `${disc.name} 服下延寿丹，寿元 +${lifeGain} 年！` };
  }

  // 4. 渡劫护道仙丹直接敬献宗主（若从炼丹阁直接点击）
  if (pillType === 'tribulation') {
    return offerPillToPatriarch(state, 'tribulation');
  }

  return { nextState: state, error: '该丹药需在弟子圆满破境时服用。' };
}

export function attemptBreakthrough(
  state: SectGameState,
  discipleId: string,
  pillMode: boolean | 'none' | 'foundation' | 'tribulation'
): { nextState: SectGameState; success: boolean; message: string; error?: string } {
  const resolvedMode =
    pillMode === true ? 'foundation' : pillMode === false ? 'none' : pillMode;
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, success: false, message: '', error: '未找到该弟子。' };
  if (disc.realm >= 5) return { nextState: state, success: false, message: '', error: '已达飞升仙尊之境。' };
  if (disc.stage < 3 || disc.exp < disc.maxExp) {
    return { nextState: state, success: false, message: '', error: '需修炼至当前大境「圆满」方可渡劫破境。' };
  }

  const realmInfo = REALM_DATA[disc.realm];
  if (state.resources.spiritStones < realmInfo.breakthroughStoneCost) {
    return {
      nextState: state,
      success: false,
      message: '',
      error: `护法聚灵阵需消耗 ${realmInfo.breakthroughStoneCost} 灵石。`,
    };
  }
  if (resolvedMode === 'foundation' && state.resources.foundationPills < 1) {
    return { nextState: state, success: false, message: '', error: '库存筑基破境丹不足。' };
  }
  if (resolvedMode === 'tribulation' && (state.resources.tribulationPills ?? 0) < 1) {
    return { nextState: state, success: false, message: '', error: '库存渡劫护道仙丹不足。' };
  }

  const chance = getBreakthroughChance(state, disc, resolvedMode);
  const success = Math.random() < chance;
  const nextRealm = (disc.realm + 1) as RealmIndex;

  let message = '';
  let ascendedDelta = 0;
  let breakthroughDelta = 0;
  let prestigeGain = 0;

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    if (success) {
      breakthroughDelta = 1;
      if (nextRealm === 5) ascendedDelta = 1;
      prestigeGain = 65 + nextRealm * 55;
      const upgraded: Disciple = {
        ...d,
        realm: nextRealm,
        stage: 1,
        exp: 0,
        maxExp: REALM_DATA[nextRealm].baseMaxExp,
        maxAge: d.maxAge + REALM_DATA[nextRealm].lifespanGain,
        loyalty: Math.min(100, d.loyalty + 10),
        injuredSeasons: 0,
        lifeEvents: pushLifeEvent(
          d.lifeEvents,
          state.year,
          state.season,
          nextRealm === 5
            ? `渡尽九重天劫，成功飞升晋入【飞升仙尊】之境，留名万古！`
            : `雷劫散尽，破境晋入【${REALM_DATA[nextRealm].name}】，寿元增涨 +${REALM_DATA[nextRealm].lifespanGain} 年！`
        ),
      };
      upgraded.power = computeDisciplePower(upgraded, state.doctrine, state.buildings.arena.level);
      message =
        nextRealm === 5
          ? `天降金莲！${d.name} 成功渡劫飞升，晋入【飞升仙尊】之境，全宗名动修真界！`
          : `雷劫散尽！${d.name} 成功突破至【${REALM_DATA[nextRealm].name}】，寿元 +${REALM_DATA[nextRealm].lifespanGain}年，战力大涨！`;
      return upgraded;
    } else {
      message = `破境失利！${d.name} 灵力反噬受了轻伤（调养2季），修为小损，积攒底蕴后再试！`;
      const failed: Disciple = {
        ...d,
        exp: Math.round(d.maxExp * 0.65),
        injuredSeasons: 2,
        lifeEvents: pushLifeEvent(
          d.lifeEvents,
          state.year,
          state.season,
          `冲击【${REALM_DATA[nextRealm].name}】失利，灵力反噬负伤静养。`
        ),
      };
      failed.power = computeDisciplePower(failed, state.doctrine, state.buildings.arena.level);
      return failed;
    }
  });

  const patriarchFeedback = success ? 90 + nextRealm * 75 : 0;
  const nextPatriarch = grantPatriarchExp(state.patriarch, patriarchFeedback);
  const fullMessage =
    success && patriarchFeedback > 0 && !state.patriarch.ascended
      ? `${message} 宗主感应反哺修为 +${patriarchFeedback}！`
      : message;

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: success ? 'BREAKTHROUGH' : 'CRISIS',
    importance: success ? 'major' : 'minor',
    text: fullMessage,
  };

  const rawNext: SectGameState = {
    ...state,
    patriarch: nextPatriarch,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - realmInfo.breakthroughStoneCost,
      foundationPills: state.resources.foundationPills - (resolvedMode === 'foundation' ? 1 : 0),
      tribulationPills:
        (state.resources.tribulationPills ?? 0) - (resolvedMode === 'tribulation' ? 1 : 0),
      prestige: state.resources.prestige + prestigeGain,
    },
    disciples,
    ascendedCount: state.ascendedCount + ascendedDelta,
    totalBreakthroughs: state.totalBreakthroughs + breakthroughDelta,
    ...appendSectRecords(state, [log]),
  };

  const { nextState: titledState, changes } = reconcileSectTitles(rawNext, true);
  const updatedTarget = titledState.disciples.find((d) => d.id === discipleId);
  const specialEvt =
    updatedTarget && !titledState.activeEvent
      ? maybeTriggerSpecialDestinyEvent(
          titledState,
          updatedTarget,
          success ? 'breakthrough_success' : 'breakthrough_fail',
          REALM_DATA[nextRealm].name
        )
      : null;

  const finalState: SectGameState = specialEvt
    ? { ...titledState, activeEvent: specialEvt }
    : titledState;

  saveSectState(finalState);
  return {
    nextState: finalState,
    success,
    message: `${fullMessage}${changes.length > 0 ? ` ${changes[0]}` : ''}${
      specialEvt ? ` 突发奇缘【${specialEvt.title}】！` : ''
    }`,
  };
}

export function expelDisciple(state: SectGameState, discipleId: string): SectGameState {
  const target = state.disciples.find((d) => d.id === discipleId);
  if (!target || state.disciples.length <= 1) return state;

  const recovered = target.equipment ?? [];
  const remaining = state.disciples
    .filter((d) => d.id !== discipleId)
    .map((d) =>
      d.partnerId === discipleId ? { ...d, partnerId: undefined, partnerName: undefined } : d
    );

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'minor',
    text: `掌门收回身份玉牌，将 ${target.name} 礼送出山门${recovered.length > 0 ? `，收回 ${recovered.length} 件法器` : ''}。`,
  };

  const rawNext: SectGameState = {
    ...state,
    disciples: remaining,
    artifacts: [...recovered, ...state.artifacts],
    ...appendSectRecords(state, [log]),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return nextState;
}

export function arrangeMarriage(
  state: SectGameState,
  discAId: string,
  discBId: string
): { nextState: SectGameState; message?: string; error?: string } {
  if (discAId === discBId) return { nextState: state, error: '无法与自身结为道侣。' };
  const discA = state.disciples.find((d) => d.id === discAId);
  const discB = state.disciples.find((d) => d.id === discBId);
  if (!discA || !discB) return { nextState: state, error: '未找到指定门人。' };
  if (discA.partnerId || discB.partnerId) {
    return { nextState: state, error: '其中一方已有道侣，不可重婚。' };
  }
  if (state.resources.spiritStones < 50) {
    return { nextState: state, error: '赐婚合籍大典需消耗 50 灵石。' };
  }

  const disciples = state.disciples.map((d) => {
    if (d.id === discAId) {
      return {
        ...d,
        partnerId: discBId,
        partnerName: discB.name,
        loyalty: Math.min(100, d.loyalty + 12),
        lifeEvents: pushLifeEvent(
          d.lifeEvents,
          state.year,
          state.season,
          `蒙掌门赐婚主礼，与同门 ${discB.name} 结为道侣，双修共证大道！`
        ),
      };
    }
    if (d.id === discBId) {
      return {
        ...d,
        partnerId: discAId,
        partnerName: discA.name,
        loyalty: Math.min(100, d.loyalty + 12),
        lifeEvents: pushLifeEvent(
          d.lifeEvents,
          state.year,
          state.season,
          `蒙掌门赐婚主礼，与同门 ${discA.name} 结为道侣，双修共证大道！`
        ),
      };
    }
    return d;
  });

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'ROMANCE',
    importance: 'major',
    text: `宗门大喜！掌门亲赐良缘，${discA.name} 与 ${discB.name} 正式结为道侣，双修互助修为大进！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - 50,
      prestige: state.resources.prestige + 20,
    },
    disciples,
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return {
    nextState,
    message: `赐婚功成！${discA.name} 与 ${discB.name} 结为道侣，每季双修 +20% 并可诞育子嗣！`,
  };
}

export function prayForChild(
  state: SectGameState,
  discipleId: string
): { nextState: SectGameState; error?: string } {
  if (state.activeEvent) {
    return { nextState: state, error: '当前有待裁决的宗门事务，请先处理。' };
  }
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc || !disc.partnerId) {
    return { nextState: state, error: '需先结为道侣方可孕育子嗣。' };
  }
  const partner = state.disciples.find((d) => d.id === disc.partnerId);
  if (!partner) {
    return { nextState: state, error: '道侣已不在门中。' };
  }
  if (state.resources.spiritStones < 60) {
    return { nextState: state, error: '开启聚灵安胎祈福阵需消耗 60 灵石。' };
  }

  const birthEvt = createChildBirthEvent(state, disc, partner);
  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - 60,
    },
    activeEvent: birthEvt,
  };
  saveSectState(nextState);
  return { nextState };
}

export function resolveSectEvent(
  state: SectGameState,
  choiceId: string,
  selectedDiscipleId?: string
): { nextState: SectGameState; outcomeMessage: string } {
  const evt = state.activeEvent;
  if (!evt) return { nextState: state, outcomeMessage: '' };

  const resources = { ...state.resources };
  let disciples = [...state.disciples];
  let artifacts = [...state.artifacts];
  let peakRelations = getPeakRelations(state);
  let category: ChronicleEntry['category'] = 'SECT';
  let outcomeMessage = '';

  if (evt.kind === 'CHILD_BIRTH' && evt.childData) {
    const child = evt.childData;
    const [pAId, pBId] = child.parentIds;
    const [pAName, pBName] = child.parentNames;

    if (child.hasSpiritRoot && child.rootGrade && choiceId === 'keep_in_sect') {
      const cap = getDiscipleCap(state);
      if (disciples.length < cap) {
        const tierCaps = getTierCaps(state);
        const tierCounts: Record<DiscipleTier, number> = {
          servant: disciples.filter((d) => d.tier === 'servant').length,
          outer: disciples.filter((d) => d.tier === 'outer').length,
          inner: disciples.filter((d) => d.tier === 'inner').length,
        };
        const preferredTier: DiscipleTier =
          child.rootGrade === '天灵根' || child.rootGrade === '单灵根'
            ? 'inner'
            : child.rootGrade === '双灵根'
              ? 'outer'
              : 'servant';
        const fallbackOrder: Record<DiscipleTier, DiscipleTier[]> = {
          inner: ['inner', 'outer', 'servant'],
          outer: ['outer', 'servant', 'inner'],
          servant: ['servant', 'outer', 'inner'],
        };
        const resolvedTier =
          fallbackOrder[preferredTier].find((t) => tierCounts[t] < tierCaps[t]) ?? preferredTier;

        const maxAge = 92 + child.traits.reduce((a, t) => a + (t.lifespanBonus ?? 0), 0);
        const destinyText = child.specialDestiny
          ? `，天生身负【${SPECIAL_DESTINIES[child.specialDestiny].name}】命格`
          : '';
        const newChild: Disciple = {
          id: uid('disc'),
          name: child.name,
          gender: child.gender,
          classType: child.classType,
          tier: resolvedTier,
          title: null,
          peakId: getDefaultPeakForClass(child.classType),
          rootGrade: child.rootGrade,
          element: child.element,
          realm: 0,
          stage: 1,
          exp: 0,
          maxExp: REALM_DATA[0].baseMaxExp,
          age: 6,
          maxAge,
          loyalty: 95,
          power: 0,
          assignedBuilding: 'meditate',
          traits: child.traits,
          specialDestiny: child.specialDestiny,
          equipment: [],
          injuredSeasons: 0,
          joinedYear: state.year,
          biography: `生于本宗，系 ${pAName} 与 ${pBName} 之子嗣，幼年测出「${child.rootGrade}」收入山门悉心培养${destinyText}。`,
          lifeEvents: [
            {
              id: uid('life'),
              year: state.year,
              season: state.season,
              text: `降生于「${state.sectName}」（父母：${pAName}、${pBName}），测出「${child.rootGrade}」${destinyText}，正式编入【${TIER_META[resolvedTier].label}】培养！`,
            },
          ],
          portrait:
            child.portrait ??
            generateUniquePortrait(
              collectPortraitSignatures(disciples, state.candidates),
              `child:${child.name}:${state.year}`,
              child.gender,
              child.classType
            ),
        };
        newChild.power = computeDisciplePower(newChild, state.doctrine, state.buildings.arena.level);

        disciples = disciples.map((d) =>
          d.id === pAId || d.id === pBId
            ? {
                ...d,
                loyalty: 100,
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `喜得子嗣「${child.name}」（${child.rootGrade}），蒙掌门收入门墙悉心培养！`
                ),
              }
            : d
        );
        disciples = [newChild, ...disciples];
        resources.prestige += child.rootGrade === '天灵根' ? 50 : 25;
        category = 'ROMANCE';
        outcomeMessage = `香火鼎盛！${pAName} 与 ${pBName} 之子「${child.name}」（${child.rootGrade}${
          child.specialDestiny ? ` · ${SPECIAL_DESTINIES[child.specialDestiny].name}` : ''
        }）已收入【${TIER_META[resolvedTier].label}】悉心培养！`;
      } else {
        resources.prestige += 35;
        disciples = disciples.map((d) =>
          d.id === pAId || d.id === pBId
            ? {
                ...d,
                loyalty: Math.min(100, d.loyalty + 10),
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `诞下灵根子嗣「${child.name}」（${child.rootGrade}），因山门编制暂满，记名仙籍寄养于附庸仙族。`
                ),
              }
            : d
        );
        category = 'ROMANCE';
        outcomeMessage = `山门编制已满，「${child.name}」（${child.rootGrade}）暂记名仙籍送往附庸仙族寄养，宗门声望 +35！`;
      }
    } else if (choiceId === 'give_allowance' && resources.spiritStones >= 20) {
      resources.spiritStones -= 20;
      resources.prestige += 10;
      disciples = disciples.map((d) =>
        d.id === pAId || d.id === pBId
          ? {
              ...d,
              loyalty: Math.min(100, d.loyalty + 8),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `诞下无灵根凡胎「${child.name}」，蒙掌门赐金银送下山门安度凡尘。`
              ),
            }
          : d
      );
      category = 'ROMANCE';
      outcomeMessage = `掌门仁厚！赐予盘缠将无灵根凡胎「${child.name}」安顿于山下富户，${pAName} 与 ${pBName} 感激涕零（忠心 +8，声望 +10）。`;
    } else {
      const rootDesc = child.hasSpiritRoot && child.rootGrade ? child.rootGrade : '无灵根凡胎';
      disciples = disciples.map((d) =>
        d.id === pAId || d.id === pBId
          ? {
              ...d,
              loyalty: Math.max(30, d.loyalty - 4),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `诞下子嗣「${child.name}」（${rootDesc}），未能留驻仙门，送往凡间自生自灭。`
              ),
            }
          : d
      );
      category = 'ROMANCE';
      outcomeMessage = `仙凡有别，${pAName} 与 ${pBName} 之子「${child.name}」（${rootDesc}）已被送下山门，于红尘凡间自生自灭。`;
    }
  } else if (evt.kind === 'ROMANCE_PROPOSAL') {
    const [idA, idB] = evt.involvedDiscipleIds;
    const discA = disciples.find((d) => d.id === idA);
    const discB = disciples.find((d) => d.id === idB);

    if (discA && discB) {
      if (choiceId === 'bless' && resources.spiritStones >= 60) {
        resources.spiritStones -= 60;
        resources.prestige += 30;
        disciples = disciples.map((d) => {
          if (d.id === idA)
            return {
              ...d,
              partnerId: idB,
              partnerName: discB.name,
              loyalty: 100,
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `在掌门主婚下与 ${discB.name} 结为道侣，双修共证长生！`
              ),
            };
          if (d.id === idB)
            return {
              ...d,
              partnerId: idA,
              partnerName: discA.name,
              loyalty: 100,
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `在掌门主婚下与 ${discA.name} 结为道侣，双修共证长生！`
              ),
            };
          return d;
        });
        category = 'ROMANCE';
        outcomeMessage = `大殿张灯结彩，${discA.name} 与 ${discB.name} 在掌门见证下正式结为道侣！双修互助令二人修炼大增，宗门声望 +30。`;
      } else if (choiceId === 'forbid') {
        disciples = disciples.map((d) => {
          if (d.id === idA || d.id === idB) {
            return {
              ...d,
              loyalty: Math.max(30, d.loyalty - 15),
              exp: Math.min(d.maxExp, d.exp + 45),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `情缘受门规所阻，奉命分峰苦修，沉淀修为 +45。`
              ),
            };
          }
          return d;
        });
        category = 'ROMANCE';
        outcomeMessage = `掌门铁面无私令二人分峰苦修，虽心怀幽怨，却也在孤寂中沉淀了 +45 修为。`;
      } else {
        disciples = disciples.map((d) => {
          if (d.id === idA)
            return {
              ...d,
              partnerId: idB,
              partnerName: discB.name,
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `与同门 ${discB.name} 低调结为道侣，携手共赴仙途。`
              ),
            };
          if (d.id === idB)
            return {
              ...d,
              partnerId: idA,
              partnerName: discA.name,
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `与同门 ${discA.name} 低调结为道侣，携手共赴仙途。`
              ),
            };
          return d;
        });
        category = 'ROMANCE';
        outcomeMessage = `${discA.name} 与 ${discB.name} 拜谢掌门成全，低调结为道侣，携手共进仙途。`;
      }
    }
  } else if (evt.kind === 'DEMON_RAID') {
    const raidPower = evt.recommendedPower ?? 300;
    const odds = evaluateDemonRaidOdds(state, raidPower);
    if (choiceId === 'fight') {
      const victory = Math.random() < odds.winChance;
      const luckMeta = getDailyLuckMeta(odds.dailyLuck);
      const bonusSummary = `全宗战力 ${odds.basePower} · 忠心加成 ${
        odds.loyaltyBonusPct >= 0 ? `+${odds.loyaltyBonusPct}%` : `${odds.loyaltyBonusPct}%`
      } · 今日运势「${luckMeta.label}」${
        odds.luckBonusPct >= 0 ? `+${odds.luckBonusPct}%` : `${odds.luckBonusPct}%`
      } → 综合战力 ${odds.effectivePower}（胜率 ${Math.round(odds.winChance * 100)}%）`;
      if (victory) {
        const lootStones = Math.round(135 + raidPower * 0.28);
        const lootEssence = Math.max(2, Math.round(raidPower / 220));
        resources.spiritStones += lootStones;
        resources.artifactEssence = (resources.artifactEssence ?? 0) + lootEssence;
        resources.prestige += 80;
        disciples = disciples.map((d) => ({
          ...d,
          loyalty: Math.min(100, d.loyalty + 3),
        }));
        category = 'EXPEDITION';
        outcomeMessage = `护山大阵大胜外敌！【${bonusSummary}】力破来犯魔修，缴获灵石 +${lootStones}、器魂精金 +${lootEssence}，威震四方（声望 +80，全宗忠心 +3）！`;
      } else {
        const lostStones = Math.min(resources.spiritStones, 115);
        resources.spiritStones -= lostStones;
        resources.prestige = Math.max(0, resources.prestige - 20);
        if (disciples.length > 0) {
          const victimIdx = Math.floor(Math.random() * Math.min(3, disciples.length));
          disciples[victimIdx] = {
            ...disciples[victimIdx],
            injuredSeasons: 2,
            lifeEvents: pushLifeEvent(
              disciples[victimIdx].lifeEvents,
              state.year,
              state.season,
              `护山大阵迎击外敌激战负伤，退守药峰调养 2 季。`
            ),
          };
          outcomeMessage = `激战失利！【${bonusSummary}】敌众势大被迫退守大殿，损失 ${lostStones} 灵石、声望 -20，${disciples[victimIdx].name} 负伤调养。`;
        } else {
          outcomeMessage = `激战失利！【${bonusSummary}】损失 ${lostStones} 灵石与 20 声望。`;
        }
        category = 'CRISIS';
      }
    } else {
      const paid = Math.min(resources.spiritStones, 140);
      resources.spiritStones -= paid;
      resources.prestige = Math.max(0, resources.prestige - 25);
      disciples = disciples.map((d) => ({
        ...d,
        loyalty: Math.max(20, d.loyalty - 2),
      }));
      category = 'CRISIS';
      outcomeMessage = `忍辱负重交出 ${paid} 灵石送走魔修，山门得以保全（声望 -25，全宗忠心 -2），全体弟子暗立雪耻之志。`;
    }
  } else if (evt.kind === 'GATE_CHALLENGE' && evt.challengerData) {
    const foe = evt.challengerData;
    if (choiceId === 'accept_duel' && disciples.length > 0) {
      const champion =
        disciples.find((d) => d.id === selectedDiscipleId) ??
        disciples
          .slice()
          .sort(
            (a, b) =>
              computeDisciplePower(b, state.doctrine, state.buildings.arena.level) -
              computeDisciplePower(a, state.doctrine, state.buildings.arena.level)
          )[0];
      const duelOdds = evaluateGateChallengeOdds(state, champion, foe.power);
      const victory = Math.random() < duelOdds.winChance;
      const luckMeta = getDailyLuckMeta(duelOdds.dailyLuck);
      const summaryTag = `${champion.name} 综合战力 ${duelOdds.effectivePower} vs ${foe.name} ${foe.power}（忠心 ${
        duelOdds.loyaltyBonusPct >= 0 ? `+${duelOdds.loyaltyBonusPct}%` : `${duelOdds.loyaltyBonusPct}%`
      } · 运势「${luckMeta.label}」${
        duelOdds.luckBonusPct >= 0 ? `+${duelOdds.luckBonusPct}%` : `${duelOdds.luckBonusPct}%`
      }）`;

      if (victory) {
        const rewardStones = Math.round(130 + foe.power * 0.45);
        const rewardEssence = Math.max(2, Math.round(foe.power / 160));
        resources.spiritStones += rewardStones;
        resources.artifactEssence = (resources.artifactEssence ?? 0) + rewardEssence;
        resources.prestige += 90;

        let seizedArtifact: Artifact | null = null;
        if (Math.random() < 0.42) {
          seizedArtifact = generateArtifact(foe.power >= 380 ? '地阶' : '玄阶', state.year);
          artifacts = [seizedArtifact, ...artifacts];
        }

        disciples = disciples.map((d) => {
          if (d.id !== champion.id) return d;
          const nextD: Disciple = {
            ...d,
            exp: Math.min(d.maxExp, d.exp + 95),
            bonusBasePower: (d.bonusBasePower ?? 0) + 28,
            loyalty: Math.min(100, d.loyalty + 10),
            lifeEvents: pushLifeEvent(
              d.lifeEvents,
              state.year,
              state.season,
              `于山门演武台正面击溃前来踢馆的「${foe.sectName}」${foe.title}【${foe.name}】，扬威四海，修为 +95、根基战力永久 +28！`
            ),
          };
          nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
          return nextD;
        });

        category = 'EXPEDITION';
        outcomeMessage = `扬我宗威！${champion.name} 登台力挫「${foe.sectName}」${foe.name}！【${summaryTag}】获胜赔礼灵石 +${rewardStones}、精金 +${rewardEssence}、声望 +90${
          seizedArtifact ? `，更夺得【${seizedArtifact.rarity}·${seizedArtifact.name}】` : ''
        }，${champion.name} 战力永久 +28！`;
      } else {
        const wagerLoss = Math.min(resources.spiritStones, 65);
        resources.spiritStones -= wagerLoss;
        resources.prestige = Math.max(0, resources.prestige - 35);
        disciples = disciples.map((d) => {
          if (d.id !== champion.id) return d;
          return {
            ...d,
            exp: Math.min(d.maxExp, d.exp + 38),
            injuredSeasons: 2,
            lifeEvents: pushLifeEvent(
              d.lifeEvents,
              state.year,
              state.season,
              `迎战踢山门的「${foe.sectName}」${foe.name} 惜败负伤，虽折锐气亦悟得实战经验（修为 +38）。`
            ),
          };
        });
        category = 'CRISIS';
        outcomeMessage = `遗憾落败！${champion.name} 激战「${foe.sectName}」${foe.name} 不敌负伤！【${summaryTag}】折损声望 -35、灵石 -${wagerLoss}，但 ${champion.name} 战后感悟修为 +38。`;
      }
    } else {
      resources.prestige = Math.max(0, resources.prestige - 30);
      disciples = disciples.map((d) => ({
        ...d,
        loyalty: Math.max(20, d.loyalty - 3),
      }));
      category = 'CRISIS';
      outcomeMessage = `掌门下令紧闭山门暂避锋芒，「${foe.sectName}」${foe.name} 大笑扬长而去，宗门声望 -30，全体弟子忠心 -3。`;
    }
  } else if (evt.kind === 'PEAK_CONFLICT' && evt.peakConflictData) {
    const { peakA, peakB, conflictKind, discipleAId, discipleBId } = evt.peakConflictData;
    const cfgA = PEAK_CONFIGS[peakA];
    const cfgB = PEAK_CONFIGS[peakB];
    const dA = discipleAId ? disciples.find((d) => d.id === discipleAId) : undefined;
    const dB = discipleBId ? disciples.find((d) => d.id === discipleBId) : undefined;

    if (conflictKind === 'forbidden_love') {
      if (choiceId === 'bless_cross_peak' && resources.spiritStones >= 50) {
        resources.spiritStones -= 50;
        resources.prestige += 35;
        if (dA && dB && !dA.partnerId && !dB.partnerId) {
          disciples = disciples.map((d) => {
            if (d.id === dA.id) {
              return {
                ...d,
                partnerId: dB.id,
                partnerName: dB.name,
                loyalty: 100,
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `冲破「${cfgA.name}」与「${cfgB.name}」两峰宿怨，蒙掌门主婚与 ${dB.name} 结为跨峰道侣！`
                ),
              };
            }
            if (d.id === dB.id) {
              return {
                ...d,
                partnerId: dA.id,
                partnerName: dA.name,
                loyalty: 100,
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `冲破「${cfgA.name}」与「${cfgB.name}」两峰宿怨，蒙掌门主婚与 ${dA.name} 结为跨峰道侣！`
                ),
              };
            }
            return d;
          });
        }
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          30,
          `${dA?.name ?? cfgA.shortName + '弟子'}与${dB?.name ?? cfgB.shortName + '弟子'}跨峰结为道侣，两峰积怨大为冰释！`
        );
        category = 'ROMANCE';
        outcomeMessage = `化干戈为玉帛！掌门亲自主持「${cfgA.name}」与「${cfgB.name}」跨峰佳偶大婚，两峰情谊暴涨 +30，宗门声望 +35！`;
      } else {
        disciples = disciples.map((d) => {
          if (d.id === discipleAId || d.id === discipleBId) {
            return {
              ...d,
              loyalty: Math.max(25, d.loyalty - 14),
              exp: Math.min(d.maxExp, d.exp + 65),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `跨峰情缘遭掌门与长老拆散，心伤斩情后修为暴涨 +65。`
              ),
            };
          }
          return d;
        });
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          -20,
          `跨峰私恋被强行拆散，两峰各自护短，昔日恩怨更深一层。`
        );
        category = 'ROMANCE';
        outcomeMessage = `掌门顺从峰规拆散跨峰私恋，「${cfgA.name}」与「${cfgB.name}」关系恶化 -20，但当事人斩情悟道修为 +65。`;
      }
    } else if (conflictKind === 'vein_dispute') {
      if (choiceId === 'split_fair' && resources.spiritStones >= 60) {
        resources.spiritStones -= 60;
        resources.prestige += 25;
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          20,
          `掌门铁腕平分灵脉并赐石抚慰，两峰暂息夺脉干戈。`
        );
        category = 'SECT';
        outcomeMessage = `掌门出资 60 灵石扩建灵泉平分两脉，「${cfgA.name}」与「${cfgB.name}」握手言和（关系 +20，声望 +25）。`;
      } else if (choiceId === 'favor_a') {
        resources.spiritStones += 90;
        resources.spiritHerbs += 40;
        disciples = disciples.map((d) => {
          const p = d.peakId ?? getDefaultPeakForClass(d.classType);
          if (p === peakA) return { ...d, loyalty: Math.min(100, d.loyalty + 6) };
          if (p === peakB) return { ...d, loyalty: Math.max(25, d.loyalty - 8) };
          return d;
        });
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          -22,
          `灵脉归属判予「${cfgA.name}」，「${cfgB.name}」上下愤愤不平，誓要在下届大比讨回公道！`
        );
        category = 'CRISIS';
        outcomeMessage = `掌门将新脉判归「${cfgA.name}」，立即采得灵石 +90、灵草 +40；然「${cfgB.name}」心生怨怼，两峰关系 -22！`;
      } else {
        disciples = disciples.map((d) => {
          const p = d.peakId ?? getDefaultPeakForClass(d.classType);
          if (p === peakA || p === peakB) {
            return { ...d, exp: Math.min(d.maxExp, d.exp + 48) };
          }
          return d;
        });
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          -12,
          `两峰在灵泉旁以武定归属，战意沸腾却也结下新梁子。`
        );
        category = 'EXPEDITION';
        outcomeMessage = `两峰弟子演武争脉打得难解难分，参战两峰门人皆得实战修为 +48，但两峰积怨 -12！`;
      }
    } else {
      // secret_theft or grudge_duel
      if (choiceId === 'reconcile' && resources.spiritStones >= 70) {
        resources.spiritStones -= 70;
        resources.prestige += 35;
        disciples = disciples.map((d) => {
          const p = d.peakId ?? getDefaultPeakForClass(d.classType);
          if (p === peakA || p === peakB) {
            return { ...d, exp: Math.min(d.maxExp, d.exp + 35), loyalty: Math.min(100, d.loyalty + 5) };
          }
          return d;
        });
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          24,
          `掌门设宴促成两峰合道共参，昔日旧恨化作惺惺相惜！`
        );
        category = 'SECT';
        outcomeMessage = `掌门设解怨宴促成「${cfgA.name}」与「${cfgB.name}」互通秘术，两峰关系 +24，两峰弟子修为 +35、忠心 +5！`;
      } else {
        resources.prestige += 15;
        let injuredName = '';
        if (dA) {
          injuredName = dA.name;
          disciples = disciples.map((d) =>
            d.id === dA.id
              ? {
                  ...d,
                  injuredSeasons: 1,
                  bonusBasePower: (d.bonusBasePower ?? 0) + 14,
                  lifeEvents: pushLifeEvent(
                    d.lifeEvents,
                    state.year,
                    state.season,
                    `与「${cfgB.name}」门人私斗较劲虽受轻伤，却激发出战意根基 +14。`
                  ),
                }
              : d
          );
        }
        peakRelations = adjustPeakRelation(
          peakRelations,
          peakA,
          peakB,
          -18,
          `两峰争执不休大打出手，仇恨再度升级！`
        );
        category = 'CRISIS';
        outcomeMessage = `掌门任由两峰按门规自决，双方激斗一番（两峰关系 -18）${
          injuredName ? `，${injuredName} 轻伤却悟得根基 +14` : ''
        }。`;
      }
    }
  } else if (evt.kind === 'ANCIENT_RECIPE') {
    if (choiceId === 'buy' && resources.spiritStones >= 160) {
      resources.spiritStones -= 160;
      resources.foundationPills += 2;
      const bonusArt = generateArtifact('地阶', state.year);
      artifacts = [bonusArt, ...artifacts];
      category = 'FORGE';
      outcomeMessage = `打开玉匣宝光四射！喜得筑基破境丹 ×2 与【地阶 · ${bonusArt.name}】（已入宝库）！`;
    } else {
      resources.prestige += 15;
      outcomeMessage = '游方器师品茶离去，称赞贵派进退有度，宗门声望 +15。';
    }
  } else if (evt.kind === 'MOUNTAIN_ENLIGHTENMENT') {
    const targetId = evt.involvedDiscipleIds[0];
    if (choiceId === 'focus_one' && resources.spiritHerbs >= 35) {
      resources.spiritHerbs -= 35;
      resources.prestige += 25;
      disciples = disciples.map((d) =>
        d.id === targetId ? { ...d, exp: Math.min(d.maxExp, d.exp + 110) } : d
      );
      const tName = disciples.find((d) => d.id === targetId)?.name ?? '弟子';
      category = 'BREAKTHROUGH';
      outcomeMessage = `灵草聚阵成功！${tName} 独吞紫气，修为暴涨 +110，声望 +25！`;
    } else {
      resources.prestige += 15;
      disciples = disciples.map((d) => ({
        ...d,
        exp: Math.min(d.maxExp, d.exp + 32),
      }));
      category = 'BREAKTHROUGH';
      outcomeMessage = '晨钟回荡云海，全宗门人共沐紫气，人人修为精进 +32！';
    }
  } else if (evt.kind === 'GRANDPA_RING') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'accept_master' && resources.spiritStones >= 80 && target) {
      resources.spiritStones -= 80;
      resources.prestige += 45;
      const newRoot = upgradeRootGrade(target.rootGrade, 1);
      const giftArt = generateArtifact(
        target.specialDestiny === 'heaven_chosen' ? '地阶' : '玄阶',
        state.year
      );
      artifacts = [giftArt, ...artifacts];
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          rootGrade: newRoot,
          exp: Math.min(d.maxExp, d.exp + 120),
          traits: appendUniqueTrait(d.traits, {
            name: '药老亲传',
            effectText: '修炼 +22% · 破境 +8%',
            cultivationMult: 1.22,
            breakthroughBonus: 0.08,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `拜残戒中苏醒的上古残魂为师，洗髓蜕变为「${newRoot}」，获「药老亲传」并得【${giftArt.rarity}·${giftArt.name}】！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `古戒药老倾囊相授！${tName} 洗髓晋升「${newRoot}」，获「药老亲传」且献上【${giftArt.rarity} · ${giftArt.name}】！`;
    } else if (choiceId === 'trade_secret') {
      resources.foundationPills += 2;
      resources.prestige += 35;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              exp: Math.min(d.maxExp, d.exp + 55),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `自古戒残魂处求得上古丹方，助宗门炼成筑基破境丹 ×2，自身修为 +55。`
              ),
            }
          : d
      );
      category = 'BREAKTHROUGH';
      outcomeMessage = `${tName} 巧得古戒丹录献予宗门，喜获筑基破境丹 ×2、声望 +35，自身修为 +55！`;
    } else {
      resources.spiritStones += 90;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              loyalty: Math.min(100, d.loyalty + 15),
              exp: Math.min(d.maxExp, d.exp + 40),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `谨防夺舍隐患，协同掌门封印古戒炼化灵石 +90，道心愈坚。`
              ),
            }
          : d
      );
      category = 'SECT';
      outcomeMessage = `掌门出手封印古戒消除夺舍之患，炼化灵石 +90，${tName} 忠心大增且修为 +40。`;
    }
  } else if (evt.kind === 'PORTABLE_SPACE') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'cultivate_space' && resources.spiritHerbs >= 40) {
      resources.spiritHerbs = resources.spiritHerbs - 40 + 160;
      resources.longevityPills += 1;
      resources.prestige += 40;
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          maxAge: d.maxAge + 20,
          traits: appendUniqueTrait(d.traits, {
            name: '随身灵境',
            effectText: '修炼 +18% · 产率 +25%',
            cultivationMult: 1.18,
            yieldMult: 1.25,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `成功炼化十亩「随身灵田空间」，寿元 +20 年，并为宗门采得千年灵药 +160 与延寿丹 ×1！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'SECT';
      outcomeMessage = `随身灵境彻底成型！${tName} 获「随身灵境」特性与寿元 +20，宗门暴增灵草 +160、延寿丹 ×1！`;
    } else {
      resources.spiritHerbs += 95;
      resources.spiritStones += 120;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              exp: Math.min(d.maxExp, d.exp + 65),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `于随身玉坠空间采得灵草 +95、灵石 +120 上缴宗门，自身修为 +65。`
              ),
            }
          : d
      );
      category = 'SECT';
      outcomeMessage = `${tName} 采摘空间初生仙草上缴宝库，宗门获灵草 +95、灵石 +120，其本人修为 +65！`;
    }
  } else if (evt.kind === 'ANCIENT_INHERITANCE') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'inherit_full' && resources.spiritStones >= 120 && target) {
      resources.spiritStones -= 120;
      resources.prestige += 75;
      const isSupreme =
        target.specialDestiny === 'heaven_chosen' ||
        target.specialDestiny === 'ancient_reincarnate' ||
        Math.random() < 0.42;
      const ancientArt = generateArtifact(isSupreme ? '天阶' : '地阶', state.year);
      artifacts = [ancientArt, ...artifacts];
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          exp: Math.min(d.maxExp, d.exp + 140),
          traits: appendUniqueTrait(d.traits, {
            name: '上古道统',
            effectText: '战力 +45 · 修炼 +20%',
            powerBonus: 45,
            cultivationMult: 1.2,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `独承万年上古大能完整道统！获「上古道统」并携出【${ancientArt.rarity} · ${ancientArt.name}】！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'FORGE';
      outcomeMessage = `上古石碑金光冲霄！${tName} 承接完整道统修为 +140，更携出【${ancientArt.rarity} · ${ancientArt.name}】入宗门宝库！`;
    } else {
      resources.prestige += 60;
      resources.foundationPills += 1;
      disciples = disciples.map((d) => ({
        ...d,
        exp: Math.min(d.maxExp, d.exp + 45),
        lifeEvents:
          d.id === targetId
            ? pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `将上古洞府道纹无私拓印入藏经阁，惠泽全宗门人修为 +45！`
              )
            : d.lifeEvents,
      }));
      category = 'BREAKTHROUGH';
      outcomeMessage = `${tName} 将上古残卷拓印藏经阁，全宗弟子共悟道韵修为 +45，声望 +60，另得筑基破境丹 ×1！`;
    }
  } else if (evt.kind === 'FALL_INTO_DEMON') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'embrace_demon') {
      resources.prestige = Math.max(0, resources.prestige - 35);
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          loyalty: Math.max(25, d.loyalty - 18),
          exp: Math.min(d.maxExp, d.exp + 150),
          traits: appendUniqueTrait(d.traits, {
            name: '太古魔躯',
            effectText: '战力 +65 · 修炼 +25%',
            powerBonus: 65,
            cultivationMult: 1.25,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `心魔噬魂却借魔气破局！堕入魔道炼成「太古魔躯」，战力与修为暴涨！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'CRISIS';
      outcomeMessage = `黑煞漫天！${tName} 顺应魔心炼就「太古魔躯」，战力飙升且修为 +150，然正道非议令声望 -35！`;
    } else if (choiceId === 'suppress_demon' && resources.spiritStones >= 100) {
      resources.spiritStones -= 100;
      resources.prestige += 35;
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          loyalty: 100,
          exp: Math.min(d.maxExp, d.exp + 60),
          traits: appendUniqueTrait(d.traits, {
            name: '斩魔道心',
            effectText: '破境 +10% · 修炼 +12%',
            breakthroughBonus: 0.1,
            cultivationMult: 1.12,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `蒙掌门布清心阵出手镇魔，一剑斩灭心魔证得「斩魔道心」，誓死效忠宗门！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `清心阵法金光大盛！掌门助 ${tName} 斩灭心魔证得「斩魔道心」，忠诚拉满且声望 +35！`;
    } else {
      resources.prestige += 15;
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          injuredSeasons: Math.max(d.injuredSeasons, 2),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `心魔发作之际自请赴思过崖面壁两季，终守住本心未堕魔途。`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'CRISIS';
      outcomeMessage = `${tName} 赴思过崖面壁静修 2 季，虽耗损元气，但终究守住道心，声望 +15。`;
    }
  } else if (evt.kind === 'BEAUTY_CALAMITY') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    const enemyPower = evt.recommendedPower ?? 320;
    const ourPower = computeSectTotalPower(state);
    if (choiceId === 'defend_sect') {
      if (ourPower >= enemyPower) {
        const lootArt = generateArtifact('地阶', state.year);
        artifacts = [lootArt, ...artifacts];
        resources.spiritStones += 220;
        resources.prestige += 85;
        disciples = disciples.map((d) =>
          d.id === targetId
            ? {
                ...d,
                loyalty: 100,
                exp: Math.min(d.maxExp, d.exp + 50),
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `因红颜之名引来强敌逼婚，全宗力战击溃来敌并夺【地阶·${lootArt.name}】，感念护道大恩忠心满溢！`
                ),
              }
            : d
        );
        category = 'EXPEDITION';
        outcomeMessage = `全宗剑气长虹大破霸主宗少主！夺得灵石 +220、【地阶 · ${lootArt.name}】与声望 +85，${tName} 忠心拉满！`;
      } else {
        resources.prestige += 30;
        disciples = disciples.map((d) =>
          d.id === targetId
            ? {
                ...d,
                loyalty: Math.min(100, d.loyalty + 12),
                exp: Math.min(d.maxExp, d.exp + 70),
                lifeEvents: pushLifeEvent(
                  d.lifeEvents,
                  state.year,
                  state.season,
                  `红颜劫起强敌压境，全宗奋力死守迫敌退去，劫后立志苦修精进 +70。`
                ),
              }
            : d
        );
        category = 'CRISIS';
        outcomeMessage = `强敌势众，我宗借护山大阵苦战击退来敌，声望 +30，${tName} 感念宗门不弃修为 +70！`;
      }
    } else if (choiceId === 'negotiate_gift' && resources.spiritStones >= 90) {
      resources.spiritStones -= 90;
      resources.longevityPills += 1;
      resources.spiritHerbs += 70;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `宗门长老巧言周旋退去强敌聘书，化干戈为玉帛。`
              ),
            }
          : d
      );
      category = 'SECT';
      outcomeMessage = `长老巧舌退婚化解强敌风波，反换回延寿丹 ×1 与 灵草 +70。`;
    } else {
      resources.prestige = Math.max(0, resources.prestige - 15);
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          exp: Math.min(d.maxExp, d.exp + 90),
          traits: appendUniqueTrait(d.traits, {
            name: '红颜剑心',
            effectText: '战力 +35 · 修炼 +15%',
            powerBonus: 35,
            cultivationMult: 1.15,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `红颜劫起闭关断尘，冷眼拒婚间悟出「红颜剑心」，修为精进 +90！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `${tName} 闭关断尘拒婚，竟因祸得福悟出「红颜剑心」且修为 +90！`;
    }
  } else if (evt.kind === 'UNDERDOG_AWAKENING') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'ignite_bloodline' && resources.spiritStones >= 90 && target) {
      resources.spiritStones -= 90;
      resources.prestige += 65;
      const newRoot = upgradeRootGrade(target.rootGrade, 2);
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          rootGrade: newRoot,
          maxAge: d.maxAge + 15,
          exp: Math.max(d.exp, Math.round(d.maxExp * 0.95)),
          traits: appendUniqueTrait(d.traits, {
            name: '逆天改命',
            effectText: '战力 +50 · 破境 +12%',
            powerBonus: 50,
            breakthroughBonus: 0.12,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `三十年河东！引雷洗髓彻底觉醒荒古战血，灵根连蜕至「${newRoot}」，悟得「逆天改命」！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `莫欺少年穷！${tName} 引雷洗髓脱胎换骨，灵根跃升至「${newRoot}」并获「逆天改命」，修为直逼圆满！`;
    } else if (target) {
      resources.prestige += 40;
      const newRoot = upgradeRootGrade(target.rootGrade, 1);
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          rootGrade: newRoot,
          loyalty: Math.min(100, d.loyalty + 15),
          exp: Math.min(d.maxExp, d.exp + 100),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `荒古血脉初醒，戒骄戒躁稳固根基，灵根晋升为「${newRoot}」，修为 +100！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `${tName} 稳扎稳打觉醒血脉，灵根晋升「${newRoot}」，修为 +100，宗门声望 +40！`;
    }
  } else if (evt.kind === 'BROKEN_ENGAGEMENT') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'three_year_oath') {
      resources.prestige += 55;
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          exp: Math.min(d.maxExp, d.exp + 120),
          traits: appendUniqueTrait(d.traits, {
            name: '三年之约',
            effectText: '战力 +45 · 修炼 +20%',
            powerBonus: 45,
            cultivationMult: 1.2,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `遭豪门登门退婚，当众撕毁婚书立下「三年之约」，战意焚天修为 +120！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `三十年河东，三十年河西！${tName} 当众撕毁婚书立下「三年之约」，战力与修为暴涨，全宗声望 +55！`;
    } else if (choiceId === 'demand_compensation') {
      const compArt = generateArtifact('地阶', state.year);
      artifacts = [compArt, ...artifacts];
      resources.spiritStones += 220;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              exp: Math.min(d.maxExp, d.exp + 50),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `豪门退婚时顺势索得灵石 +220 与【地阶 · ${compArt.name}】上缴宗门，心境通达修为 +50。`
              ),
            }
          : d
      );
      category = 'FORGE';
      outcomeMessage = `世家颜面扫地乖乖赔礼！宗门白得灵石 +220 与【地阶 · ${compArt.name}】，${tName} 修为 +50！`;
    } else if (target) {
      const newRoot = upgradeRootGrade(target.rootGrade, 1);
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          rootGrade: newRoot,
          loyalty: 100,
          exp: Math.min(d.maxExp, d.exp + 110),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `遭遇退婚却隐忍蓄势，闭关苦修灵根蜕变为「${newRoot}」，修为精进 +110！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'BREAKTHROUGH';
      outcomeMessage = `${tName} 隐忍收书闭关苦修，灵根晋升「${newRoot}」，忠诚拉满且修为 +110！`;
    }
  } else if (evt.kind === 'SIGN_IN_FORTUNE') {
    const targetId = evt.involvedDiscipleIds[0];
    const target = disciples.find((d) => d.id === targetId);
    const tName = target?.name ?? '弟子';
    if (choiceId === 'claim_treasure' && resources.spiritStones >= 60 && target) {
      resources.spiritStones -= 60;
      resources.prestige += 45;
      const isHeaven =
        target.specialDestiny === 'sign_in_blessed' ||
        target.specialDestiny === 'system_host' ||
        target.specialDestiny === 'lucky_koi' ||
        Math.random() < 0.35;
      const signArt = generateArtifact(isHeaven ? '天阶' : '地阶', state.year);
      artifacts = [signArt, ...artifacts];
      disciples = disciples.map((d) => {
        if (d.id !== targetId) return d;
        const nextD: Disciple = {
          ...d,
          exp: Math.min(d.maxExp, d.exp + 120),
          traits: appendUniqueTrait(d.traits, {
            name: '天道眷顾',
            effectText: '修炼 +18% · 破境 +8%',
            cultivationMult: 1.18,
            breakthroughBonus: 0.08,
          }),
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `于破败古碑签到成功！获「天道眷顾」并开出【${signArt.rarity} · ${signArt.name}】！`
          ),
        };
        nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
        return nextD;
      });
      category = 'FORGE';
      outcomeMessage = `签到爆金光！${tName} 炼化天道宝箱获「天道眷顾」与【${signArt.rarity} · ${signArt.name}】（已入宝库）！`;
    } else {
      resources.spiritStones += 180;
      resources.spiritHerbs += 120;
      resources.foundationPills += 2;
      resources.prestige += 55;
      disciples = disciples.map((d) =>
        d.id === targetId
          ? {
              ...d,
              loyalty: Math.min(100, d.loyalty + 12),
              lifeEvents: pushLifeEvent(
                d.lifeEvents,
                state.year,
                state.season,
                `禁地签到触发天道瑞气，慷慨献予宗门换得灵石 +180、灵草 +120 与筑基丹 ×2！`
              ),
            }
          : d
      );
      category = 'SECT';
      outcomeMessage = `天道瑞气灌入护山大阵！宗门喜获灵石 +180、灵草 +120、筑基丹 ×2 与声望 +55！`;
    }
  }

  const isMajorEvent =
    evt.kind !== 'AUCTION_HERB' && evt.kind !== 'DISCIPLE_QUARREL';

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category,
    importance: isMajorEvent ? 'major' : 'minor',
    text: outcomeMessage,
  };

  const rawNext: SectGameState = {
    ...state,
    resources,
    disciples,
    artifacts,
    peakRelations,
    activeEvent: null,
    ...appendSectRecords(state, [log]),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState, outcomeMessage };
}

export function runExpedition(
  state: SectGameState,
  realmId: SecretRealmConfig['id'],
  squadIds: string[]
): { nextState: SectGameState; report?: ExpeditionReport; error?: string } {
  const realm = SECRET_REALMS.find((r) => r.id === realmId);
  if (!realm) return { nextState: state, error: '秘境不存在。' };
  if (state.expeditionCooldown > 0) {
    return {
      nextState: state,
      error: `秘境传送阵灵力未复，请等待 ${state.expeditionCooldown} 季后再探。`,
    };
  }
  if (squadIds.length === 0) return { nextState: state, error: '请至少选择 1 名弟子组成历练小队。' };
  if (state.resources.spiritStones < realm.entryCostStones) {
    return { nextState: state, error: `开启传送阵需消耗 ${realm.entryCostStones} 灵石。` };
  }

  const squad = state.disciples.filter((d) => squadIds.includes(d.id));
  const squadPower = squad.reduce(
    (s, d) => s + computeDisciplePower(d, state.doctrine, state.buildings.arena.level),
    0
  );
  const ratio = squadPower / realm.recommendedPower;
  const winChance = Math.max(0.2, Math.min(0.95, 0.52 + (ratio - 1) * 0.65));
  const victory = Math.random() < winChance;

  const doctrineLoot = state.doctrine === 'sword' ? 1.25 : 1.0;

  let gainedStones = 0;
  let gainedHerbs = 0;
  let gainedPills = 0;
  let gainedPrestige = 0;
  let droppedArtifact: Artifact | null = null;
  let injuredId: string | undefined;
  let injuredName: string | undefined;

  if (victory) {
    const scale = realmId === 'taixu' ? 3.5 : realmId === 'chiyan' ? 1.9 : 1.0;
    gainedStones = Math.round((115 + Math.random() * 65) * scale * doctrineLoot);
    gainedHerbs = Math.round((48 + Math.random() * 28) * scale * doctrineLoot);
    gainedPills =
      realmId === 'qingyun' ? (Math.random() < 0.55 ? 1 : 0) : realmId === 'chiyan' ? 1 : 2;
    gainedPrestige = realmId === 'taixu' ? 160 : realmId === 'chiyan' ? 75 : 35;

    // Chance to loot a real Artifact from secret realm!
    if (realmId === 'taixu') {
      droppedArtifact = generateArtifact(Math.random() < 0.45 ? '天阶' : '地阶', state.year);
    } else if (realmId === 'chiyan' && Math.random() < 0.65) {
      droppedArtifact = generateArtifact('地阶', state.year);
    } else if (realmId === 'qingyun' && Math.random() < 0.45) {
      droppedArtifact = generateArtifact('玄阶', state.year);
    }
  } else {
    gainedStones = Math.round(realm.entryCostStones * 0.55);
    gainedHerbs = 18;
    const unlucky = pick(squad);
    const hasArmorProtect = (unlucky.equipment ?? []).some((a) => a.skill?.injuryProtect);
    if (!hasArmorProtect || Math.random() < 0.45) {
      injuredId = unlucky.id;
      injuredName = unlucky.name;
    }
  }

  const expReward = victory ? (realmId === 'taixu' ? 120 : realmId === 'chiyan' ? 70 : 42) : 20;

  const disciples = state.disciples.map((d) => {
    if (!squadIds.includes(d.id)) return d;
    const injuredSeasons = d.id === injuredId ? 2 : d.injuredSeasons;
    const expText = victory
      ? `随队闯入【${realm.name}】大捷凯旋，修为精进 +${expReward}！`
      : d.id === injuredId
        ? `探险【${realm.name}】遭遇妖兽伏击负伤归山，闭关调养 2 季。`
        : `随队远征【${realm.name}】遇伏撤回，历练感悟修为 +${expReward}。`;
    const nextD = {
      ...d,
      exp: Math.min(d.maxExp, d.exp + expReward),
      injuredSeasons,
      lifeEvents: pushLifeEvent(d.lifeEvents, state.year, state.season, expText),
    };
    nextD.power = computeDisciplePower(nextD, state.doctrine, state.buildings.arena.level);
    return nextD;
  });

  const squadNames = squad.map((d) => d.name);
  const narrative = victory
    ? `${squadNames.join('、')} 御剑闯入【${realm.name}】，齐心斩破守护禁制满载而归！${
        droppedArtifact ? `更于古殿深处觅得【${droppedArtifact.rarity} · ${droppedArtifact.name}】！` : ''
      }全员修为 +${expReward}。`
    : `${squadNames.join('、')} 在【${realm.name}】深处遭遇妖兽伏击，虽抢回少量灵材，${
        injuredName ? `但 ${injuredName} 负伤归来需调养 2 季。` : '幸得护体法衣神光庇佑，全员平安撤离！'
      }`;

  const gainedEssence = victory
    ? realmId === 'taixu'
      ? 11
      : realmId === 'chiyan'
        ? 5
        : 2
    : 1;

  const report: ExpeditionReport = {
    realmName: realm.name,
    victory,
    squadNames,
    narrative,
    gainedStones,
    gainedHerbs,
    gainedPills,
    gainedPrestige,
    gainedEssence,
    gainedArtifactName: droppedArtifact ? `${droppedArtifact.rarity}·${droppedArtifact.name}` : undefined,
    injuredName,
  };

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: victory ? 'EXPEDITION' : 'CRISIS',
    importance: 'major',
    text: narrative,
  };

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - realm.entryCostStones + gainedStones,
      spiritHerbs: state.resources.spiritHerbs + gainedHerbs,
      artifactEssence: (state.resources.artifactEssence ?? 0) + gainedEssence,
      foundationPills:
        state.resources.foundationPills + (realmId !== 'qingyun' ? gainedPills : 0),
      qiPills: state.resources.qiPills + (realmId === 'qingyun' ? gainedPills : 0),
      longevityPills:
        state.resources.longevityPills + (victory && realmId === 'taixu' ? 1 : 0),
      prestige: state.resources.prestige + gainedPrestige,
    },
    disciples,
    artifacts: droppedArtifact ? [droppedArtifact, ...state.artifacts] : state.artifacts,
    lastExpeditionReport: report,
    expeditionCooldown: 2,
    ...appendSectRecords(state, [log]),
  };

  const { nextState: titledState } = reconcileSectTitles(rawNext, true);
  const updatedSquad = titledState.disciples.filter((d) => squadIds.includes(d.id));
  const destinedMembers = updatedSquad.filter((d) => Boolean(d.specialDestiny));
  const luckyMember =
    destinedMembers.length > 0 ? pick(destinedMembers) : updatedSquad[0];

  const specialEvt =
    luckyMember && !titledState.activeEvent
      ? maybeTriggerSpecialDestinyEvent(titledState, luckyMember, 'expedition', realm.name)
      : null;

  const finalState: SectGameState = specialEvt
    ? { ...titledState, activeEvent: specialEvt }
    : titledState;

  saveSectState(finalState);
  return { nextState: finalState, report };
}

// ==========================================
// 7. PATRIARCH ASCENSION & SECT QI LUCK
// ==========================================

export function evaluatePeakLuckImpact(state: SectGameState): {
  peakHarmonyCoeff: number;
  peakHarmonyLabel: string;
  peakHarmonyTone: 'jade' | 'gold' | 'amber' | 'crimson';
  alliedPairCount: number;
  hostilePairCount: number;
  deadlyPairCount: number;
  seatedPeakMasters: number;
  peakMasterLuckPct: number;
  patternBonusPct: number;
  pairTotalPct: number;
} {
  const relations = getPeakRelations(state);
  const peaks = getPeaksState(state);

  let pairTotalPct = 0;
  let alliedPairCount = 0;
  let strongAlliedCount = 0;
  let hostilePairCount = 0;
  let deadlyPairCount = 0;

  for (const rel of relations) {
    const meta = getPeakRelationMeta(rel.affinity);
    pairTotalPct += meta.luckPct;
    if (rel.affinity >= 55) {
      alliedPairCount += 1;
      strongAlliedCount += 1;
    } else if (rel.affinity >= 25) {
      alliedPairCount += 1;
    } else if (rel.affinity <= -40) {
      hostilePairCount += 1;
      deadlyPairCount += 1;
    } else if (rel.affinity <= -15) {
      hostilePairCount += 1;
    }
  }

  const seatedPeakMasters = PEAK_IDS.filter((pid) => Boolean(peaks[pid].masterId)).length;
  const peakMasterLuckPct = seatedPeakMasters === 4 ? 0.05 : seatedPeakMasters * 0.01;

  let patternBonusPct = 0;
  let peakHarmonyLabel = '诸峰分立·平波无澜';
  let peakHarmonyTone: 'jade' | 'gold' | 'amber' | 'crimson' = 'gold';

  if (alliedPairCount === 6 && strongAlliedCount >= 2) {
    patternBonusPct = 0.1;
    peakHarmonyLabel = '四峰同心·紫气东来';
    peakHarmonyTone = 'jade';
  } else if (hostilePairCount === 0 && alliedPairCount >= 3) {
    patternBonusPct = 0.04;
    peakHarmonyLabel = '诸峰和睦·灵脉相通';
    peakHarmonyTone = 'jade';
  } else if (deadlyPairCount >= 2 || hostilePairCount >= 4) {
    patternBonusPct = -0.08;
    peakHarmonyLabel = '内斗分裂·灵脉反噬';
    peakHarmonyTone = 'crimson';
  } else if (hostilePairCount >= 2) {
    patternBonusPct = 0;
    peakHarmonyLabel = '暗流分庭·内耗损运';
    peakHarmonyTone = 'amber';
  } else if (hostilePairCount === 1 && alliedPairCount === 0) {
    patternBonusPct = 0;
    peakHarmonyLabel = '微有嫌隙·气运小滞';
    peakHarmonyTone = 'amber';
  }

  const rawCoeff = 1 + pairTotalPct + peakMasterLuckPct + patternBonusPct;
  const peakHarmonyCoeff = Math.max(0.68, Math.min(1.38, Number(rawCoeff.toFixed(2))));

  return {
    peakHarmonyCoeff,
    peakHarmonyLabel,
    peakHarmonyTone,
    alliedPairCount,
    hostilePairCount,
    deadlyPairCount,
    seatedPeakMasters,
    peakMasterLuckPct,
    patternBonusPct,
    pairTotalPct,
  };
}

export function computeSectLuck(state: SectGameState): SectLuckBreakdown {
  const discipleCount = state.disciples.length;
  const sumLoyalty = state.disciples.reduce((sum, d) => sum + d.loyalty, 0);
  const avgLoyalty = discipleCount > 0 ? Math.round(sumLoyalty / discipleCount) : 0;
  const rankCoeff = SECT_RANK_LUCK_COEFF[state.rankIndex] ?? 1.0;
  // 气运公式：弟子忠诚度 × 弟子数量 × 门派等级系数 × 诸峰气运系数（减去弟子亡故/叛逃损耗）
  const baseLuck = Math.round(avgLoyalty * discipleCount * rankCoeff);
  const peakImpact = evaluatePeakLuckImpact(state);
  const adjustedLuck = Math.round(baseLuck * peakImpact.peakHarmonyCoeff);
  const peakLuckDelta = adjustedLuck - baseLuck;
  const penalty = state.luckPenalty ?? 0;
  const currentLuck = Math.max(0, adjustedLuck - penalty);
  return {
    avgLoyalty,
    discipleCount,
    rankCoeff,
    baseLuck,
    peakHarmonyCoeff: peakImpact.peakHarmonyCoeff,
    peakLuckDelta,
    peakHarmonyLabel: peakImpact.peakHarmonyLabel,
    peakHarmonyTone: peakImpact.peakHarmonyTone,
    alliedPairCount: peakImpact.alliedPairCount,
    hostilePairCount: peakImpact.hostilePairCount,
    seatedPeakMasters: peakImpact.seatedPeakMasters,
    peakMasterLuckPct: peakImpact.peakMasterLuckPct,
    patternBonusPct: peakImpact.patternBonusPct,
    penalty,
    currentLuck,
  };
}

export function getPatriarchBreakthroughChance(state: SectGameState): number {
  if (state.patriarch.realm >= 5 || state.patriarch.ascended) return 1;
  const targetLuck = PATRIARCH_REALM_CONFIG[state.patriarch.realm].targetLuck;
  const { currentLuck } = computeSectLuck(state);
  const ratio = currentLuck / Math.max(1, targetLuck);
  return Math.max(0.08, Math.min(0.96, Number((0.08 + ratio * 0.87).toFixed(3))));
}

export function attemptPatriarchBreakthrough(state: SectGameState): {
  nextState: SectGameState;
  success: boolean;
  ascendedNow: boolean;
  message: string;
  error?: string;
} {
  const p = state.patriarch;
  if (p.ascended || p.realm >= 5) {
    return {
      nextState: state,
      success: false,
      ascendedNow: false,
      message: '',
      error: '宗主已白日飞升位列仙班，名垂千古。',
    };
  }
  if (p.exp < p.maxExp) {
    return {
      nextState: state,
      success: false,
      ascendedNow: false,
      message: '',
      error: '宗主反哺修为尚未圆满，需培育门下弟子持续升级晋境以引气入体。',
    };
  }

  const chance = getPatriarchBreakthroughChance(state);
  const success = Math.random() < chance;
  const nextRealm = (p.realm + 1) as RealmIndex;
  const luck = computeSectLuck(state);

  if (success) {
    const ascendedNow = nextRealm === 5;
    const prestigeGain = 120 + nextRealm * 100;
    const nextPatriarch: PatriarchState = {
      realm: nextRealm,
      exp: 0,
      maxExp: PATRIARCH_REALM_CONFIG[nextRealm].maxExp,
      ascended: ascendedNow,
      ascendedYear: ascendedNow ? state.year : undefined,
      ascensionAcknowledged: false,
    };
    const msg = ascendedNow
      ? `天门洞开，紫气东来三万里！掌门「${state.patriarchName}」挟 ${luck.currentLuck} 点宗门气运渡尽九天飞升雷劫，白日飞升成就无上仙尊！`
      : `仙音缭绕！掌门「${state.patriarchName}」借全宗 ${luck.currentLuck} 点气运护体，成功突破至【${REALM_DATA[nextRealm].name}】！`;

    const log: ChronicleEntry = {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'BREAKTHROUGH',
      importance: 'major',
      text: msg,
    };
    const nextState: SectGameState = {
      ...state,
      patriarch: nextPatriarch,
      resources: {
        ...state.resources,
        prestige: state.resources.prestige + prestigeGain,
      },
      ...appendSectRecords(state, [log]),
    };
    saveSectState(nextState);
    return {
      nextState,
      success: true,
      ascendedNow,
      message: msg,
    };
  }

  const nextPatriarch: PatriarchState = {
    ...p,
    exp: Math.round(p.maxExp * 0.65),
  };
  const failMsg = `渡劫受挫！掌门「${state.patriarchName}」冲击【${REALM_DATA[nextRealm].name}】时气运不济（当前气运 ${luck.currentLuck}，成功率 ${Math.round(chance * 100)}%），反哺修为震荡跌落至 65%。请多稳固弟子忠心、扩充门人并提升宗门品阶后再试！`;
  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'CRISIS',
    importance: 'major',
    text: failMsg,
  };
  const nextState: SectGameState = {
    ...state,
    patriarch: nextPatriarch,
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return {
    nextState,
    success: false,
    ascendedNow: false,
    message: failMsg,
  };
}

export function acknowledgePatriarchAscension(state: SectGameState): SectGameState {
  const nextState: SectGameState = {
    ...state,
    patriarch: {
      ...state.patriarch,
      ascensionAcknowledged: true,
    },
  };
  saveSectState(nextState);
  return nextState;
}

// ==========================================
// 7. 尘缘系统 (MORTAL REALM MIRROR)
// ==========================================

export function enterMortalMirror(
  state: SectGameState,
  discipleId: string,
  realmId: MortalRealmId
): { nextState: SectGameState; error?: string } {
  if ((state.mortalMirrorCooldown ?? 0) > 0) {
    return {
      nextState: state,
      error: `尘缘镜灵光尚未平息，还需温养 ${state.mortalMirrorCooldown} 季方可再启。`,
    };
  }
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) {
    return { nextState: state, error: '未找到同行弟子。' };
  }
  const scenario = MORTAL_REALMS.find((r) => r.id === realmId);
  if (!scenario) {
    return { nextState: state, error: '未找到所选凡世尘缘。' };
  }
  if (state.resources.spiritStones < MORTAL_MIRROR_STONE_COST) {
    return {
      nextState: state,
      error: `催动尘缘镜需消耗 ${MORTAL_MIRROR_STONE_COST} 灵石。`,
    };
  }

  const session: MortalMirrorSession = {
    realmId,
    discipleId,
    step: 1,
    accPatriarchExp: 0,
    accDiscipleExp: 0,
    accPower: 0,
    accLifespan: 0,
    accLoyalty: 0,
    accPrestige: 0,
    accLogSnippets: [],
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - MORTAL_MIRROR_STONE_COST,
    },
    activeMortalSession: session,
  };
  saveSectState(nextState);
  return { nextState };
}

export function chooseMortalMirrorOption(
  state: SectGameState,
  choiceId: string
): {
  nextState: SectGameState;
  completedRecord?: MortalMirrorRecord;
  stepNarrative?: string;
  error?: string;
} {
  const session = state.activeMortalSession;
  if (!session) return { nextState: state, error: '当前未处于尘缘镜幻境中。' };

  const scenario = MORTAL_REALMS.find((r) => r.id === session.realmId);
  const disc = state.disciples.find((d) => d.id === session.discipleId);
  if (!scenario || !disc) {
    const cleared: SectGameState = { ...state, activeMortalSession: null };
    saveSectState(cleared);
    return { nextState: cleared, error: '尘缘镜因果中断，已返回仙山。' };
  }

  const choices = session.step === 1 ? scenario.act1Choices : scenario.act2Choices;
  const picked = choices.find((c) => c.id === choiceId);
  if (!picked) return { nextState: state, error: '未知尘缘抉择。' };

  const formattedOutcome = formatMortalText(
    picked.outcomeNarrative,
    state.patriarchName,
    disc.name
  );

  // Subtle realm scaling so late-game disciples still get meaningful insight
  const realmScale = 1 + disc.realm * 0.22;
  const scaledDiscExp = Math.round(picked.discipleExp * realmScale);
  const scaledPatriarchExp = Math.round(picked.patriarchExp * (1 + state.patriarch.realm * 0.12));

  const nextAcc: MortalMirrorSession = {
    ...session,
    accPatriarchExp: session.accPatriarchExp + scaledPatriarchExp,
    accDiscipleExp: session.accDiscipleExp + scaledDiscExp,
    accPower: session.accPower + (picked.powerGain ?? 0),
    accLifespan: session.accLifespan + (picked.lifespanGain ?? 0),
    accLoyalty: session.accLoyalty + picked.loyaltyDelta,
    accPrestige: session.accPrestige + (picked.prestigeGain ?? 0),
    accLogSnippets: [...session.accLogSnippets, formattedOutcome],
    pendingTrait: picked.grantTrait ?? session.pendingTrait,
  };

  // If Act 1 -> move to Act 2
  if (session.step === 1) {
    const nextState: SectGameState = {
      ...state,
      activeMortalSession: {
        ...nextAcc,
        step: 2,
        act1ChoiceId: choiceId,
      },
    };
    saveSectState(nextState);
    return { nextState, stepNarrative: formattedOutcome };
  }

  // Act 2 -> Complete mortal realm dream & settle insights!
  const totalPatriarchExp = nextAcc.accPatriarchExp;
  const totalDiscipleExp = nextAcc.accDiscipleExp;
  const totalPower = nextAcc.accPower;
  const totalLifespan = nextAcc.accLifespan;
  const totalLoyalty = nextAcc.accLoyalty;
  const totalPrestige = nextAcc.accPrestige;

  // Award trait if disciple doesn't already have it (cap at 5 traits, or grant on 75% chance)
  let gainedTrait: Disciple['traits'][number] | undefined;
  if (
    nextAcc.pendingTrait &&
    !disc.traits.some((t) => t.name === nextAcc.pendingTrait!.name) &&
    disc.traits.length < 5
  ) {
    gainedTrait = nextAcc.pendingTrait;
  }

  const nextPatriarch = grantPatriarchExp(state.patriarch, totalPatriarchExp);

  let stagesAdvanced = 0;
  const disciples = state.disciples.map((d) => {
    if (d.id !== disc.id) return d;
    let exp = d.exp + totalDiscipleExp;
    let stage = d.stage;
    while (d.realm < 5 && exp >= d.maxExp && stage < 3) {
      exp = Math.round((exp - d.maxExp) * 0.5);
      stage += 1;
      stagesAdvanced += 1;
    }
    if (d.realm < 5 && stage === 3 && exp > d.maxExp) {
      exp = d.maxExp;
    }

    const nextLoyalty = Math.max(5, Math.min(100, d.loyalty + totalLoyalty));
    const loyaltySummary =
      totalLoyalty >= 0 ? `忠心 +${totalLoyalty}` : `忠心 ${totalLoyalty}`;

    const lifeText = `随掌门「${state.patriarchName}」共入尘缘镜历劫【${scenario.name}】，梦醒感悟修为 +${totalDiscipleExp}${
      totalPower > 0 ? `、根基战力 +${totalPower}` : ''
    }${totalLifespan > 0 ? `、寿元 +${totalLifespan}年` : ''}${
      gainedTrait ? `、领悟红尘词条【${gainedTrait.name}】` : ''
    }（${loyaltySummary}）。`;

    const updated: Disciple = {
      ...d,
      exp: d.realm >= 5 ? d.exp : exp,
      stage: d.realm >= 5 ? d.stage : stage,
      maxAge: d.maxAge + totalLifespan,
      bonusBasePower: (d.bonusBasePower ?? 0) + totalPower,
      loyalty: nextLoyalty,
      traits: gainedTrait ? [...d.traits, gainedTrait] : d.traits,
      lifeEvents: pushLifeEvent(d.lifeEvents, state.year, state.season, lifeText),
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  // Extra patriarch feedback if disciple broke through a minor stage during dream awakening
  const stageBonusFeedback = stagesAdvanced > 0 ? stagesAdvanced * (28 + disc.realm * 22) : 0;
  const finalPatriarch = grantPatriarchExp(nextPatriarch, stageBonusFeedback);

  const endingTitle =
    totalLoyalty >= 18
      ? '红尘同心 · 师徒道契'
      : totalLoyalty <= -10
        ? '无情斩缘 · 劫火悟道'
        : gainedTrait
          ? `一梦百年 · 悟得【${gainedTrait.name}】`
          : '大梦初醒 · 尘缘圆满';

  const record: MortalMirrorRecord = {
    id: uid('mirror'),
    year: state.year,
    season: state.season,
    realmId: scenario.id,
    realmName: scenario.name,
    discipleId: disc.id,
    discipleName: disc.name,
    endingTitle,
    summary: nextAcc.accLogSnippets.join(' '),
    patriarchExpGain: totalPatriarchExp + stageBonusFeedback,
    discipleExpGain: totalDiscipleExp,
    disciplePowerGain: totalPower,
    discipleLifespanGain: totalLifespan,
    loyaltyDelta: totalLoyalty,
    gainedTraitName: gainedTrait?.name,
  };

  const logText = `尘缘镜梦醒！掌门「${state.patriarchName}」携 ${disc.name} 同游【${scenario.name}】（${endingTitle}）：宗主悟道 +${record.patriarchExpGain}、弟子修为 +${totalDiscipleExp}${
    totalPower > 0 ? `、根基 +${totalPower}` : ''
  }${gainedTrait ? `、悟得【${gainedTrait.name}】` : ''}、忠心 ${
    totalLoyalty >= 0 ? `+${totalLoyalty}` : totalLoyalty
  }！`;

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'BREAKTHROUGH',
    importance: gainedTrait || totalLoyalty <= -12 || totalLoyalty >= 20 ? 'major' : 'minor',
    text: logText,
  };

  const rawNext: SectGameState = {
    ...state,
    patriarch: finalPatriarch,
    resources: {
      ...state.resources,
      prestige: state.resources.prestige + totalPrestige,
    },
    disciples,
    activeMortalSession: null,
    mortalMirrorCooldown: MORTAL_MIRROR_COOLDOWN_SEASONS,
    mortalMirrorHistory: [record, ...(state.mortalMirrorHistory ?? [])].slice(0, 30),
    ...appendSectRecords(state, [log]),
  };

  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return {
    nextState,
    completedRecord: record,
    stepNarrative: formattedOutcome,
  };
}

export function abandonMortalMirror(state: SectGameState): SectGameState {
  const nextState: SectGameState = {
    ...state,
    activeMortalSession: null,
  };
  saveSectState(nextState);
  return nextState;
}

// ==========================================
// 9. DAILY LUCK, RAID/DUEL ODDS & IDLE SECRET REALM
// ==========================================

export function rollDailyLuck(): number {
  // 偏向中位但偶现大吉(90+)或大凶(<18)的修真黄历运势（1-100）
  const raw = Math.round(((Math.random() + Math.random()) / 2) * 92 + 6);
  return Math.max(1, Math.min(100, raw));
}

export function getDailyLuckMeta(luck: number): {
  label: string;
  colorHex: string;
  desc: string;
} {
  if (luck >= 85) {
    return { label: '大吉', colorHex: '#1F6556', desc: '紫气东来，斗法夺宝大占天时' };
  }
  if (luck >= 65) {
    return { label: '中吉', colorHex: '#267262', desc: '吉星高照，气脉顺畅' };
  }
  if (luck >= 40) {
    return { label: '平运', colorHex: '#9A6B16', desc: '云淡风轻，全凭实力' };
  }
  if (luck >= 20) {
    return { label: '小凶', colorHex: '#C2591A', desc: '煞气微动，宜慎行守成' };
  }
  return { label: '大凶', colorHex: '#B5332A', desc: '劫云压顶，逢敌须倍加小心' };
}

export function evaluateDemonRaidOdds(
  state: SectGameState,
  raidPower: number
): {
  basePower: number;
  avgLoyalty: number;
  loyaltyBonusPct: number;
  dailyLuck: number;
  luckBonusPct: number;
  effectivePower: number;
  winChance: number;
} {
  const basePower = computeSectTotalPower(state);
  const avgLoyalty =
    state.disciples.length > 0
      ? Math.round(
          state.disciples.reduce((sum, d) => sum + d.loyalty, 0) / state.disciples.length
        )
      : 60;
  // 忠诚度加成：60 分为基准，每高于 60 一点 +0.5%（满忠 +20%），低于 60 则折损士气
  const loyaltyBonusPct = Math.round((avgLoyalty - 60) * 0.5);
  const dailyLuck = state.dailyLuck ?? 55;
  // 当天幸运值加成：50 分为基准，最高 +20%，最低 -20%
  const luckBonusPct = Math.round((dailyLuck - 50) * 0.4);

  const totalMult = Math.max(0.55, 1 + (loyaltyBonusPct + luckBonusPct) / 100);
  const effectivePower = Math.round(basePower * totalMult);
  const ratio = effectivePower / Math.max(1, raidPower);
  const winChance = Math.max(0.08, Math.min(0.96, 0.5 + (ratio - 1) * 0.85));

  return {
    basePower,
    avgLoyalty,
    loyaltyBonusPct,
    dailyLuck,
    luckBonusPct,
    effectivePower,
    winChance,
  };
}

export function evaluateGateChallengeOdds(
  state: SectGameState,
  disciple: Disciple,
  challengerPower: number
): {
  basePower: number;
  loyaltyBonusPct: number;
  dailyLuck: number;
  luckBonusPct: number;
  injuredPenaltyPct: number;
  effectivePower: number;
  winChance: number;
} {
  const basePower = computeDisciplePower(disciple, state.doctrine, state.buildings.arena.level);
  const loyaltyBonusPct = Math.round((disciple.loyalty - 60) * 0.45);
  const dailyLuck = state.dailyLuck ?? 55;
  const luckBonusPct = Math.round((dailyLuck - 50) * 0.35);
  const injuredPenaltyPct = disciple.injuredSeasons > 0 ? -25 : 0;

  const mult = Math.max(
    0.45,
    1 + (loyaltyBonusPct + luckBonusPct + injuredPenaltyPct) / 100
  );
  const effectivePower = Math.round(basePower * mult);
  const ratio = effectivePower / Math.max(1, challengerPower);
  const winChance = Math.max(0.08, Math.min(0.96, 0.52 + (ratio - 1) * 0.88));

  return {
    basePower,
    loyaltyBonusPct,
    dailyLuck,
    luckBonusPct,
    injuredPenaltyPct,
    effectivePower,
    winChance,
  };
}

export function createEmptyIdleLoot(): IdleExpeditionLoot {
  return {
    spiritStones: 0,
    spiritHerbs: 0,
    artifactEssence: 0,
    qiPills: 0,
    foundationPills: 0,
    prestige: 0,
    discipleExp: 0,
    artifactNames: [],
  };
}

export function createDefaultIdleExpedition(disciples: Disciple[]): IdleExpeditionState {
  const topIds = disciples
    .slice()
    .sort((a, b) => b.power - a.power)
    .slice(0, Math.min(3, disciples.length))
    .map((d) => d.id);
  return {
    realmId: 'qingyun',
    squadIds: topIds,
    running: topIds.length > 0,
    wavesCleared: 0,
    pendingLoot: createEmptyIdleLoot(),
    recentLogs: [],
  };
}

export function getIdleExpeditionState(state: SectGameState): IdleExpeditionState {
  const raw = state.idleExpedition;
  if (!raw) return createDefaultIdleExpedition(state.disciples);
  const validIds = raw.squadIds
    .filter((id) => state.disciples.some((d) => d.id === id))
    .slice(0, 3);
  return {
    ...raw,
    squadIds: validIds,
    running: raw.running && validIds.length > 0,
    pendingLoot: raw.pendingLoot ?? createEmptyIdleLoot(),
    recentLogs: Array.isArray(raw.recentLogs) ? raw.recentLogs : [],
  };
}

export function configureIdleExpedition(
  state: SectGameState,
  patch: {
    realmId?: SecretRealmConfig['id'];
    squadIds?: string[];
    running?: boolean;
  }
): SectGameState {
  const current = getIdleExpeditionState(state);
  const nextSquadIds =
    patch.squadIds !== undefined
      ? Array.from(
          new Set(patch.squadIds.filter((id) => state.disciples.some((d) => d.id === id)))
        ).slice(0, 3)
      : current.squadIds;
  const nextRunning =
    patch.running !== undefined
      ? patch.running && nextSquadIds.length > 0
      : nextSquadIds.length > 0
        ? current.running || (patch.squadIds !== undefined && current.squadIds.length === 0)
        : false;

  const nextState: SectGameState = {
    ...state,
    idleExpedition: {
      ...current,
      realmId: patch.realmId ?? current.realmId,
      squadIds: nextSquadIds,
      running: nextRunning,
    },
  };
  saveSectState(nextState);
  return nextState;
}

export function settleIdleExpeditionWave(
  state: SectGameState,
  isEliteBoss = false,
  silentPersist = false
): {
  nextState: SectGameState;
  waveSummary?: {
    stones: number;
    herbs: number;
    essence: number;
    exp: number;
    pillName?: string;
    artifactName?: string;
  };
} {
  const idle = getIdleExpeditionState(state);
  const squad = state.disciples.filter((d) => idle.squadIds.includes(d.id));
  if (squad.length === 0) return { nextState: state };

  const realm = SECRET_REALMS.find((r) => r.id === idle.realmId) ?? SECRET_REALMS[0];
  const squadPower = squad.reduce(
    (sum, d) => sum + computeDisciplePower(d, state.doctrine, state.buildings.arena.level),
    0
  );
  const ratio = squadPower / Math.max(1, realm.recommendedPower);
  const efficiency = Math.max(0.45, Math.min(2.1, 0.72 + ratio * 0.45));
  const dailyLuck = state.dailyLuck ?? 55;
  const luckMult = 1 + (dailyLuck - 50) * 0.004; // -20% ~ +20%
  const doctrineMult = state.doctrine === 'sword' ? 1.2 : 1.0;
  const bossMult = isEliteBoss ? 2.15 : 1.0;

  const scale = realm.id === 'taixu' ? 2.75 : realm.id === 'chiyan' ? 1.65 : 1.0;
  const stones = Math.max(
    8,
    Math.round((22 + Math.random() * 14) * scale * efficiency * luckMult * doctrineMult * bossMult)
  );
  const herbs = Math.max(
    4,
    Math.round((10 + Math.random() * 8) * scale * efficiency * luckMult * doctrineMult * bossMult)
  );
  const essenceChance = isEliteBoss ? 1.0 : realm.id === 'taixu' ? 0.65 : realm.id === 'chiyan' ? 0.42 : 0.25;
  const essence =
    Math.random() < essenceChance
      ? Math.max(1, Math.round((realm.id === 'taixu' ? 2.6 : realm.id === 'chiyan' ? 1.5 : 1) * (isEliteBoss ? 2 : 1)))
      : 0;
  const prestige = isEliteBoss
    ? realm.id === 'taixu'
      ? 24
      : realm.id === 'chiyan'
        ? 14
        : 8
    : realm.id === 'taixu'
      ? 6
      : realm.id === 'chiyan'
        ? 3
        : 2;
  const expGain = Math.max(
    5,
    Math.round((realm.id === 'taixu' ? 22 : realm.id === 'chiyan' ? 13 : 8) * (isEliteBoss ? 1.8 : 1))
  );

  let qiPills = 0;
  let foundationPills = 0;
  let pillName: string | undefined;
  if (Math.random() < (isEliteBoss ? 0.55 : 0.14) * luckMult) {
    if (realm.id === 'qingyun') {
      qiPills = 1;
      pillName = '聚气灵丹';
    } else {
      foundationPills = 1;
      pillName = '筑基破境丹';
    }
  }

  let droppedArtifact: Artifact | null = null;
  const artChance = (isEliteBoss ? 0.35 : 0.055) * luckMult;
  if (Math.random() < artChance) {
    const rarity: ArtifactRarity =
      realm.id === 'taixu'
        ? Math.random() < 0.35
          ? '天阶'
          : '地阶'
        : realm.id === 'chiyan'
          ? Math.random() < 0.65
            ? '地阶'
            : '玄阶'
          : '玄阶';
    droppedArtifact = generateArtifact(rarity, state.year);
  }

  const nextWaves = idle.wavesCleared + 1;
  const nextPending: IdleExpeditionLoot = {
    spiritStones: idle.pendingLoot.spiritStones + stones,
    spiritHerbs: idle.pendingLoot.spiritHerbs + herbs,
    artifactEssence: idle.pendingLoot.artifactEssence + essence,
    qiPills: idle.pendingLoot.qiPills + qiPills,
    foundationPills: idle.pendingLoot.foundationPills + foundationPills,
    prestige: idle.pendingLoot.prestige + prestige,
    discipleExp: idle.pendingLoot.discipleExp + expGain * squad.length,
    artifactNames: droppedArtifact
      ? [`${droppedArtifact.rarity}·${droppedArtifact.name}`, ...idle.pendingLoot.artifactNames].slice(0, 12)
      : idle.pendingLoot.artifactNames,
  };

  const disciples = state.disciples.map((d) => {
    if (!idle.squadIds.includes(d.id)) return d;
    if (d.realm >= 5) return d;
    return {
      ...d,
      exp: Math.min(d.maxExp, d.exp + expGain),
    };
  });

  const waveLine = `第 ${nextWaves} 波${isEliteBoss ? '【妖王首领】' : ''}斩获：灵石 +${stones}、灵草 +${herbs}${
    essence > 0 ? `、精金 +${essence}` : ''
  }${pillName ? `、${pillName} ×1` : ''}${
    droppedArtifact ? `、法器【${droppedArtifact.rarity}·${droppedArtifact.name}】` : ''
  }，小队修为 +${expGain}`;

  const nextState: SectGameState = {
    ...state,
    disciples,
    artifacts: droppedArtifact ? [droppedArtifact, ...state.artifacts] : state.artifacts,
    idleExpedition: {
      ...idle,
      wavesCleared: nextWaves,
      pendingLoot: nextPending,
      recentLogs: [waveLine, ...idle.recentLogs].slice(0, 8),
    },
  };

  if (!silentPersist) {
    saveSectState(nextState);
  }

  return {
    nextState,
    waveSummary: {
      stones,
      herbs,
      essence,
      exp: expGain,
      pillName,
      artifactName: droppedArtifact ? `${droppedArtifact.rarity}·${droppedArtifact.name}` : undefined,
    },
  };
}

export function claimIdleExpeditionLoot(state: SectGameState): {
  nextState: SectGameState;
  message: string;
  claimedAny: boolean;
} {
  const idle = getIdleExpeditionState(state);
  const loot = idle.pendingLoot;
  const totalCount =
    loot.spiritStones +
    loot.spiritHerbs +
    loot.artifactEssence +
    loot.qiPills +
    loot.foundationPills +
    loot.prestige;
  if (totalCount === 0 && loot.artifactNames.length === 0) {
    return {
      nextState: state,
      message: '宝囊中暂无待收取的挂机战利，请先配置弟子开启挂机历练。',
      claimedAny: false,
    };
  }

  const realm = SECRET_REALMS.find((r) => r.id === idle.realmId) ?? SECRET_REALMS[0];
  const parts: string[] = [];
  if (loot.spiritStones > 0) parts.push(`灵石 +${loot.spiritStones}`);
  if (loot.spiritHerbs > 0) parts.push(`灵草 +${loot.spiritHerbs}`);
  if (loot.artifactEssence > 0) parts.push(`精金 +${loot.artifactEssence}`);
  if (loot.qiPills > 0) parts.push(`聚气丹 ×${loot.qiPills}`);
  if (loot.foundationPills > 0) parts.push(`筑基丹 ×${loot.foundationPills}`);
  if (loot.prestige > 0) parts.push(`声望 +${loot.prestige}`);
  if (loot.artifactNames.length > 0) parts.push(`已入库法器 ${loot.artifactNames.length} 件`);

  const summary = `收取【${realm.name}】挂机战利：${parts.join('、')}！`;
  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'EXPEDITION',
    importance: loot.artifactNames.length > 0 ? 'major' : 'minor',
    text: summary,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones + loot.spiritStones,
      spiritHerbs: state.resources.spiritHerbs + loot.spiritHerbs,
      artifactEssence: (state.resources.artifactEssence ?? 0) + loot.artifactEssence,
      qiPills: state.resources.qiPills + loot.qiPills,
      foundationPills: state.resources.foundationPills + loot.foundationPills,
      prestige: state.resources.prestige + loot.prestige,
    },
    idleExpedition: {
      ...idle,
      pendingLoot: createEmptyIdleLoot(),
    },
    ...appendSectRecords(state, [log]),
  };

  saveSectState(nextState);
  return { nextState, message: summary, claimedAny: true };
}

// ==========================================
// 10. PEAKS, PEAK MASTERS, ELDER GRAND TOURNAMENT & INTER-PEAK DRAMA
// ==========================================

export function getDefaultPeakForClass(classType: DiscipleClass): PeakId {
  switch (classType) {
    case 'sword':
      return 'jian';
    case 'alchemy':
      return 'dan';
    case 'guardian':
      return 'qi';
    case 'talisman':
    default:
      return 'ling';
  }
}

export function createDefaultPeaks(): Record<PeakId, PeakState> {
  return {
    jian: { id: 'jian', masterId: null, lastElectedYear: 0, termCount: 0 },
    dan: { id: 'dan', masterId: null, lastElectedYear: 0, termCount: 0 },
    qi: { id: 'qi', masterId: null, lastElectedYear: 0, termCount: 0 },
    ling: { id: 'ling', masterId: null, lastElectedYear: 0, termCount: 0 },
  };
}

export function createInitialPeakRelations(): PeakRelation[] {
  return INITIAL_PEAK_RELATIONS.map((r) => ({ ...r }));
}

export function normalizePeaksState(
  raw: Record<PeakId, PeakState> | undefined,
  disciples: Disciple[]
): Record<PeakId, PeakState> {
  const base = createDefaultPeaks();
  if (!raw) return base;
  const aliveIds = new Set(disciples.map((d) => d.id));
  for (const pid of PEAK_IDS) {
    const item = raw[pid];
    if (item) {
      base[pid] = {
        id: pid,
        masterId: item.masterId && aliveIds.has(item.masterId) ? item.masterId : null,
        lastElectedYear: item.lastElectedYear ?? 0,
        termCount: item.termCount ?? 0,
      };
    }
  }
  return base;
}

export function normalizePeakRelations(raw: PeakRelation[] | undefined): PeakRelation[] {
  if (!Array.isArray(raw) || raw.length === 0) return createInitialPeakRelations();
  const byKey = new Map(raw.map((r) => [r.key, r]));
  return INITIAL_PEAK_RELATIONS.map((tpl) => {
    const existing = byKey.get(tpl.key);
    return existing
      ? {
          ...tpl,
          affinity: Math.max(-100, Math.min(100, existing.affinity)),
          recentDrama: existing.recentDrama || tpl.recentDrama,
        }
      : { ...tpl };
  });
}

export function getPeaksState(state: SectGameState): Record<PeakId, PeakState> {
  return normalizePeaksState(state.peaks, state.disciples);
}

export function getPeakRelations(state: SectGameState): PeakRelation[] {
  return normalizePeakRelations(state.peakRelations);
}

export function getPeakRelationKey(a: PeakId, b: PeakId): string {
  return [a, b].sort().join(':');
}

export function adjustPeakRelation(
  relations: PeakRelation[],
  peakA: PeakId,
  peakB: PeakId,
  delta: number,
  newDrama?: string
): PeakRelation[] {
  const key = getPeakRelationKey(peakA, peakB);
  return relations.map((r) =>
    r.key === key
      ? {
          ...r,
          affinity: Math.max(-100, Math.min(100, r.affinity + delta)),
          recentDrama: newDrama ?? r.recentDrama,
        }
      : r
  );
}

export function getPeakRelationMeta(affinity: number): {
  label: string;
  colorHex: string;
  effectText: string;
  luckPct: number;
  luckLabel: string;
} {
  if (affinity >= 55) {
    return {
      label: '生死盟峰',
      colorHex: '#1F6556',
      effectText: '两峰同心互助，双方弟子修炼 +10% · 门派气运 +6%',
      luckPct: 0.06,
      luckLabel: '气运 +6%',
    };
  }
  if (affinity >= 25) {
    return {
      label: '惺惺相惜',
      colorHex: '#267262',
      effectText: '两峰交流论道，双方弟子修炼 +6% · 门派气运 +3%',
      luckPct: 0.03,
      luckLabel: '气运 +3%',
    };
  }
  if (affinity >= -14) {
    return {
      label: '井水不犯河水',
      colorHex: '#6E634D',
      effectText: '关系平淡，各修各道 · 门派气运 ±0%',
      luckPct: 0,
      luckLabel: '气运 ±0%',
    };
  }
  if (affinity >= -39) {
    return {
      label: '暗潮涌动',
      colorHex: '#C2591A',
      effectText: '偶有口角内耗，易触发诸峰矛盾 · 门派气运 -4%',
      luckPct: -0.04,
      luckLabel: '气运 -4%',
    };
  }
  return {
    label: '宿世死敌',
    colorHex: '#B5332A',
    effectText: '积怨极深、灵脉相冲，极易爆发冲突 · 门派气运 -8%',
    luckPct: -0.08,
    luckLabel: '气运 -8%',
  };
}

export function getDisciplePeakMasterOf(
  state: SectGameState,
  discipleId: string
): PeakId | null {
  const peaks = getPeaksState(state);
  for (const pid of PEAK_IDS) {
    if (peaks[pid].masterId === discipleId) return pid;
  }
  return null;
}

export function getPeakCultivationBonusForDisciple(
  state: SectGameState,
  disciple: Disciple
): {
  masterOf: PeakId | null;
  masterBonusPct: number;
  peakAuraBonusPct: number;
  allianceBonusPct: number;
  totalBonusPct: number;
} {
  const peaks = getPeaksState(state);
  const peakId = disciple.peakId ?? getDefaultPeakForClass(disciple.classType);
  const masterOf = getDisciplePeakMasterOf(state, disciple.id);

  const masterBonusPct = masterOf ? PEAK_CONFIGS[masterOf].masterCultBonusPct : 0;
  const peakAuraBonusPct =
    !masterOf && peaks[peakId].masterId ? PEAK_CONFIGS[peakId].discipleCultBonusPct : 0;

  const relations = getPeakRelations(state);
  let bestAlliance = 0;
  for (const rel of relations) {
    if (rel.peakA === peakId || rel.peakB === peakId) {
      if (rel.affinity >= 55) bestAlliance = Math.max(bestAlliance, 0.1);
      else if (rel.affinity >= 25) bestAlliance = Math.max(bestAlliance, 0.06);
    }
  }

  return {
    masterOf,
    masterBonusPct,
    peakAuraBonusPct,
    allianceBonusPct: bestAlliance,
    totalBonusPct: masterBonusPct + peakAuraBonusPct + bestAlliance,
  };
}

export function assignDisciplePeak(
  state: SectGameState,
  discipleId: string,
  targetPeakId: PeakId
): { nextState: SectGameState; message: string; error?: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, message: '', error: '未找到该弟子。' };

  const currentPeak = disc.peakId ?? getDefaultPeakForClass(disc.classType);
  if (currentPeak === targetPeakId) {
    return {
      nextState: state,
      message: `${disc.name} 已隶属于【${PEAK_CONFIGS[targetPeakId].name}】。`,
    };
  }

  const peaks = getPeaksState(state);
  const nextPeaks = { ...peaks };
  for (const pid of PEAK_IDS) {
    if (nextPeaks[pid].masterId === discipleId && pid !== targetPeakId) {
      nextPeaks[pid] = { ...nextPeaks[pid], masterId: null };
    }
  }

  const disciples = state.disciples.map((d) =>
    d.id === discipleId
      ? {
          ...d,
          peakId: targetPeakId,
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `奉掌门谕令改入【${PEAK_CONFIGS[targetPeakId].name}】门下修行。`
          ),
        }
      : d
  );

  const msg = `${disc.name} 已正式编入【${PEAK_CONFIGS[targetPeakId].name}】！`;
  const nextState: SectGameState = {
    ...state,
    disciples,
    peaks: nextPeaks,
  };
  saveSectState(nextState);
  return { nextState, message: msg };
}

export function getPeakTournamentPool(state: SectGameState): {
  elders: Disciple[];
  actingCandidates: Disciple[];
  allPool: Disciple[];
} {
  const arenaLv = state.buildings.arena.level;
  const sortByPower = (a: Disciple, b: Disciple) =>
    computeDiscipleBasePower(b, state.doctrine, arenaLv) -
    computeDiscipleBasePower(a, state.doctrine, arenaLv);

  const elders = state.disciples.filter((d) => d.title === 'elder').sort(sortByPower);
  // 若护法长老不足 4 人，自动由内门/战力前列高徒作为「准长老」补足大比参选席位
  const needed = Math.max(0, 6 - elders.length);
  const actingCandidates =
    needed > 0
      ? state.disciples
          .filter((d) => d.title !== 'elder')
          .sort((a, b) => {
            const tierOrder = (t: DiscipleTier) => (t === 'inner' ? 0 : t === 'outer' ? 1 : 2);
            const td = tierOrder(a.tier) - tierOrder(b.tier);
            if (td !== 0) return td;
            return sortByPower(a, b);
          })
          .slice(0, needed)
      : [];

  return {
    elders,
    actingCandidates,
    allPool: [...elders, ...actingCandidates],
  };
}

export function runAnnualPeakTournament(state: SectGameState): {
  nextState: SectGameState;
  record?: PeakTournamentRecord;
  error?: string;
} {
  if (state.disciples.length === 0) {
    return { nextState: state, error: '门下暂无弟子，无法召开长老峰主大比。' };
  }

  const arenaLv = state.buildings.arena.level;
  const dailyLuck = state.dailyLuck ?? 55;
  const { elders, allPool } = getPeakTournamentPool(state);
  const elderIdSet = new Set(elders.map((e) => e.id));
  const prevPeaks = getPeaksState(state);
  const nextPeaks: Record<PeakId, PeakState> = {
    jian: { ...prevPeaks.jian },
    dan: { ...prevPeaks.dan },
    qi: { ...prevPeaks.qi },
    ling: { ...prevPeaks.ling },
  };
  let nextRelations = getPeakRelations(state);
  const claimedWinnerIds = new Set<string>();
  const bouts: PeakTournamentBout[] = [];
  const winnerBonuses = new Map<string, PeakId>();
  const dramaSnippets: string[] = [];

  for (const pid of PEAK_IDS) {
    const cfg = PEAK_CONFIGS[pid];
    // 优先挑选尚未当选他峰峰主的候选长老，优先考虑本峰/亲和职业与真长老
    const available = allPool.filter((d) => !claimedWinnerIds.has(d.id));
    if (available.length === 0) {
      nextPeaks[pid] = { ...nextPeaks[pid], masterId: null };
      continue;
    }

    const scoreCandidate = (d: Disciple) => {
      const base = computeDiscipleBasePower(d, state.doctrine, arenaLv);
      const isElderBonus = elderIdSet.has(d.id) ? 1.18 : 1.0;
      const peakAffinity =
        (d.peakId ?? getDefaultPeakForClass(d.classType)) === pid || d.classType === cfg.preferredClass
          ? 1.12
          : 1.0;
      const incumbentBonus = prevPeaks[pid].masterId === d.id ? 1.04 : 1.0;
      return Math.round(base * isElderBonus * peakAffinity * incumbentBonus);
    };

    const ranked = available.slice().sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
    const seed1 = ranked[0];
    const seed2 = ranked[1];

    let winner = seed1;
    let runnerUp = seed2;
    let wasUpset = false;

    if (seed2) {
      const s1 = scoreCandidate(seed1);
      const s2 = scoreCandidate(seed2);
      // 引入当天运势与实战变数，强弱接近时可爆冷夺魁
      const luckSwing = ((dailyLuck - 50) / 50) * 0.08;
      const roll1 = s1 * (0.9 + Math.random() * 0.22 + luckSwing);
      const roll2 = s2 * (0.9 + Math.random() * 0.24);
      if (roll2 > roll1) {
        winner = seed2;
        runnerUp = seed1;
        wasUpset = true;
      }
    }

    claimedWinnerIds.add(winner.id);
    winnerBonuses.set(winner.id, pid);

    const prevMasterId = prevPeaks[pid].masterId;
    const isReelected = prevMasterId === winner.id;
    nextPeaks[pid] = {
      id: pid,
      masterId: winner.id,
      lastElectedYear: state.year,
      termCount: isReelected ? (prevPeaks[pid].termCount ?? 0) + 1 : 1,
    };

    const wPower = computeDisciplePower(winner, state.doctrine, arenaLv);
    const rPower = runnerUp ? computeDisciplePower(runnerUp, state.doctrine, arenaLv) : undefined;
    const isElderWinner = elderIdSet.has(winner.id);
    const roleLabel = isElderWinner ? '护法长老' : '准长老';

    const narrative = runnerUp
      ? wasUpset
        ? `${roleLabel}【${winner.name}】在演武决赛中临阵爆发出奇招，以弱胜强击败 ${runnerUp.name}，爆冷夺得「${cfg.name}」峰主令旗！`
        : `${roleLabel}【${winner.name}】力压 ${runnerUp.name}，${
            isReelected ? '稳守擂台成功卫冕' : '登顶封主荣任'
          }「${cfg.name}」峰主！`
      : `${roleLabel}【${winner.name}】气势如虹无人敢撄其锋，直接执掌「${cfg.name}」峰主之位！`;

    bouts.push({
      peakId: pid,
      peakName: cfg.name,
      winnerId: winner.id,
      winnerName: winner.name,
      winnerRealm: getRealmDisplay(winner.realm, winner.stage),
      winnerPower: wPower,
      runnerUpId: runnerUp?.id,
      runnerUpName: runnerUp?.name,
      runnerUpPower: rPower,
      isElderWinner,
      wasUpset,
      narrative,
    });

    // 若决赛对手来自不同山峰，触发爱恨情仇波动！
    if (runnerUp) {
      const pW = winner.peakId ?? getDefaultPeakForClass(winner.classType);
      const pR = runnerUp.peakId ?? getDefaultPeakForClass(runnerUp.classType);
      if (pW !== pR) {
        if (wasUpset) {
          nextRelations = adjustPeakRelation(
            nextRelations,
            pW,
            pR,
            -12,
            `太初 ${state.year} 年大比中，${winner.name} 爆冷击败 ${runnerUp.name}，两峰暗生较劲旧怨。`
          );
          dramaSnippets.push(
            `${PEAK_CONFIGS[pW].shortName}与${PEAK_CONFIGS[pR].shortName}因大比爆冷结怨 (-12)`
          );
        } else {
          nextRelations = adjustPeakRelation(
            nextRelations,
            pW,
            pR,
            8,
            `太初 ${state.year} 年大比中，${winner.name} 与 ${runnerUp.name} 切磋尽兴，英雄惜英雄。`
          );
          dramaSnippets.push(
            `${PEAK_CONFIGS[pW].shortName}与${PEAK_CONFIGS[pR].shortName}以武会友增进情谊 (+8)`
          );
        }
      }
    }
  }

  const disciples = state.disciples.map((d) => {
    const wonPeak = winnerBonuses.get(d.id);
    if (!wonPeak) return d;
    const cfg = PEAK_CONFIGS[wonPeak];
    const nextD: Disciple = {
      ...d,
      peakId: wonPeak,
      exp: d.realm < 5 ? Math.min(d.maxExp, d.exp + 75) : d.exp,
      loyalty: Math.min(100, d.loyalty + 8),
      bonusBasePower: (d.bonusBasePower ?? 0) + 18,
      lifeEvents: pushLifeEvent(
        d.lifeEvents,
        state.year,
        state.season,
        `于太初 ${state.year} 年长老峰主大比中脱颖而出，荣登【${cfg.name}峰主】，享峰主修炼加成 +${Math.round(
          cfg.masterCultBonusPct * 100
        )}%！`
      ),
    };
    nextD.power = computeDisciplePower(nextD, state.doctrine, arenaLv);
    return nextD;
  });

  const dramaSummary =
    dramaSnippets.length > 0
      ? `本届大比风云激荡：${dramaSnippets.join('；')}。`
      : '本届大比各峰长老切磋有序，四峰格局焕然一新，门下弟子皆以峰主为楷模奋发苦修。';

  const record: PeakTournamentRecord = {
    id: uid('ptour'),
    year: state.year,
    season: state.season,
    bouts,
    dramaSummary,
  };

  const headline = bouts.map((b) => `${PEAK_CONFIGS[b.peakId].shortName}·${b.winnerName}`).join(' / ');
  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'major',
    text: `太初 ${state.year} 年【长老峰主大比】圆满落幕！新一任四峰峰主揭晓：${headline}。${dramaSummary}`,
  };

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      prestige: state.resources.prestige + 45,
    },
    disciples,
    peaks: nextPeaks,
    peakRelations: nextRelations,
    annualPeakTournamentPending: false,
    lastPeakTournamentYear: state.year,
    peakTournamentHistory: [record, ...(state.peakTournamentHistory ?? [])].slice(0, 20),
    ...appendSectRecords(state, [log]),
  };

  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState, record };
}

export function closeAnnualPeakTournamentNotice(state: SectGameState): SectGameState {
  const nextState: SectGameState = {
    ...state,
    annualPeakTournamentPending: false,
  };
  saveSectState(nextState);
  return nextState;
}

export function mediatePeakRelation(
  state: SectGameState,
  peakA: PeakId,
  peakB: PeakId,
  mode: 'banquet' | 'sparring'
): { nextState: SectGameState; message: string; error?: string } {
  const cost = mode === 'banquet' ? 80 : 40;
  if (state.resources.spiritStones < cost) {
    return {
      nextState: state,
      message: '',
      error: `灵石不足，需要 ${cost} 灵石。`,
    };
  }

  const cfgA = PEAK_CONFIGS[peakA];
  const cfgB = PEAK_CONFIGS[peakB];
  const relations = getPeakRelations(state);

  if (mode === 'banquet') {
    const nextRelations = adjustPeakRelation(
      relations,
      peakA,
      peakB,
      22,
      `掌门设「青云解怨宴」款待两峰，峰主长老把酒言欢，恩怨消融不少。`
    );
    const disciples = state.disciples.map((d) => {
      const p = d.peakId ?? getDefaultPeakForClass(d.classType);
      if (p === peakA || p === peakB) {
        return { ...d, loyalty: Math.min(100, d.loyalty + 4) };
      }
      return d;
    });
    const message = `设宴解怨功成！「${cfgA.name}」与「${cfgB.name}」关系提升 +22，两峰弟子忠心 +4！`;
    const log: ChronicleEntry = {
      id: uid('log'),
      year: state.year,
      season: state.season,
      category: 'SECT',
      importance: 'minor',
      text: message,
    };
    const nextState: SectGameState = {
      ...state,
      resources: {
        ...state.resources,
        spiritStones: state.resources.spiritStones - cost,
        prestige: state.resources.prestige + 15,
      },
      disciples,
      peakRelations: nextRelations,
      ...appendSectRecords(state, [log]),
    };
    saveSectState(nextState);
    return { nextState, message };
  }

  // sparring: 诸峰论道切磋
  const positive = Math.random() < 0.65;
  const delta = positive ? 12 : -8;
  const dramaNote = positive
    ? `两峰联手演武论道，弟子切磋印证大道，反倒生出几分惺惺相惜。`
    : `演武论道火药味渐浓，两峰弟子互不相让，较劲之心更炽。`;
  const nextRelations = adjustPeakRelation(relations, peakA, peakB, delta, dramaNote);
  const disciples = state.disciples.map((d) => {
    const p = d.peakId ?? getDefaultPeakForClass(d.classType);
    if ((p === peakA || p === peakB) && d.realm < 5) {
      return { ...d, exp: Math.min(d.maxExp, d.exp + 30) };
    }
    return d;
  });
  const message = `两峰演武论道圆满结束！「${cfgA.name}」与「${cfgB.name}」门人修为 +30，宗门声望 +20，两峰关系 ${
    delta >= 0 ? `+${delta}` : delta
  }！`;
  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'EXPEDITION',
    importance: 'minor',
    text: message,
  };
  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - cost,
      prestige: state.resources.prestige + 20,
    },
    disciples,
    peakRelations: nextRelations,
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return { nextState, message };
}

function createPeakConflictEvent(state: SectGameState): ActiveSectEvent | null {
  const relations = getPeakRelations(state);
  // 优先挑关系最紧张的一对山峰，其次随机一对
  const tense = relations.filter((r) => r.affinity <= -10);
  const targetRel = tense.length > 0 ? pick(tense) : pick(relations);
  if (!targetRel) return null;

  const { peakA, peakB } = targetRel;
  const cfgA = PEAK_CONFIGS[peakA];
  const cfgB = PEAK_CONFIGS[peakB];

  const discA =
    state.disciples.find((d) => (d.peakId ?? getDefaultPeakForClass(d.classType)) === peakA) ??
    state.disciples[0];
  const discB =
    state.disciples.find(
      (d) =>
        d.id !== discA?.id && (d.peakId ?? getDefaultPeakForClass(d.classType)) === peakB
    ) ?? state.disciples.find((d) => d.id !== discA?.id);

  // Check if a forbidden cross-peak romance can trigger
  const singleA = state.disciples.find(
    (d) => !d.partnerId && (d.peakId ?? getDefaultPeakForClass(d.classType)) === peakA
  );
  const singleB = state.disciples.find(
    (d) =>
      !d.partnerId &&
      d.id !== singleA?.id &&
      (d.peakId ?? getDefaultPeakForClass(d.classType)) === peakB
  );

  const roll = Math.random();
  if (singleA && singleB && roll < 0.34) {
    const conflictData: PeakConflictEventData = {
      peakA,
      peakB,
      conflictKind: 'forbidden_love',
      discipleAId: singleA.id,
      discipleBId: singleB.id,
    };
    return {
      id: uid('evt'),
      kind: 'PEAK_CONFLICT',
      title: `诸峰情仇 · ${cfgA.shortName}与${cfgB.shortName}跨峰私恋`,
      subtitle: `爱恨情仇 · ${targetRel.loreTitle}`,
      description: `月黑风高，${cfgA.name}弟子 ${singleA.name} 与 ${cfgB.name}弟子 ${singleB.name} 被巡山长老撞破在灵潭私会定情！两峰素有「${targetRel.loreTitle}」旧事，双方长老气冲冲告至宗门大殿，恳请掌门裁决！`,
      involvedDiscipleIds: [singleA.id, singleB.id],
      peakConflictData: conflictData,
      choices: [
        {
          id: 'bless_cross_peak',
          label: `掌门做主成全跨峰佳偶（消耗 50 灵石）`,
          hint: `${singleA.name} 与 ${singleB.name} 结为道侣，两峰情谊暴涨 +30，声望 +35`,
          costStones: 50,
        },
        {
          id: 'separate_lovers',
          label: '严守峰规棒打鸳鸯，令二人断情闭关',
          hint: '两峰宿怨加深 -20，二人忠心下降但斩情悟道修为 +65',
        },
      ],
    };
  }

  if (roll < 0.68) {
    const conflictData: PeakConflictEventData = {
      peakA,
      peakB,
      conflictKind: 'vein_dispute',
      discipleAId: discA?.id,
      discipleBId: discB?.id,
    };
    return {
      id: uid('evt'),
      kind: 'PEAK_CONFLICT',
      title: `诸峰纷争 · ${cfgA.shortName}${cfgB.shortName}争夺新灵脉`,
      subtitle: `爱恨情仇 · ${targetRel.loreTitle}`,
      description: `山腰新涌出一处灵泉地火口，${cfgA.name}与${cfgB.name}门人互不相让、拔剑相向！因旧事「${targetRel.loreTitle}」积怨未消，双方皆不肯退让半步。掌门当如何决断？`,
      involvedDiscipleIds: [discA?.id, discB?.id].filter((x): x is string => Boolean(x)),
      peakConflictData: conflictData,
      choices: [
        {
          id: 'split_fair',
          label: '出资修渠平分灵脉（消耗 60 灵石）',
          hint: '两峰关系缓和 +20，宗门声望 +25',
          costStones: 60,
        },
        {
          id: 'favor_a',
          label: `将新脉判归「${cfgA.name}」独占开采`,
          hint: `立即采得灵石 +90、灵草 +40，但「${cfgB.name}」怨恨加深（两峰关系 -22）`,
        },
        {
          id: 'let_fight',
          label: '准许两峰弟子演武争脉，强者得之',
          hint: '两峰全员获实战修为 +48，但积怨加深 -12',
        },
      ],
    };
  }

  const conflictData: PeakConflictEventData = {
    peakA,
    peakB,
    conflictKind: 'grudge_duel',
    discipleAId: discA?.id,
    discipleBId: discB?.id,
  };
  return {
    id: uid('evt'),
    kind: 'PEAK_CONFLICT',
    title: `旧怨重燃 · ${cfgA.shortName}堵门叫阵${cfgB.shortName}`,
    subtitle: `爱恨情仇 · ${targetRel.loreTitle}`,
    description: `因「${targetRel.loreTitle}」旧恨再度发酵，${cfgA.name}的 ${discA?.name ?? '众弟子'} 率众堵在${cfgB.name}山门前讨要说法，声称对方暗中克扣本峰灵材！两脉剑拔弩张，大战一触即发！`,
    involvedDiscipleIds: [discA?.id, discB?.id].filter((x): x is string => Boolean(x)),
    peakConflictData: conflictData,
    choices: [
      {
        id: 'reconcile',
        label: '设青云解怨宴，命两峰互通秘术（消耗 70 灵石）',
        hint: '两峰关系 +24，两峰弟子修为 +35、忠心 +5，声望 +35',
        costStones: 70,
      },
      {
        id: 'allow_clash',
        label: '任由两峰按门规切磋泄愤',
        hint: '不耗灵石，两峰关系 -18，但激斗激发战意（门人根基 +14，轻伤 1 季）',
      },
    ],
  };
}

export interface DiscipleAssignmentPreview {
  target: BuildingId | 'meditate';
  label: string;
  isCurrent: boolean;
  workFocusMult: number;
  expPerSeason: number;
  expDelta: number;
  occupied: number;
  cap: number | null;
  isFull: boolean;
  classMatched: boolean;
  yieldHeadline: string;
  detailLine: string;
}

export function previewDiscipleAssignment(
  state: SectGameState,
  disciple: Disciple,
  target: BuildingId | 'meditate'
): DiscipleAssignmentPreview {
  const arenaLv = state.buildings.arena.level;
  const hallLv = state.buildings.hall.level;
  const alchemyLv = state.buildings.alchemy.level;
  const forgeLv = state.buildings.forge.level;
  const arenaSpeedBonus = 1 + (arenaLv - 1) * 0.14;
  const hallSpeedBonus = 1 + (hallLv - 1) * 0.08;
  const elderCount = state.disciples.filter((d) => d.title === 'elder').length;
  const elderSectCultMult = 1 + elderCount * 0.08;
  const topTenBonus =
    1 +
    (getTopTenDisciples(state).find((entry) => entry.disciple.id === disciple.id)?.cultBonusPct ??
      0) /
      100;

  const rootMult = ROOT_MULTIPLIER[disciple.rootGrade];
  const tierCultMult = TIER_META[disciple.tier].cultivationMult;
  const titleMult =
    disciple.title === 'saint_son' || disciple.title === 'saint_daughter' ? 1.35 : 1.0;
  const equipCultMult =
    1 + (disciple.equipment ?? []).reduce((a, eq) => a + eq.cultivationBonusPct, 0);
  const traitCultMult = disciple.traits.reduce((m, t) => m * (t.cultivationMult ?? 1), 1);
  const destinyCultMult = disciple.specialDestiny
    ? (SPECIAL_DESTINIES[disciple.specialDestiny]?.cultivationMult ?? 1)
    : 1;
  const partnerMult = disciple.partnerId ? 1.2 : 1.0;
  const peakCultMult = 1 + getPeakCultivationBonusForDisciple(state, disciple).totalBonusPct;

  const getFocusMult = (t: BuildingId | 'meditate') =>
    t === 'meditate' ? 1.55 : t === 'arena' ? 1.35 * arenaSpeedBonus : 0.92;

  const calcExp = (t: BuildingId | 'meditate') =>
    disciple.realm >= 5
      ? 0
      : Math.round(
          16 *
            getFocusMult(t) *
            rootMult *
            tierCultMult *
            titleMult *
            peakCultMult *
            topTenBonus *
            equipCultMult *
            elderSectCultMult *
            traitCultMult *
            destinyCultMult *
            partnerMult *
            hallSpeedBonus
        );

  const workFocusMult = getFocusMult(target);
  const expPerSeason = calcExp(target);
  const currentExp = calcExp(disciple.assignedBuilding);
  const expDelta = expPerSeason - currentExp;
  const isCurrent = disciple.assignedBuilding === target;

  const calcPersonalResourceYield = (preferred: DiscipleClass, basePerWorker: number, doctrineMult: number) => {
    const matchMult = disciple.classType === preferred ? 1.35 : 1.0;
    const tierYieldMult = TIER_META[disciple.tier].yieldMult;
    const traitYieldMult = disciple.traits.reduce((m, t) => m * (t.yieldMult ?? 1), 1);
    const destinyYieldMult = disciple.specialDestiny
      ? (SPECIAL_DESTINIES[disciple.specialDestiny]?.yieldMult ?? 1)
      : 1;
    const equipYieldMult =
      1 + (disciple.equipment ?? []).reduce((a, eq) => a + eq.yieldBonusPct, 0);
    const realmMult = 1 + disciple.realm * 0.28;
    const injMult = disciple.injuredSeasons > 0 ? 0.5 : 1;
    return Math.round(
      basePerWorker *
        matchMult *
        tierYieldMult *
        traitYieldMult *
        destinyYieldMult *
        equipYieldMult *
        realmMult *
        injMult *
        doctrineMult
    );
  };

  if (target === 'meditate') {
    const arenaMult = 1.35 * arenaSpeedBonus;
    return {
      target,
      label: '闭关潜修',
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied: 0,
      cap: null,
      isFull: false,
      classMatched: false,
      yieldHeadline: '无资源产出 · 专心冲境（不占席位）',
      detailLine:
        arenaMult > 1.55
          ? `当前演武场 Lv.${arenaLv}（${arenaMult.toFixed(2)}×）快于闭关潜修（1.55×），但闭关不限席位，适合替补主力修炼。`
          : `修炼倍率 1.55×，快于当前 Lv.${arenaLv} 演武场（${arenaMult.toFixed(2)}×）与常规生产岗位（0.92×）。`,
    };
  }

  const occupied = state.disciples.filter((d) => d.assignedBuilding === target).length;
  const cap = getBuildingWorkerCap(state, target);
  const isFull = !isCurrent && occupied >= cap;

  if (target === 'mine') {
    const matched = disciple.classType === 'guardian';
    const stones = calcPersonalResourceYield('guardian', 26, state.doctrine === 'commerce' ? 1.3 : 1.0);
    return {
      target,
      label: BUILDINGS.mine.name,
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied,
      cap,
      isFull,
      classMatched: matched,
      yieldHeadline: `该弟子可产灵石 +${stones}/季${matched ? '（护宗契合 ×1.35）' : ''}`,
      detailLine: `兼顾修炼 0.92×；受阶层、境界、词条与法器加成${
        disciple.injuredSeasons > 0 ? '（当前负伤产出减半）' : ''
      }。`,
    };
  }

  if (target === 'garden') {
    const matched = disciple.classType === 'alchemy';
    const herbs = calcPersonalResourceYield('alchemy', 15, state.doctrine === 'alchemy' ? 1.25 : 1.0);
    return {
      target,
      label: BUILDINGS.garden.name,
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied,
      cap,
      isFull,
      classMatched: matched,
      yieldHeadline: `该弟子可产灵草 +${herbs}/季${matched ? '（丹道契合 ×1.35）' : ''}`,
      detailLine: `兼顾修炼 0.92×；受阶层、境界、词条与法器加成${
        disciple.injuredSeasons > 0 ? '（当前负伤产出减半）' : ''
      }。`,
    };
  }

  if (target === 'hall') {
    return {
      target,
      label: BUILDINGS.hall.name,
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied,
      cap,
      isFull,
      classMatched: false,
      yieldHeadline: '宗门声望 +6/季',
      detailLine: '协助处理庶务并提升宗门声望（加快晋升品阶），兼顾修炼 0.92×。',
    };
  }

  if (target === 'alchemy') {
    const autoChance = Math.min(100, Math.round((0.45 + alchemyLv * 0.08) * 100));
    const matched = disciple.classType === 'alchemy';
    return {
      target,
      label: BUILDINGS.alchemy.name,
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied,
      cap,
      isFull,
      classMatched: matched,
      yieldHeadline: `每季 ${autoChance}% 概率自动成丹（需灵草≥25）`,
      detailLine:
        alchemyLv >= 3
          ? '驻守即触发丹炉自动运转：产出聚气丹，且有 32% 概率进阶成凝元金丹；兼顾修炼 0.92×。'
          : '驻守即触发丹炉自动产出聚气丹（升至 Lv.3 解锁自动凝元金丹）；兼顾修炼 0.92×。',
    };
  }

  if (target === 'forge') {
    const nextWorkers = isCurrent ? occupied : occupied + 1;
    const totalEssence = Math.max(1, Math.round(nextWorkers * 0.75 + forgeLv * 0.45));
    const curEssence =
      occupied > 0 ? Math.max(1, Math.round(occupied * 0.75 + forgeLv * 0.45)) : 0;
    const essenceDelta = isCurrent ? 0 : totalEssence - curEssence;
    const autoForgeChance = Math.min(100, Math.round((0.18 + forgeLv * 0.05) * 100));
    const matched = disciple.classType === 'talisman';
    return {
      target,
      label: BUILDINGS.forge.name,
      isCurrent,
      workFocusMult,
      expPerSeason,
      expDelta,
      occupied,
      cap,
      isFull,
      classMatched: matched,
      yieldHeadline: `精金总产 +${totalEssence}/季${
        essenceDelta > 0 ? `（增 +${essenceDelta}）` : ''
      } · ${autoForgeChance}% 概率免费成器`,
      detailLine:
        forgeLv >= 4
          ? '每季淬炼炼器精金，并有概率借地火免费铸成黄/玄/地阶法器入库；兼顾修炼 0.92×。'
          : '每季淬炼炼器精金，并有概率免费铸成黄/玄阶法器（Lv.4 起可出地阶）；兼顾修炼 0.92×。',
    };
  }

  // arena
  const matched = disciple.classType === 'sword';
  return {
    target,
    label: BUILDINGS.arena.name,
    isCurrent,
    workFocusMult,
    expPerSeason,
    expDelta,
    occupied,
    cap,
    isFull,
    classMatched: matched,
    yieldHeadline: `练功修炼倍率 ${workFocusMult.toFixed(2)}×（Lv.${arenaLv} 演武场）`,
    detailLine:
      workFocusMult > 1.55
        ? '当前高于闭关潜修（1.55×），是全宗最快冲境席位；无资源产出。'
        : '随演武场升级每级 +14%（Lv.3 起超过闭关潜修 1.55×）；无资源产出。',
  };
}





