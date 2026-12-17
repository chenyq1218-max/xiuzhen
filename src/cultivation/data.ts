import {
  ArtifactCategory,
  ArtifactQuality,
  ArtifactRarity,
  ArtifactSkill,
  BuildingConfig,
  BuildingId,
  DiscipleClass,
  DiscipleTier,
  DiscipleTrait,
  ForgeTierId,
  PeakConfig,
  PeakId,
  PeakRelation,
  PillType,
  RealmIndex,
  RootGrade,
  SecretRealmConfig,
  SectDoctrine,
  SectResources,
  SectTitle,
  SpecialDestinyConfig,
  SpecialDestinyId,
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
  {
    colorHex: string;
    borderHex: string;
    bgClass: string;
    multiplier: number;
    tierLabel: string;
    effectSummary: string;
  }
> = {
  黄阶: {
    colorHex: '#6E634D',
    borderHex: '#A69A82',
    bgClass: 'bg-[#EFECE4]',
    multiplier: 1.0,
    tierLabel: '黄阶初器',
    effectSummary: '基础战力与护体小幅增益，适合快速武装杂役与外门',
  },
  玄阶: {
    colorHex: '#1F6A5A',
    borderHex: '#2E8B78',
    bgClass: 'bg-[#E5F2EE]',
    multiplier: 1.55,
    tierLabel: '玄阶灵器',
    effectSummary: '战力 ×1.55 · 附带修炼/产速/寿元增益 · 45% 铭刻玄阶器技',
  },
  地阶: {
    colorHex: '#9C6B14',
    borderHex: '#C9932B',
    bgClass: 'bg-[#F8EFE0]',
    multiplier: 2.35,
    tierLabel: '地阶宝器',
    effectSummary: '战力 ×2.35 · 全面属性与破境加成 · 必带专属地阶器技',
  },
  天阶: {
    colorHex: '#B5332A',
    borderHex: '#C9443A',
    bgClass: 'bg-[#FCEBE9]',
    multiplier: 3.5,
    tierLabel: '天阶神兵',
    effectSummary: '战力 ×3.5 · 修炼/破境/寿元全面跃升 · 必带镇宗天阶法则神技',
  },
};

export const ARTIFACT_RARITY_ORDER: ArtifactRarity[] = ['黄阶', '玄阶', '地阶', '天阶'];

export const ARTIFACT_QUALITY_META: Record<
  ArtifactQuality,
  { label: string; colorHex: string; multiplier: number; essenceYieldBonus: number }
> = {
  凡品: { label: '凡品', colorHex: '#7A7163', multiplier: 1.0, essenceYieldBonus: 0 },
  良品: { label: '良品', colorHex: '#267262', multiplier: 1.15, essenceYieldBonus: 1 },
  珍品: { label: '珍品', colorHex: '#2B5B8C', multiplier: 1.32, essenceYieldBonus: 2 },
  绝品: { label: '绝品', colorHex: '#9A6B16', multiplier: 1.55, essenceYieldBonus: 4 },
  神品: { label: '神品', colorHex: '#B5332A', multiplier: 1.85, essenceYieldBonus: 7 },
};

export const MAX_ARTIFACT_REFINE_LEVEL = 9;

// 淬炼强化梯度 (+1 ~ +9)：每级在基础数值上叠增 +18% 战力与词条威能
export const ARTIFACT_TEMPER_STEPS: Array<{
  targetLevel: number;
  baseSuccess: number;
  baseStones: number;
  baseEssence: number;
  masteryExp: number;
}> = [
  { targetLevel: 1, baseSuccess: 1.0, baseStones: 45, baseEssence: 1, masteryExp: 12 },
  { targetLevel: 2, baseSuccess: 0.96, baseStones: 75, baseEssence: 2, masteryExp: 18 },
  { targetLevel: 3, baseSuccess: 0.88, baseStones: 120, baseEssence: 3, masteryExp: 25 },
  { targetLevel: 4, baseSuccess: 0.78, baseStones: 180, baseEssence: 4, masteryExp: 34 },
  { targetLevel: 5, baseSuccess: 0.66, baseStones: 260, baseEssence: 6, masteryExp: 46 },
  { targetLevel: 6, baseSuccess: 0.54, baseStones: 380, baseEssence: 9, masteryExp: 60 },
  { targetLevel: 7, baseSuccess: 0.42, baseStones: 540, baseEssence: 13, masteryExp: 78 },
  { targetLevel: 8, baseSuccess: 0.30, baseStones: 760, baseEssence: 18, masteryExp: 100 },
  { targetLevel: 9, baseSuccess: 0.20, baseStones: 1080, baseEssence: 25, masteryExp: 135 },
];

// 器道造诣等级 (0..5)
export const FORGE_MASTERY_RANKS = [
  { rank: 0, title: '一阶炼器徒', expReq: 0, qualityBonus: 0, temperBonus: 0, rarityBonus: 0 },
  { rank: 1, title: '二阶玄铁匠', expReq: 90, qualityBonus: 0.08, temperBonus: 0.04, rarityBonus: 0.04 },
  { rank: 2, title: '三阶灵器师', expReq: 240, qualityBonus: 0.16, temperBonus: 0.08, rarityBonus: 0.08 },
  { rank: 3, title: '四阶地火大师', expReq: 520, qualityBonus: 0.25, temperBonus: 0.12, rarityBonus: 0.13 },
  { rank: 4, title: '五阶天工宗师', expReq: 980, qualityBonus: 0.35, temperBonus: 0.16, rarityBonus: 0.18 },
  { rank: 5, title: '六阶仙器道祖', expReq: 1700, qualityBonus: 0.48, temperBonus: 0.22, rarityBonus: 0.25 },
] as const;

// 丹道品阶等级 (0..5)
export const ALCHEMY_MASTERY_RANKS = [
  { rank: 0, title: '一品采药童', expReq: 0, bonusYieldChance: 0.08, potencyMult: 1.0, costDiscount: 0 },
  { rank: 1, title: '二品炼丹师', expReq: 80, bonusYieldChance: 0.16, potencyMult: 1.08, costDiscount: 0.04 },
  { rank: 2, title: '三品玄丹师', expReq: 220, bonusYieldChance: 0.24, potencyMult: 1.16, costDiscount: 0.08 },
  { rank: 3, title: '四品地丹大师', expReq: 480, bonusYieldChance: 0.33, potencyMult: 1.25, costDiscount: 0.12 },
  { rank: 4, title: '五品天丹宗师', expReq: 920, bonusYieldChance: 0.42, potencyMult: 1.35, costDiscount: 0.16 },
  { rank: 5, title: '六品九转丹圣', expReq: 1600, bonusYieldChance: 0.54, potencyMult: 1.48, costDiscount: 0.20 },
] as const;

// 宗门异火品阶 (1..5) — 同时增益炼丹与炼器！
export const SPIRIT_FLAME_TIERS = [
  {
    level: 1,
    name: '赤炭凡火',
    colorHex: '#8A5B32',
    description: '寻常地脉灵炭之火，堪堪用于低阶炼丹与铸器。',
    upgradeStones: 0,
    upgradeHerbs: 0,
    upgradeEssence: 0,
    alchemyCritBonus: 0,
    forgeQualityBonus: 0,
    temperBonus: 0,
  },
  {
    level: 2,
    name: '青莲地心火',
    colorHex: '#1F6A5A',
    description: '凝自地心莲台的碧绿异火，成丹双倍 +8%、炼器成色 +10%、淬炼成功率 +4%。',
    upgradeStones: 320,
    upgradeHerbs: 180,
    upgradeEssence: 6,
    alchemyCritBonus: 0.08,
    forgeQualityBonus: 0.10,
    temperBonus: 0.04,
  },
  {
    level: 3,
    name: '三昧真火',
    colorHex: '#B58225',
    description: '精气神三花聚顶所化真火，成丹双倍 +16%、炼器成色 +20%、淬炼成功率 +8%。',
    upgradeStones: 780,
    upgradeHerbs: 420,
    upgradeEssence: 18,
    alchemyCritBonus: 0.16,
    forgeQualityBonus: 0.20,
    temperBonus: 0.08,
  },
  {
    level: 4,
    name: '陨落心炎',
    colorHex: '#9E2A5C',
    description: '可淬神魂的无形天火，成丹双倍 +25%、炼器成色 +32%、淬炼成功率 +12%。',
    upgradeStones: 1650,
    upgradeHerbs: 880,
    upgradeEssence: 40,
    alchemyCritBonus: 0.25,
    forgeQualityBonus: 0.32,
    temperBonus: 0.12,
  },
  {
    level: 5,
    name: '混沌净世炎',
    colorHex: '#B5332A',
    description: '太初开天所诞绝世帝炎，成丹双倍 +36%（含三丹奇观）、炼器成色 +48%、淬炼成功率 +18%！',
    upgradeStones: 3400,
    upgradeHerbs: 1750,
    upgradeEssence: 85,
    alchemyCritBonus: 0.36,
    forgeQualityBonus: 0.48,
    temperBonus: 0.18,
  },
] as const;

export const ROOT_UPGRADE_ORDER: RootGrade[] = ['伪灵根', '三灵根', '双灵根', '单灵根', '天灵根'];

export const ARTIFACT_NAME_PREFIXES: Record<ArtifactRarity, string[]> = {
  黄阶: ['玄铁', '青木', '精钢', '素纹', '古铜'],
  玄阶: ['青云', '寒霜', '流火', '碧玉', '紫电'],
  地阶: ['太虚', '九霄', '赤阳', '玄冥', '星辰'],
  天阶: ['鸿蒙', '太初', '诛仙', '混元', '紫薇'],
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

export const HEAVEN_SKILL_POOL: Record<ArtifactCategory, ArtifactSkill[]> = {
  weapon: [
    {
      name: '天阶 · 剑意通天',
      description: '剑修佩戴时额外获得 +30% 毁天灭地战力增幅',
      classAffinity: 'sword',
      classPowerBonusPct: 0.3,
    },
    {
      name: '天阶 · 镇狱神力',
      description: '体修佩戴时额外获得 +30% 霸体战力增幅',
      classAffinity: 'guardian',
      classPowerBonusPct: 0.3,
    },
    {
      name: '天阶 · 九霄神雷阵',
      description: '符阵修佩戴时额外获得 +30% 阵道战力增幅',
      classAffinity: 'talisman',
      classPowerBonusPct: 0.3,
    },
  ],
  armor: [
    {
      name: '天阶 · 混沌护道',
      description: '天道法则护体，秘境几乎免疫负伤并额外每季聚灵 +16 灵石',
      injuryProtect: true,
      extraStonesPerSeason: 16,
    },
  ],
  treasure: [
    {
      name: '天阶 · 天衍聚宝',
      description: '引动天地灵脉，每季额外为宗门聚拢 +36 灵石',
      extraStonesPerSeason: 36,
    },
    {
      name: '天阶 · 九转丹道图',
      description: '丹修佩戴战力 +26% 且每季额外聚拢 +22 灵石',
      classAffinity: 'alchemy',
      classPowerBonusPct: 0.26,
      extraStonesPerSeason: 22,
    },
  ],
};

export const SPECIAL_DESTINIES: Record<SpecialDestinyId, SpecialDestinyConfig> = {
  heaven_chosen: {
    id: 'heaven_chosen',
    name: '天命之子',
    colorHex: '#B58225',
    summary: '气运所钟 · 修炼 +12% · 破境 +8%',
    eventAffinityText: '升境与秘境极易触发「残戒老爷爷」「随身空间」「上古传承」',
    cultivationMult: 1.12,
    breakthroughBonus: 0.08,
  },
  underdog: {
    id: 'underdog',
    name: '废柴逆袭',
    colorHex: '#267262',
    summary: '莫欺少年穷 · 修炼 +5% · 逆转契机极高',
    eventAffinityText: '升境与历练易触发「废柴洗髓」「残戒老爷爷」「豪门退婚」',
    cultivationMult: 1.05,
  },
  broken_engagement: {
    id: 'broken_engagement',
    name: '退婚流主角',
    colorHex: '#C2410C',
    summary: '三年之约 · 战力 +12% · 破境 +6%',
    eventAffinityText: '升境与历练极易触发「豪门退婚打脸」「废柴洗髓」「残戒老爷爷」',
    powerMult: 1.12,
    breakthroughBonus: 0.06,
  },
  sign_in_blessed: {
    id: 'sign_in_blessed',
    name: '签到欧皇',
    colorHex: '#0F766E',
    summary: '禁地打卡 · 修炼 +16% · 产出 +15%',
    eventAffinityText: '升境与秘境极易触发「禁地签到赐宝」「随身灵田空间」',
    cultivationMult: 1.16,
    yieldMult: 1.15,
  },
  transmigrator: {
    id: 'transmigrator',
    name: '异界穿越者',
    colorHex: '#2563EB',
    summary: '熟知剧本 · 破境 +10% · 产出 +12%',
    eventAffinityText: '升境与历练极易截胡机缘，触发「禁地签到」「随身空间」「上古传承」',
    breakthroughBonus: 0.1,
    yieldMult: 1.12,
  },
  system_host: {
    id: 'system_host',
    name: '天道外挂体',
    colorHex: '#B45309',
    summary: '大道眷顾 · 修炼 +20% · 破境 +8%',
    eventAffinityText: '升境与秘境极易触发「禁地签到赐宝」「残戒老爷爷」「上古传承」',
    cultivationMult: 1.2,
    breakthroughBonus: 0.08,
  },
  ancient_reincarnate: {
    id: 'ancient_reincarnate',
    name: '大能转世',
    colorHex: '#3B568C',
    summary: '前世道果 · 修炼 +15% · 战力 +8%',
    eventAffinityText: '破境与探险古墟极易觉醒「上古大能传承」道统',
    powerMult: 1.08,
    cultivationMult: 1.15,
  },
  reborn_emperor: {
    id: 'reborn_emperor',
    name: '仙帝重生',
    colorHex: '#9A6B16',
    summary: '重活一世 · 战力 +18% · 修炼 +14%',
    eventAffinityText: '破境与秘境极易触发「上古传承」「豪门退婚打脸」「禁地签到」',
    powerMult: 1.18,
    cultivationMult: 1.14,
  },
  hidden_boss: {
    id: 'hidden_boss',
    name: '扫地隐世高人',
    colorHex: '#4B5563',
    summary: '扮猪吃虎 · 战力 +22% · 寿元 +25年',
    eventAffinityText: '深藏不露，易在秘境与破境触发「上古传承」「禁地签到」',
    powerMult: 1.22,
    lifespanBonus: 25,
  },
  revenge_returner: {
    id: 'revenge_returner',
    name: '重生复仇者',
    colorHex: '#991B1B',
    summary: '血海深仇 · 战力 +16% · 修炼 +12%',
    eventAffinityText: '执念极深，易触发「豪门退婚」「心魔入魔」与「上古传承」',
    powerMult: 1.16,
    cultivationMult: 1.12,
  },
  supreme_bone: {
    id: 'supreme_bone',
    name: '天生至尊骨',
    colorHex: '#B5332A',
    summary: '重瞳无敌 · 战力 +24% · 破境 +6%',
    eventAffinityText: '绝世骨相，极易引动「上古传承」「废柴洗髓」与强敌来犯',
    powerMult: 1.24,
    breakthroughBonus: 0.06,
  },
  chaos_body: {
    id: 'chaos_body',
    name: '荒古圣体',
    colorHex: '#92400E',
    summary: '肉身成圣 · 战力 +20% · 寿元 +30年',
    eventAffinityText: '打破天地枷锁，极易触发「废柴洗髓」「上古大能传承」',
    powerMult: 1.2,
    lifespanBonus: 30,
  },
  innate_sword_embryo: {
    id: 'innate_sword_embryo',
    name: '先天剑胎',
    colorHex: '#1D4ED8',
    summary: '人剑合一 · 战力 +18% · 修炼 +10%',
    eventAffinityText: '剑意通灵，破境与秘境极易触发「上古传承」「残戒老爷爷」',
    powerMult: 1.18,
    cultivationMult: 1.1,
  },
  alchemy_saint_reborn: {
    id: 'alchemy_saint_reborn',
    name: '丹尊转世',
    colorHex: '#15803D',
    summary: '药道通神 · 产出 +25% · 破境 +10%',
    eventAffinityText: '丹火共鸣，极易唤醒「残戒老爷爷」与「随身灵田空间」',
    yieldMult: 1.25,
    breakthroughBonus: 0.1,
  },
  lucky_koi: {
    id: 'lucky_koi',
    name: '锦鲤福星',
    colorHex: '#D97706',
    summary: '逢凶化吉 · 产出 +22% · 季产声望 +8',
    eventAffinityText: '福缘深厚，极易触发「随身灵田空间」「禁地签到赐宝」',
    yieldMult: 1.22,
    prestigeBonus: 8,
  },
  femme_fatale: {
    id: 'femme_fatale',
    name: '红颜祸水',
    colorHex: '#B5332A',
    summary: '倾城绝色 · 季产声望 +10 · 易惹情劫',
    eventAffinityText: '升境与历练极易触发「红颜劫起 · 强敌登门」特殊剧情',
    prestigeBonus: 10,
  },
  ice_fairy: {
    id: 'ice_fairy',
    name: '清冷仙子',
    colorHex: '#0284C7',
    summary: '冰心玉骨 · 修炼 +15% · 季产声望 +12',
    eventAffinityText: '仙姿出尘，易触发「红颜劫起」「上古传承」「随身空间」',
    cultivationMult: 1.15,
    prestigeBonus: 12,
  },
  celestial_cauldron: {
    id: 'celestial_cauldron',
    name: '绝世炉鼎体质',
    colorHex: '#BE185D',
    summary: '灵韵天成 · 修炼 +20% · 破境 +6%',
    eventAffinityText: '体质遭邪修觊觎，极易引动「红颜劫起」与「随身灵田空间」',
    cultivationMult: 1.2,
    breakthroughBonus: 0.06,
  },
  ruthless_dao: {
    id: 'ruthless_dao',
    name: '无情道尊',
    colorHex: '#334155',
    summary: '断情绝爱 · 战力 +20% · 破境 +10%',
    eventAffinityText: '斩尘断念，易在破境时触发「心魔入魔」与「上古传承」',
    powerMult: 1.2,
    breakthroughBonus: 0.1,
  },
  rebel_bone: {
    id: 'rebel_bone',
    name: '天生反骨',
    colorHex: '#9E2A22',
    summary: '桀骜不驯 · 战力 +15% · 易生心魔',
    eventAffinityText: '破境或历练受挫时极易触发「心魔入魔」「豪门退婚」抉择',
    powerMult: 1.15,
  },
  demonic_seed: {
    id: 'demonic_seed',
    name: '魔种潜伏',
    colorHex: '#6B21A8',
    summary: '魔气蛰伏 · 修炼 +18% · 战力 +10%',
    eventAffinityText: '破境与秘境厮杀时极易引动「心魔噬魂 · 堕入魔道」剧情',
    powerMult: 1.1,
    cultivationMult: 1.18,
  },
  steady_old_six: {
    id: 'steady_old_six',
    name: '苟道老六',
    colorHex: '#3F6212',
    summary: '稳健发育 · 寿元 +35年 · 破境 +12%',
    eventAffinityText: '从不浪战，极易触发「随身灵田空间」「禁地签到赐宝」',
    lifespanBonus: 35,
    breakthroughBonus: 0.12,
  },
  lone_star: {
    id: 'lone_star',
    name: '天煞孤星',
    colorHex: '#581C87',
    summary: '煞气冲霄 · 战力 +22% · 修炼 +8%',
    eventAffinityText: '命途多舛，易触发「心魔入魔」「上古传承」逆境爆发',
    powerMult: 1.22,
    cultivationMult: 1.08,
  },
  villain_heir: {
    id: 'villain_heir',
    name: '反派圣子命',
    colorHex: '#7F1D1D',
    summary: '气运掠夺 · 战力 +16% · 季产声望 +10',
    eventAffinityText: '专克气运主角，易触发「豪门退婚」「红颜劫起」「心魔入魔」',
    powerMult: 1.16,
    prestigeBonus: 10,
  },
};

export interface ForgeTierConfig {
  id: ForgeTierId;
  tierIndex: number;
  name: string;
  subtitle: string;
  stones: number;
  herbs: number;
  essence: number;
  minForgeLevel: number;
  masteryExp: number;
  description: string;
}

export const FORGE_TIERS: ForgeTierConfig[] = [
  {
    id: 'standard',
    tierIndex: 1,
    name: '一阶 · 凡火初炉',
    subtitle: '黄阶 / 玄阶为主 · 偶出地阶 · 可熔炼攒精金',
    stones: 80,
    herbs: 25,
    essence: 0,
    minForgeLevel: 1,
    masteryExp: 18,
    description: '引凡火锻造黄阶、玄阶初器，快速武装杂役与外门，多余法器熔炼可积累「器魂精金」。',
  },
  {
    id: 'spirit',
    tierIndex: 2,
    name: '二阶 · 青冥灵炉',
    subtitle: '保底玄阶 · 较高概率出地阶 · 偶现天阶',
    stones: 200,
    herbs: 70,
    essence: 1,
    minForgeLevel: 2,
    masteryExp: 34,
    description: '掺入器魂精金淬火成形，必出玄阶以上法器，成色倾向良品与珍品。',
  },
  {
    id: 'refined',
    tierIndex: 3,
    name: '三阶 · 地火精铸',
    subtitle: '保底地阶 · 25%+ 出天阶神兵',
    stones: 480,
    herbs: 150,
    essence: 3,
    minForgeLevel: 3,
    masteryExp: 58,
    description: '地脉玄火反复千锤百炼，必成附带专属器技的地阶宝器，并有可观几率直出天阶神兵！',
  },
  {
    id: 'star',
    tierIndex: 4,
    name: '四阶 · 紫微星炉',
    subtitle: '高概率天阶 · 保底珍品以上成色',
    stones: 1080,
    herbs: 340,
    essence: 8,
    minForgeLevel: 4,
    masteryExp: 95,
    description: '接引星辰灵辉入炉铭纹，过半概率直成天阶神兵，且成色必达珍品/绝品/神品！',
  },
  {
    id: 'immortal',
    tierIndex: 5,
    name: '五阶 · 鸿蒙天道炉',
    subtitle: '必出天阶 · 绝品 / 神品镇宗至宝',
    stones: 2300,
    herbs: 720,
    essence: 18,
    minForgeLevel: 5,
    masteryExp: 155,
    description: '以鸿蒙紫气与海量器魂精金铸炼，必出绝品或神品天阶神兵，自带天道法则神技！',
  },
];

export interface PillRecipeConfig {
  id: PillType;
  tierIndex: number;
  tierLabel: string;
  name: string;
  subtitle: string;
  description: string;
  stones: number;
  herbs: number;
  essence: number;
  minAlchemyLevel: number;
  masteryExp: number;
  resourceKey: keyof SectResources;
  accent: string;
  canDirectFeed: boolean;
}

export const PILL_RECIPES: PillRecipeConfig[] = [
  {
    id: 'qi',
    tierIndex: 1,
    tierLabel: '一阶灵丹',
    name: '聚气丹',
    subtitle: '炼气筑基 · 日常增修',
    description: '门人服下立得 +55×灵根倍率修为（受丹道品阶加成），忠心 +4。',
    stones: 30,
    herbs: 28,
    essence: 0,
    minAlchemyLevel: 1,
    masteryExp: 14,
    resourceKey: 'qiPills',
    accent: '#267262',
    canDirectFeed: true,
  },
  {
    id: 'foundation',
    tierIndex: 2,
    tierLabel: '二阶破境丹',
    name: '筑基破境丹',
    subtitle: '护脉稳心 · 破境 +28%',
    description: '门人突破筑基、金丹、元婴等大境时服用，破境成功率额外 +28%（随丹道品阶提高）。',
    stones: 88,
    herbs: 70,
    essence: 0,
    minAlchemyLevel: 1,
    masteryExp: 24,
    resourceKey: 'foundationPills',
    accent: '#B58225',
    canDirectFeed: false,
  },
  {
    id: 'spiritCore',
    tierIndex: 3,
    tierLabel: '三阶真元丹',
    name: '凝元金丹',
    subtitle: '金丹元婴 · 暴涨修为',
    description: '浓缩百草精元凝成金丹，服下立得 +240×灵根倍率修为与 +6 忠心，中后期冲境利器！',
    stones: 185,
    herbs: 150,
    essence: 0,
    minAlchemyLevel: 2,
    masteryExp: 38,
    resourceKey: 'spiritCorePills',
    accent: '#1F6A5A',
    canDirectFeed: true,
  },
  {
    id: 'longevity',
    tierIndex: 4,
    tierLabel: '四阶续命丹',
    name: '九转延寿丹',
    subtitle: '逆天续命 · 寿元 +45年',
    description: '为寿元告急的长老与核心弟子续命 +45 年、尽愈暗伤并 +8 忠心，稳固门派气运！',
    stones: 220,
    herbs: 175,
    essence: 0,
    minAlchemyLevel: 2,
    masteryExp: 44,
    resourceKey: 'longevityPills',
    accent: '#B5332A',
    canDirectFeed: true,
  },
  {
    id: 'marrowWash',
    tierIndex: 5,
    tierLabel: '五阶改命丹',
    name: '紫府洗髓丹',
    subtitle: '伐毛洗髓 · 永久升阶灵根',
    description: '逆天改命之宝丹！服用后永久提升弟子灵根一阶（伪→三→双→单→天灵根）；若已天灵根则永久根基战力 +55！',
    stones: 520,
    herbs: 420,
    essence: 3,
    minAlchemyLevel: 3,
    masteryExp: 72,
    resourceKey: 'marrowWashPills',
    accent: '#7A3E9D',
    canDirectFeed: true,
  },
  {
    id: 'tribulation',
    tierIndex: 6,
    tierLabel: '六阶护道仙丹',
    name: '渡劫护道仙丹',
    subtitle: '破境 +48% 或反哺宗主 +180修为',
    description: '弟子渡化神/渡劫大境时服用，成功率暴涨 +48%；亦可直接敬献宗主，令宗主修为精进 +180！',
    stones: 860,
    herbs: 680,
    essence: 6,
    minAlchemyLevel: 4,
    masteryExp: 105,
    resourceKey: 'tribulationPills',
    accent: '#9A6B16',
    canDirectFeed: true,
  },
  {
    id: 'enlightenment',
    tierIndex: 7,
    tierLabel: '七阶太初圣丹',
    name: '太初悟道圣丹',
    subtitle: '修为 +750×灵根 · 根基+80 · 反哺宗主',
    description: '蕴含太初道韵的镇派圣丹！弟子服下暴涨 +750×灵根修为、寿元 +30年、永久根基战力 +80，并反哺宗主修为 +240 与宗门声望 +40！',
    stones: 1650,
    herbs: 1300,
    essence: 12,
    minAlchemyLevel: 5,
    masteryExp: 160,
    resourceKey: 'enlightenmentPills',
    accent: '#B5332A',
    canDirectFeed: true,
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
    roleLabel: '地火炼器 · 天地玄黄四阶神兵',
    description: '倚崖而建的玄火炼器阁。可锻造黄、玄、地、天四阶法器装备门人，升级解锁地火精铸与天道炼神兵！',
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
    description: '上古散修遗留的半塌洞府，虽有零星灵兽盘踞，但遍地灵草、灵石，偶有玄阶法器残匣与机缘奇遇。',
    rewardPreview: '灵石 110~180 · 灵草 45~75 · 偶得玄阶法器/奇遇',
  },
  {
    id: 'chiyan',
    name: '赤炎妖谷',
    dangerLabel: '中危 · 建议筑基/金丹压阵',
    recommendedPower: 680,
    entryCostStones: 120,
    description: '地火翻涌的赤枫峡谷，栖息着守护赤阳芝的妖兽群，高风险伴随筑基破境丹、地阶法器与上古传承！',
    rewardPreview: '灵石 260~420 · 灵草 100~160 · 筑基丹/地阶法器',
  },
  {
    id: 'taixu',
    name: '太虚剑冢',
    dangerLabel: '高危 · 需金丹/元婴精锐齐出',
    recommendedPower: 1550,
    entryCostStones: 240,
    description: '悬浮于云海之上的上古巨剑残界，剑意凛冽。通过剑阵试炼必获地阶/天阶法宝与逆天机缘！',
    rewardPreview: '灵石 550~880 · 延寿丹 · 地/天阶神兵 · 声望 +160',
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

// 门派品阶对应的气运等级系数（0 不入流 -> 4 仙道圣地）
export const SECT_RANK_LUCK_COEFF: number[] = [1.0, 1.3, 1.7, 2.2, 3.0];

// 弟子亡故与叛逃对门派气运的损耗值
export const LUCK_PENALTY_DEATH = 120;
export const LUCK_PENALTY_BETRAYAL = 200;

// 宗主各境界破境所需反哺修为与推荐门派气运（宗主修为仅能由弟子晋升/破境反哺获取）
export const PATRIARCH_REALM_CONFIG: Record<
  RealmIndex,
  { maxExp: number; targetLuck: number; title: string; breakthroughNote: string }
> = {
  0: {
    maxExp: 180,
    targetLuck: 550,
    title: '炼气宗主',
    breakthroughNote: '引弟子晋升之灵气入体，凝气筑基。',
  },
  1: {
    maxExp: 420,
    targetLuck: 1200,
    title: '筑基宗主',
    breakthroughNote: '聚门派气运结成大道金丹。',
  },
  2: {
    maxExp: 860,
    targetLuck: 2400,
    title: '金丹宗主',
    breakthroughNote: '碎丹成婴，需门下众心归附、香火鼎盛。',
  },
  3: {
    maxExp: 1500,
    targetLuck: 4200,
    title: '元婴宗主',
    breakthroughNote: '元婴化神，以一宗气运映照天地法则。',
  },
  4: {
    maxExp: 2400,
    targetLuck: 6800,
    title: '化神宗主',
    breakthroughNote: '引动九天飞升雷劫，携全宗气运白日飞升！',
  },
  5: {
    maxExp: 0,
    targetLuck: 0,
    title: '飞升仙尊',
    breakthroughNote: '已破虚空飞升上界，名垂仙史。',
  },
};

export const PEAK_IDS: PeakId[] = ['jian', 'dan', 'qi', 'ling'];

export const PEAK_CONFIGS: Record<PeakId, PeakConfig> = {
  jian: {
    id: 'jian',
    name: '青锋剑峰',
    shortName: '剑峰',
    motto: '一剑破万法，孤锋照云海',
    preferredClass: 'sword',
    colorHex: '#B5332A',
    masterCultBonusPct: 0.38,
    masterPowerBonusPct: 0.18,
    masterBreakthroughBonus: 0.08,
    discipleCultBonusPct: 0.1,
    seasonalBonusLabel: '峰主坐镇：每季剑阵巡山灵石 +18',
    description: '立于仙山绝壁之巅，主修剑道攻伐。历代峰主皆由长老年度演武大比脱颖而出。',
  },
  dan: {
    id: 'dan',
    name: '百草丹峰',
    shortName: '丹峰',
    motto: '炉纳天地火，药济苍生劫',
    preferredClass: 'alchemy',
    colorHex: '#1F6556',
    masterCultBonusPct: 0.36,
    masterPowerBonusPct: 0.14,
    masterBreakthroughBonus: 0.1,
    discipleCultBonusPct: 0.1,
    seasonalBonusLabel: '峰主坐镇：每季灵田滋养灵草 +14',
    description: '终年云雾缭绕药香四溢，执掌宗门百草丹道与续命丹方。',
  },
  qi: {
    id: 'qi',
    name: '天工器峰',
    shortName: '器峰',
    motto: '地火淬仙骨，百炼铸神兵',
    preferredClass: 'guardian',
    colorHex: '#9A6B16',
    masterCultBonusPct: 0.35,
    masterPowerBonusPct: 0.16,
    masterBreakthroughBonus: 0.08,
    discipleCultBonusPct: 0.1,
    seasonalBonusLabel: '峰主坐镇：每季地火蕴养精金 +2',
    description: '坐落火山地脉之上，主修锻器炼体之道，为全宗铸就镇派法宝。',
  },
  ling: {
    id: 'ling',
    name: '玄冥灵峰',
    shortName: '灵峰',
    motto: '星阵演天机，灵符镇八荒',
    preferredClass: 'talisman',
    colorHex: '#4A3E82',
    masterCultBonusPct: 0.4,
    masterPowerBonusPct: 0.15,
    masterBreakthroughBonus: 0.09,
    discipleCultBonusPct: 0.1,
    seasonalBonusLabel: '峰主坐镇：每季星阵扬名声望 +15',
    description: '隐于九霄星阵之中，精研阵法符箓与天机推演，峰主修炼感悟最为迅猛。',
  },
};

export const INITIAL_PEAK_RELATIONS: PeakRelation[] = [
  {
    key: 'dan:jian',
    peakA: 'jian',
    peakB: 'dan',
    affinity: -18,
    loreTitle: '断情剑与续命丹',
    recentDrama: '昔年剑峰前辈斩情证道负了丹峰奇女，丹峰至今常扣留剑峰疗伤灵丹，两脉爱恨交织。',
  },
  {
    key: 'jian:qi',
    peakA: 'jian',
    peakB: 'qi',
    affinity: 16,
    loreTitle: '铸剑同源之契',
    recentDrama: '剑峰求绝世飞剑、器峰借剑意开锋，虽偶因灵矿分赃争吵，终究唇齿相依。',
  },
  {
    key: 'jian:ling',
    peakA: 'jian',
    peakB: 'ling',
    affinity: -28,
    loreTitle: '剑道与玄阵之争',
    recentDrama: '剑峰嗤灵峰花哨诡谲，灵峰讥剑峰有勇无谋，历届长老大比交手最是惨烈。',
  },
  {
    key: 'dan:qi',
    peakA: 'dan',
    peakB: 'qi',
    affinity: -15,
    loreTitle: '地火灵脉争夺',
    recentDrama: '丹炉与器炉共用山腹地脉真火，每逢开炉炼宝常因争抢地火起口角。',
  },
  {
    key: 'dan:ling',
    peakA: 'dan',
    peakB: 'ling',
    affinity: 26,
    loreTitle: '药香月下佳缘',
    recentDrama: '两峰素来雅致相投，常于灵泉畔共参丹阵合道，门下弟子暗生情愫者甚众。',
  },
  {
    key: 'ling:qi',
    peakA: 'qi',
    peakB: 'ling',
    affinity: -8,
    loreTitle: '器纹铭刻旧怨',
    recentDrama: '器峰嫌灵峰符纹过于繁琐拖慢工期，灵峰怨器峰不懂阵理毁了灵材。',
  },
];

