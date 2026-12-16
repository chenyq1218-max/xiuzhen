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
  MALE_GIVEN_NAMES,
  MAX_EQUIPMENT_SLOTS,
  REALM_DATA,
  ROOT_MULTIPLIER,
  SEASONS,
  SECRET_REALMS,
  SECT_RANKS,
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
  BuildingId,
  CandidateRecruit,
  ChronicleEntry,
  Disciple,
  DiscipleClass,
  DiscipleTier,
  DiscipleTrait,
  ExpeditionReport,
  MapYieldPopup,
  RealmIndex,
  RootGrade,
  SeasonIndex,
  SecretRealmConfig,
  SectDoctrineId,
  SectGameState,
  SectTitle,
} from './types';

const SAVE_KEY = 'cultivation_sect_scroll_save_v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getEffectiveMaxAge(d: Disciple): number {
  const equipBonus = (d.equipment ?? []).reduce((sum, a) => sum + a.lifespanBonus, 0);
  return d.maxAge + equipBonus;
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
  const injuryMult = d.injuredSeasons > 0 ? 0.65 : 1.0;

  return Math.round(
    (realmBase * stageMult * classMult * rootMult + traitFlat + equipFlat) *
      equipClassSkillMult *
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
    const updated: Disciple = { ...d, title: nextTitle };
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
    text,
  }));

  const nextState: SectGameState = {
    ...state,
    disciples: nextDisciples,
    chronicle: newLogs.length > 0 ? [...newLogs, ...state.chronicle].slice(0, 70) : state.chronicle,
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
    cultivationBonusPct = rarity === '仙品' ? 0.12 : rarity === '宝品' ? 0.06 : 0;
  } else if (category === 'armor') {
    powerBonus = Math.round(20 * mult * jitter);
    lifespanBonus = Math.round((rarity === '仙品' ? 35 : rarity === '宝品' ? 20 : rarity === '灵品' ? 10 : 5) * jitter);
    breakthroughBonusPct = rarity === '仙品' ? 0.06 : rarity === '宝品' ? 0.04 : 0;
  } else {
    powerBonus = Math.round(14 * mult * jitter);
    cultivationBonusPct = Number((0.08 * mult * jitter).toFixed(2));
    yieldBonusPct = Number((0.1 * mult * jitter).toFixed(2));
    breakthroughBonusPct = Number((0.03 * mult).toFixed(2));
  }

  // Skills attach on 灵品 (45% chance), 宝品 (100%), 仙品 (100%)
  let skill = undefined;
  if (rarity === '仙品' || rarity === '宝品' || (rarity === '灵品' && Math.random() < 0.45)) {
    skill = pick(ARTIFACT_SKILL_POOL[category]);
  }

  const smeltValue =
    rarity === '仙品' ? 220 : rarity === '宝品' ? 110 : rarity === '灵品' ? 45 : 20;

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

  const disciples: Disciple[] = (raw.disciples ?? []).map((d) => {
    const inferredTier: DiscipleTier =
      d.tier ??
      (d.realm >= 1 || d.rootGrade === '天灵根' || d.rootGrade === '单灵根'
        ? 'inner'
        : d.rootGrade === '伪灵根' || d.rootGrade === '三灵根'
          ? 'servant'
          : 'outer');
    const migrated: Disciple = {
      ...d,
      tier: inferredTier,
      title: d.title ?? null,
      equipment: Array.isArray(d.equipment) ? d.equipment : [],
    };
    migrated.power = computeDisciplePower(migrated, raw.doctrine, buildings.arena.level);
    return migrated;
  });

  const artifacts: Artifact[] = Array.isArray(raw.artifacts)
    ? raw.artifacts
    : [generateArtifact('灵品', raw.year || 1, 'weapon')];

  const migratedState: SectGameState = {
    ...raw,
    buildings,
    disciples,
    artifacts,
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

export function generateCandidates(
  gateLevel: number,
  doctrine: SectDoctrineId,
  existingNames: Set<string>,
  count = 4
): CandidateRecruit[] {
  const classes: DiscipleClass[] = ['sword', 'alchemy', 'talisman', 'guardian'];
  const elements: Array<'金' | '木' | '水' | '火' | '土'> = ['金', '木', '水', '火', '土'];
  const list: CandidateRecruit[] = [];
  const used = new Set(existingNames);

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

    const rootGrade = rollRootGrade(gateLevel);
    const t1 = pick(TRAIT_POOL);
    let t2 = pick(TRAIT_POOL);
    if (t2.name === t1.name) {
      t2 = TRAIT_POOL[(TRAIT_POOL.indexOf(t1) + 1) % TRAIT_POOL.length];
    }
    const traits = rootGrade === '天灵根' || rootGrade === '单灵根' ? [t1, t2] : [t1];
    const age = 15 + Math.floor(Math.random() * 12);
    const maxAge = 85 + traits.reduce((a, t) => a + (t.lifespanBonus ?? 0), 0);

    const baseCost =
      rootGrade === '天灵根'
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

    list.push({
      id: uid('cand'),
      name,
      gender,
      classType,
      rootGrade,
      element: pick(elements),
      age,
      maxAge,
      traits,
      recruitCost,
      intro: intros[classType],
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
    equipment: params.equipment ?? [],
    injuredSeasons: 0,
    joinedYear: 1,
    biography: params.biography,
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

  const starterSword = generateArtifact('灵品', 1, 'weapon');
  const starterTreasure = generateArtifact('灵品', 1, 'treasure');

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
        biography: '每日清晨浇灌灵草的杂役师妹，憧憬有朝一日晋升外门。',
      },
      doctrine
    ),
  ];

  const usedNames = new Set(starters.map((d) => d.name));
  const candidates = generateCandidates(1, doctrine, usedNames, 4);

  const initial: SectGameState = {
    sectName: cleanSect,
    patriarchName: cleanPatriarch,
    doctrine,
    year: 1,
    season: 0,
    rankIndex: 0,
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
    disciples: starters,
    artifacts: [starterTreasure, generateArtifact('凡品', 1, 'armor')],
    candidates,
    chronicle: [
      {
        id: uid('log'),
        year: 1,
        season: 0,
        category: 'SECT',
        text: `太初元年春，掌门「${cleanPatriarch}」开山立号「${cleanSect}」，册封沈清风为圣子、林知微为圣女，百炼器阁地火初燃！`,
      },
      {
        id: uid('log'),
        year: 1,
        season: 0,
        category: 'FORGE',
        text: '宗门库房已备好初阶法器；前往「百炼器阁」可锻造灵品至仙品法宝，在「门人名录」可批量治理杂役与外门弟子。',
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
      const equipYieldMult = 1 + (d.equipment ?? []).reduce((a, eq) => a + eq.yieldBonusPct, 0);
      const realmMult = 1 + d.realm * 0.28;
      const injMult = d.injuredSeasons > 0 ? 0.5 : 1;
      return sum + basePerWorker * matchMult * tierMult * traitMult * equipYieldMult * realmMult * injMult;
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
    (sum, d) => sum + (d.title === 'saint_son' || d.title === 'saint_daughter' ? 18 : d.title === 'elder' ? 8 : 0),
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

function maybeTriggerSectEvent(state: SectGameState): ActiveSectEvent | null {
  if (state.activeEvent) return state.activeEvent;
  if (state.year === 1 && state.season < 2) return null;
  if (Math.random() > 0.28) return null;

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
          hint: '立即获得 筑基丹 ×2 与 随机宝品法器 ×1',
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
        ? '宝品'
        : Math.random() < 0.65
          ? '灵品'
          : '凡品';
    const art = generateArtifact(autoRarity, nextYear);
    newlyAutoForged.push(art);
    popups.push({ id: uid('pop'), buildingId: 'forge', text: `成器 ${art.name}`, tone: 'gold' });
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'FORGE',
      text: `百炼器阁驻守弟子借地火余温锻成【${art.rarity} · ${art.name}】，已收入宗门宝库！`,
    });
  }

  const updatedDisciples: Disciple[] = [];
  let diedCount = 0;
  const recoveredArtifacts: Artifact[] = [];

  for (const d of state.disciples) {
    const nextAge = isNewYear ? d.age + 1 : d.age;
    const effectiveMaxAge = getEffectiveMaxAge(d);
    if (d.realm < 5 && nextAge >= effectiveMaxAge) {
      diedCount += 1;
      if (d.equipment && d.equipment.length > 0) {
        recoveredArtifacts.push(...d.equipment);
      }
      newLogs.push({
        id: uid('log'),
        year: nextYear,
        season: nextSeason,
        category: 'CRISIS',
        text: `噩耗：${d.name}（${getRealmDisplay(d.realm, d.stage)}）寿元耗尽坐化，随身法器已妥善回收至宗门库房。`,
      });
      continue;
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
              partnerMult *
              hallSpeedBonus
          );

    let exp = d.exp + expGain;
    let stage = d.stage;
    const maxExp = d.maxExp;

    if (d.realm < 5 && exp >= maxExp && stage < 3) {
      exp = Math.round((exp - maxExp) * 0.5);
      stage += 1;
      newLogs.push({
        id: uid('log'),
        year: nextYear,
        season: nextSeason,
        category: 'BREAKTHROUGH',
        text: `${d.name} 灵力充盈，晋升「${getRealmDisplay(d.realm, stage)}」！`,
      });
    } else if (stage === 3 && exp > maxExp) {
      exp = maxExp;
    }

    const nextDisc: Disciple = {
      ...d,
      age: nextAge,
      exp,
      stage,
      injuredSeasons: Math.max(0, d.injuredSeasons - 1),
    };
    nextDisc.power = computeDisciplePower(nextDisc, state.doctrine, state.buildings.arena.level);
    updatedDisciples.push(nextDisc);
  }

  if (diedCount > 0) {
    const aliveSet = new Set(updatedDisciples.map((x) => x.id));
    updatedDisciples.forEach((x) => {
      if (x.partnerId && !aliveSet.has(x.partnerId)) {
        x.partnerId = undefined;
        x.partnerName = undefined;
      }
    });
  }

  const nextResources = {
    ...state.resources,
    spiritStones: state.resources.spiritStones + rates.stonesPerSeason,
    spiritHerbs: Math.max(0, state.resources.spiritHerbs + rates.herbsPerSeason - herbsUsedByAlchemy),
    qiPills: state.resources.qiPills + bonusQiPills,
    prestige: state.resources.prestige + rates.prestigePerSeason,
  };

  let nextCandidates = state.candidates;
  if (isNewYear) {
    const usedNames = new Set(updatedDisciples.map((d) => d.name));
    nextCandidates = generateCandidates(state.buildings.gate.level, state.doctrine, usedNames, 4);
    newLogs.push({
      id: uid('log'),
      year: nextYear,
      season: nextSeason,
      category: 'SECT',
      text: `太初 ${nextYear} 年春至，接引山门大开！四位新求道散修已抵达山门候见。`,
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
      text: `普天同庆！「${state.sectName}」声名远播，正式晋升为【${SECT_RANKS[nextRankIndex].name}】！`,
    });
  }

  const interimState: SectGameState = {
    ...state,
    year: nextYear,
    season: nextSeason,
    rankIndex: nextRankIndex,
    resources: nextResources,
    disciples: updatedDisciples,
    artifacts: [...newlyAutoForged, ...recoveredArtifacts, ...state.artifacts],
    candidates: nextCandidates,
    expeditionCooldown: Math.max(0, state.expeditionCooldown - 1),
    chronicle: [...newLogs, ...state.chronicle].slice(0, 70),
  };

  const { nextState: titledState } = reconcileSectTitles(interimState, true);
  const triggeredEvent = maybeTriggerSectEvent(titledState);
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
    text: `耗费 ${cost.stones} 灵石与 ${cost.herbs} 灵草，将【${cfg.name}】修葺至 Lv.${currentLevel + 1}！`,
  };

  const rawNextState: SectGameState = {
    ...state,
    buildings: nextBuildings,
    resources: nextResources,
    disciples: updatedDisciples,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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

  let rarity: ArtifactRarity = '灵品';
  if (tierId === 'immortal') {
    rarity = '仙品';
  } else if (tierId === 'refined') {
    rarity = roll > 0.78 ? '仙品' : '宝品';
  } else {
    rarity = roll > 0.92 ? '宝品' : roll > 0.25 ? '灵品' : '凡品';
  }

  const artifact = generateArtifact(rarity, state.year, category);

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'FORGE',
    text: `百炼器阁炉火冲天！成功锻成【${artifact.rarity} · ${artifact.name}】（${ARTIFACT_CATEGORY_META[artifact.category].label}，战力 +${artifact.powerBonus}）！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - stoneCost,
      spiritHerbs: state.resources.spiritHerbs - herbCost,
      prestige: state.resources.prestige + (rarity === '仙品' ? 60 : rarity === '宝品' ? 25 : 8),
    },
    artifacts: [artifact, ...state.artifacts],
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
  const freeSlots = MAX_EQUIPMENT_SLOTS - disc.equipment.length;
  if (freeSlots <= 0) return { nextState: state, message: `${disc.name} 的 3 个法器槽位已满。` };
  if (state.artifacts.length === 0) return { nextState: state, message: '库房暂无闲置法器，请前往百炼器阁锻造。' };

  // Score artifacts by synergy with this disciple's class & raw rarity/power
  const sorted = [...state.artifacts].sort((a, b) => {
    const score = (art: Artifact) =>
      art.powerBonus +
      ARTIFACT_RARITY_META[art.rarity].multiplier * 30 +
      (art.skill?.classAffinity === disc.classType ? 80 : 0);
    return score(b) - score(a);
  });

  const picked = sorted.slice(0, freeSlots);
  const pickedIds = new Set(picked.map((a) => a.id));

  const disciples = state.disciples.map((d) => {
    if (d.id !== discipleId) return d;
    const updated: Disciple = {
      ...d,
      equipment: [...d.equipment, ...picked],
    };
    updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
    return updated;
  });

  const rawNext: SectGameState = {
    ...state,
    disciples,
    artifacts: state.artifacts.filter((a) => !pickedIds.has(a.id)),
  };
  const { nextState, changes } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return {
    nextState,
    message: `已为 ${disc.name} 一键佩戴 ${picked.map((p) => p.name).join('、')}！${changes.length > 0 ? ` ${changes[0]}` : ''}`,
  };
}

// ==========================================
// 2. RECRUITMENT & DISCIPLE TIER / BATCH OPS
// ==========================================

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
  if (state.resources.spiritStones < cand.recruitCost) {
    return { nextState: state, error: `灵石不足，拜山安家费需 ${cand.recruitCost} 灵石。` };
  }

  const tierCaps = getTierCaps(state);
  const tierCounts: Record<DiscipleTier, number> = {
    servant: state.disciples.filter((d) => d.tier === 'servant').length,
    outer: state.disciples.filter((d) => d.tier === 'outer').length,
    inner: state.disciples.filter((d) => d.tier === 'inner').length,
  };

  const preferredTier: DiscipleTier =
    initialTier ??
    (cand.rootGrade === '天灵根' || cand.rootGrade === '单灵根'
      ? 'inner'
      : cand.rootGrade === '双灵根'
        ? 'outer'
        : 'servant');

  // If preferred tier is at its 4:3:3 cap, gracefully place into an available tier
  const fallbackOrder: Record<DiscipleTier, DiscipleTier[]> = {
    inner: ['inner', 'outer', 'servant'],
    outer: ['outer', 'servant', 'inner'],
    servant: ['servant', 'outer', 'inner'],
  };
  const resolvedTier =
    fallbackOrder[preferredTier].find((t) => tierCounts[t] < tierCaps[t]) ?? preferredTier;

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
    loyalty: 78,
    power: 0,
    assignedBuilding: resolvedTier === 'servant' ? 'mine' : 'meditate',
    traits: cand.traits,
    equipment: [],
    injuredSeasons: 0,
    joinedYear: state.year,
    biography: `${state.year}年${SEASONS[state.season]}季以「${TIER_META[resolvedTier].label}」身份拜入山门，${cand.intro}`,
  };
  newDisc.power = computeDisciplePower(newDisc, state.doctrine, state.buildings.arena.level);

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    text: `接引山门喜添新徒！【${TIER_META[resolvedTier].shortLabel} · ${cand.rootGrade}】${cand.name} 正式拜入「${state.sectName}」。`,
  };

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - cand.recruitCost,
      prestige: state.resources.prestige + (cand.rootGrade === '天灵根' ? 40 : 12),
    },
    disciples: [newDisc, ...state.disciples],
    candidates: state.candidates.filter((c) => c.id !== candidateId),
    chronicle: [log, ...state.chronicle].slice(0, 70),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState };
}

export function batchRecruitAllCandidates(state: SectGameState): {
  nextState: SectGameState;
  message: string;
} {
  let curr = state;
  let hired = 0;
  for (const cand of [...state.candidates]) {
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
    message: `已一键广纳 ${hired} 位拜山散修入门（按灵根自动分编杂役/外门/内门）！`,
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
  const candidates = generateCandidates(state.buildings.gate.level, state.doctrine, usedNames, 4);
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
    moveIds.has(d.id) ? { ...d, tier: newTier } : d
  );

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    text: `掌门下达门规敕令：批量将 ${toMove.length} 名弟子编入【${TIER_META[newTier].label}】。`,
  };

  const rawNext: SectGameState = {
    ...state,
    disciples,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
    text: `宗门整肃门风：批量礼送 ${targets.length} 名杂役/外门弟子下山，随身法器悉数回收。`,
  };

  const nextState: SectGameState = {
    ...state,
    disciples: remaining,
    artifacts: [...recoveredArtifacts, ...state.artifacts],
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
    text: `宗门大典诏告四方：正式册封内门天骄 ${target.name} 为【${TITLE_META[title].label}】！`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      prestige: state.resources.prestige + 25,
    },
    disciples,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
    text: `九转炼丹阁丹香四溢！成功开炉炼成【${recipe.name}】×1。`,
  };

  const nextState: SectGameState = {
    ...state,
    resources: nextResources,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
    if (exp >= disc.maxExp && stage < 3) {
      exp = Math.round((exp - disc.maxExp) * 0.5);
      stage += 1;
    } else if (stage === 3 && exp > disc.maxExp) {
      exp = disc.maxExp;
    }
    const disciples = state.disciples.map((d) => {
      if (d.id !== discipleId) return d;
      const updated = { ...d, exp, stage, loyalty: Math.min(100, d.loyalty + 4) };
      updated.power = computeDisciplePower(updated, state.doctrine, state.buildings.arena.level);
      return updated;
    });
    const rawNext: SectGameState = {
      ...state,
      resources: { ...state.resources, qiPills: state.resources.qiPills - 1 },
      disciples,
    };
    const { nextState, changes } = reconcileSectTitles(rawNext, true);
    saveSectState(nextState);
    return {
      nextState,
      message: `${disc.name} 服下聚气丹，修为精进 +${gain}！${changes.length > 0 ? ` ${changes[0]}` : ''}`,
    };
  }

  if (state.resources.longevityPills < 1) {
    return { nextState: state, error: '库存延寿丹不足，请前往炼丹阁炼制。' };
  }
  const disciples = state.disciples.map((d) =>
    d.id === discipleId
      ? { ...d, maxAge: d.maxAge + 45, loyalty: Math.min(100, d.loyalty + 8), injuredSeasons: 0 }
      : d
  );
  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: 'SECT',
    text: `掌门赐下珍贵延寿金丹，${disc.name} 寿元暴增 45 年且旧伤尽愈！`,
  };
  const rawNext: SectGameState = {
    ...state,
    resources: { ...state.resources, longevityPills: state.resources.longevityPills - 1 },
    disciples,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
      };
      failed.power = computeDisciplePower(failed, state.doctrine, state.buildings.arena.level);
      return failed;
    }
  });

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category: success ? 'BREAKTHROUGH' : 'CRISIS',
    text: message,
  };

  const rawNext: SectGameState = {
    ...state,
    resources: {
      ...state.resources,
      spiritStones: state.resources.spiritStones - realmInfo.breakthroughStoneCost,
      foundationPills: state.resources.foundationPills - (usePill ? 1 : 0),
      prestige: state.resources.prestige + prestigeGain,
    },
    disciples,
    ascendedCount: state.ascendedCount + ascendedDelta,
    totalBreakthroughs: state.totalBreakthroughs + breakthroughDelta,
    chronicle: [log, ...state.chronicle].slice(0, 70),
  };

  const { nextState, changes } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return {
    nextState,
    success,
    message: `${message}${changes.length > 0 ? ` ${changes[0]}` : ''}`,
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
    text: `掌门收回身份玉牌，将 ${target.name} 礼送出山门${recovered.length > 0 ? `，收回 ${recovered.length} 件法器` : ''}。`,
  };

  const rawNext: SectGameState = {
    ...state,
    disciples: remaining,
    artifacts: [...recovered, ...state.artifacts],
    chronicle: [log, ...state.chronicle].slice(0, 70),
  };
  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return nextState;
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

  if (evt.kind === 'ROMANCE_PROPOSAL') {
    const [idA, idB] = evt.involvedDiscipleIds;
    const discA = disciples.find((d) => d.id === idA);
    const discB = disciples.find((d) => d.id === idB);

    if (discA && discB) {
      if (choiceId === 'bless' && resources.spiritStones >= 60) {
        resources.spiritStones -= 60;
        resources.prestige += 30;
        disciples = disciples.map((d) => {
          if (d.id === idA)
            return { ...d, partnerId: idB, partnerName: discB.name, loyalty: 100 };
          if (d.id === idB)
            return { ...d, partnerId: idA, partnerName: discA.name, loyalty: 100 };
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
            };
          }
          return d;
        });
        category = 'ROMANCE';
        outcomeMessage = `掌门铁面无私令二人分峰苦修，虽心怀幽怨，却也在孤寂中沉淀了 +45 修为。`;
      } else {
        disciples = disciples.map((d) => {
          if (d.id === idA) return { ...d, partnerId: idB, partnerName: discB.name };
          if (d.id === idB) return { ...d, partnerId: idA, partnerName: discA.name };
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
      const bonusArt = generateArtifact('宝品', state.year);
      artifacts = [bonusArt, ...artifacts];
      category = 'FORGE';
      outcomeMessage = `打开玉匣宝光四射！喜得筑基破境丹 ×2 与【宝品 · ${bonusArt.name}】（已入宝库）！`;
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
  }

  const log: ChronicleEntry = {
    id: uid('log'),
    year: state.year,
    season: state.season,
    category,
    text: outcomeMessage,
  };

  const rawNext: SectGameState = {
    ...state,
    resources,
    disciples,
    artifacts,
    activeEvent: null,
    chronicle: [log, ...state.chronicle].slice(0, 70),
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
      droppedArtifact = generateArtifact(Math.random() < 0.45 ? '仙品' : '宝品', state.year);
    } else if (realmId === 'chiyan' && Math.random() < 0.65) {
      droppedArtifact = generateArtifact('宝品', state.year);
    } else if (realmId === 'qingyun' && Math.random() < 0.45) {
      droppedArtifact = generateArtifact('灵品', state.year);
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
    const nextD = {
      ...d,
      exp: Math.min(d.maxExp, d.exp + expReward),
      injuredSeasons,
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
    chronicle: [log, ...state.chronicle].slice(0, 70),
  };

  const { nextState } = reconcileSectTitles(rawNext, true);
  saveSectState(nextState);
  return { nextState, report };
}
