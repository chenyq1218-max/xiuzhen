import { useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  BookOpen,
  Check,
  Crown,
  Flame,
  Hammer,
  RefreshCw,
  ScrollText,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  BUILDINGS,
  BUILDING_IDS,
  CLASS_META,
  FORGE_TIERS,
  REALM_DATA,
  SECT_ASSETS,
  SECT_RANKS,
  SECT_RANK_LUCK_COEFF,
  SEASONS,
  SPECIAL_DESTINIES,
  TIER_META,
  TITLE_META,
} from '../cultivation/data';
import {
  calculateSeasonalRates,
  computeSectLuck,
  computeSectTotalPower,
  getBuildingWorkerCap,
  getDiscipleCap,
  getElderCap,
  getPatriarchBreakthroughChance,
  getRealmDisplay,
  getTierCaps,
  getUpgradeCost,
} from '../cultivation/engine';
import {
  BuildingId,
  DiscipleTier,
  ForgeTierId,
  MapYieldPopup,
  PeakId,
  PillType,
  RealmIndex,
  SectGameState,
} from '../cultivation/types';
import { ResilientImage } from './ResilientImage';
import { DisciplePortrait } from './DisciplePortrait';
import { SectPeaksView } from './SectPeaksView';

interface MountainMapViewProps {
  state: SectGameState;
  selectedBuilding: BuildingId;
  popups: MapYieldPopup[];
  toastMessage: string | null;
  onSelectBuilding: (bId: BuildingId) => void;
  onUpgradeBuilding: (bId: BuildingId) => void;
  onAssignDisciple: (discipleId: string, bId: BuildingId | 'meditate') => void;
  onRecruitCandidate: (candidateId: string, tier?: DiscipleTier) => void;
  onTestCandidate: (candidateId: string) => void;
  onRejectCandidate: (candidateId: string) => void;
  onOpenTrialModal: () => void;
  onOpenPeakTournamentModal: () => void;
  onAssignDisciplePeak: (discipleId: string, peakId: PeakId) => void;
  onMediatePeakRelation: (peakA: PeakId, peakB: PeakId, mode: 'banquet' | 'sparring') => void;
  onBatchRecruitAll: () => void;
  onRefreshCandidates: () => void;
  onQuickBrewPill: (type: PillType) => void;
  onQuickForgeArtifact: (tierId: ForgeTierId) => void;
  onInspectDisciple: (discipleId: string) => void;
  onOpenAscensionModal: () => void;
}

const SEASON_TINT: Record<number, string> = {
  0: 'from-emerald-950/10 via-transparent to-amber-900/15',
  1: 'from-amber-700/10 via-transparent to-emerald-950/15',
  2: 'from-orange-900/18 via-transparent to-stone-950/20',
  3: 'from-sky-950/22 via-transparent to-slate-950/28',
};

function renderChronicleWithLinks(
  text: string,
  disciples: SectGameState['disciples'],
  onInspect: (id: string) => void
) {
  if (disciples.length === 0) return text;
  const sorted = [...disciples].sort((a, b) => b.name.length - a.name.length);
  const nameToId = new Map<string, string>();
  for (const d of sorted) {
    if (!nameToId.has(d.name)) nameToId.set(d.name, d.id);
  }
  const escaped = sorted.map((d) => d.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const parts = text.split(new RegExp(`(${escaped})`, 'g'));
  return parts.map((part, idx) => {
    const id = nameToId.get(part);
    if (!id) return <span key={idx}>{part}</span>;
    return (
      <button
        key={`${id}-${idx}`}
        type="button"
        onClick={() => onInspect(id)}
        title={`点击查看 ${part} 档案`}
        className="inline font-semibold underline decoration-dotted underline-offset-2 hover:text-[#B5332A] transition-colors cursor-pointer"
      >
        {part}
      </button>
    );
  });
}

export function MountainMapView({
  state,
  selectedBuilding,
  popups,
  toastMessage,
  onSelectBuilding,
  onUpgradeBuilding,
  onAssignDisciple,
  onRecruitCandidate,
  onTestCandidate,
  onRejectCandidate,
  onOpenTrialModal,
  onOpenPeakTournamentModal,
  onAssignDisciplePeak,
  onMediatePeakRelation,
  onBatchRecruitAll,
  onRefreshCandidates,
  onQuickBrewPill,
  onQuickForgeArtifact,
  onInspectDisciple,
  onOpenAscensionModal,
}: MountainMapViewProps) {
  const [subTab, setSubTab] = useState<'overview' | 'peaks' | 'rank'>('overview');
  const [recordTab, setRecordTab] = useState<'chronicle' | 'logs'>('chronicle');
  const sectLogs = state.sectLogs ?? state.chronicle;
  const activeRecords = recordTab === 'chronicle' ? state.chronicle : sectLogs;

  const bCfg = BUILDINGS[selectedBuilding];
  const bLevel = state.buildings[selectedBuilding].level;
  const isMax = bLevel >= bCfg.maxLevel;
  const upgCost = getUpgradeCost(selectedBuilding, bLevel);
  const canAffordUpgrade =
    !isMax &&
    state.resources.spiritStones >= upgCost.stones &&
    state.resources.spiritHerbs >= upgCost.herbs;

  const workerCap = getBuildingWorkerCap(state, selectedBuilding);
  const assignedHere = state.disciples.filter((d) => d.assignedBuilding === selectedBuilding);
  const availableToAssign = state.disciples.filter((d) => d.assignedBuilding !== selectedBuilding);
  const discipleCap = getDiscipleCap(state);
  const tierCaps = getTierCaps(state);
  const innerCount = state.disciples.filter((d) => d.tier === 'inner').length;
  const outerCount = state.disciples.filter((d) => d.tier === 'outer').length;
  const servantCount = state.disciples.filter((d) => d.tier === 'servant').length;
  const elderCount = state.disciples.filter((d) => d.title === 'elder').length;

  const rates = calculateSeasonalRates(state);
  const totalPower = computeSectTotalPower(state);
  const sectLuck = computeSectLuck(state);
  const patriarchChancePct = Math.round(getPatriarchBreakthroughChance(state) * 100);
  const patriarchReady =
    !state.patriarch.ascended &&
    state.patriarch.realm < 5 &&
    state.patriarch.exp >= state.patriarch.maxExp;
  const currentRank = SECT_RANKS[state.rankIndex];
  const nextRank = SECT_RANKS[state.rankIndex + 1];

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher inside 仙山宗门 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#22312D] border border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'overview'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            山门建筑与编年史
          </button>
          <button
            type="button"
            onClick={() => setSubTab('peaks')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'peaks'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            诸峰与峰主大比
            {state.annualPeakTournamentPending ? '（大比待启）' : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('rank')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'rank'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            宗门品阶与收支
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-mono text-[#E3DEC9] tabular-nums">
          {state.annualPeakTournamentPending && (
            <button
              type="button"
              onClick={onOpenPeakTournamentModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-white font-sans font-semibold transition-colors whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>长老峰主大比（待启幕）</span>
            </button>
          )}
          {state.candidates.length > 0 && (
            <button
              type="button"
              onClick={onOpenTrialModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B58225] hover:bg-[#9B6E1D] text-white font-sans font-semibold transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                开山测灵大典（{state.candidates.length}人待选）
              </span>
            </button>
          )}
          <span>
            品阶：{currentRank.name}
            {nextRank
              ? ` · 下阶需 声望 ${nextRank.prestigeReq} / 大殿 Lv.${nextRank.hallReq}`
              : ' · 已登绝顶圣地'}
          </span>
        </div>
      </div>

      {toastMessage && (
        <div className="paper-surface border border-[#B58225]/50 rounded-xl px-4 py-2.5 text-sm text-[#221F1A] font-medium">
          {toastMessage}
        </div>
      )}

      {patriarchReady && (
        <div className="paper-surface border border-[#B5332A]/45 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#221F1A]">
          <span>
            <strong className="font-serif text-[#B5332A]">宗主渡劫机缘已至：</strong>
            掌门「{state.patriarchName}」反哺修为圆满，当前门派气运 {sectLuck.currentLuck}，冲击【
            {REALM_DATA[(state.patriarch.realm + 1) as RealmIndex].name}】成功率{' '}
            <strong className="font-mono text-[#B5332A]">{patriarchChancePct}%</strong>。
          </span>
          <button
            type="button"
            onClick={onOpenAscensionModal}
            className="px-3.5 py-1.5 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            前往渡劫破境
          </button>
        </div>
      )}

      {/* SUBTAB 1: MOUNTAIN MAP + RIGHT-SIDE CHRONICLE + BUILDING GOVERNANCE */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* ROW 1: Mountain Map (Left 8 cols) + Sect Chronicle (Right 4 cols) */}
          <div className="grid lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT 8 COLS: Interactive Ink-Wash Mountain Map */}
            <div className="lg:col-span-8">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#C7B692]/50 shadow-2xl bg-[#1C2824]">
                <div className="relative aspect-[16/9] w-full select-none overflow-hidden">
                  <ResilientImage
                    src={SECT_ASSETS.mountainMap}
                    alt={`${state.sectName} 仙山宗门全景地图`}
                    className="w-full h-full object-cover"
                  />

                  <div
                    className={`absolute inset-0 bg-gradient-to-b ${SEASON_TINT[state.season]} pointer-events-none transition-colors duration-700`}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#F4EFE4]/20 to-transparent animate-mist pointer-events-none"
                    aria-hidden="true"
                  />

                  {/* 7 Interactive Architectural Landmarks including 百炼器阁 */}
                  {BUILDING_IDS.map((bId) => {
                    const cfg = BUILDINGS[bId];
                    const lvl = state.buildings[bId].level;
                    const workersCount = state.disciples.filter(
                      (d) => d.assignedBuilding === bId
                    ).length;
                    const cap = getBuildingWorkerCap(state, bId);
                    const isSelected = selectedBuilding === bId;
                    const bPopups = popups.filter((p) => p.buildingId === bId);

                    return (
                      <div
                        key={bId}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                        style={{ left: `${cfg.mapX}%`, top: `${cfg.mapY}%` }}
                      >
                        {bPopups.map((pop) => (
                          <div
                            key={pop.id}
                            className={`absolute left-1/2 -top-6 whitespace-nowrap font-mono text-xs font-bold px-2 py-0.5 rounded shadow-md pointer-events-none animate-float-yield ${
                              pop.tone === 'gold'
                                ? 'bg-[#221F1A]/90 text-[#F1D084]'
                                : pop.tone === 'jade'
                                  ? 'bg-[#17362F]/90 text-[#9FF0D8]'
                                  : 'bg-[#4E1614]/90 text-[#FFB5B0]'
                            }`}
                          >
                            {pop.text}
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => onSelectBuilding(bId)}
                          className={`group flex flex-col items-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C782] rounded-lg ${
                            isSelected ? 'scale-105 z-20' : 'hover:scale-105'
                          }`}
                        >
                          <div
                            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border shadow-lg backdrop-blur-sm transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#B5332A] border-[#F4D99B] text-[#FAF6EC]'
                                : 'bg-[#1B2623]/90 hover:bg-[#23322E] border-[#DFC99B]/65 text-[#F7F3EA]'
                            }`}
                          >
                            <span className="font-serif text-xs sm:text-sm font-semibold tracking-wide">
                              {cfg.name}
                            </span>
                            <span
                              className={`font-mono text-[11px] tabular-nums ${
                                isSelected ? 'text-[#FDE4B0]' : 'text-[#E6C782]'
                              }`}
                            >
                              Lv.{lvl}
                            </span>
                          </div>
                          <div className="mt-1 px-2 py-0.5 rounded bg-[#182320]/85 text-[10px] font-mono text-[#E3DEC9] border border-white/10 tabular-nums whitespace-nowrap">
                            {bId === 'gate'
                              ? `待招 ${state.candidates.length} 人`
                              : `驻守 ${workersCount}/${cap}`}
                          </div>
                        </button>
                      </div>
                    );
                  })}

                  <div className="absolute bottom-3 left-3 bg-[#182320]/85 backdrop-blur-sm border border-[#DFC99B]/30 rounded-lg px-3.5 py-2 text-xs text-[#EAE4D3] flex items-center gap-3">
                    <span className="font-serif text-[#E8CA83]">点击山门七峰建筑即可在下方治理</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      太初 {state.year} 年 {SEASONS[state.season]}季
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT 4 COLS: Chronicle (Major Only) & Sect Logs (All Routine) Tabs */}
            <div className="lg:col-span-4 relative">
              <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-5 flex flex-col h-80 lg:h-auto lg:absolute lg:inset-0">
                <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/12 shrink-0">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setRecordTab('chronicle')}
                      className={`pb-2.5 -mb-px border-b-2 text-sm sm:text-base font-serif font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        recordTab === 'chronicle'
                          ? 'border-[#B5332A] text-[#1E1B16]'
                          : 'border-transparent text-[#7A7163] hover:text-[#1E1B16]'
                      }`}
                    >
                      <ScrollText
                        className={`w-4 h-4 ${
                          recordTab === 'chronicle' ? 'text-[#B5332A]' : 'text-[#8C8375]'
                        }`}
                      />
                      <span>宗门编年史</span>
                      <span className="font-mono text-[11px] font-normal text-[#7A7163] tabular-nums">
                        ({state.chronicle.length})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRecordTab('logs')}
                      className={`pb-2.5 -mb-px border-b-2 text-sm sm:text-base font-serif font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        recordTab === 'logs'
                          ? 'border-[#267262] text-[#1E1B16]'
                          : 'border-transparent text-[#7A7163] hover:text-[#1E1B16]'
                      }`}
                    >
                      <BookOpen
                        className={`w-4 h-4 ${
                          recordTab === 'logs' ? 'text-[#267262]' : 'text-[#8C8375]'
                        }`}
                      />
                      <span>门派日志</span>
                      <span className="font-mono text-[11px] font-normal text-[#7A7163] tabular-nums">
                        ({sectLogs.length})
                      </span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[#645C50] mt-2 pb-2 border-b border-[#221F1A]/8 shrink-0">
                  {recordTab === 'chronicle'
                    ? '仅记宗门大事：品阶晋升、宗主破境飞升、大境突破、尊位更迭、地/天阶成宝与重大奇遇'
                    : '全录门派日常琐事：小境晋升、炼丹铸器、修葺建筑、收徒遣散与各类宗门动态'}
                </p>

                <div className="flex-1 min-h-0 overflow-y-auto pr-1 mt-2 space-y-2">
                  {activeRecords.length === 0 ? (
                    <p className="text-xs text-[#7A7163] py-8 text-center">
                      {recordTab === 'chronicle'
                        ? '暂无重大编年大事，静待门派扬名立万。'
                        : '暂无门派日志记录。'}
                    </p>
                  ) : (
                    activeRecords.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-baseline gap-2.5 text-xs sm:text-[13px] leading-relaxed py-1.5 border-b border-[#221F1A]/6 last:border-b-0"
                      >
                        <span className="font-mono text-[11px] text-[#7A7163] shrink-0 tabular-nums">
                          {entry.year}年{SEASONS[entry.season]}
                        </span>
                        <span
                          className={
                            entry.category === 'BREAKTHROUGH'
                              ? 'text-[#267262] font-medium'
                              : entry.category === 'FORGE'
                                ? 'text-[#9A6B16] font-medium'
                                : entry.category === 'ROMANCE'
                                  ? 'text-[#B5332A] font-medium'
                                  : entry.category === 'CRISIS'
                                    ? 'text-[#9E2A22] font-medium'
                                    : 'text-[#2B261F]'
                          }
                        >
                          {renderChronicleWithLinks(entry.text, state.disciples, onInspectDisciple)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>

          {/* ROW 2: Selected Building Management Panel (Full-width 2-Column Split) */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-5 sm:p-6">
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Left 5 cols: Building Info, Upgrade, Quick Brew / Quick Forge */}
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-2 border-b border-[#221F1A]/12 pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#1E1B16]">{bCfg.name}</h2>
                      <p className="text-xs text-[#645C50] mt-0.5">{bCfg.roleLabel}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-lg font-bold text-[#B5332A]">Lv.{bLevel}</div>
                      <div className="text-[11px] text-[#7A7163]">上限 Lv.{bCfg.maxLevel}</div>
                    </div>
                  </div>
                  <p className="text-sm text-[#453F36] leading-relaxed">{bCfg.description}</p>
                </div>

                {/* Upgrade Section */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#595146]">
                    <span className="font-medium text-[#1E1B16]">建筑修葺升级</span>
                    {!isMax ? (
                      <span className="font-mono tabular-nums">
                        需 灵石 {upgCost.stones} · 灵草 {upgCost.herbs}
                      </span>
                    ) : (
                      <span className="text-[#267262] font-medium">已臻化境（满级）</span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!canAffordUpgrade}
                    onClick={() => onUpgradeBuilding(selectedBuilding)}
                    className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                      canAffordUpgrade
                        ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                        : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>{isMax ? '建筑已达最高品阶' : `升级至 Lv.${bLevel + 1}`}</span>
                  </button>
                </div>

                {/* Quick Alchemy Furnace */}
                {selectedBuilding === 'alchemy' && (
                  <div className="space-y-2.5 pt-3 border-t border-[#221F1A]/12">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                        <Flame className="w-4 h-4 text-[#B5332A]" />
                        <span>快捷开炉炼丹</span>
                      </h3>
                      <span className="text-[11px] text-[#645C50]">丹器库房可炼全部 7 阶丹方</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'qi' as PillType, name: '聚气丹', stock: state.resources.qiPills, req: 1, color: '#267262' },
                          { id: 'foundation' as PillType, name: '筑基丹', stock: state.resources.foundationPills, req: 1, color: '#B58225' },
                          { id: 'spiritCore' as PillType, name: '凝元金丹', stock: state.resources.spiritCorePills ?? 0, req: 2, color: '#1F6A5A' },
                          { id: 'longevity' as PillType, name: '延寿丹', stock: state.resources.longevityPills, req: 2, color: '#B5332A' },
                        ]
                      ).map((item) => {
                        const locked = bLevel < item.req;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={locked}
                            onClick={() => onQuickBrewPill(item.id)}
                            className={`p-2 rounded-lg border text-center space-y-0.5 transition-colors ${
                              locked
                                ? 'bg-[#E3DCCB] border-[#221F1A]/10 text-[#8B8273] cursor-not-allowed'
                                : 'bg-white/80 hover:bg-white border-[#221F1A]/15'
                            }`}
                          >
                            <div
                              className="text-xs font-semibold"
                              style={{ color: locked ? undefined : item.color }}
                            >
                              {item.name}
                            </div>
                            <div className="font-mono text-[10px] text-[#645C50] tabular-nums">
                              {locked ? `需Lv.${item.req}` : `存 ${item.stock}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quick Artifact Forging */}
                {selectedBuilding === 'forge' && (
                  <div className="space-y-2.5 pt-3 border-t border-[#221F1A]/12">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                        <Hammer className="w-4 h-4 text-[#9A6B16]" />
                        <span>快捷地火铸器（精金 {state.resources.artifactEssence ?? 0}）</span>
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {FORGE_TIERS.map((tier) => {
                        const locked = bLevel < tier.minForgeLevel;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            disabled={locked}
                            onClick={() => onQuickForgeArtifact(tier.id)}
                            className={`p-2 rounded-lg border text-center space-y-0.5 transition-colors ${
                              locked
                                ? 'bg-[#E3DCCB] border-[#221F1A]/10 text-[#8B8273] cursor-not-allowed'
                                : 'bg-white/80 hover:bg-white border-[#221F1A]/15 text-[#1E1B16]'
                            }`}
                          >
                            <div className="text-[11px] font-semibold truncate">{tier.name}</div>
                            <div className="font-mono text-[10px] text-[#9A6B16] tabular-nums">
                              {locked
                                ? `需Lv.${tier.minForgeLevel}`
                                : `${tier.stones}石${tier.essence > 0 ? `/${tier.essence}金` : ''}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right 7 cols: Gate Recruiting OR Assigned Workers & Dispatch */}
              <div className="lg:col-span-7 lg:border-l lg:border-[#221F1A]/12 lg:pl-6">
                {selectedBuilding === 'gate' ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
                          <UserPlus className="w-4 h-4 text-[#267262]" />
                          <span>
                            拜山散修（总编制 {state.disciples.length}/{discipleCap}）
                          </span>
                        </h3>
                        <p className="text-[11px] font-mono text-[#645C50] mt-0.5 tabular-nums">
                          4:3:3 编制：杂役 {servantCount}/{tierCaps.servant} · 外门 {outerCount}/{tierCaps.outer} · 内门 {innerCount}/{tierCaps.inner}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {state.candidates.length > 0 && (
                          <button
                            type="button"
                            onClick={onOpenTrialModal}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B2623] hover:bg-[#273833] text-[#F4EFE4] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Sparkles className="w-3 h-3 text-[#E6C782]" />
                            <span>主持测灵大典</span>
                          </button>
                        )}
                        {state.candidates.some((c) => c.tested && c.hasSpiritRoot) && (
                          <button
                            type="button"
                            onClick={onBatchRecruitAll}
                            className="text-xs font-semibold text-[#267262] hover:underline whitespace-nowrap"
                          >
                            一键全收已测
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onRefreshCandidates}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B5332A] hover:underline whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>刷新 (45石)</span>
                        </button>
                      </div>
                    </div>

                    {state.candidates.length === 0 ? (
                      <p className="text-xs text-[#645C50] py-6">
                        今年拜山散修皆已测灵决断完毕，来年春季将自动再启开山收徒大典，或耗 45 灵石张贴招徒榜。
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {state.candidates.map((cand) => {
                          const classInfo = CLASS_META[cand.classType];
                          const canAfford = state.resources.spiritStones >= cand.recruitCost;
                          const totalFull = state.disciples.length >= discipleCap;
                          const tierCounts: Record<DiscipleTier, number> = {
                            servant: servantCount,
                            outer: outerCount,
                            inner: innerCount,
                          };
                          return (
                            <div
                              key={cand.id}
                              className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/12 flex items-start gap-3"
                            >
                              <div className="w-11 h-14 rounded-lg overflow-hidden shrink-0 border border-[#221F1A]/15">
                                <DisciplePortrait
                                  name={cand.name}
                                  gender={cand.gender}
                                  classType={cand.classType}
                                  portrait={cand.portrait}
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-serif text-sm font-bold text-[#1E1B16]">
                                    {cand.name}
                                  </span>
                                  {!cand.tested ? (
                                    <span className="text-xs font-medium text-[#7A7163]">
                                      待测灵根
                                    </span>
                                  ) : !cand.hasSpiritRoot ? (
                                    <span className="text-xs font-semibold text-[#7A7163]">
                                      凡胎无灵根
                                    </span>
                                  ) : (
                                    <span
                                      className={`text-xs font-semibold ${
                                        cand.rootGrade === '天灵根'
                                          ? 'text-[#B5332A]'
                                          : cand.rootGrade === '单灵根'
                                            ? 'text-[#B58225]'
                                            : 'text-[#267262]'
                                      }`}
                                    >
                                      {cand.element}系 · {cand.rootGrade}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#645C50] tabular-nums">
                                  {classInfo.label} · {cand.gender} · {cand.age}岁
                                  {cand.tested && cand.hasSpiritRoot && (
                                    <span className="font-mono text-[#B58225] ml-1.5">
                                      · {cand.recruitCost}灵石
                                    </span>
                                  )}
                                </div>
                                {!cand.tested ? (
                                  <div className="pt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-[#645C50] truncate">
                                      需触碰测灵碑验明资质
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => onRejectCandidate(cand.id)}
                                        className="px-2 py-1 rounded text-[11px] text-[#645C50] hover:text-[#B5332A] whitespace-nowrap"
                                      >
                                        劝退
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onTestCandidate(cand.id)}
                                        className="px-2.5 py-1 rounded bg-[#1B2623] hover:bg-[#273833] text-[#F4EFE4] text-xs font-medium transition-colors whitespace-nowrap"
                                      >
                                        测灵根
                                      </button>
                                    </div>
                                  </div>
                                ) : !cand.hasSpiritRoot ? (
                                  <div className="pt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-[#7A7163]">
                                      无修仙灵根，不可入门
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onRejectCandidate(cand.id)}
                                      className="px-2.5 py-1 rounded bg-[#EAE3D2] hover:bg-[#DFD6C0] text-xs text-[#453F36] font-medium transition-colors whitespace-nowrap"
                                    >
                                      婉拒下山
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="text-[11px] text-[#453F36] truncate">
                                      词条：{cand.traits.map((t) => t.name).join(' · ')}
                                      {cand.specialDestiny && (
                                        <span
                                          className="font-semibold ml-1.5"
                                          style={{
                                            color: SPECIAL_DESTINIES[cand.specialDestiny].colorHex,
                                          }}
                                        >
                                          · 命格【{SPECIAL_DESTINIES[cand.specialDestiny].name}】
                                        </span>
                                      )}
                                    </div>
                                    <div className="pt-1 flex flex-wrap items-center justify-between gap-1">
                                      <div className="flex items-center gap-1">
                                        {(['servant', 'outer', 'inner'] as DiscipleTier[]).map(
                                          (tier) => {
                                            const tierFull = tierCounts[tier] >= tierCaps[tier];
                                            const disabled = totalFull || tierFull || !canAfford;
                                            return (
                                              <button
                                                key={tier}
                                                type="button"
                                                disabled={disabled}
                                                onClick={() => onRecruitCandidate(cand.id, tier)}
                                                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                                                  disabled
                                                    ? 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                                                    : 'bg-[#267262] hover:bg-[#1E5C4F] text-white'
                                                }`}
                                              >
                                                入{TIER_META[tier].shortLabel}
                                              </button>
                                            );
                                          }
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => onRejectCandidate(cand.id)}
                                        className="px-1.5 py-1 rounded text-[11px] text-[#645C50] hover:text-[#B5332A] whitespace-nowrap"
                                      >
                                        不录
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#267262]" />
                        <span>
                          驻守弟子（{assignedHere.length}/{workerCap}）
                        </span>
                      </h3>
                      <span className="text-xs text-[#267262]">
                        契合：{CLASS_META[bCfg.preferredClass].label} (+35%)
                      </span>
                    </div>

                    {assignedHere.length > 0 ? (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {assignedHere.map((d) => (
                          <div
                            key={d.id}
                            className="p-2.5 rounded-lg bg-white/80 border border-[#221F1A]/12 flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => onInspectDisciple(d.id)}
                              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80"
                            >
                              <div className="w-9 h-9 rounded-full overflow-hidden border border-[#221F1A]/20 shrink-0">
                                <DisciplePortrait
                                  name={d.name}
                                  gender={d.gender}
                                  classType={d.classType}
                                  portrait={d.portrait}
                                  realm={d.realm}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#1E1B16] truncate">
                                  {d.name}{' '}
                                  <span className="text-[11px] font-normal text-[#645C50]">
                                    · {d.title ? TITLE_META[d.title].label : TIER_META[d.tier].shortLabel}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#645C50]">
                                  {getRealmDisplay(d.realm, d.stage)} · {CLASS_META[d.classType].label}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAssignDisciple(d.id, 'meditate')}
                              className="px-2.5 py-1 rounded text-xs text-[#645C50] hover:text-[#B5332A] hover:bg-[#EAE3D2] transition-colors whitespace-nowrap shrink-0"
                            >
                              撤回
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#645C50]">
                        当前无人驻守，从下方指派或前往门人名录一键批量调配。
                      </p>
                    )}

                    {assignedHere.length < workerCap && availableToAssign.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#221F1A]/10">
                        <div className="text-xs text-[#645C50]">调派门人前来驻守：</div>
                        <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                          {availableToAssign.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => onAssignDisciple(d.id, selectedBuilding)}
                              className="px-3 py-2 rounded-lg bg-[#EAE3D2]/70 hover:bg-[#DFD6C0] border border-[#221F1A]/10 flex items-center justify-between text-xs transition-colors"
                            >
                              <span className="text-[#1E1B16] font-medium truncate">
                                {d.name} · {TIER_META[d.tier].shortLabel} · {CLASS_META[d.classType].label}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#267262] font-medium shrink-0 ml-2 whitespace-nowrap">
                                <Check className="w-3.5 h-3.5" /> 调入
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 2: SECT RANK & SEASONAL ECONOMY */}
      {subTab === 'rank' && (
        <section className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-xl font-bold text-[#1E1B16] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#B58225]" />
                <span>宗门品阶晋升之路</span>
              </h2>
              <span className="text-xs text-[#267262] font-medium">
                当前：{currentRank.name}
              </span>
            </div>

            <div className="space-y-2.5">
              {SECT_RANKS.map((rank, idx) => {
                const reached = idx <= state.rankIndex;
                const isNext = idx === state.rankIndex + 1;
                return (
                  <div
                    key={rank.name}
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums ${
                      reached
                        ? 'bg-[#E5F0EC] border-[#267262]/35 text-[#17362F]'
                        : isNext
                          ? 'bg-white border-[#B58225]/55 text-[#1E1B16]'
                          : 'bg-white/50 border-[#221F1A]/10 text-[#7A7163]'
                    }`}
                  >
                    <span className="font-serif font-bold">
                      0{idx + 1}. {rank.name}
                    </span>
                    <span className="text-xs font-mono">
                      需 声望 ≥ {rank.prestigeReq} · 大殿 Lv.{rank.hallReq} · 气运系数 ×
                      {(SECT_RANK_LUCK_COEFF[idx] ?? 1).toFixed(1)}
                    </span>
                    <span className="text-xs font-medium">
                      {reached ? '已达成' : isNext ? '下一目标' : '未解锁'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#1E1B16] flex items-center gap-2 border-b border-[#221F1A]/12 pb-3">
              <Sparkles className="w-5 h-5 text-[#267262]" />
              <span>宗门每季收支与编制总览</span>
            </h2>
            <dl className="space-y-3 text-sm tabular-nums">
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">灵脉矿洞季产</dt>
                <dd className="font-mono font-semibold text-[#B58225]">
                  +{rates.stonesPerSeason} 灵石 / 季
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">聚灵药园季产</dt>
                <dd className="font-mono font-semibold text-[#267262]">
                  +{rates.herbsPerSeason} 灵草 / 季
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">大殿与圣子圣女声望</dt>
                <dd className="font-mono font-semibold text-[#B5332A]">
                  +{rates.prestigePerSeason} 声望 / 季
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">全宗护山总战力</dt>
                <dd className="font-mono font-semibold text-[#1E1B16]">{totalPower}</dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">门人总编制（8 + 大殿×20）</dt>
                <dd className="font-mono font-semibold text-[#1E1B16]">
                  {state.disciples.length}/{discipleCap} 人
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">杂役 / 外门 / 内门（4:3:3）</dt>
                <dd className="font-mono font-semibold text-[#267262]">
                  {servantCount}/{tierCaps.servant} · {outerCount}/{tierCaps.outer} · {innerCount}/{tierCaps.inner}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">护法长老（战力自动替补）</dt>
                <dd className="font-mono font-semibold text-[#9A6B16]">
                  {elderCount}/{getElderCap(state)} 位 · 圣子圣女各 1 位
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#221F1A]/8">
                <dt className="text-[#595146]">门派气运（忠×人×阶×诸峰-损）</dt>
                <dd className="font-mono font-semibold text-[#9A6B16]">
                  {sectLuck.currentLuck}
                  <span
                    className={`text-xs ml-1.5 ${
                      sectLuck.peakHarmonyCoeff >= 1 ? 'text-[#1F6556]' : 'text-[#B5332A]'
                    }`}
                  >
                    (诸峰×{sectLuck.peakHarmonyCoeff.toFixed(2)})
                  </span>
                  {sectLuck.penalty > 0 && (
                    <span className="text-[#B5332A] text-xs ml-1.5">(-{sectLuck.penalty}损)</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#595146]">宗主飞升目标</dt>
                <dd className="font-mono font-semibold text-[#B5332A]">
                  {REALM_DATA[state.patriarch.realm].name}
                  {state.patriarch.ascended ? ' · 已飞升' : ` · 破境率 ${patriarchChancePct}%`}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={onOpenAscensionModal}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1B2623] hover:bg-[#24342F] text-[#F4EFE4] text-sm font-semibold transition-colors whitespace-nowrap"
            >
              查看宗主飞升与气运明细
            </button>
          </div>
        </section>
      )}

      {/* SUBTAB 2: SECT PEAKS, PEAK MASTERS & INTER-PEAK DRAMA */}
      {subTab === 'peaks' && (
        <SectPeaksView
          state={state}
          onOpenTournamentModal={onOpenPeakTournamentModal}
          onAssignDisciplePeak={onAssignDisciplePeak}
          onMediateRelation={onMediatePeakRelation}
          onInspectDisciple={onInspectDisciple}
        />
      )}
    </div>
  );
}
