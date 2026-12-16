import {
  ARTIFACT_CATEGORY_META,
  ARTIFACT_NAME_BASES,
  ARTIFACT_NAME_PREFIXES,
  ARTIFACT_RARITY_META,
  ARTIFACT_SKILL_POOL,
  BUILDINGS,
  CLASS_META,
  FEMALE_GIVEN_NAMES,
  FORGE_TIERS,
  HEAVEN_SKILL_POOL,
  LUCK_PENALTY_BETRAYAL,
  LUCK_PENALTY_DEATH,
  MALE_GIVEN_NAMES,
  MAX_EQUIPMENT_SLOTS,
  PATRIARCH_REALM_CONFIG,
  REALM_DATA,
  ROOT_MULTIPLIER,
  SEASONS,
  SECRET_REALMS,
  SECT_RANKS,
  SECT_RANK_LUCK_COEFF,
  SPECIAL_DESTINIES,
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
  ArtifactRarity,
  BornChildInfo,
  BuildingId,
  CandidateRecruit,
  ChronicleEntry,
  Disciple,
  DiscipleClass,
  DiscipleLifeEvent,
  DiscipleTier,
  DiscipleTrait,
  ExpeditionReport,
  MapYieldPopup,
  PatriarchState,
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
  if (hallLv >= 5) return 4;
  if (hallLv >= 3) return 3;
  return 2;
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

  return Math.round(
    (realmBase * stageMult * classMult * rootMult + traitFlat + equipFlat) *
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

export function getBreakthroughChance(
  state: SectGameState,
  d: Disciple,
  usePill: boolean
): number {
  if (d.realm >= 5) return 1;
  const base = REALM_DATA[d.realm].breakthroughBaseChance;
  const rootBonus = (ROOT_MULTIPLIER[d.rootGrade] - 1) * 0.14;
  const traitBonus = d.traits.reduce((acc, t) => acc + (t.breakthroughBonus ?? 0), 0);
  const destinyBonus = d.specialDestiny
    ? (SPECIAL_DESTINIES[d.specialDestiny]?.breakthroughBonus ?? 0)
    : 0;
  const equipBonus = (d.equipment ?? []).reduce((acc, a) => acc + a.breakthroughBonusPct, 0);
  const titleBonus = d.title === 'saint_son' || d.title === 'saint_daughter' ? 0.1 : 0;
  const elderCount = state.disciples.filter((x) => x.title === 'elder').length;
  const elderAuraBonus = elderCount * 0.05;
  const doctrineBonus = state.doctrine === 'alchemy' ? 0.12 : 0;
  const alchemyBonus = (state.buildings.alchemy.level - 1) * 0.04;
  const pillBonus = usePill ? 0.28 : 0;
  return Math.max(
    0.15,
    Math.min(
      0.98,
      base +
        rootBonus +
        traitBonus +
        destinyBonus +
        equipBonus +
        titleBonus +
        elderAuraBonus +
        doctrineBonus +
        alchemyBonus +
        pillBonus
    )
  );
}

export function generateArtifact(
  rarity: ArtifactRarity,
  year: number,
  forcedCategory?: ArtifactCategory
): Artifact {
  const categories: ArtifactCategory[] = ['weapon', 'armor', 'treasure'];
  const category = forcedCategory ?? pick(categories);
  const mult = ARTIFACT_RARITY_META[rarity].multiplier;

  const prefix = pick(ARTIFACT_NAME_PREFIXES[rarity]);
  const baseName = pick(ARTIFACT_NAME_BASES[category]);
  const name = `${prefix}${baseName}`;

  const jitter = 0.9 + Math.random() * 0.24;

  let powerBonus = 0;
  let cultivationBonusPct = 0;
  let yieldBonusPct = 0;
  let breakthroughBonusPct = 0;
  let lifespanBonus = 0;

  if (category === 'weapon') {
    powerBonus = Math.round(32 * mult * jitter);
    cultivationBonusPct =
      rarity === '天阶' ? 0.16 : rarity === '地阶' ? 0.08 : rarity === '玄阶' ? 0.03 : 0;
    breakthroughBonusPct = rarity === '天阶' ? 0.06 : rarity === '地阶' ? 0.02 : 0;
  } else if (category === 'armor') {
    powerBonus = Math.round(20 * mult * jitter);
    lifespanBonus = Math.round(
      (rarity === '天阶' ? 45 : rarity === '地阶' ? 24 : rarity === '玄阶' ? 12 : 5) * jitter
    );
    breakthroughBonusPct =
      rarity === '天阶' ? 0.08 : rarity === '地阶' ? 0.04 : rarity === '玄阶' ? 0.01 : 0;
  } else {
    powerBonus = Math.round(14 * mult * jitter);
    cultivationBonusPct = Number(
      ((rarity === '天阶' ? 0.24 : rarity === '地阶' ? 0.15 : rarity === '玄阶' ? 0.09 : 0.04) *
        jitter).toFixed(2)
    );
    yieldBonusPct = Number(
      ((rarity === '天阶' ? 0.3 : rarity === '地阶' ? 0.2 : rarity === '玄阶' ? 0.12 : 0.06) *
        jitter).toFixed(2)
    );
    breakthroughBonusPct =
      rarity === '天阶' ? 0.1 : rarity === '地阶' ? 0.06 : rarity === '玄阶' ? 0.03 : 0;
    lifespanBonus = rarity === '天阶' ? 18 : 0;
  }

  // Skills attach on 玄阶 (45% chance), 地阶 (100% standard), 天阶 (100% supreme HEAVEN_SKILL_POOL)
  let skill = undefined;
  if (rarity === '天阶') {
    skill = pick(HEAVEN_SKILL_POOL[category]);
  } else if (rarity === '地阶' || (rarity === '玄阶' && Math.random() < 0.45)) {
    skill = pick(ARTIFACT_SKILL_POOL[category]);
  }

  const smeltValue =
    rarity === '天阶' ? 260 : rarity === '地阶' ? 125 : rarity === '玄阶' ? 50 : 20;

  return {
    id: uid('art'),
    name,
    category,
    rarity,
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

  const migratedState: SectGameState = {
    ...raw,
    patriarch,
    luckPenalty: typeof raw.luckPenalty === 'number' ? raw.luckPenalty : 0,
    deathCount: typeof raw.deathCount === 'number' ? raw.deathCount : 0,
    betrayalCount: typeof raw.betrayalCount === 'number' ? raw.betrayalCount : 0,
    buildings,
    disciples,
    artifacts,
    candidates,
    annualTrialPending: Boolean(raw.annualTrialPending),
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
  const startersWithPortraits = starters.map((d) => ({
    ...d,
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
    patriarch: createDefaultPatriarchState(),
    luckPenalty: 0,
    deathCount: 0,
    betrayalCount: 0,
    resources: {
      spiritStones: doctrine === 'commerce' ? 680 : 420,
      spiritHerbs: doctrine === 'alchemy' ? 160 : 110,
      qiPills: 5,
      foundationPills: doctrine === 'alchemy' ? 3 : 2,
      longevityPills: 1,
      prestige: 80,
    },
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

  const mineBase = 34 + state.buildings.mine.level * 26;
  const mineWorkerBonus = calcWorkerOutput(mineWorkers, 'guardian', 26);
  const stonesRaw =
    (mineBase + mineWorkerBonus) * (state.doctrine === 'commerce' ? 1.3 : 1.0) + artifactExtraStones;

  const gardenBase = 18 + state.buildings.garden.level * 14;
  const gardenWorkerBonus = calcWorkerOutput(gardenWorkers, 'alchemy', 15);
  const herbsRaw = (gardenBase + gardenWorkerBonus) * (state.doctrine === 'alchemy' ? 1.25 : 1.0);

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

function maybeTriggerSectEvent(state: SectGameState): ActiveSectEvent | null {
  if (state.activeEvent) return state.activeEvent;
  if (state.year === 1 && state.season < 2) return null;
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

  const totalPower = computeSectTotalPower(state);
  const roll = Math.random();
  if (roll < 0.32 && state.year >= 2) {
    const raidPower = Math.round(Math.max(260, totalPower * (0.76 + Math.random() * 0.34)));
    return {
      id: uid('evt'),
      kind: 'DEMON_RAID',
      title: '魔道叩山 · 黑风教勒索',
      subtitle: '外敌危机 · 护山之战',
      description: `黑云压境！魔道「黑风教」长老率众围堵接引山门，叫嚣若不献上灵石供奉，便要踏平「${state.sectName}」夺取灵脉！（敌方预估战力 ${raidPower}，我宗当前总战力 ${totalPower}）`,
      involvedDiscipleIds: [],
      recommendedPower: raidPower,
      choices: [
        {
          id: 'fight',
          label: `开启护山剑阵，全宗迎战（当前战力 ${totalPower}）`,
          hint:
            totalPower >= raidPower
              ? '我方战力占优：大胜夺取魔修储物袋并声望暴涨'
              : '战力略逊：强行迎战有败北受伤风险',
        },
        {
          id: 'pay',
          label: '暂避锋芒，交出 140 灵石买路钱',
          hint: '保全门人平安，但宗门声望 -25',
          costStones: 140,
        },
      ],
    };
  }

  if (roll < 0.65) {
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

  // Auto-brew 1 Qi Pill occasionally if alchemy has workers
  const alchemyWorkers = state.disciples.filter((d) => d.assignedBuilding === 'alchemy');
  let bonusQiPills = 0;
  let herbsUsedByAlchemy = 0;
  if (alchemyWorkers.length > 0 && state.resources.spiritHerbs + rates.herbsPerSeason >= 25) {
    if (Math.random() < 0.45 + state.buildings.alchemy.level * 0.08) {
      bonusQiPills = 1;
      herbsUsedByAlchemy = 18;
      popups.push({ id: uid('pop'), buildingId: 'alchemy', text: '成丹 聚气丹 +1', tone: 'jade' });
    }
  }

  // Forge workers occasionally forge a free bonus artifact!
  const forgeWorkers = state.disciples.filter((d) => d.assignedBuilding === 'forge');
  const newlyAutoForged: Artifact[] = [];
  if (forgeWorkers.length > 0 && Math.random() < 0.18 + state.buildings.forge.level * 0.05) {
    const autoRarity: ArtifactRarity =
      state.buildings.forge.level >= 4 && Math.random() < 0.3
        ? '地阶'
        : Math.random() < 0.65
          ? '玄阶'
          : '黄阶';
    const art = generateArtifact(autoRarity, nextYear);
    newlyAutoForged.push(art);
    popups.push({ id: uid('pop'), buildingId: 'forge', text: `成器 ${art.name}`, tone: 'gold' });
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'FORGE',
      importance: autoRarity === '地阶' ? 'major' : 'minor',
      text: `百炼器阁驻守弟子借地火余温锻成【${art.rarity} · ${art.name}】，已收入宗门宝库！`,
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

    const expGain =
      d.realm >= 5
        ? 0
        : Math.round(
            16 *
              workFocusMult *
              rootMult *
              tierMult *
              titleMult *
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

  const nextResources = {
    ...state.resources,
    spiritStones: Math.max(0, state.resources.spiritStones + rates.stonesPerSeason - stolenStones),
    spiritHerbs: Math.max(0, state.resources.spiritHerbs + rates.herbsPerSeason - herbsUsedByAlchemy),
    qiPills: state.resources.qiPills + bonusQiPills,
    prestige: state.resources.prestige + rates.prestigePerSeason,
  };

  let nextCandidates = state.candidates;
  let annualTrialPending = state.annualTrialPending;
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
    expeditionCooldown: Math.max(0, state.expeditionCooldown - 1),
    ...appendSectRecords(state, newLogs),
  };

  const { nextState: titledState } = reconcileSectTitles(interimState, true);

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

export function forgeArtifact(
  state: SectGameState,
  tierId: 'standard' | 'refined' | 'immortal',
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

  const discount = Math.max(0.75, 1 - (forgeLevel - 1) * 0.06);
  const stoneCost = Math.round(tier.stones * discount);
  const herbCost = Math.round(tier.herbs * discount);

  if (state.resources.spiritStones < stoneCost || state.resources.spiritHerbs < herbCost) {
    return {
      nextState: state,
      error: `材料不足，需 ${stoneCost} 灵石与 ${herbCost} 灵草。`,
    };
  }

  const forgeWorkerCount = state.disciples.filter((d) => d.assignedBuilding === 'forge').length;
  const luckBonus = (forgeLevel - 1) * 0.06 + forgeWorkerCount * 0.05;
  const roll = Math.random() + luckBonus;

  let rarity: ArtifactRarity = '玄阶';
  if (tierId === 'immortal') {
    rarity = '天阶';
  } else if (tierId === 'refined') {
    rarity = roll > 0.76 ? '天阶' : '地阶';
  } else {
    rarity = roll > 0.9 ? '地阶' : roll > 0.3 ? '玄阶' : '黄阶';
  }

  const artifact = generateArtifact(rarity, state.year, category);

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'FORGE',
    importance: rarity === '天阶' || rarity === '地阶' ? 'major' : 'minor',
    text: `百炼器阁炉火冲天！成功锻成【${artifact.rarity} · ${artifact.name}】（${ARTIFACT_CATEGORY_META[artifact.category].label}，战力 +${artifact.powerBonus}）！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - stoneCost,
      spiritHerbs: state.resources.spiritHerbs - herbCost,
      prestige:
        state.resources.prestige +
        (rarity === '天阶' ? 70 : rarity === '地阶' ? 30 : rarity === '玄阶' ? 12 : 5),
    },
    artifacts: [artifact, ...state.artifacts],
    ...appendSectRecords(state, [log]),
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

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones + art.smeltValue,
    },
    artifacts: state.artifacts.filter((a) => a.id !== artifactId),
  };
  saveSectState(nextState);
  return { nextState, message: `已熔炼「${art.name}」，回收灵石 +${art.smeltValue}。` };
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
  pillType: 'qi' | 'foundation' | 'longevity'
): { nextState: SectGameState; error?: string; message?: string } {
  const discount = Math.max(0.68, 1 - (state.buildings.alchemy.level - 1) * 0.08);
  const recipe =
    pillType === 'qi'
      ? { name: '聚气丹', stones: Math.round(30 * discount), herbs: Math.round(28 * discount) }
      : pillType === 'foundation'
        ? { name: '筑基破境丹', stones: Math.round(85 * discount), herbs: Math.round(68 * discount) }
        : { name: '延寿金丹', stones: Math.round(140 * discount), herbs: Math.round(110 * discount) };

  if (state.resources.spiritStones < recipe.stones || state.resources.spiritHerbs < recipe.herbs) {
    return {
      nextState: state,
      error: `材料不足，炼制「${recipe.name}」需 ${recipe.stones} 灵石与 ${recipe.herbs} 灵草。`,
    };
  }

  const nextResources = {
    ...state.resources,
    spiritStones: state.resources.spiritStones - recipe.stones,
    spiritHerbs: state.resources.spiritHerbs - recipe.herbs,
    qiPills: state.resources.qiPills + (pillType === 'qi' ? 1 : 0),
    foundationPills: state.resources.foundationPills + (pillType === 'foundation' ? 1 : 0),
    longevityPills: state.resources.longevityPills + (pillType === 'longevity' ? 1 : 0),
  };

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    importance: 'minor',
    text: `九转炼丹阁丹香四溢！成功开炉炼成【${recipe.name}】×1。`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: nextResources,
    ...appendSectRecords(state, [log]),
  };
  saveSectState(nextState);
  return { nextState, message: `成功炼成 ${recipe.name} ×1！` };
}

export function feedDisciplePill(
  state: SectGameState,
  discipleId: string,
  pillType: 'qi' | 'longevity'
): { nextState: SectGameState; error?: string; message?: string } {
  const disc = state.disciples.find((d) => d.id === discipleId);
  if (!disc) return { nextState: state, error: '未找到该弟子。' };

  if (pillType === 'qi') {
    if (state.resources.qiPills < 1)
      return { nextState: state, error: '库存聚气丹不足，请前往炼丹阁炼制。' };
    if (disc.realm >= 5) return { nextState: state, error: '该弟子已飞升成仙，无需聚气丹。' };
    const gain = Math.round(55 * ROOT_MULTIPLIER[disc.rootGrade]);
    let exp = disc.exp + gain;
    let stage = disc.stage;
    let stageAdvanced = false;
    if (exp >= disc.maxExp && stage < 3) {
      exp = Math.round((exp - disc.maxExp) * 0.5);
      stage += 1;
      stageAdvanced = true;
    } else if (stage === 3 && exp > disc.maxExp) {
      exp = disc.maxExp;
    }
    const patriarchFeedback = stageAdvanced ? 28 + disc.realm * 22 : 0;
    const nextPatriarch = grantPatriarchExp(state.patriarch, patriarchFeedback);
    const disciples = state.disciples.map((d) => {
      if (d.id !== discipleId) return d;
      const updated = { ...d, exp, stage, loyalty: Math.min(100, d.loyalty + 4) };
      updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
      return updated;
    });
    const rawNext: SectGameState = {
      ...state,
      patriarch: nextPatriarch,
      resources: { ...state.resources, qiPills: state.resources.qiPills - 1 },
      disciples,
    };
    const { nextState, changes } = reconcileSectTitles(rawNext, true);
    saveSectState(nextState);
    return {
      nextState,
      message: `${disc.name} 服下聚气丹，修为精进 +${gain}！${
        patriarchFeedback > 0 && !state.patriarch.ascended
          ? ` 弟子晋升反哺宗主修为 +${patriarchFeedback}！`
          : ''
      }${changes.length > 0 ? ` ${changes[0]}` : ''}`,
    };
  }

  if (state.resources.longevityPills < 1) {
    return { nextState: state, error: '库存延寿丹不足，请前往炼丹阁炼制。' };
  }
  const disciples = state.disciples.map((d) =>
    d.id === discipleId
      ? {
          ...d,
          maxAge: d.maxAge + 45,
          loyalty: Math.min(100, d.loyalty + 8),
          injuredSeasons: 0,
          lifeEvents: pushLifeEvent(
            d.lifeEvents,
            state.year,
            state.season,
            `蒙掌门厚爱获赐九转延寿金丹，寿元暴增 45 年且旧伤尽愈！`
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
    text: `掌门赐下珍贵延寿金丹，${disc.name} 寿元暴增 45 年且旧伤尽愈！`,
  };
  const rawNext: SectGameState = {
    ...state,
    resources: { ...state.resources, longevityPills: state.resources.longevityPills - 1 },
    disciples,
    ...appendSectRecords(state, [log]),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState, message: `${disc.name} 服下延寿丹，寿元 +45 年！` };
}

export function attemptBreakthrough(
  state: SectGameState,
  discipleId: string,
  usePill: boolean
): { nextState: SectGameState; success: boolean; message: string; error?: string } {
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
  if (usePill && state.resources.foundationPills < 1) {
    return { nextState: state, success: false, message: '', error: '库存筑基破境丹不足。' };
  }

  const chance = getBreakthroughChance(state, disc, usePill);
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
      foundationPills: state.resources.foundationPills - (usePill ? 1 : 0),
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
  choiceId: string
): { nextState: SectGameState; outcomeMessage: string } {
  const evt = state.activeEvent;
  if (!evt) return { nextState: state, outcomeMessage: '' };

  const resources = { ...state.resources };
  let disciples = [...state.disciples];
  let artifacts = [...state.artifacts];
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
    const ourPower = computeSectTotalPower(state);
    if (choiceId === 'fight') {
      if (ourPower >= raidPower) {
        const lootStones = Math.round(130 + raidPower * 0.25);
        resources.spiritStones += lootStones;
        resources.prestige += 70;
        category = 'EXPEDITION';
        outcomeMessage = `护山剑阵光华冲霄！我宗力压黑风教魔修，缴获灵石 +${lootStones}，威震四方（声望 +70）！`;
      } else {
        const lostStones = Math.min(resources.spiritStones, 110);
        resources.spiritStones -= lostStones;
        if (disciples.length > 0) {
          disciples[0] = { ...disciples[0], injuredSeasons: 2 };
        }
        category = 'CRISIS';
        outcomeMessage = `激战惨烈！我宗战力尚浅被迫退守大殿，损失 ${lostStones} 灵石，${disciples[0]?.name ?? '弟子'} 负伤调养。`;
      }
    } else {
      const paid = Math.min(resources.spiritStones, 140);
      resources.spiritStones -= paid;
      resources.prestige = Math.max(0, resources.prestige - 25);
      category = 'CRISIS';
      outcomeMessage = `忍辱负重交出 ${paid} 灵石送走魔修，山门得以保全，全体弟子暗立雪耻之志。`;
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

  const report: ExpeditionReport = {
    realmName: realm.name,
    victory,
    squadNames,
    narrative,
    gainedStones,
    gainedHerbs,
    gainedPills,
    gainedPrestige,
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

export function computeSectLuck(state: SectGameState): SectLuckBreakdown {
  const discipleCount = state.disciples.length;
  const sumLoyalty = state.disciples.reduce((sum, d) => sum + d.loyalty, 0);
  const avgLoyalty = discipleCount > 0 ? Math.round(sumLoyalty / discipleCount) : 0;
  const rankCoeff = SECT_RANK_LUCK_COEFF[state.rankIndex] ?? 1.0;
  // 气运公式：弟子忠诚度 × 弟子数量 × 门派等级系数（减去弟子亡故/叛逃损耗）
  const baseLuck = Math.round(avgLoyalty * discipleCount * rankCoeff);
  const penalty = state.luckPenalty ?? 0;
  const currentLuck = Math.max(0, baseLuck - penalty);
  return {
    avgLoyalty,
    discipleCount,
    rankCoeff,
    baseLuck,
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

