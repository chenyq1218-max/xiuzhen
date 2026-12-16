import {
  ArtifactCategory,
  ArtifactRarity,
  ArtifactSkill,
  BuildingConfig,
  BuildingId,
  DiscipleClass,
  DiscipleTier,
  DiscipleTrait,
  RealmIndex,
  RootGrade,
  SecretRealmConfig,
  SectDoctrine,
  SectTitle,
} from './types';

export const SECT_ASSETS = {
  mountainMap: '/src/assets/images/sect_mountain_map_1797328912625.jpg',
  secretRealm: '/src/assets/images/realm_secret_expedition_1797328911324.jpg',
  portraits: {
    sword: '/src/assets/images/disciple_sword_male_1797328911160.jpg',
    alchemy: '/src/assets/images/disciple_alchemy_female_1797328913925.jpg',
    talisman: '/src/assets/images/disciple_talisman_female_1797328915368.jpg',
    guardian: '/src/assets/images/disciple_guardian_male_1797328915306.jpg',
  } as Record<DiscipleClass, string>,
} as const;

export const MAX_EQUIPMENT_SLOTS = 3;

export const SEASONS = ['春', '夏', '秋', '冬'] as const;

export const TIER_META: Record<
  DiscipleTier,
  { label: string; shortLabel: string; description: string; colorHex: string; cultivationMult: number; yieldMult: number }
> = {
  servant: {
    label: '杂役弟子',
    shortLabel: '杂役',
    description: '司职矿脉、灵田与炼器杂务，劳作产出 +25%，支持一键批量管理。',
    colorHex: '#6E6659',
    cultivationMult: 0.85,
    yieldMult: 1.25,
  },
  outer: {
    label: '外门弟子',
    shortLabel: '外门',
    description: '宗门中坚力量，兼顾修炼与外派历练，支持批量调配与提拔。',
    colorHex: '#267262',
    cultivationMult: 1.0,
    yieldMult: 1.05,
  },
  inner: {
    label: '内门弟子',
    shortLabel: '内门',
    description: '宗门核心真传，修炼速度 +20%，享独立培养且可册封圣子/圣女/长老。',
    colorHex: '#B58225',
    cultivationMult: 1.2,
    yieldMult: 1.0,
  },
};

export const TITLE_META: Record<
  SectTitle,
  { label: string; requirementText: string; bonusText: string; colorHex: string }
> = {
  saint_son: {
    label: '宗门圣子',
    requirementText: '限 1 位 · 内门男修战力第 1 自动继任',
    bonusText: '战力 +25% · 修炼 +35% · 破境 +10% · 季产声望 +18',
    colorHex: '#B5332A',
  },
  saint_daughter: {
    label: '宗门圣女',
    requirementText: '限 1 位 · 内门女修战力第 1 自动继任',
    bonusText: '战力 +25% · 修炼 +35% · 破境 +10% · 季产声望 +18',
    colorHex: '#9E2A5C',
  },
  elder: {
    label: '护法长老',
    requirementText: '须为内门筑基期以上 · 按战力自动替补',
    bonusText: '自身战力 +20% · 全宗修炼 +8% · 全宗破境 +5%',
    colorHex: '#9A6B16',
  },
};

export const ARTIFACT_CATEGORY_META: Record<ArtifactCategory, { label: string; focus: string }> = {
  weapon: { label: '法兵', focus: '战力与斗法技能' },
  armor: { label: '法衣', focus: '护体寿元与防伤' },
  treasure: { label: '法宝', focus: '修炼破境与产率' },
};

export const ARTIFACT_RARITY_META: Record<
  ArtifactRarity,
  { colorHex: string; borderHex: string; bgClass: string; multiplier: number }
> = {
  凡品: { colorHex: '#5E574C', borderHex: '#A69D8E', bgClass: 'bg-[#EFECE4]', multiplier: 1.0 },
  灵品: { colorHex: '#1F6A5A', borderHex: '#2E8B78', bgClass: 'bg-[#E5F2EE]', multiplier: 1.45 },
  宝品: { colorHex: '#9C6B14', borderHex: '#C9932B', bgClass: 'bg-[#F8EFE0]', multiplier: 2.15 },
  仙品: { colorHex: '#B5332A', borderHex: '#C9443A', bgClass: 'bg-[#FCEBE9]', multiplier: 3.2 },
};

export const ARTIFACT_NAME_PREFIXES: Record<ArtifactRarity, string[]> = {
  凡品: ['玄铁', '青木', '精钢', '素纹', '古铜'],
  灵品: ['青云', '寒霜', '流火', '碧玉', '紫电'],
  宝品: ['太虚', '九霄', '赤阳', '玄冥', '星辰'],
  仙品: ['鸿蒙', '太初', '诛仙', '混元', '紫薇'],
};

export const ARTIFACT_NAME_BASES: Record<ArtifactCategory, string[]> = {
  weapon: ['飞剑', '灵刃', '重锤', '拂尘', '长戟'],
  armor: ['道袍', '宝甲', '羽衣', '护心镜', '云履'],
  treasure: ['玉佩', '阵盘', '丹印', '灵葫芦', '乾坤戒'],
};

export const ARTIFACT_SKILL_POOL: Record<ArtifactCategory, ArtifactSkill[]> = {
  weapon: [
    {
      name: '剑气纵横',
      description: '剑修佩戴时额外获得 +18% 战力增幅',
      classAffinity: 'sword',
      classPowerBonusPct: 0.18,
    },
    {
      name: '裂石断岳',
      description: '体修佩戴时额外获得 +18% 战力增幅',
      classAffinity: 'guardian',
      classPowerBonusPct: 0.18,
    },
    {
      name: '雷符引煞',
      description: '符阵修佩戴时额外获得 +18% 战力增幅',
      classAffinity: 'talisman',
      classPowerBonusPct: 0.18,
    },
  ],
  armor: [
    {
      name: '金钟护体',
      description: '秘境历练大幅降低负伤风险',
      injuryProtect: true,
    },
    {
      name: '龟息养元',
      description: '护持经脉，历练不易受损且稳固道心',
      injuryProtect: true,
    },
  ],
  treasure: [
    {
      name: '点石成金',
      description: '每季额外为宗门聚拢 +18 灵石',
      extraStonesPerSeason: 18,
    },
    {
      name: '丹火灵犀',
      description: '丹修佩戴时额外提升 +15% 综合灵力战力',
      classAffinity: 'alchemy',
      classPowerBonusPct: 0.15,
    },
    {
      name: '聚灵天枢',
      description: '每季额外引聚 +14 灵石并助长灵脉',
      extraStonesPerSeason: 14,
    },
  ],
};

export const FORGE_TIERS = [
  {
    id: 'standard' as const,
    name: '百炼铸器',
    subtitle: '常规开炉 · 灵品为主 / 偶出宝品',
    stones: 90,
    herbs: 28,
    minForgeLevel: 1,
    description: '以灵石引动地火锻造常见法器，适合快速武装外门与杂役弟子。',
  },
  {
    id: 'refined' as const,
    name: '玄火精铸',
    subtitle: '保底宝品 · 高概率出仙品法器',
    stones: 220,
    herbs: 75,
    minForgeLevel: 2,
    description: '辅以百年灵草淬火铭纹，必成附带专属技能的宝品或仙品法器！',
  },
  {
    id: 'immortal' as const,
    name: '太初炼仙宝',
    subtitle: '必出仙品 · 镇派级本命神兵',
    stones: 460,
    herbs: 150,
    minForgeLevel: 3,
    description: '引九天灵脉入炉锻造仙品法器，专为圣子、圣女与镇宗长老打造。',
  },
];

export const SECT_RANKS = [
  { name: '不入流草台班子', prestigeReq: 0, hallReq: 1 },
  { name: '三流山野仙门', prestigeReq: 180, hallReq: 2 },
  { name: '二流名山道宗', prestigeReq: 520, hallReq: 3 },
  { name: '一流九州大派', prestigeReq: 1200, hallReq: 4 },
  { name: '万古仙道圣地', prestigeReq: 2400, hallReq: 5 },
] as const;

export const REALM_DATA: Record<
  RealmIndex,
  {
    name: string;
    baseMaxExp: number;
    basePower: number;
    lifespanGain: number;
    breakthroughBaseChance: number;
    breakthroughStoneCost: number;
    needsFoundationPill: boolean;
  }
> = {
  0: {
    name: '炼气期',
    baseMaxExp: 100,
    basePower: 45,
    lifespanGain: 0,
    breakthroughBaseChance: 0.65,
    breakthroughStoneCost: 80,
    needsFoundationPill: false,
  },
  1: {
    name: '筑基期',
    baseMaxExp: 220,
    basePower: 140,
    lifespanGain: 70,
    breakthroughBaseChance: 0.52,
    breakthroughStoneCost: 180,
    needsFoundationPill: true,
  },
  2: {
    name: '金丹期',
    baseMaxExp: 420,
    basePower: 360,
    lifespanGain: 150,
    breakthroughBaseChance: 0.42,
    breakthroughStoneCost: 360,
    needsFoundationPill: true,
  },
  3: {
    name: '元婴期',
    baseMaxExp: 720,
    basePower: 820,
    lifespanGain: 260,
    breakthroughBaseChance: 0.35,
    breakthroughStoneCost: 680,
    needsFoundationPill: true,
  },
  4: {
    name: '化神期',
    baseMaxExp: 1100,
    basePower: 1650,
    lifespanGain: 400,
    breakthroughBaseChance: 0.3,
    breakthroughStoneCost: 1200,
    needsFoundationPill: true,
  },
  5: {
    name: '飞升仙尊',
    baseMaxExp: 9999,
    basePower: 3200,
    lifespanGain: 999,
    breakthroughBaseChance: 1,
    breakthroughStoneCost: 0,
    needsFoundationPill: false,
  },
};

export const STAGE_LABELS = ['初期', '中期', '圆满'] as const;

export const CLASS_META: Record<
  DiscipleClass,
  { label: string; specialty: string; accent: string; fallbackBg: string }
> = {
  sword: {
    label: '剑修',
    specialty: '演武历练 · 战力卓绝',
    accent: '#267262',
    fallbackBg: 'from-teal-900 to-slate-900',
  },
  alchemy: {
    label: '丹修',
    specialty: '药园炼丹 · 济世延寿',
    accent: '#B58225',
    fallbackBg: 'from-amber-900 to-stone-900',
  },
  talisman: {
    label: '符阵修',
    specialty: '大殿山门 · 悟性极高',
    accent: '#3B568C',
    fallbackBg: 'from-indigo-900 to-slate-900',
  },
  guardian: {
    label: '体修',
    specialty: '灵矿炼器 · 坚毅耐劳',
    accent: '#9E4C2B',
    fallbackBg: 'from-orange-950 to-stone-900',
  },
};

export const ROOT_MULTIPLIER: Record<RootGrade, number> = {
  天灵根: 1.75,
  单灵根: 1.4,
  双灵根: 1.15,
  三灵根: 0.95,
  伪灵根: 0.72,
};

export const DOCTRINES: SectDoctrine[] = [
  {
    id: 'sword',
    name: '剑道争锋',
    subtitle: '以剑问天 · 战力为尊',
    description: '崇尚凌厉剑意与以战养战，在秘境探险与抵御魔道叩山时所向披靡。',
    bonusSummary: '全宗战力 +20% · 秘境战利品 +25%',
  },
  {
    id: 'alchemy',
    name: '丹道长生',
    subtitle: '炉火纯青 · 延年破境',
    description: '精研百草灵药与九转金丹，以源源不断的丹药堆砌出金丹元婴老祖。',
    bonusSummary: '药园产出 +25% · 弟子突破成功率 +12%',
  },
  {
    id: 'commerce',
    name: '聚灵商道',
    subtitle: '灵脉通财 · 广纳贤才',
    description: '善营坊市灵矿、以财聚道，初期灵石充裕，扩建山门、炼器招徒事半功倍。',
    bonusSummary: '灵脉产出 +30% · 初始额外 +260 灵石',
  },
];

export const BUILDINGS: Record<BuildingId, BuildingConfig> = {
  hall: {
    id: 'hall',
    name: '宗门大殿',
    englishMark: 'Grand Hall',
    roleLabel: '主峰议事 · 门人上限与长老席位',
    description: '一派气运所系。每升一级可大幅扩容门人名额与护法长老席位，并提升全宗声望。',
    maxLevel: 5,
    baseUpgradeStones: 220,
    baseUpgradeHerbs: 40,
    maxWorkersBase: 2,
    preferredClass: 'talisman',
    mapX: 54,
    mapY: 21,
  },
  garden: {
    id: 'garden',
    name: '聚灵药园',
    englishMark: 'Herb Terraces',
    roleLabel: '梯田种植 · 产出灵草',
    description: '依山开垦的青翠梯田，种植聚灵草与百年紫参。安排丹修或杂役照料产量倍增。',
    maxLevel: 5,
    baseUpgradeStones: 140,
    baseUpgradeHerbs: 20,
    maxWorkersBase: 3,
    preferredClass: 'alchemy',
    mapX: 35,
    mapY: 42,
  },
  mine: {
    id: 'mine',
    name: '灵脉矿洞',
    englishMark: 'Spirit Mine',
    roleLabel: '飞瀑采石 · 产出灵石',
    description: '藏于瀑布幽谷之中的灵脉，宗门运转、炼器铸宝与建筑升级皆赖于此。',
    maxLevel: 5,
    baseUpgradeStones: 150,
    baseUpgradeHerbs: 15,
    maxWorkersBase: 3,
    preferredClass: 'guardian',
    mapX: 21,
    mapY: 67,
  },
  alchemy: {
    id: 'alchemy',
    name: '九转炼丹阁',
    englishMark: 'Alchemy Pavilion',
    roleLabel: '炉火炼丹 · 破境与延寿',
    description: '云雾缭绕的青瓦丹阁。可开炉炼制聚气丹、筑基丹与延寿丹，等级越高消耗越低。',
    maxLevel: 5,
    baseUpgradeStones: 180,
    baseUpgradeHerbs: 50,
    maxWorkersBase: 2,
    preferredClass: 'alchemy',
    mapX: 83,
    mapY: 35,
  },
  forge: {
    id: 'forge',
    name: '百炼器阁',
    englishMark: 'Artifact Forge',
    roleLabel: '地火炼器 · 锻造法兵法衣法宝',
    description: '倚崖而建的玄火炼器阁。可锻造凡品至仙品法器装备给门人，升级解锁玄火精铸与仙宝炼制！',
    maxLevel: 5,
    baseUpgradeStones: 175,
    baseUpgradeHerbs: 35,
    maxWorkersBase: 2,
    preferredClass: 'guardian',
    mapX: 65,
    mapY: 45,
  },
  arena: {
    id: 'arena',
    name: '演武剑坪',
    englishMark: 'Sword Plaza',
    roleLabel: '切磋演剑 · 修为与护山战力',
    description: '古松环绕的青石演武场。驻守弟子可高速积攒修为并大幅拔高全宗护山战力。',
    maxLevel: 5,
    baseUpgradeStones: 170,
    baseUpgradeHerbs: 30,
    maxWorkersBase: 4,
    preferredClass: 'sword',
    mapX: 77,
    mapY: 67,
  },
  gate: {
    id: 'gate',
    name: '接引山门',
    englishMark: 'Mountain Gate',
    roleLabel: '开山收徒 · 招纳杂役/外门/天骄',
    description: '巍峨石阶牌坊，四方散修拜山之处。升级山门可提高招募天灵根、单灵根奇才的概率。',
    maxLevel: 5,
    baseUpgradeStones: 160,
    baseUpgradeHerbs: 25,
    maxWorkersBase: 1,
    preferredClass: 'talisman',
    mapX: 52,
    mapY: 80,
  },
};

export const BUILDING_IDS: BuildingId[] = ['hall', 'garden', 'mine', 'alchemy', 'forge', 'arena', 'gate'];

export const TRAIT_POOL: DiscipleTrait[] = [
  { name: '天生剑骨', effectText: '战力 +35 · 演武修为加速', powerBonus: 35, cultivationMult: 1.15 },
  { name: '丹心通明', effectText: '药园/炼丹产出 +30%', yieldMult: 1.3 },
  { name: '气运之子', effectText: '破境成功率 +12% · 修炼 +20%', breakthroughBonus: 0.12, cultivationMult: 1.2 },
  { name: '勤勉苦修', effectText: '每季修炼速度 +25%', cultivationMult: 1.25 },
  { name: '龟息延年', effectText: '初始寿元 +35年', lifespanBonus: 35 },
  { name: '风流倜傥', effectText: '极易与同门结缘双修', cultivationMult: 1.08 },
  { name: '体魄如山', effectText: '采矿炼器产出 +25% · 战力 +20', yieldMult: 1.25, powerBonus: 20 },
  { name: '玲珑阵心', effectText: '破境成功率 +8% · 战力 +18', breakthroughBonus: 0.08, powerBonus: 18 },
  { name: '嗜睡偷懒', effectText: '修炼稍慢 (-12%)，但心境平和', cultivationMult: 0.88, negative: true },
  { name: '贪财好宝', effectText: '采矿效率 +20% · 偶有私心', yieldMult: 1.2 },
];

export const SECRET_REALMS: SecretRealmConfig[] = [
  {
    id: 'qingyun',
    name: '青云古墟',
    dangerLabel: '低危 · 适合炼气/筑基小队',
    recommendedPower: 260,
    entryCostStones: 50,
    description: '上古散修遗留的半塌洞府，虽有零星灵兽盘踞，但遍地灵草、灵石，偶有灵品法器残匣。',
    rewardPreview: '灵石 110~180 · 灵草 45~75 · 偶得法器/聚气丹',
  },
  {
    id: 'chiyan',
    name: '赤炎妖谷',
    dangerLabel: '中危 · 建议筑基/金丹压阵',
    recommendedPower: 680,
    entryCostStones: 120,
    description: '地火翻涌的赤枫峡谷，栖息着守护赤阳芝的妖兽群，高风险伴随筑基破境丹与宝品法器！',
    rewardPreview: '灵石 260~420 · 灵草 100~160 · 筑基丹/宝品法器',
  },
  {
    id: 'taixu',
    name: '太虚剑冢',
    dangerLabel: '高危 · 需金丹/元婴精锐齐出',
    recommendedPower: 1550,
    entryCostStones: 240,
    description: '悬浮于云海之上的上古巨剑残界，剑意凛冽。通过剑阵试炼必获珍稀法宝与海量声望！',
    rewardPreview: '灵石 550~880 · 延寿丹 · 宝品/仙品法器 · 声望 +160',
  },
];

export const SECT_NAME_SUGGESTIONS = [
  '青云问道宗',
  '太虚长生观',
  '云岚剑派',
  '丹霞玄门',
  '落星书院',
  '蓬莱古宗',
];

export const SURNAMES = [
  '沈', '顾', '林', '苏', '陆', '叶', '楚', '萧', '谢', '白',
  '江', '温', '季', '燕', '程', '宋', '许', '韩', '秦', '莫',
];

export const MALE_GIVEN_NAMES = [
  '清风', '无尘', '玄机', '景行', '云舟', '寒渊', '子墨', '长卿', '扶苏', '明远',
  '凌云', '知白', '青崖', '承影', '临川',
];

export const FEMALE_GIVEN_NAMES = [
  '清婉', '若水', '云舒', '凌霜', '月华', '知微', '南星', '素心', '青黛', '映雪',
  '画扇', '灵韵', '瑶光', '疏影', '采薇',
];
