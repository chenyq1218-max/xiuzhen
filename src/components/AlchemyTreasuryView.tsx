import { useState } from 'react';
import { Flame, Hammer, Trash2 } from 'lucide-react';
import {
  ARTIFACT_CATEGORY_META,
  ARTIFACT_RARITY_META,
  FORGE_TIERS,
  TIER_META,
} from '../cultivation/data';
import { ArtifactCategory, SectGameState } from '../cultivation/types';

interface AlchemyTreasuryViewProps {
  state: SectGameState;
  onBrewPill: (pillType: 'qi' | 'foundation' | 'longevity') => void;
  onForgeArtifact: (
    tierId: 'standard' | 'refined' | 'immortal',
    category?: ArtifactCategory
  ) => void;
  onSmeltArtifact: (artifactId: string) => void;
  onQuickEquipArtifact: (discipleId: string, artifactId: string) => void;
}

export function AlchemyTreasuryView({
  state,
  onBrewPill,
  onForgeArtifact,
  onSmeltArtifact,
  onQuickEquipArtifact,
}: AlchemyTreasuryViewProps) {
  const [subTab, setSubTab] = useState<'forge' | 'alchemy'>('forge');
  const [forgeCategory, setForgeCategory] = useState<ArtifactCategory | 'random'>('random');
  const [equipTargetDiscipleId, setEquipTargetDiscipleId] = useState<string>(
    () => state.disciples[0]?.id ?? ''
  );

  const alchemyLevel = state.buildings.alchemy.level;
  const forgeLevel = state.buildings.forge.level;
  const alchemyDiscount = Math.max(0.68, 1 - (alchemyLevel - 1) * 0.08);
  const forgeDiscount = Math.max(0.75, 1 - (forgeLevel - 1) * 0.06);

  const validEquipDiscipleId = state.disciples.some((d) => d.id === equipTargetDiscipleId)
    ? equipTargetDiscipleId
    : state.disciples[0]?.id ?? '';

  const recipes = [
    {
      id: 'qi' as const,
      name: '聚气丹',
      subtitle: '日常增修 · 灵力精进',
      description: '以新鲜聚灵草文火提纯，门人服下可立即获得大量修为，大幅缩短迈向圆满的年岁。',
      stones: Math.round(30 * alchemyDiscount),
      herbs: Math.round(28 * alchemyDiscount),
      stock: state.resources.qiPills,
      accent: '#267262',
    },
    {
      id: 'foundation' as const,
      name: '筑基破境丹',
      subtitle: '渡劫破境 · 护脉稳心',
      description: '冲击筑基、金丹、元婴大境时的必备灵丹。服用后破境成功率立即大幅提升 +28%！',
      stones: Math.round(85 * alchemyDiscount),
      herbs: Math.round(68 * alchemyDiscount),
      stock: state.resources.foundationPills,
      accent: '#B58225',
    },
    {
      id: 'longevity' as const,
      name: '九转延寿金丹',
      subtitle: '逆天改命 · 续命延年',
      description: '耗费珍稀百草炼成的仙家圣药，可为大限将至的功勋长老续命 +45 年并尽愈旧伤。',
      stones: Math.round(140 * alchemyDiscount),
      herbs: Math.round(110 * alchemyDiscount),
      stock: state.resources.longevityPills,
      accent: '#B5332A',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Segmented Sub-Tab Control */}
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
            百炼器阁与法器宝库（{state.artifacts.length}）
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
            九转炼丹阁
          </button>
        </div>

        <div className="text-xs font-mono text-[#E3DEC9] tabular-nums">
          灵石 {state.resources.spiritStones} · 灵草 {state.resources.spiritHerbs} · 器阁 Lv.{forgeLevel} · 丹阁 Lv.{alchemyLevel}
        </div>
      </div>

      {/* SUBTAB 1: ARTIFACT FORGE & ARMORY */}
      {subTab === 'forge' && (
        <div className="space-y-5">
          {/* Forge Furnace Panel */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#221F1A]/12 pb-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1E1B16] flex items-center gap-2">
                  <Hammer className="w-5 h-5 text-[#9A6B16]" />
                  <span>百炼器阁（Lv.{forgeLevel}）</span>
                </h2>
                <p className="text-xs text-[#645C50] mt-1">
                  锻造法兵、法衣与法宝武装门人（每人最多佩戴 3 件）；安排弟子驻守器阁不仅提升极品率，每季还有几率自动出宝！
                </p>
              </div>

              {/* Category Focus Selector */}
              <div className="flex items-center gap-1.5">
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

            {/* Four-Tier 天地玄黄 Reference Strip */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {(['黄阶', '玄阶', '地阶', '天阶'] as const).map((tierKey) => {
                const meta = ARTIFACT_RARITY_META[tierKey];
                return (
                  <div
                    key={tierKey}
                    className="rounded-lg bg-white/70 border px-3 py-2 space-y-0.5"
                    style={{ borderColor: `${meta.borderHex}65` }}
                  >
                    <div className="font-serif font-bold flex items-center justify-between gap-2">
                      <span style={{ color: meta.colorHex }}>{meta.tierLabel}</span>
                      <span className="font-mono text-[11px] text-[#645C50] tabular-nums">
                        倍率 ×{meta.multiplier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#595146] leading-snug">{meta.effectSummary}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {FORGE_TIERS.map((tier) => {
                const locked = forgeLevel < tier.minForgeLevel;
                const stoneCost = Math.round(tier.stones * forgeDiscount);
                const herbCost = Math.round(tier.herbs * forgeDiscount);
                const canForge =
                  !locked &&
                  state.resources.spiritStones >= stoneCost &&
                  state.resources.spiritHerbs >= herbCost;

                return (
                  <div
                    key={tier.id}
                    className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                      locked
                        ? 'bg-[#EAE3D2]/65 border-[#221F1A]/10 opacity-80'
                        : 'bg-white/85 border-[#221F1A]/14'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-[#1E1B16]">{tier.name}</h3>
                        <span className="text-xs font-mono text-[#9A6B16]">
                          {locked ? `需器阁 Lv.${tier.minForgeLevel}` : '已解锁'}
                        </span>
                      </div>
                      <p className="text-xs text-[#267262] font-medium">{tier.subtitle}</p>
                      <p className="text-xs sm:text-sm text-[#453F36] leading-relaxed pt-1">
                        {tier.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[#221F1A]/10">
                      <div className="flex items-center justify-between text-xs font-mono text-[#595146] tabular-nums">
                        <span>灵石 {stoneCost}</span>
                        <span>灵草 {herbCost}</span>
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
                        {locked ? `需百炼器阁 Lv.${tier.minForgeLevel}` : '引地火开炉铸器'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Sect Artifact Armory */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#221F1A]/12 pb-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1E1B16]">
                  宗门闲置法器宝库（{state.artifacts.length} 件）
                </h2>
                <p className="text-xs text-[#645C50] mt-0.5">
                  可直接赐予指定弟子佩戴，或熔炼多余低阶法器回收灵石。
                </p>
              </div>
              {state.disciples.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="quick-equip-select" className="text-[#595146] whitespace-nowrap">
                    快捷赐宝对象：
                  </label>
                  <select
                    id="quick-equip-select"
                    value={validEquipDiscipleId}
                    onChange={(e) => setEquipTargetDiscipleId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#221F1A]/18 text-[#1E1B16] font-medium focus:outline-none focus:border-[#B5332A]"
                  >
                    {state.disciples.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}（{TIER_META[d.tier].shortLabel} · 装备 {d.equipment.length}/3）
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {state.artifacts.length === 0 ? (
              <p className="text-sm text-[#645C50] py-6 text-center">
                宝库空空如也，请于上方「百炼器阁」开炉锻造或派小队前往秘境寻宝！
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {state.artifacts.map((art) => {
                  const rMeta = ARTIFACT_RARITY_META[art.rarity];
                  const cMeta = ARTIFACT_CATEGORY_META[art.category];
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
                          </span>
                          <span className="text-xs font-medium text-[#595146] shrink-0">
                            {art.rarity} · {cMeta.label}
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
                          <span>熔炼 (+{art.smeltValue}石)</span>
                        </button>
                        {validEquipDiscipleId && (
                          <button
                            type="button"
                            onClick={() => onQuickEquipArtifact(validEquipDiscipleId, art.id)}
                            className="px-3 py-1.5 rounded-md bg-[#267262] hover:bg-[#1E5C4F] text-white text-xs font-medium transition-colors whitespace-nowrap"
                          >
                            赐予佩戴
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBTAB 2: ALCHEMY PAVILION */}
      {subTab === 'alchemy' && (
        <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#221F1A]/12 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1E1B16] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#B5332A]" />
                <span>九转炼丹阁（Lv.{alchemyLevel}）</span>
              </h2>
              <p className="text-xs text-[#645C50] mt-1">
                当前丹炉品阶可节省 {Math.round((1 - alchemyDiscount) * 100)}% 灵石与灵草损耗；安排丹修驻守每季还有几率自动成丹。
              </p>
            </div>
            <div className="text-xs font-mono text-[#453F36] tabular-nums">
              库存：灵石 {state.resources.spiritStones} · 灵草 {state.resources.spiritHerbs}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {recipes.map((r) => {
              const canBrew =
                state.resources.spiritStones >= r.stones && state.resources.spiritHerbs >= r.herbs;
              return (
                <div
                  key={r.id}
                  className="bg-white/80 rounded-xl border border-[#221F1A]/12 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-lg font-bold text-[#1E1B16]">{r.name}</h3>
                      <span
                        className="font-mono text-xs font-semibold tabular-nums"
                        style={{ color: r.accent }}
                      >
                        库存 {r.stock} 枚
                      </span>
                    </div>
                    <p className="text-xs text-[#645C50]">{r.subtitle}</p>
                    <p className="text-sm text-[#453F36] leading-relaxed">{r.description}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#221F1A]/10">
                    <div className="text-xs font-mono text-[#595146] flex items-center justify-between tabular-nums">
                      <span>消耗灵石 {r.stones}</span>
                      <span>消耗灵草 {r.herbs}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!canBrew}
                      onClick={() => onBrewPill(r.id)}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                        canBrew
                          ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                    >
                      开炉炼制 ×1
                    </button>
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
