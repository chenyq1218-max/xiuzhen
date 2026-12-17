import { useState } from 'react';
import {
  Sparkles,
  Heart,
  Shield,
  Flame,
  UserX,
  Crown,
  Swords,
  CheckSquare,
  Square,
  Plus,
  X,
  Wand2,
  ScrollText,
  Mountain,
} from 'lucide-react';
import {
  ARTIFACT_CATEGORY_META,
  ARTIFACT_QUALITY_META,
  ARTIFACT_RARITY_META,
  BUILDINGS,
  BUILDING_IDS,
  CLASS_META,
  MAX_EQUIPMENT_SLOTS,
  PEAK_CONFIGS,
  PEAK_IDS,
  REALM_DATA,
  SEASONS,
  SPECIAL_DESTINIES,
  TIER_META,
  TITLE_META,
} from '../cultivation/data';
import {
  computeDiscipleBasePower,
  getBreakthroughChance,
  getDefaultPeakForClass,
  getDiscipleCap,
  getDisciplePeakMasterOf,
  getEffectiveMaxAge,
  getElderCap,
  getPeakCultivationBonusForDisciple,
  getPeaksState,
  getRealmDisplay,
  getTierCaps,
  getTopTenDisciples,
  getTopTenRankOf,
  previewDiscipleAssignment,
} from '../cultivation/engine';
import {
  BuildingId,
  DiscipleTier,
  PeakId,
  PillType,
  SectGameState,
} from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface DiscipleRosterViewProps {
  state: SectGameState;
  selectedDiscipleId: string | null;
  onSelectDisciple: (id: string) => void;
  onAssignRole: (discipleId: string, target: BuildingId | 'meditate') => void;
  onAssignPeak: (discipleId: string, peakId: PeakId) => void;
  onFeedPill: (discipleId: string, pillType: PillType) => void;
  onBreakthrough: (
    discipleId: string,
    pillMode: 'none' | 'foundation' | 'tribulation'
  ) => void;
  onExpel: (discipleId: string) => void;
  onEquipArtifact: (discipleId: string, artifactId: string) => void;
  onUnequipArtifact: (discipleId: string, artifactId: string) => void;
  onAutoEquipBest: (discipleId: string) => void;
  onBatchAutoAssign: (ids?: string[]) => void;
  onBatchSetTier: (ids: string[], tier: DiscipleTier) => void;
  onBatchFeedQiPills: (ids?: string[]) => void;
  onBatchBreakthrough: (ids?: string[]) => void;
  onBatchExpel: (ids: string[]) => void;
  onArrangeMarriage: (discAId: string, discBId: string) => void;
  onPrayForChild: (discipleId: string) => void;
  onInviteMortalMirror: (discipleId: string) => void;
}

export function DiscipleRosterView({
  state,
  selectedDiscipleId,
  onSelectDisciple,
  onAssignRole,
  onAssignPeak,
  onFeedPill,
  onBreakthrough,
  onExpel,
  onEquipArtifact,
  onUnequipArtifact,
  onAutoEquipBest,
  onBatchAutoAssign,
  onBatchSetTier,
  onBatchFeedQiPills,
  onBatchBreakthrough,
  onBatchExpel,
  onArrangeMarriage,
  onPrayForChild,
  onInviteMortalMirror,
}: DiscipleRosterViewProps) {
  const [viewMode, setViewMode] = useState<'roster' | 'honors'>('roster');
  const [tierFilter, setTierFilter] = useState<'all' | DiscipleTier>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [equipPickerOpen, setEquipPickerOpen] = useState<boolean>(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [hoveredAssignTarget, setHoveredAssignTarget] = useState<BuildingId | 'meditate' | null>(
    null
  );
  const [hoveredPeakId, setHoveredPeakId] = useState<PeakId | null>(null);

  const validCheckedIds = checkedIds.filter((id) =>
    state.disciples.some((d) => d.id === id && d.tier !== 'inner')
  );

  const filteredDisciples = state.disciples.filter((d) =>
    tierFilter === 'all' ? true : d.tier === tierFilter
  );

  const visibleNonInnerIds = filteredDisciples
    .filter((d) => d.tier !== 'inner')
    .map((d) => d.id);

  const activeScopeIds = validCheckedIds.length > 0 ? validCheckedIds : visibleNonInnerIds;

  const activeDisciple =
    state.disciples.find((d) => d.id === selectedDiscipleId) ??
    filteredDisciples[0] ??
    state.disciples[0] ??
    null;

  const toggleCheck = (id: string) => {
    if (validCheckedIds.includes(id)) {
      setCheckedIds(validCheckedIds.filter((x) => x !== id));
    } else {
      setCheckedIds([...validCheckedIds, id]);
    }
  };

  const toggleSelectAllVisibleNonInner = () => {
    if (visibleNonInnerIds.length === 0) return;
    const allSelected = visibleNonInnerIds.every((id) => validCheckedIds.includes(id));
    if (allSelected) {
      setCheckedIds([]);
    } else {
      setCheckedIds(visibleNonInnerIds);
    }
  };

  const cap = getDiscipleCap(state);
  const tierCaps = getTierCaps(state);
  const innerCount = state.disciples.filter((d) => d.tier === 'inner').length;
  const outerCount = state.disciples.filter((d) => d.tier === 'outer').length;
  const servantCount = state.disciples.filter((d) => d.tier === 'servant').length;

  const arenaLv = state.buildings.arena.level;
  const getBasePower = (d: (typeof state.disciples)[number]) =>
    computeDiscipleBasePower(d, state.doctrine, arenaLv);

  const topTen = getTopTenDisciples(state);
  const saintSon = state.disciples.find((d) => d.title === 'saint_son') ?? null;
  const saintDaughter = state.disciples.find((d) => d.title === 'saint_daughter') ?? null;
  const elders = state.disciples
    .filter((d) => d.title === 'elder')
    .sort((a, b) => getBasePower(b) - getBasePower(a));
  const elderCap = getElderCap(state);

  const saintSonChallengers = state.disciples
    .filter((d) => d.tier === 'inner' && d.gender === '男' && d.title !== 'saint_son')
    .sort((a, b) => getBasePower(b) - getBasePower(a))
    .slice(0, 3);
  const saintDaughterChallengers = state.disciples
    .filter((d) => d.tier === 'inner' && d.gender === '女' && d.title !== 'saint_daughter')
    .sort((a, b) => getBasePower(b) - getBasePower(a))
    .slice(0, 3);
  const elderChallengers = state.disciples
    .filter(
      (d) =>
        d.tier === 'inner' &&
        d.realm >= 1 &&
        d.title !== 'elder' &&
        d.title !== 'saint_son' &&
        d.title !== 'saint_daughter'
    )
    .sort((a, b) => getBasePower(b) - getBasePower(a))
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Sub-navigation: Roster & Batch Ops vs Sect Honors & Top 10 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#22312D] border border-white/10">
          <button
            type="button"
            onClick={() => setViewMode('roster')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              viewMode === 'roster'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            门人总览与批量治理（{state.disciples.length}/{cap}）
          </button>
          <button
            type="button"
            onClick={() => setViewMode('honors')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              viewMode === 'honors'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            圣子圣女 · 长老与十大弟子榜
          </button>
        </div>

        <div className="text-xs font-mono text-[#E3DEC9] tabular-nums">
          内门 {innerCount}/{tierCaps.inner} · 外门 {outerCount}/{tierCaps.outer} · 杂役 {servantCount}/{tierCaps.servant} · 长老 {elders.length}/{elderCap}
        </div>
      </div>

      {/* VIEW 1: ROSTER + BATCH CONTROLS + 3-SLOT EQUIPMENT */}
      {viewMode === 'roster' ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* LEFT 7 COLS: Tier Filters, Batch Bar & Disciple List */}
          <section className="lg:col-span-7 paper-surface rounded-2xl border border-[#221F1A]/15 p-5 sm:p-6 space-y-4">
            {/* Tier Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#221F1A]/12 pb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'all', label: `全部 (${state.disciples.length}/${cap})` },
                    { id: 'inner', label: `内门 (${innerCount}/${tierCaps.inner})` },
                    { id: 'outer', label: `外门 (${outerCount}/${tierCaps.outer})` },
                    { id: 'servant', label: `杂役 (${servantCount}/${tierCaps.servant})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setTierFilter(tab.id);
                      setCheckedIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                      tierFilter === tab.id
                        ? 'bg-[#182320] text-[#E8CA83]'
                        : 'bg-[#EAE3D2] text-[#3B352C] hover:bg-[#DFD6C0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#645C50]">
                编制比例 4:3:3 · 杂役与外门可批量调度
              </span>
            </div>

            {/* Batch Management Toolbar (for 杂役 & 外门) */}
            {tierFilter !== 'inner' && visibleNonInnerIds.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#EAE3D2]/85 border border-[#221F1A]/12 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={toggleSelectAllVisibleNonInner}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#1E1B16] hover:text-[#B5332A]"
                  >
                    {visibleNonInnerIds.every((id) => validCheckedIds.includes(id)) ? (
                      <CheckSquare className="w-4 h-4 text-[#B5332A]" />
                    ) : (
                      <Square className="w-4 h-4 text-[#645C50]" />
                    )}
                    <span>
                      {validCheckedIds.length > 0
                        ? `已勾选 ${validCheckedIds.length} 名杂役/外门`
                        : `批量治理（默认作用于当前 ${visibleNonInnerIds.length} 名杂役/外门）`}
                    </span>
                  </button>
                  <span className="text-[11px] text-[#645C50]">内门弟子自动豁免防误操作</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onBatchAutoAssign(activeScopeIds)}
                    className="px-2.5 py-1.5 rounded-md bg-[#267262] hover:bg-[#1E5C4F] text-white text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    一键智能派工
                  </button>
                  <button
                    type="button"
                    onClick={() => onBatchFeedQiPills(activeScopeIds)}
                    className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#FAF7F0] border border-[#221F1A]/15 text-[#1E1B16] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    批量赐聚气丹
                  </button>
                  <button
                    type="button"
                    onClick={() => onBatchBreakthrough(activeScopeIds)}
                    className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#FAF7F0] border border-[#221F1A]/15 text-[#9A6B16] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    批量圆满破境
                  </button>
                  <button
                    type="button"
                    onClick={() => onBatchSetTier(activeScopeIds, 'inner')}
                    className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#FAF7F0] border border-[#221F1A]/15 text-[#B58225] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    批量升入内门
                  </button>
                  <button
                    type="button"
                    onClick={() => onBatchSetTier(activeScopeIds, 'servant')}
                    className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#FAF7F0] border border-[#221F1A]/15 text-[#595146] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    批量编为杂役
                  </button>
                  <button
                    type="button"
                    disabled={validCheckedIds.length === 0}
                    onClick={() => {
                      onBatchExpel(validCheckedIds);
                      setCheckedIds([]);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      validCheckedIds.length > 0
                        ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                        : 'bg-[#DDD5C3] text-[#8B8273] cursor-not-allowed'
                    }`}
                  >
                    批量遣散勾选 ({validCheckedIds.length})
                  </button>
                </div>
              </div>
            )}

            {/* Disciple Cards */}
            <div className="grid sm:grid-cols-2 gap-3 max-h-[640px] overflow-y-auto pr-1">
              {filteredDisciples.map((d) => {
                const selected = activeDisciple?.id === d.id;
                const isChecked = validCheckedIds.includes(d.id);
                const readyBreakthrough = d.realm < 5 && d.stage === 3 && d.exp >= d.maxExp;
                const expPct =
                  d.realm >= 5 ? 100 : Math.min(100, Math.round((d.exp / d.maxExp) * 100));
                const effMaxAge = getEffectiveMaxAge(d);
                const lowLifespan = d.realm < 5 && effMaxAge - d.age <= 12;
                const topRank = getTopTenRankOf(state, d.id);

                return (
                  <div
                    key={d.id}
                    className={`relative p-3.5 rounded-xl border transition-all flex gap-3 ${
                      selected
                        ? 'bg-white border-[#B5332A] shadow-md'
                        : 'bg-white/70 border-[#221F1A]/12 hover:bg-white'
                    }`}
                  >
                    {/* Batch Checkbox for non-inner disciples */}
                    {d.tier !== 'inner' && (
                      <button
                        type="button"
                        onClick={() => toggleCheck(d.id)}
                        aria-label={`勾选 ${d.name}`}
                        className="absolute top-2.5 right-2.5 text-[#645C50] hover:text-[#B5332A]"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-[#B5332A]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onSelectDisciple(d.id);
                        setEquipPickerOpen(false);
                      }}
                      className="flex gap-3 text-left flex-1 min-w-0 pr-5"
                    >
                      <div className="w-14 h-20 rounded-lg overflow-hidden border border-[#221F1A]/15 shrink-0">
                        <DisciplePortrait
                          name={d.name}
                          gender={d.gender}
                          classType={d.classType}
                          portrait={d.portrait}
                          realm={d.realm}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-serif text-base font-bold text-[#1E1B16] truncate">
                            {d.name}
                          </span>
                          <span
                            className="text-[11px] font-semibold"
                            style={{ color: TIER_META[d.tier].colorHex }}
                          >
                            {TIER_META[d.tier].shortLabel}
                          </span>
                          {d.title && (
                            <span
                              className="text-[11px] font-bold"
                              style={{ color: TITLE_META[d.title].colorHex }}
                            >
                              · {TITLE_META[d.title].label}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-[#595146] tabular-nums">
                          {getRealmDisplay(d.realm, d.stage)} · {d.rootGrade} · 战力 {d.power}
                          {d.specialDestiny && (
                            <span
                              className="font-semibold"
                              style={{ color: SPECIAL_DESTINIES[d.specialDestiny].colorHex }}
                            >
                              {' '}· {SPECIAL_DESTINIES[d.specialDestiny].name}
                            </span>
                          )}
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span
                              className={
                                readyBreakthrough
                                  ? 'text-[#B5332A] font-semibold'
                                  : 'text-[#645C50]'
                              }
                            >
                              {readyBreakthrough ? '圆满可破境' : `修为 ${expPct}%`}
                            </span>
                            <span
                              className={
                                lowLifespan ? 'text-[#B5332A] font-semibold' : 'text-[#645C50]'
                              }
                            >
                              寿 {d.age}/{effMaxAge}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#221F1A]/10 overflow-hidden">
                            <div
                              className="h-full transition-all duration-300"
                              style={{
                                width: `${expPct}%`,
                                backgroundColor: readyBreakthrough ? '#B5332A' : '#267262',
                              }}
                            />
                          </div>
                        </div>

                        <div className="text-[11px] text-[#645C50] flex items-center justify-between gap-2 pt-0.5 tabular-nums">
                          <span className="truncate">
                            {(() => {
                              const masterOf = getDisciplePeakMasterOf(state, d.id);
                              const dPeakId = d.peakId ?? getDefaultPeakForClass(d.classType);
                              return masterOf ? (
                                <strong style={{ color: PEAK_CONFIGS[masterOf].colorHex }}>
                                  {PEAK_CONFIGS[masterOf].shortName}峰主
                                </strong>
                              ) : (
                                <span>{PEAK_CONFIGS[dPeakId].shortName}</span>
                              );
                            })()}
                            {' · '}
                            {d.assignedBuilding === 'meditate'
                              ? '闭关潜修'
                              : BUILDINGS[d.assignedBuilding].name}
                            {' · '}器 {d.equipment.length}/{MAX_EQUIPMENT_SLOTS}
                          </span>
                          {topRank && (
                            <span className="text-[#9A6B16] font-medium shrink-0">
                              十大 #{topRank}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT 5 COLS: Detailed Disciple Scroll Inspector with 3 Equipment Slots */}
          {activeDisciple && (
            <aside className="lg:col-span-5 paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl overflow-hidden">
              <div className="grid grid-cols-12 gap-4 p-5 border-b border-[#221F1A]/12 bg-[#ECE5D5]/60">
                <div className="col-span-4 aspect-[3/4] rounded-xl overflow-hidden border border-[#221F1A]/20 shadow-sm">
                  <DisciplePortrait
                    name={activeDisciple.name}
                    gender={activeDisciple.gender}
                    classType={activeDisciple.classType}
                    portrait={activeDisciple.portrait}
                    realm={activeDisciple.realm}
                  />
                </div>

                <div className="col-span-8 flex flex-col justify-between space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl font-bold text-[#1E1B16]">
                        {activeDisciple.name}
                      </h3>
                      <span
                        className="text-xs font-bold"
                        style={{
                          color: activeDisciple.title
                            ? TITLE_META[activeDisciple.title].colorHex
                            : TIER_META[activeDisciple.tier].colorHex,
                        }}
                      >
                        {activeDisciple.title
                          ? TITLE_META[activeDisciple.title].label
                          : TIER_META[activeDisciple.tier].label}
                      </span>
                    </div>
                    <p className="text-xs text-[#595146] tabular-nums">
                      {getRealmDisplay(activeDisciple.realm, activeDisciple.stage)} ·{' '}
                      {activeDisciple.rootGrade}（{activeDisciple.element}）·{' '}
                      {CLASS_META[activeDisciple.classType].label}
                    </p>
                    <p className="text-xs text-[#453F36] leading-relaxed">
                      {activeDisciple.biography}
                    </p>
                    {activeDisciple.specialDestiny && (
                      <div className="pt-1 text-xs space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span
                            className="font-serif font-bold"
                            style={{
                              color: SPECIAL_DESTINIES[activeDisciple.specialDestiny].colorHex,
                            }}
                          >
                            命格 · {SPECIAL_DESTINIES[activeDisciple.specialDestiny].name}
                          </span>
                          <span className="text-[11px] text-[#453F36]">
                            {SPECIAL_DESTINIES[activeDisciple.specialDestiny].summary}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#645C50]">
                          {SPECIAL_DESTINIES[activeDisciple.specialDestiny].eventAffinityText}
                        </p>
                      </div>
                    )}
                    {activeDisciple.traits.length > 0 && (
                      <div className="text-[11px] text-[#595146]">
                        词条：{activeDisciple.traits.map((t) => `${t.name}(${t.effectText})`).join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#221F1A]/10 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[10px] text-[#7A7163]">战力</div>
                      <div className="font-bold text-[#B58225]">{activeDisciple.power}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#7A7163]">寿元</div>
                      <div className="font-bold text-[#1E1B16]">
                        {activeDisciple.age}/{getEffectiveMaxAge(activeDisciple)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#7A7163]">忠心</div>
                      <div className="font-bold text-[#267262]">{activeDisciple.loyalty}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#7A7163]">道侣</div>
                      <div className="font-bold text-[#B5332A] truncate">
                        {activeDisciple.partnerName ?? '尚无'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Peak Affiliation & Peak Master Bonus */}
                {(() => {
                  const curPeakId =
                    activeDisciple.peakId ?? getDefaultPeakForClass(activeDisciple.classType);
                  const masterOf = getDisciplePeakMasterOf(state, activeDisciple.id);
                  const peakBonus = getPeakCultivationBonusForDisciple(state, activeDisciple);
                  const totalSpeedPct = Math.round(peakBonus.totalBonusPct * 100);
                  const btPct = masterOf
                    ? Math.round(PEAK_CONFIGS[masterOf].masterBreakthroughBonus * 100)
                    : 0;
                  const reasons: string[] = [];
                  if (peakBonus.masterBonusPct > 0 && masterOf) {
                    reasons.push(
                      `${PEAK_CONFIGS[masterOf].shortName}峰主修炼 +${Math.round(
                        peakBonus.masterBonusPct * 100
                      )}%`
                    );
                  }
                  if (peakBonus.peakAuraBonusPct > 0) {
                    reasons.push(
                      `峰主讲道加持 +${Math.round(peakBonus.peakAuraBonusPct * 100)}%`
                    );
                  }
                  if (peakBonus.allianceBonusPct > 0) {
                    reasons.push(
                      `友峰同盟共振 +${Math.round(peakBonus.allianceBonusPct * 100)}%`
                    );
                  }

                  return (
                    <div className="rounded-xl bg-[#FAF6EC] border border-[#221F1A]/12 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                          <Mountain
                            className="w-4 h-4"
                            style={{ color: PEAK_CONFIGS[curPeakId].colorHex }}
                          />
                          <span>
                            归属：{PEAK_CONFIGS[curPeakId].name}
                            {masterOf && (
                              <strong
                                className="ml-1.5"
                                style={{ color: PEAK_CONFIGS[masterOf].colorHex }}
                              >
                                · 现任峰主
                              </strong>
                            )}
                          </span>
                        </span>
                        <span className="text-[11px] font-mono text-[#1F6556] font-semibold tabular-nums">
                          修炼 +{totalSpeedPct}%
                          {btPct > 0 ? ` · 破境 +${btPct}%` : ''}
                        </span>
                      </div>

                      {reasons.length > 0 && (
                        <p className="text-[11px] text-[#595146]">
                          山峰加持：{reasons.join(' · ')}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        {PEAK_IDS.map((pid) => {
                          const pCfg = PEAK_CONFIGS[pid];
                          const isCurrent = curPeakId === pid;
                          return (
                            <button
                              key={pid}
                              type="button"
                              onMouseEnter={() => setHoveredPeakId(pid)}
                              onMouseLeave={() => setHoveredPeakId((prev) => (prev === pid ? null : prev))}
                              onFocus={() => setHoveredPeakId(pid)}
                              onBlur={() => setHoveredPeakId((prev) => (prev === pid ? null : prev))}
                              onClick={() => {
                                if (!isCurrent) onAssignPeak(activeDisciple.id, pid);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-[#182320] text-[#E8CA83]'
                                  : 'bg-white hover:bg-[#EFE7D6] text-[#2B261F] border border-[#221F1A]/15'
                              }`}
                            >
                              {isCurrent ? `${pCfg.shortName}（当前）` : `改隶${pCfg.shortName}`}
                            </button>
                          );
                        })}
                      </div>

                      {hoveredPeakId && (() => {
                        const hpCfg = PEAK_CONFIGS[hoveredPeakId];
                        const hpState = getPeaksState(state)[hoveredPeakId];
                        const hpMaster = hpState.masterId
                          ? state.disciples.find((d) => d.id === hpState.masterId) ?? null
                          : null;
                        const classFits = activeDisciple.classType === hpCfg.preferredClass;
                        return (
                          <div className="rounded-lg bg-[#182320] text-[#F4EFE4] px-3 py-2 text-[11px] space-y-1 transition-opacity duration-150">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-serif font-bold text-[#E8CA83]">
                                {hpCfg.name} · {hpCfg.motto}
                              </span>
                              <span className="font-mono text-[#B7E1D3] tabular-nums">
                                {hpMaster ? `峰主：${hpMaster.name}` : '峰主暂缺（待秋季大比）'}
                              </span>
                            </div>
                            <div className="text-[#D8DFDA] leading-relaxed">
                              本峰弟子收益：
                              {hpMaster
                                ? `享峰主讲道修炼 +${Math.round(hpCfg.discipleCultBonusPct * 100)}%`
                                : '峰主继任后可享 +10% 讲道加速'}
                              ；若夺得该峰峰主，享修炼 +{Math.round(hpCfg.masterCultBonusPct * 100)}% · 破境 +
                              {Math.round(hpCfg.masterBreakthroughBonus * 100)}% · {hpCfg.seasonalBonusLabel}。
                              {classFits ? `（契合该弟子「${CLASS_META[activeDisciple.classType].label}」道途）` : ''}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}

                {/* Character Life Chronicle (角色生平记事) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                      <ScrollText className="w-4 h-4 text-[#B5332A]" />
                      <span>生平记事</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#645C50] tabular-nums">
                      入宗太初 {activeDisciple.joinedYear} 年 · 共 {(activeDisciple.lifeEvents ?? []).length} 记
                    </span>
                  </div>

                  <div className="rounded-xl bg-white/75 border border-[#221F1A]/12 p-3 max-h-36 overflow-y-auto space-y-1.5">
                    {(activeDisciple.lifeEvents ?? []).length > 0 ? (
                      activeDisciple.lifeEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-baseline gap-2.5 text-xs leading-relaxed py-1 border-b border-[#221F1A]/6 last:border-b-0"
                        >
                          <span className="font-mono text-[11px] text-[#7A7163] shrink-0 tabular-nums">
                            {ev.year}年{SEASONS[ev.season]}
                          </span>
                          <span className="text-[#2B261F]">{ev.text}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[#645C50] leading-relaxed">
                        {activeDisciple.biography}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3-SLOT ARTIFACT EQUIPMENT SYSTEM */}
                <div className="space-y-2.5 pt-2 border-t border-[#221F1A]/10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                      <Swords className="w-4 h-4 text-[#9A6B16]" />
                      <span>
                        随身法器装备（{activeDisciple.equipment.length}/{MAX_EQUIPMENT_SLOTS}）
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onAutoEquipBest(activeDisciple.id)}
                      title="自动脱卸较弱法器并从宝库选配最强组合"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#267262] hover:underline whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>一键穿戴最强</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {[0, 1, 2].map((slotIdx) => {
                      const art = activeDisciple.equipment[slotIdx];
                      if (!art) {
                        return (
                          <button
                            key={slotIdx}
                            type="button"
                            onClick={() => setEquipPickerOpen((v) => !v)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-[#221F1A]/22 hover:border-[#B5332A] bg-white/40 hover:bg-white/80 text-xs text-[#645C50] flex items-center justify-between transition-colors"
                          >
                            <span>法器槽 {slotIdx + 1} · 空置</span>
                            <span className="inline-flex items-center gap-1 text-[#267262] font-medium">
                              <Plus className="w-3.5 h-3.5" /> 从宝库选用 ({state.artifacts.length})
                            </span>
                          </button>
                        );
                      }
                      const rMeta = ARTIFACT_RARITY_META[art.rarity];
                      const qMeta = ARTIFACT_QUALITY_META[art.quality ?? '凡品'];
                      const refineLv = art.refineLevel ?? 0;
                      return (
                        <div
                          key={art.id}
                          className="px-3.5 py-2.5 rounded-lg bg-white/90 border space-y-1"
                          style={{ borderColor: `${rMeta.borderHex}75` }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs">
                              <span className="font-serif font-bold" style={{ color: rMeta.colorHex }}>
                                {art.name}
                                {refineLv > 0 && (
                                  <span className="ml-1 font-mono text-[#B5332A]">+{refineLv}</span>
                                )}
                              </span>
                              <span className="text-[#645C50] ml-1.5">
                                {art.rarity} ·{' '}
                                <span style={{ color: qMeta.colorHex }}>{qMeta.label}</span> ·{' '}
                                {ARTIFACT_CATEGORY_META[art.category].label}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onUnequipArtifact(activeDisciple.id, art.id)}
                              className="text-[11px] text-[#7A7163] hover:text-[#B5332A] inline-flex items-center gap-0.5"
                            >
                              <X className="w-3 h-3" /> 卸下
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-mono text-[#3B352C] tabular-nums">
                            {art.powerBonus > 0 && <span>战力+{art.powerBonus}</span>}
                            {art.cultivationBonusPct > 0 && (
                              <span className="text-[#267262]">
                                修炼+{Math.round(art.cultivationBonusPct * 100)}%
                              </span>
                            )}
                            {art.yieldBonusPct > 0 && (
                              <span className="text-[#9A6B16]">
                                产出+{Math.round(art.yieldBonusPct * 100)}%
                              </span>
                            )}
                            {art.breakthroughBonusPct > 0 && (
                              <span className="text-[#B5332A]">
                                破境+{Math.round(art.breakthroughBonusPct * 100)}%
                              </span>
                            )}
                            {art.lifespanBonus > 0 && <span>寿+{art.lifespanBonus}年</span>}
                          </div>
                          {art.skill && (
                            <div className="text-[11px] text-[#595146]">
                              <span className="font-semibold text-[#B5332A]">
                                【{art.skill.name}】
                              </span>
                              {art.skill.description}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Inline Armory Picker */}
                  {equipPickerOpen && activeDisciple.equipment.length < MAX_EQUIPMENT_SLOTS && (
                    <div className="p-3 rounded-xl bg-[#EAE3D2] border border-[#221F1A]/15 space-y-2">
                      <div className="flex items-center justify-between text-xs font-medium text-[#1E1B16]">
                        <span>选择宗门宝库法器为 {activeDisciple.name} 佩戴</span>
                        <button
                          type="button"
                          onClick={() => setEquipPickerOpen(false)}
                          className="text-[#645C50] hover:text-[#1E1B16]"
                        >
                          收起
                        </button>
                      </div>
                      {state.artifacts.length === 0 ? (
                        <p className="text-xs text-[#645C50]">
                          宝库暂无闲置法器，请前往「丹器库房 → 百炼器阁」铸造。
                        </p>
                      ) : (
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                          {state.artifacts.map((art) => (
                            <button
                              key={art.id}
                              type="button"
                              onClick={() => {
                                onEquipArtifact(activeDisciple.id, art.id);
                                if (activeDisciple.equipment.length + 1 >= MAX_EQUIPMENT_SLOTS) {
                                  setEquipPickerOpen(false);
                                }
                              }}
                              className="w-full px-3 py-2 rounded-lg bg-white hover:bg-[#FAF7F0] border border-[#221F1A]/10 text-left flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span
                                  className="font-serif font-bold"
                                  style={{ color: ARTIFACT_RARITY_META[art.rarity].colorHex }}
                                >
                                  {art.name}
                                  {(art.refineLevel ?? 0) > 0 && (
                                    <span className="ml-1 font-mono text-[#B5332A]">
                                      +{art.refineLevel}
                                    </span>
                                  )}
                                </span>
                                <span className="text-[#645C50] ml-1.5 font-mono tabular-nums">
                                  {art.rarity} · {art.quality ?? '凡品'} · 战力+{art.powerBonus}
                                  {art.skill ? ` · ${art.skill.name}` : ''}
                                </span>
                              </div>
                              <span className="text-[#267262] font-semibold shrink-0">佩戴</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Breakthrough Box */}
                {activeDisciple.realm < 5 && (
                  <div className="p-3.5 rounded-xl bg-white/80 border border-[#221F1A]/12 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#B58225]" />
                        <span>
                          破境 → {REALM_DATA[(activeDisciple.realm + 1) as 1 | 2 | 3 | 4 | 5].name}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-[#645C50] tabular-nums">
                        修为 {activeDisciple.exp}/{activeDisciple.maxExp}
                      </span>
                    </div>

                    {activeDisciple.stage === 3 && activeDisciple.exp >= activeDisciple.maxExp ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[#453F36] tabular-nums">
                          需 {REALM_DATA[activeDisciple.realm].breakthroughStoneCost} 灵石 · 裸破{' '}
                          <strong>
                            {Math.round(getBreakthroughChance(state, activeDisciple, 'none') * 100)}%
                          </strong>{' '}
                          · 筑基丹{' '}
                          <strong className="text-[#267262]">
                            {Math.round(getBreakthroughChance(state, activeDisciple, 'foundation') * 100)}%
                          </strong>{' '}
                          · 渡劫仙丹{' '}
                          <strong className="text-[#B5332A]">
                            {Math.round(getBreakthroughChance(state, activeDisciple, 'tribulation') * 100)}%
                          </strong>
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onBreakthrough(activeDisciple.id, 'none')}
                            className="py-2 px-2 rounded-lg bg-[#EAE3D2] hover:bg-[#DFD6C0] text-[#1E1B16] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            直接渡劫
                          </button>
                          <button
                            type="button"
                            disabled={state.resources.foundationPills < 1}
                            onClick={() => onBreakthrough(activeDisciple.id, 'foundation')}
                            className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              state.resources.foundationPills > 0
                                ? 'bg-[#267262] hover:bg-[#1E5C4F] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            筑基丹 ({state.resources.foundationPills})
                          </button>
                          <button
                            type="button"
                            disabled={(state.resources.tribulationPills ?? 0) < 1}
                            onClick={() => onBreakthrough(activeDisciple.id, 'tribulation')}
                            className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              (state.resources.tribulationPills ?? 0) > 0
                                ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            渡劫丹 ({state.resources.tribulationPills ?? 0})
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#645C50]">
                        当前「{getRealmDisplay(activeDisciple.realm, activeDisciple.stage)}」，修至圆满即可渡劫。
                      </p>
                    )}
                  </div>
                )}

                {/* Expanded Multi-Tier Pill Feeding & Mortal Mirror Invite */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={state.resources.qiPills < 1 || activeDisciple.realm >= 5}
                      onClick={() => onFeedPill(activeDisciple.id, 'qi')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                        state.resources.qiPills > 0 && activeDisciple.realm < 5
                          ? 'bg-[#267262] hover:bg-[#1E5C4F] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span>聚气丹 ({state.resources.qiPills})</span>
                    </button>
                    <button
                      type="button"
                      disabled={(state.resources.spiritCorePills ?? 0) < 1 || activeDisciple.realm >= 5}
                      onClick={() => onFeedPill(activeDisciple.id, 'spiritCore')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        (state.resources.spiritCorePills ?? 0) > 0 && activeDisciple.realm < 5
                          ? 'bg-[#1F6A5A] hover:bg-[#165346] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                    >
                      凝元金丹 ({state.resources.spiritCorePills ?? 0})
                    </button>
                    <button
                      type="button"
                      disabled={state.resources.longevityPills < 1}
                      onClick={() => onFeedPill(activeDisciple.id, 'longevity')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                        state.resources.longevityPills > 0
                          ? 'bg-[#B58225] hover:bg-[#996C1D] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5 shrink-0" />
                      <span>延寿丹 ({state.resources.longevityPills})</span>
                    </button>
                    <button
                      type="button"
                      disabled={(state.resources.marrowWashPills ?? 0) < 1}
                      onClick={() => onFeedPill(activeDisciple.id, 'marrowWash')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        (state.resources.marrowWashPills ?? 0) > 0
                          ? 'bg-[#7A3E9D] hover:bg-[#622F80] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                      title="永久提升灵根一阶（天灵根改为永久战力+55）"
                    >
                      洗髓丹 ({state.resources.marrowWashPills ?? 0})
                    </button>
                    <button
                      type="button"
                      disabled={(state.resources.enlightenmentPills ?? 0) < 1}
                      onClick={() => onFeedPill(activeDisciple.id, 'enlightenment')}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        (state.resources.enlightenmentPills ?? 0) > 0
                          ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                          : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                      }`}
                      title="巨额修为 + 寿元 +30 + 永久根基战力 +80 + 反哺宗主"
                    >
                      悟道圣丹 ({state.resources.enlightenmentPills ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => onInviteMortalMirror(activeDisciple.id)}
                      className="py-2 px-2.5 rounded-lg bg-[#182320] hover:bg-[#243430] text-[#E8CA83] text-xs font-semibold transition-colors whitespace-nowrap"
                      title="邀此弟子共入尘缘镜，在凡世经历一段红尘剧情并获得感悟"
                    >
                      共入尘缘镜
                    </button>
                  </div>
                </div>

                {/* Partner Marriage & Childbirth Section (道侣与血脉延续) */}
                <div className="space-y-2.5 pt-2 border-t border-[#221F1A]/10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E1B16] flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#B5332A]" />
                      <span>道侣与血脉延续</span>
                    </span>
                    <span className="text-[11px] text-[#645C50]">
                      有灵根可留宗培养 · 无灵根归凡尘
                    </span>
                  </div>

                  {activeDisciple.partnerId ? (
                    (() => {
                      const partner = state.disciples.find(
                        (d) => d.id === activeDisciple.partnerId
                      );
                      return (
                        <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-[#2B261F]">
                            道侣：
                            {partner ? (
                              <button
                                type="button"
                                onClick={() => onSelectDisciple(partner.id)}
                                className="font-serif font-bold text-[#B5332A] underline decoration-dotted underline-offset-4 hover:opacity-80"
                              >
                                {partner.name}
                              </button>
                            ) : (
                              <span className="font-semibold">{activeDisciple.partnerName}</span>
                            )}
                            <span className="text-[#645C50] ml-1.5">（双修 +20% · 季有概率诞子）</span>
                          </div>
                          {partner && (
                            <button
                              type="button"
                              disabled={state.resources.spiritStones < 60 || Boolean(state.activeEvent)}
                              onClick={() => onPrayForChild(activeDisciple.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                                state.resources.spiritStones >= 60 && !state.activeEvent
                                  ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                                  : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                              }`}
                            >
                              安胎祈子 (60石)
                            </button>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    (() => {
                      const eligibleSingles = state.disciples.filter(
                        (d) => d.id !== activeDisciple.id && !d.partnerId && d.age >= 16
                      );
                      const validMatchId = eligibleSingles.some((d) => d.id === selectedMatchId)
                        ? selectedMatchId
                        : eligibleSingles[0]?.id ?? '';

                      if (activeDisciple.age < 16) {
                        return (
                          <p className="text-xs text-[#645C50]">
                            年满 16 岁方可由掌门赐婚结为道侣并诞育宗门血脉。
                          </p>
                        );
                      }

                      if (eligibleSingles.length === 0) {
                        return (
                          <p className="text-xs text-[#645C50]">
                            当前门内暂无其他适龄未婚同门可供赐婚结缘。
                          </p>
                        );
                      }

                      return (
                        <div className="flex items-center gap-2">
                          <select
                            value={validMatchId}
                            onChange={(e) => setSelectedMatchId(e.target.value)}
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#221F1A]/18 text-xs text-[#1E1B16] focus:outline-none focus:border-[#B5332A]"
                          >
                            {eligibleSingles.map((cand) => (
                              <option key={cand.id} value={cand.id}>
                                {cand.name}（{cand.gender} · {cand.rootGrade} · {getRealmDisplay(cand.realm, cand.stage)}）
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!validMatchId || state.resources.spiritStones < 50}
                            onClick={() =>
                              validMatchId && onArrangeMarriage(activeDisciple.id, validMatchId)
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              validMatchId && state.resources.spiritStones >= 50
                                ? 'bg-[#267262] hover:bg-[#1E5C4F] text-white'
                                : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                            }`}
                          >
                            赐婚结缘 (50石)
                          </button>
                        </div>
                      );
                    })()
                  )}
                </div>

                {/* Peak Assignment with Hover Yield Tips */}
                {(() => {
                  const previewTarget = hoveredAssignTarget ?? activeDisciple.assignedBuilding;
                  const preview = previewDiscipleAssignment(state, activeDisciple, previewTarget);
                  const isHovering = hoveredAssignTarget !== null;

                  return (
                    <div className="space-y-2.5 pt-2 border-t border-[#221F1A]/10">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#1E1B16] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-[#267262]" />
                          <span>仙峰驻守指派</span>
                        </span>
                        <span className="text-[11px] text-[#7A7163]">
                          悬停各岗位可查看收益详情
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(['meditate', ...BUILDING_IDS.filter((id) => id !== 'gate')] as Array<
                          BuildingId | 'meditate'
                        >).map((targetId) => {
                          const isSelected = activeDisciple.assignedBuilding === targetId;
                          const isHovered = hoveredAssignTarget === targetId;
                          const label =
                            targetId === 'meditate' ? '闭关潜修' : BUILDINGS[targetId].name;
                          const tipPreview = previewDiscipleAssignment(
                            state,
                            activeDisciple,
                            targetId
                          );

                          return (
                            <button
                              key={targetId}
                              type="button"
                              onClick={() => onAssignRole(activeDisciple.id, targetId)}
                              onMouseEnter={() => setHoveredAssignTarget(targetId)}
                              onMouseLeave={() =>
                                setHoveredAssignTarget((prev) => (prev === targetId ? null : prev))
                              }
                              onFocus={() => setHoveredAssignTarget(targetId)}
                              onBlur={() =>
                                setHoveredAssignTarget((prev) => (prev === targetId ? null : prev))
                              }
                              title={`${label}：${tipPreview.yieldHeadline} · 修为 +${tipPreview.expPerSeason}/季`}
                              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#182320] text-[#E8CA83]'
                                  : isHovered
                                    ? 'bg-[#D8CEB8] text-[#1E1B16] ring-1 ring-[#B58225]/60'
                                    : 'bg-[#EAE3D2] text-[#3B352C] hover:bg-[#DFD6C0]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Live Hover / Current Yield Tip Card */}
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1.5 transition-colors duration-150 tabular-nums ${
                          isHovering
                            ? 'bg-[#182320] border-[#C8B48B]/60 text-[#F4EFE4] shadow-md'
                            : 'bg-[#FAF6EC] border-[#221F1A]/12 text-[#2B261F]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`font-serif font-bold ${
                              isHovering ? 'text-[#E8CA83]' : 'text-[#1E1B16]'
                            }`}
                          >
                            {isHovering ? `收益预览 · ${preview.label}` : `当前指派 · ${preview.label}`}
                            {preview.isCurrent && isHovering ? '（当前）' : ''}
                          </span>
                          <span
                            className={`text-[11px] font-mono ${
                              preview.isFull
                                ? isHovering
                                  ? 'text-[#F29B95] font-semibold'
                                  : 'text-[#B5332A] font-semibold'
                                : isHovering
                                  ? 'text-[#C8CEC8]'
                                  : 'text-[#645C50]'
                            }`}
                          >
                            {preview.cap === null
                              ? '席位：不限'
                              : `席位：${preview.occupied}/${preview.cap}${
                                  preview.isFull ? '（已满）' : ''
                                }`}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                          <span className={isHovering ? 'text-[#A8E0CC]' : 'text-[#1F6556] font-semibold'}>
                            修为：
                            {activeDisciple.realm >= 5
                              ? '已臻大圆满'
                              : `+${preview.expPerSeason}/季（${preview.workFocusMult.toFixed(2)}×）`}
                            {activeDisciple.realm < 5 && !preview.isCurrent && preview.expDelta !== 0 && (
                              <strong
                                className={`ml-1 ${
                                  preview.expDelta > 0
                                    ? isHovering
                                      ? 'text-[#F0C878]'
                                      : 'text-[#1F6556]'
                                    : isHovering
                                      ? 'text-[#F29B95]'
                                      : 'text-[#B5332A]'
                                }`}
                              >
                                ({preview.expDelta > 0 ? `+${preview.expDelta}` : preview.expDelta})
                              </strong>
                            )}
                          </span>
                          <span aria-hidden="true" className={isHovering ? 'text-white/25' : 'text-[#221F1A]/25'}>
                            ·
                          </span>
                          <span className={isHovering ? 'text-[#F0C878]' : 'text-[#9A6B16] font-semibold'}>
                            {preview.yieldHeadline}
                          </span>
                        </div>

                        <p
                          className={`text-[11px] leading-relaxed ${
                            isHovering ? 'text-[#D6DDD8]' : 'text-[#595146]'
                          }`}
                        >
                          {preview.detailLine}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {state.disciples.length > 1 && (
                  <div className="pt-2 border-t border-[#221F1A]/10 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onExpel(activeDisciple.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#8C3B35] hover:text-[#B5332A] hover:underline"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>收回玉牌，逐出师门</span>
                    </button>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      ) : (
        /* VIEW 2: SECT HONOR HALL — 圣子 / 圣女 / 长老 / 十大弟子榜 */
        <div className="space-y-5">
          {/* Top Ceremonial Titles Grid (Auto-replaced by combat power) */}
          <section className="grid lg:grid-cols-3 gap-5">
            {/* 宗门圣子 */}
            <div className="paper-surface rounded-2xl border border-[#B5332A]/35 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-bold text-[#B5332A] flex items-center gap-1.5">
                    <Crown className="w-4 h-4" />
                    <span>宗门圣子</span>
                  </h2>
                  <span className="text-[11px] text-[#645C50]">限 1 席 · 战力第 1 自动继任</span>
                </div>
                <p className="text-xs text-[#595146]">{TITLE_META.saint_son.bonusText}</p>

                {saintSon ? (
                  <div className="mt-3 p-3 rounded-xl bg-white/85 border border-[#B5332A]/25 flex items-center gap-3">
                    <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 border border-[#221F1A]/15">
                      <DisciplePortrait
                        name={saintSon.name}
                        gender={saintSon.gender}
                        classType={saintSon.classType}
                        portrait={saintSon.portrait}
                        realm={saintSon.realm}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-serif text-base font-bold text-[#1E1B16]">
                        {saintSon.name}
                      </div>
                      <div className="text-xs text-[#595146] tabular-nums">
                        {getRealmDisplay(saintSon.realm, saintSon.stage)} · 战力 {saintSon.power}
                      </div>
                      <div className="text-[11px] font-mono text-[#7A7163] tabular-nums">
                        裸战力 {getBasePower(saintSon)}（不含尊位倍率）
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDisciple(saintSon.id);
                          setViewMode('roster');
                        }}
                        className="text-[11px] text-[#267262] font-medium hover:underline pt-0.5"
                      >
                        查看与配装
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#7A7163] py-4">
                    当前暂无内门男弟子；一旦晋升或招入内门男修，战力最高者将自动继任圣子。
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#221F1A]/10 space-y-1.5">
                <div className="text-xs text-[#595146]">圣子战力替补顺位（超越现任即自动替换）：</div>
                {saintSonChallengers.length > 0 ? (
                  <div className="space-y-1.5">
                    {saintSonChallengers.map((d, idx) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSelectDisciple(d.id);
                          setViewMode('roster');
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#EAE3D2]/80 hover:bg-[#DFD6C0] flex items-center justify-between text-xs text-[#1E1B16] transition-colors tabular-nums"
                      >
                        <span className="truncate">
                          顺位 {idx + 1} · <strong>{d.name}</strong> ({getRealmDisplay(d.realm, d.stage)})
                        </span>
                        <span className="font-mono text-[#9A6B16] shrink-0 ml-2">
                          裸战力 {getBasePower(d)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7A7163]">暂无其他内门男弟子候补。</p>
                )}
              </div>
            </div>

            {/* 宗门圣女 */}
            <div className="paper-surface rounded-2xl border border-[#9E2A5C]/35 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-bold text-[#9E2A5C] flex items-center gap-1.5">
                    <Crown className="w-4 h-4" />
                    <span>宗门圣女</span>
                  </h2>
                  <span className="text-[11px] text-[#645C50]">限 1 席 · 战力第 1 自动继任</span>
                </div>
                <p className="text-xs text-[#595146]">{TITLE_META.saint_daughter.bonusText}</p>

                {saintDaughter ? (
                  <div className="mt-3 p-3 rounded-xl bg-white/85 border border-[#9E2A5C]/25 flex items-center gap-3">
                    <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 border border-[#221F1A]/15">
                      <DisciplePortrait
                        name={saintDaughter.name}
                        gender={saintDaughter.gender}
                        classType={saintDaughter.classType}
                        portrait={saintDaughter.portrait}
                        realm={saintDaughter.realm}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-serif text-base font-bold text-[#1E1B16]">
                        {saintDaughter.name}
                      </div>
                      <div className="text-xs text-[#595146] tabular-nums">
                        {getRealmDisplay(saintDaughter.realm, saintDaughter.stage)} · 战力{' '}
                        {saintDaughter.power}
                      </div>
                      <div className="text-[11px] font-mono text-[#7A7163] tabular-nums">
                        裸战力 {getBasePower(saintDaughter)}（不含尊位倍率）
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDisciple(saintDaughter.id);
                          setViewMode('roster');
                        }}
                        className="text-[11px] text-[#267262] font-medium hover:underline pt-0.5"
                      >
                        查看与配装
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#7A7163] py-4">
                    当前暂无内门女弟子；一旦晋升或招入内门女修，战力最高者将自动继任圣女。
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#221F1A]/10 space-y-1.5">
                <div className="text-xs text-[#595146]">圣女战力替补顺位（超越现任即自动替换）：</div>
                {saintDaughterChallengers.length > 0 ? (
                  <div className="space-y-1.5">
                    {saintDaughterChallengers.map((d, idx) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSelectDisciple(d.id);
                          setViewMode('roster');
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#EAE3D2]/80 hover:bg-[#DFD6C0] flex items-center justify-between text-xs text-[#1E1B16] transition-colors tabular-nums"
                      >
                        <span className="truncate">
                          顺位 {idx + 1} · <strong>{d.name}</strong> ({getRealmDisplay(d.realm, d.stage)})
                        </span>
                        <span className="font-mono text-[#9E2A5C] shrink-0 ml-2">
                          裸战力 {getBasePower(d)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7A7163]">暂无其他内门女弟子候补。</p>
                )}
              </div>
            </div>

            {/* 护法长老团 */}
            <div className="paper-surface rounded-2xl border border-[#9A6B16]/40 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-bold text-[#9A6B16] flex items-center gap-1.5">
                    <Shield className="w-4 h-4" />
                    <span>护法长老（{elders.length}/{elderCap}）</span>
                  </h2>
                  <span className="text-[11px] text-[#645C50]">内门 ≥ 筑基 · 战力自动替补</span>
                </div>
                <p className="text-xs text-[#595146]">{TITLE_META.elder.bonusText}</p>

                {elders.length > 0 ? (
                  <div className="mt-2 space-y-2">
                    {elders.map((e) => (
                      <div
                        key={e.id}
                        className="p-2.5 rounded-lg bg-white/85 border border-[#9A6B16]/25 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-serif font-bold text-[#1E1B16]">{e.name}</span>
                          <span className="text-[#645C50] ml-1.5 tabular-nums">
                            {getRealmDisplay(e.realm, e.stage)} · 战力 {e.power}（裸 {getBasePower(e)}）
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDisciple(e.id);
                            setViewMode('roster');
                          }}
                          className="text-[#267262] font-medium hover:underline shrink-0"
                        >
                          配装
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#7A7163] py-4">
                    尚无护法长老。除圣子圣女外，其余达到筑基期的内门弟子将按战力自动入选长老团！
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#221F1A]/10 space-y-1.5">
                <div className="text-xs text-[#595146]">长老席位战力替补候补：</div>
                {elderChallengers.length > 0 ? (
                  <div className="space-y-1.5">
                    {elderChallengers.map((d, idx) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSelectDisciple(d.id);
                          setViewMode('roster');
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#EAE3D2]/80 hover:bg-[#DFD6C0] flex items-center justify-between text-xs text-[#1E1B16] transition-colors tabular-nums"
                      >
                        <span className="truncate">
                          候补 {idx + 1} · <strong>{d.name}</strong> ({getRealmDisplay(d.realm, d.stage)})
                        </span>
                        <span className="font-mono text-[#9A6B16] shrink-0 ml-2">
                          裸战力 {getBasePower(d)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#7A7163]">
                    暂无多余筑基期以上内门候补（升级宗门大殿可扩充长老上限至 4 席）。
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Top 10 Disciples Ranking Table (宗门十大弟子榜) */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1E1B16]">
                  {state.sectName} · 十大弟子封神榜
                </h2>
                <p className="text-xs text-[#645C50] mt-1">
                  依境界与综合战力实时排定前十名门人；入选十大弟子自动享宗门灵脉供奉（首席修炼 +20%、前3 +15%、4~10名 +10%）。
                </p>
              </div>
              <span className="text-xs font-mono text-[#9A6B16] tabular-nums">
                当前上榜 {topTen.length} / 10 位
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm tabular-nums">
                <thead className="border-b border-[#221F1A]/12 text-xs text-[#645C50]">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">名次尊称</th>
                    <th className="py-2.5 px-3 font-medium">弟子姓名</th>
                    <th className="py-2.5 px-3 font-medium">阶层与尊位</th>
                    <th className="py-2.5 px-3 font-medium">当前境界</th>
                    <th className="py-2.5 px-3 font-medium">随身法器</th>
                    <th className="py-2.5 px-3 font-medium">综合战力</th>
                    <th className="py-2.5 px-3 font-medium">十大供奉加成</th>
                    <th className="py-2.5 px-3 font-medium text-right">管理</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#221F1A]/8">
                  {topTen.map((row) => {
                    const d = row.disciple;
                    return (
                      <tr key={d.id} className="hover:bg-white/60 transition-colors">
                        <td className="py-3 px-3 font-serif font-bold">
                          <span
                            className={
                              row.rank === 1
                                ? 'text-[#B5332A]'
                                : row.rank <= 3
                                  ? 'text-[#9A6B16]'
                                  : 'text-[#3B352C]'
                            }
                          >
                            第 {row.rank} · {row.rankLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#221F1A]/15 shrink-0">
                              <DisciplePortrait
                                name={d.name}
                                gender={d.gender}
                                classType={d.classType}
                                portrait={d.portrait}
                                realm={d.realm}
                              />
                            </div>
                            <div>
                              <div className="font-serif font-bold text-[#1E1B16]">
                                {d.name}
                                {d.specialDestiny && (
                                  <span
                                    className="ml-1.5 text-[11px] font-semibold"
                                    style={{ color: SPECIAL_DESTINIES[d.specialDestiny].colorHex }}
                                  >
                                    · {SPECIAL_DESTINIES[d.specialDestiny].name}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#645C50]">
                                {d.rootGrade} · {CLASS_META[d.classType].label}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <span style={{ color: TIER_META[d.tier].colorHex }} className="font-semibold">
                            {TIER_META[d.tier].shortLabel}
                          </span>
                          {d.title && (
                            <span
                              className="ml-1.5 font-bold"
                              style={{ color: TITLE_META[d.title].colorHex }}
                            >
                              · {TITLE_META[d.title].label}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#2B261F]">
                          {getRealmDisplay(d.realm, d.stage)}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-[#595146]">
                          {d.equipment.length}/{MAX_EQUIPMENT_SLOTS} 件
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#9A6B16]">
                          {d.power}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-[#267262]">
                          修炼 +{row.cultBonusPct}%
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDisciple(d.id);
                              setViewMode('roster');
                            }}
                            className="text-xs font-medium text-[#267262] hover:underline whitespace-nowrap"
                          >
                            查看与配装
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
