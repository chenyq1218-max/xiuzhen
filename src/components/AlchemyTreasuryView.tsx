import { useState } from 'react';
import {
  ArrowUpCircle,
  Crown,
  Flame,
  Hammer,
  RefreshCw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ALCHEMY_MASTERY_RANKS,
  ARTIFACT_CATEGORY_META,
  ARTIFACT_QUALITY_META,
  ARTIFACT_RARITY_META,
  FORGE_MASTERY_RANKS,
  FORGE_TIERS,
  MAX_ARTIFACT_REFINE_LEVEL,
  PILL_RECIPES,
  SPIRIT_FLAME_TIERS,
  TIER_META,
} from '../cultivation/data';
import {
  getAlchemyCritRates,
  getArtifactAscendPreview,
  getArtifactReforgePreview,
  getArtifactSmeltRewards,
  getArtifactTemperPreview,
  getCraftingState,
  getForgeTierCosts,
  getPillRecipeCosts,
  getSpiritFlameConfig,
} from '../cultivation/engine';
import {
  Artifact,
  ArtifactCategory,
  ForgeTierId,
  PillType,
  SectGameState,
} from '../cultivation/types';

interface AlchemyTreasuryViewProps {
  state: SectGameState;
  onBrewPill: (pillType: PillType, batchCount?: number) => void;
  onFeedPill: (discipleId: string, pillType: PillType) => void;
  onOfferPillToPatriarch: (pillType: 'tribulation' | 'enlightenment') => void;
  onForgeArtifact: (tierId: ForgeTierId, category?: ArtifactCategory) => void;
  onSmeltArtifact: (artifactId: string) => void;
  onBatchSmeltArtifacts: (maxRarity: '黄阶' | '玄阶') => void;
  onTemperArtifact: (artifactId: string, ownerDiscipleId?: string) => void;
  onAscendArtifact: (artifactId: string, ownerDiscipleId?: string) => void;
  onReforgeArtifactSkill: (artifactId: string, ownerDiscipleId?: string) => void;
  onUpgradeSpiritFlame: () => void;
  onQuickEquipArtifact: (discipleId: string, artifactId: string) => void;
}

interface ArtifactWorkshopEntry {
  art: Artifact;
  ownerDiscipleId?: string;
  ownerLabel: string;
}

export function AlchemyTreasuryView({
  state,
  onBrewPill,
  onFeedPill,
  onOfferPillToPatriarch,
  onForgeArtifact,
  onSmeltArtifact,
  onBatchSmeltArtifacts,
  onTemperArtifact,
  onAscendArtifact,
  onReforgeArtifactSkill,
  onUpgradeSpiritFlame,
  onQuickEquipArtifact,
}: AlchemyTreasuryViewProps) {
  const [subTab, setSubTab] = useState<'forge' | 'temper' | 'alchemy'>('forge');
  const [forgeCategory, setForgeCategory] = useState<ArtifactCategory | 'random'>('random');
  const [equipTargetDiscipleId, setEquipTargetDiscipleId] = useState<string>(
    () => state.disciples[0]?.id ?? ''
  );
  const [feedTargetDiscipleId, setFeedTargetDiscipleId] = useState<string>(
    () => state.disciples[0]?.id ?? ''
  );
  const [selectedTemperKey, setSelectedTemperKey] = useState<string>('');

  const alchemyLevel = state.buildings.alchemy.level;
  const forgeLevel = state.buildings.forge.level;
  const crafting = getCraftingState(state);
  const essenceStock = state.resources.artifactEssence ?? 0;

  const flameCfg = getSpiritFlameConfig(crafting.spiritFlameLevel);
  const nextFlameCfg =
    crafting.spiritFlameLevel < SPIRIT_FLAME_TIERS.length
      ? SPIRIT_FLAME_TIERS[crafting.spiritFlameLevel]
      : null;

  const canUpgradeFlame = Boolean(
    nextFlameCfg &&
      state.resources.spiritStones >= nextFlameCfg.upgradeStones &&
      state.resources.spiritHerbs >= nextFlameCfg.upgradeHerbs &&
      essenceStock >= nextFlameCfg.upgradeEssence
  );

  const forgeRankCfg =
    FORGE_MASTERY_RANKS[crafting.forgeMasteryRank] ?? FORGE_MASTERY_RANKS[0];
  const nextForgeRankCfg = FORGE_MASTERY_RANKS[crafting.forgeMasteryRank + 1] ?? null;
  const forgeExpPct = nextForgeRankCfg
    ? Math.min(
        100,
        Math.round(
          ((crafting.forgeMasteryExp - forgeRankCfg.expReq) /
            Math.max(1, nextForgeRankCfg.expReq - forgeRankCfg.expReq)) *
            100
        )
      )
    : 100;

  const alchemyRankCfg =
    ALCHEMY_MASTERY_RANKS[crafting.alchemyMasteryRank] ?? ALCHEMY_MASTERY_RANKS[0];
  const nextAlchemyRankCfg = ALCHEMY_MASTERY_RANKS[crafting.alchemyMasteryRank + 1] ?? null;
  const alchemyExpPct = nextAlchemyRankCfg
    ? Math.min(
        100,
        Math.round(
          ((crafting.alchemyMasteryExp - alchemyRankCfg.expReq) /
            Math.max(1, nextAlchemyRankCfg.expReq - alchemyRankCfg.expReq)) *
            100
        )
      )
    : 100;

  const alchemyStats = getAlchemyCritRates(state);

  const validEquipDiscipleId = state.disciples.some((d) => d.id === equipTargetDiscipleId)
    ? equipTargetDiscipleId
    : state.disciples[0]?.id ?? '';
  const validFeedDiscipleId = state.disciples.some((d) => d.id === feedTargetDiscipleId)
    ? feedTargetDiscipleId
    : state.disciples[0]?.id ?? '';

  // Collect all artifacts (equipped + vault) for the Tempering / Ascension Workshop
  const allWorkshopArtifacts: ArtifactWorkshopEntry[] = [
    ...state.disciples.flatMap((d) =>
      (d.equipment ?? []).map((art) => ({
        art,
        ownerDiscipleId: d.id,
        ownerLabel: `${d.name} 佩戴`,
      }))
    ),
    ...state.artifacts.map((art) => ({
      art,
      ownerDiscipleId: undefined,
      ownerLabel: '宗门宝库',
    })),
  ];

  const activeWorkshopEntry =
    allWorkshopArtifacts.find(
      (e) => `${e.ownerDiscipleId ?? 'vault'}:${e.art.id}` === selectedTemperKey
    ) ??
    allWorkshopArtifacts[0] ??
    null;

  const yellowIdleCount = state.artifacts.filter(
    (a) => a.rarity === '黄阶' && (a.refineLevel ?? 0) === 0
  ).length;
  const xuanOrBelowIdleCount = state.artifacts.filter(
    (a) => (a.rarity === '黄阶' || a.rarity === '玄阶') && (a.refineLevel ?? 0) === 0
  ).length;

  return (
    <div className="space-y-5">
      {/* TOP STRIP: Spirit Flame & Dual Mastery Progression */}
      <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 grid lg:grid-cols-12 gap-4 items-stretch">
        {/* Spirit Flame (5 cols) */}
        <div className="lg:col-span-5 rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#595146] flex items-center gap-1.5">
                <Flame className="w-4 h-4" style={{ color: flameCfg.colorHex }} />
                <span>宗门异火 · 第 {flameCfg.level}/5 阶</span>
              </span>
              <span
                className="font-serif text-base font-bold"
                style={{ color: flameCfg.colorHex }}
              >
                {flameCfg.name}
              </span>
            </div>
            <p className="text-xs text-[#453F36] leading-relaxed">{flameCfg.description}</p>
          </div>

          {nextFlameCfg ? (
            <div className="pt-2.5 border-t border-[#221F1A]/10 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-mono text-[#595146] tabular-nums">
                升【{nextFlameCfg.name}】：{nextFlameCfg.upgradeStones}石 ·{' '}
                {nextFlameCfg.upgradeHerbs}草 · {nextFlameCfg.upgradeEssence}精金
              </div>
              <button
                type="button"
                disabled={!canUpgradeFlame}
                onClick={onUpgradeSpiritFlame}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  canUpgradeFlame
                    ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                    : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                }`}
              >
                吞纳异火晋阶
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-[#221F1A]/10 text-xs font-medium text-[#B5332A]">
              已臻太初帝炎极境，丹器两道威能拉满
            </div>
          )}
        </div>

        {/* Forge Mastery (3.5 cols -> 4 cols) */}
        <div className="lg:col-span-4 rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 flex flex-col justify-between gap-2.5">
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#595146] flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5 text-[#9A6B16]" />
                <span>器道造诣</span>
              </span>
              <span className="font-serif text-sm font-bold text-[#9A6B16]">
                {forgeRankCfg.title}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#221F1A]/10 overflow-hidden">
              <div
                className="h-full bg-[#B58225] transition-all duration-300"
                style={{ width: `${forgeExpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[#645C50] tabular-nums">
              <span>
                经验 {crafting.forgeMasteryExp}
                {nextForgeRankCfg ? ` / ${nextForgeRankCfg.expReq}` : ' (圆满)'}
              </span>
              <span>
                极品+{Math.round(forgeRankCfg.qualityBonus * 100)}% · 淬炼+
                {Math.round(forgeRankCfg.temperBonus * 100)}%
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#221F1A]/10 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[#595146]">
              器魂精金 <strong className="text-[#9A6B16]">{essenceStock}</strong>
            </span>
            <span className="text-[#645C50]">
              累计铸器 {crafting.totalForged} · 淬炼 {crafting.totalTempered}
            </span>
          </div>
        </div>

        {/* Alchemy Mastery (3 cols) */}
        <div className="lg:col-span-3 rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 flex flex-col justify-between gap-2.5">
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#595146] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#267262]" />
                <span>丹道品阶</span>
              </span>
              <span className="font-serif text-sm font-bold text-[#267262]">
                {alchemyRankCfg.title}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#221F1A]/10 overflow-hidden">
              <div
                className="h-full bg-[#267262] transition-all duration-300"
                style={{ width: `${alchemyExpPct}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#645C50] tabular-nums">
              经验 {crafting.alchemyMasteryExp}
              {nextAlchemyRankCfg ? ` / ${nextAlchemyRankCfg.expReq}` : ' (圆满)'}
            </div>
          </div>

          <div className="pt-2 border-t border-[#221F1A]/10 text-[11px] font-mono text-[#267262] tabular-nums">
            双丹 {Math.round(alchemyStats.doubleChance * 100)}% · 药效 ×
            {alchemyStats.potencyMult.toFixed(2)} · 省材 {Math.round(alchemyStats.costDiscount * 100)}%
          </div>
        </div>
      </section>

      {/* Clean 3-Tab Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#22312D] border border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('forge')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'forge'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            百炼铸器与宝库（{state.artifacts.length}）
          </button>
          <button
            type="button"
            onClick={() => setSubTab('temper')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'temper'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            法器淬炼与升阶（{allWorkshopArtifacts.length}）
          </button>
          <button
            type="button"
            onClick={() => setSubTab('alchemy')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'alchemy'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            九转炼丹阁（7阶丹方）
          </button>
        </div>

        <div className="text-xs font-mono text-[#E3DEC9] tabular-nums">
          灵石 {state.resources.spiritStones} · 灵草 {state.resources.spiritHerbs} · 精金 {essenceStock} · 器阁 Lv.{forgeLevel} · 丹阁 Lv.{alchemyLevel}
        </div>
      </div>

      {/* SUBTAB 1: 5-TIER FORGE FURNACE & ARMORY */}
      {subTab === 'forge' && (
        <div className="space-y-5">
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#221F1A]/12 pb-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1E1B16] flex items-center gap-2">
                  <Hammer className="w-5 h-5 text-[#9A6B16]" />
                  <span>百炼器阁 · 五阶地火熔炉（Lv.{forgeLevel}）</span>
                </h2>
                <p className="text-xs text-[#645C50] mt-1">
                  随器阁升级解锁五档炉火，铸出【黄/玄/地/天】四阶与【凡/良/珍/绝/神】五档成色法宝；熔炼多余法器或探秘境可获「器魂精金」。
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-[#595146] mr-1">铸造定向：</span>
                {(['random', 'weapon', 'armor', 'treasure'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForgeCategory(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      forgeCategory === cat
                        ? 'bg-[#182320] text-[#E8CA83]'
                        : 'bg-[#EAE3D2] text-[#3B352C] hover:bg-[#DFD6C0]'
                    }`}
                  >
                    {cat === 'random' ? '随缘天成' : ARTIFACT_CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality & Rarity compact guide */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#EAE3D2]/75 border border-[#221F1A]/10 rounded-xl px-4 py-2.5 tabular-nums">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-[#1E1B16]">四阶品级：</span>
                {(['黄阶', '玄阶', '地阶', '天阶'] as const).map((r) => (
                  <span key={r} style={{ color: ARTIFACT_RARITY_META[r].colorHex }} className="font-semibold">
                    {r} ×{ARTIFACT_RARITY_META[r].multiplier}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-[#1E1B16]">五档成色：</span>
                {(['凡品', '良品', '珍品', '绝品', '神品'] as const).map((q) => (
                  <span key={q} style={{ color: ARTIFACT_QUALITY_META[q].colorHex }} className="font-medium">
                    {q} ×{ARTIFACT_QUALITY_META[q].multiplier}
                  </span>
                ))}
              </div>
            </div>

            {/* 5-Tier Furnace Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FORGE_TIERS.map((tier) => {
                const locked = forgeLevel < tier.minForgeLevel;
                const costs = getForgeTierCosts(state, tier.id);
                const canForge =
                  !locked &&
                  state.resources.spiritStones >= costs.stones &&
                  state.resources.spiritHerbs >= costs.herbs &&
                  essenceStock >= costs.essence;

                return (
                  <div
                    key={tier.id}
                    className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                      locked
                        ? 'bg-[#EAE3D2]/65 border-[#221F1A]/10 opacity-80'
                        : tier.tierIndex >= 4
                          ? 'bg-[#FFFBF2] border-[#B58225]/45'
                          : 'bg-white/85 border-[#221F1A]/14'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-[#1E1B16]">{tier.name}</h3>
                        <span className="text-xs font-mono text-[#9A6B16] shrink-0">
                          {locked ? `需器阁 Lv.${tier.minForgeLevel}` : `造诣 +${tier.masteryExp}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#267262] font-medium">{tier.subtitle}</p>
                      <p className="text-xs text-[#453F36] leading-relaxed pt-1">
                        {tier.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[#221F1A]/10">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#595146] tabular-nums">
                        <span>灵石 {costs.stones}</span>
                        <span>灵草 {costs.herbs}</span>
                        {costs.essence > 0 && (
                          <span className="text-[#9A6B16] font-semibold">
                            精金 {costs.essence}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canForge}
                        onClick={() =>
                          onForgeArtifact(
                            tier.id,
                            forgeCategory === 'random' ? undefined : forgeCategory
                          )
                        }
                        className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                          canForge
                            ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                            : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                        }`}
                      >
                        {locked ? `需百炼器阁 Lv.${tier.minForgeLevel}` : '引火开炉铸器'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Idle Artifact Vault */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#221F1A]/12 pb-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1E1B16]">
                  宗门闲置法器宝库（{state.artifacts.length} 件）
                </h2>
                <p className="text-xs text-[#645C50] mt-0.5">
                  熔炼多余法器可同时回收灵石与「器魂精金」，用于高阶铸器、法器淬炼与异火温养。
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <button
                  type="button"
                  disabled={yellowIdleCount === 0}
                  onClick={() => onBatchSmeltArtifacts('黄阶')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    yellowIdleCount > 0
                      ? 'bg-[#EAE3D2] hover:bg-[#DFD6C0] text-[#3B352C]'
                      : 'bg-[#EAE3D2]/50 text-[#9B9283] cursor-not-allowed'
                  }`}
                >
                  批量熔黄阶 ({yellowIdleCount})
                </button>
                <button
                  type="button"
                  disabled={xuanOrBelowIdleCount === 0}
                  onClick={() => onBatchSmeltArtifacts('玄阶')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    xuanOrBelowIdleCount > 0
                      ? 'bg-[#EAE3D2] hover:bg-[#DFD6C0] text-[#B5332A]'
                      : 'bg-[#EAE3D2]/50 text-[#9B9283] cursor-not-allowed'
                  }`}
                >
                  熔玄阶以下 ({xuanOrBelowIdleCount})
                </button>
                {state.disciples.length > 0 && (
                  <select
                    aria-label="快捷赐宝对象"
                    value={validEquipDiscipleId}
                    onChange={(e) => setEquipTargetDiscipleId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#221F1A]/18 text-[#1E1B16] font-medium focus:outline-none focus:border-[#B5332A]"
                  >
                    {state.disciples.map((d) => (
                      <option key={d.id} value={d.id}>
                        赐宝：{d.name}（{TIER_META[d.tier].shortLabel} · {d.equipment.length}/3）
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {state.artifacts.length === 0 ? (
              <p className="text-sm text-[#645C50] py-6 text-center">
                宝库空空如也，请于上方「百炼器阁」开炉锻造或派小队前往秘境寻宝！
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {state.artifacts.map((art) => {
                  const rMeta = ARTIFACT_RARITY_META[art.rarity];
                  const qMeta = ARTIFACT_QUALITY_META[art.quality ?? '凡品'];
                  const cMeta = ARTIFACT_CATEGORY_META[art.category];
                  const smelt = getArtifactSmeltRewards(art);
                  const refineLv = art.refineLevel ?? 0;

                  return (
                    <div
                      key={art.id}
                      className="rounded-xl bg-white/85 border p-4 flex flex-col justify-between gap-3"
                      style={{ borderColor: `${rMeta.borderHex}70` }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-serif text-base font-bold"
                            style={{ color: rMeta.colorHex }}
                          >
                            {art.name}
                            {refineLv > 0 && (
                              <span className="ml-1 font-mono text-xs text-[#B5332A]">
                                +{refineLv}
                              </span>
                            )}
                          </span>
                          <span className="text-xs font-medium text-[#595146] shrink-0">
                            {art.rarity} ·{' '}
                            <span style={{ color: qMeta.colorHex }}>{qMeta.label}</span> ·{' '}
                            {cMeta.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-[#2B261F] tabular-nums">
                          {art.powerBonus > 0 && <span>战力 +{art.powerBonus}</span>}
                          {art.cultivationBonusPct > 0 && (
                            <span className="text-[#267262]">
                              修炼 +{Math.round(art.cultivationBonusPct * 100)}%
                            </span>
                          )}
                          {art.yieldBonusPct > 0 && (
                            <span className="text-[#9A6B16]">
                              产出 +{Math.round(art.yieldBonusPct * 100)}%
                            </span>
                          )}
                          {art.breakthroughBonusPct > 0 && (
                            <span className="text-[#B5332A]">
                              破境 +{Math.round(art.breakthroughBonusPct * 100)}%
                            </span>
                          )}
                          {art.lifespanBonus > 0 && (
                            <span className="text-[#267262]">寿元 +{art.lifespanBonus}年</span>
                          )}
                        </div>

                        {art.skill && (
                          <div className="text-xs text-[#453F36] pt-1.5 border-t border-[#221F1A]/8">
                            <span className="font-semibold text-[#B5332A]">
                              【{art.skill.name}】
                            </span>
                            {art.skill.description}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#221F1A]/8">
                        <button
                          type="button"
                          onClick={() => onSmeltArtifact(art.id)}
                          className="inline-flex items-center gap-1 text-xs text-[#7A7163] hover:text-[#B5332A] transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            熔炼 (+{smelt.stones}石/{smelt.essence}精金)
                          </span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTemperKey(`vault:${art.id}`);
                              setSubTab('temper');
                            }}
                            className="px-2.5 py-1.5 rounded-md bg-[#EAE3D2] hover:bg-[#DFD6C0] text-[#1E1B16] text-xs font-medium transition-colors whitespace-nowrap"
                          >
                            淬炼
                          </button>
                          {validEquipDiscipleId && (
                            <button
                              type="button"
                              onClick={() => onQuickEquipArtifact(validEquipDiscipleId, art.id)}
                              className="px-2.5 py-1.5 rounded-md bg-[#267262] hover:bg-[#1E5C4F] text-white text-xs font-medium transition-colors whitespace-nowrap"
                            >
                              赐予
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBTAB 2: TEMPERING, ASCENSION & SKILL REFORGING WORKSHOP */}
      {subTab === 'temper' && (
        <section className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left 5 cols: All Equipped + Vault Artifacts Selector */}
          <div className="lg:col-span-5 paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#1E1B16]">
                选择待淬炼法器（{allWorkshopArtifacts.length}）
              </h2>
              <span className="text-[11px] text-[#645C50]">支持直接强化已佩戴神兵</span>
            </div>

            {allWorkshopArtifacts.length === 0 ? (
              <p className="text-sm text-[#645C50] py-8 text-center">
                宗门暂无任何法器，请先前往「百炼铸器」开炉锻造。
              </p>
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {allWorkshopArtifacts.map((entry) => {
                  const key = `${entry.ownerDiscipleId ?? 'vault'}:${entry.art.id}`;
                  const active =
                    activeWorkshopEntry &&
                    `${activeWorkshopEntry.ownerDiscipleId ?? 'vault'}:${activeWorkshopEntry.art.id}` ===
                      key;
                  const rMeta = ARTIFACT_RARITY_META[entry.art.rarity];
                  const qMeta = ARTIFACT_QUALITY_META[entry.art.quality ?? '凡品'];
                  const lv = entry.art.refineLevel ?? 0;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedTemperKey(key)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-white border-[#B5332A] shadow-sm'
                          : 'bg-white/65 border-[#221F1A]/12 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="font-serif text-sm font-bold truncate"
                          style={{ color: rMeta.colorHex }}
                        >
                          {entry.art.name}
                          {lv > 0 && <span className="ml-1 font-mono text-[#B5332A]">+{lv}</span>}
                        </span>
                        <span className="text-[11px] font-medium text-[#267262] shrink-0">
                          {entry.ownerLabel}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-[#595146] tabular-nums">
                        <span>
                          {entry.art.rarity} ·{' '}
                          <span style={{ color: qMeta.colorHex }}>{qMeta.label}</span> ·{' '}
                          {ARTIFACT_CATEGORY_META[entry.art.category].label}
                        </span>
                        <span className="font-semibold text-[#1E1B16]">
                          战力 +{entry.art.powerBonus}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 7 cols: Active Anvil Controls */}
          <div className="lg:col-span-7 paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-5">
            {!activeWorkshopEntry ? (
              <p className="text-sm text-[#645C50] py-12 text-center">
                请从左侧择一法器置于地火淬炼台。
              </p>
            ) : (
              (() => {
                const { art, ownerDiscipleId, ownerLabel } = activeWorkshopEntry;
                const rMeta = ARTIFACT_RARITY_META[art.rarity];
                const qMeta = ARTIFACT_QUALITY_META[art.quality ?? '凡品'];
                const lv = art.refineLevel ?? 0;
                const temperPrev = getArtifactTemperPreview(state, art);
                const ascendPrev = getArtifactAscendPreview(art);
                const reforgePrev = getArtifactReforgePreview(art);

                const canTemper =
                  !temperPrev.isMax &&
                  state.resources.spiritStones >= temperPrev.stoneCost &&
                  essenceStock >= temperPrev.essenceCost;

                const canAscend =
                  ascendPrev.canAscend &&
                  state.resources.spiritStones >= ascendPrev.stoneCost &&
                  essenceStock >= ascendPrev.essenceCost;

                const canReforge =
                  reforgePrev.canReforge &&
                  state.resources.spiritStones >= reforgePrev.stoneCost &&
                  essenceStock >= reforgePrev.essenceCost;

                return (
                  <>
                    {/* Artifact Showcase Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#221F1A]/12 pb-4">
                      <div className="space-y-1">
                        <div className="text-xs text-[#645C50]">
                          当前归属：<strong className="text-[#267262]">{ownerLabel}</strong> ·{' '}
                          {art.rarity} ·{' '}
                          <span style={{ color: qMeta.colorHex }} className="font-semibold">
                            {qMeta.label}
                          </span>{' '}
                          · {ARTIFACT_CATEGORY_META[art.category].label}
                        </div>
                        <h2
                          className="font-serif text-2xl font-bold"
                          style={{ color: rMeta.colorHex }}
                        >
                          {art.name}
                          <span className="ml-2 font-mono text-lg text-[#B5332A]">
                            +{lv} / +{MAX_ARTIFACT_REFINE_LEVEL}
                          </span>
                        </h2>
                      </div>
                      <div className="text-right font-mono text-xs tabular-nums space-y-0.5">
                        <div className="text-base font-bold text-[#9A6B16]">
                          战力 +{art.powerBonus}
                        </div>
                        <div className="text-[#595146]">
                          修炼+{Math.round(art.cultivationBonusPct * 100)}% · 破境+
                          {Math.round(art.breakthroughBonusPct * 100)}%
                          {art.lifespanBonus > 0 ? ` · 寿元+${art.lifespanBonus}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Action 1: Temper +0 -> +9 */}
                    <div className="rounded-xl bg-white/85 border border-[#221F1A]/12 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-[#B58225]" />
                          <span>
                            法器淬炼强化（每级基础威能 +18%，失败不碎且叠加 +10% 器灵保底）
                          </span>
                        </h3>
                        {!temperPrev.isMax && (
                          <span className="font-mono text-sm font-bold text-[#267262] tabular-nums">
                            成功率 {Math.round(temperPrev.successChance * 100)}%
                            {temperPrev.pityBonusPct > 0 && (
                              <span className="text-[#B5332A] ml-1">
                                (含保底+{temperPrev.pityBonusPct}%)
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {temperPrev.isMax ? (
                        <p className="text-xs text-[#267262] font-medium">
                          此器已淬炼至极境 +{MAX_ARTIFACT_REFINE_LEVEL}，威能已达当前品阶之巅！
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs font-mono text-[#595146] tabular-nums">
                            冲击 +{temperPrev.nextLevel} 消耗：灵石 {temperPrev.stoneCost} · 器魂精金{' '}
                            {temperPrev.essenceCost}（器道经验 +{temperPrev.masteryExp}）
                          </div>
                          <button
                            type="button"
                            disabled={!canTemper}
                            onClick={() => onTemperArtifact(art.id, ownerDiscipleId)}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                              canTemper
                                ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            引火淬炼至 +{temperPrev.nextLevel}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Action 2: Ascend Rarity 黄->玄->地->天 */}
                    <div className="rounded-xl bg-white/85 border border-[#221F1A]/12 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
                          <ArrowUpCircle className="w-4 h-4 text-[#9A6B16]" />
                          <span>逆天升阶（黄阶 → 玄阶 → 地阶 → 天阶）</span>
                        </h3>
                        {ascendPrev.nextRarity && (
                          <span
                            className="font-serif text-xs font-bold"
                            style={{ color: ARTIFACT_RARITY_META[ascendPrev.nextRarity].colorHex }}
                          >
                            目标：{ascendPrev.nextRarity}
                          </span>
                        )}
                      </div>

                      {ascendPrev.canAscend && ascendPrev.nextRarity ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-[#453F36] font-mono tabular-nums">
                            消耗 灵石 {ascendPrev.stoneCost} · 精金 {ascendPrev.essenceCost}（100% 升阶，保留 +{Math.max(0, lv - 3)} 淬炼并觉醒高阶器技）
                          </div>
                          <button
                            type="button"
                            disabled={!canAscend}
                            onClick={() => onAscendArtifact(art.id, ownerDiscipleId)}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                              canAscend
                                ? 'bg-[#9A6B16] hover:bg-[#7F5710] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            逆天升阶为{ascendPrev.nextRarity}
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#645C50]">
                          {ascendPrev.reason}
                          {ascendPrev.stoneCost > 0 &&
                            `（届时需 ${ascendPrev.stoneCost} 灵石与 ${ascendPrev.essenceCost} 精金）`}
                        </p>
                      )}
                    </div>

                    {/* Action 3: Reforge Artifact Skill */}
                    <div className="rounded-xl bg-white/85 border border-[#221F1A]/12 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
                          <RefreshCw className="w-4 h-4 text-[#267262]" />
                          <span>铭纹器技洗练</span>
                        </h3>
                        <span className="text-xs text-[#B5332A] font-semibold">
                          当前器技：{art.skill ? `【${art.skill.name}】` : '尚未铭刻'}
                        </span>
                      </div>
                      {art.skill && (
                        <p className="text-xs text-[#453F36]">{art.skill.description}</p>
                      )}
                      {reforgePrev.canReforge ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs font-mono text-[#595146] tabular-nums">
                            洗练消耗：灵石 {reforgePrev.stoneCost} · 精金 {reforgePrev.essenceCost}（可洗出契合佩戴者流派的专属神技）
                          </span>
                          <button
                            type="button"
                            disabled={!canReforge}
                            onClick={() => onReforgeArtifactSkill(art.id, ownerDiscipleId)}
                            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              canReforge
                                ? 'bg-[#267262] hover:bg-[#1E5C4F] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            重铸器技铭纹
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#645C50]">{reforgePrev.reason}</p>
                      )}
                    </div>
                  </>
                );
              })()
            )}
          </div>
        </section>
      )}

      {/* SUBTAB 3: 7-TIER ALCHEMY PAVILION */}
      {subTab === 'alchemy' && (
        <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#221F1A]/12 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1E1B16] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#B5332A]" />
                <span>九转炼丹阁 · 七阶丹方（Lv.{alchemyLevel}）</span>
              </h2>
              <p className="text-xs text-[#645C50] mt-1 tabular-nums">
                当前省材 {Math.round(alchemyStats.costDiscount * 100)}% · 一炉双丹概率{' '}
                {Math.round(alchemyStats.doubleChance * 100)}% · 三丹奇观{' '}
                {Math.round(alchemyStats.tripleChance * 100)}% · 丹药药效 ×
                {alchemyStats.potencyMult.toFixed(2)}
              </p>
            </div>

            {state.disciples.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="alchemy-feed-select" className="text-[#595146] whitespace-nowrap">
                  快捷赐丹对象：
                </label>
                <select
                  id="alchemy-feed-select"
                  value={validFeedDiscipleId}
                  onChange={(e) => setFeedTargetDiscipleId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#221F1A]/18 text-[#1E1B16] font-medium focus:outline-none focus:border-[#B5332A]"
                >
                  {state.disciples.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}（{d.rootGrade} · 忠{d.loyalty}）
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PILL_RECIPES.map((recipe) => {
              const locked = alchemyLevel < recipe.minAlchemyLevel;
              const unitCost = getPillRecipeCosts(state, recipe.id);
              const stock = (state.resources[recipe.resourceKey] as number) ?? 0;

              const canBrew1 =
                !locked &&
                state.resources.spiritStones >= unitCost.stones &&
                state.resources.spiritHerbs >= unitCost.herbs &&
                essenceStock >= unitCost.essence;

              const canBrew5 =
                !locked &&
                state.resources.spiritStones >= unitCost.stones * 5 &&
                state.resources.spiritHerbs >= unitCost.herbs * 5 &&
                essenceStock >= unitCost.essence * 5;

              const isPatriarchOfferable =
                recipe.id === 'tribulation' || recipe.id === 'enlightenment';

              return (
                <div
                  key={recipe.id}
                  className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                    locked
                      ? 'bg-[#EAE3D2]/65 border-[#221F1A]/10 opacity-80'
                      : recipe.tierIndex >= 5
                        ? 'bg-[#FFFBF2] border-[#B58225]/45'
                        : 'bg-white/85 border-[#221F1A]/12'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono text-[#7A7163] block">
                          {recipe.tierLabel} ·{' '}
                          {locked ? `需丹阁 Lv.${recipe.minAlchemyLevel}` : `丹道 +${recipe.masteryExp}`}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-[#1E1B16]">
                          {recipe.name}
                        </h3>
                      </div>
                      <span
                        className="font-mono text-xs font-bold tabular-nums shrink-0"
                        style={{ color: recipe.accent }}
                      >
                        库存 {stock} 枚
                      </span>
                    </div>
                    <p className="text-xs font-medium" style={{ color: recipe.accent }}>
                      {recipe.subtitle}
                    </p>
                    <p className="text-xs text-[#453F36] leading-relaxed">{recipe.description}</p>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-[#221F1A]/10">
                    <div className="text-xs font-mono text-[#595146] flex flex-wrap items-center justify-between gap-1 tabular-nums">
                      <span>石 {unitCost.stones}</span>
                      <span>草 {unitCost.herbs}</span>
                      {unitCost.essence > 0 && (
                        <span className="text-[#9A6B16] font-semibold">
                          精金 {unitCost.essence}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canBrew1}
                        onClick={() => onBrewPill(recipe.id, 1)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          canBrew1
                            ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                            : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                        }`}
                      >
                        {locked ? `需 Lv.${recipe.minAlchemyLevel}` : '开炉炼制 ×1'}
                      </button>
                      <button
                        type="button"
                        disabled={!canBrew5}
                        onClick={() => onBrewPill(recipe.id, 5)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          canBrew5
                            ? 'bg-[#182320] hover:bg-[#263632] text-[#E8CA83]'
                            : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                        }`}
                      >
                        批量炼制 ×5
                      </button>
                    </div>

                    {/* Quick feed or offer to Patriarch when in stock */}
                    {stock > 0 && (recipe.canDirectFeed || isPatriarchOfferable) && (
                      <div className="flex items-center gap-1.5 pt-1">
                        {recipe.canDirectFeed && validFeedDiscipleId && (
                          <button
                            type="button"
                            onClick={() => onFeedPill(validFeedDiscipleId, recipe.id)}
                            className="flex-1 py-1.5 px-2.5 rounded-md bg-[#267262]/12 hover:bg-[#267262]/20 text-[#1F5E51] text-[11px] font-semibold transition-colors whitespace-nowrap"
                          >
                            赐予选中弟子
                          </button>
                        )}
                        {isPatriarchOfferable && !state.patriarch.ascended && (
                          <button
                            type="button"
                            onClick={() =>
                              onOfferPillToPatriarch(
                                recipe.id as 'tribulation' | 'enlightenment'
                              )
                            }
                            className="flex-1 py-1.5 px-2.5 rounded-md bg-[#B58225]/15 hover:bg-[#B58225]/25 text-[#8A5D0E] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <Crown className="w-3 h-3" />
                            <span>敬献宗主</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
