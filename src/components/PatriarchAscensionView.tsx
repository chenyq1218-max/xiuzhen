import {
  AlertTriangle,
  Award,
  Crown,
  HeartPulse,
  Mountain,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  LUCK_PENALTY_BETRAYAL,
  LUCK_PENALTY_DEATH,
  PATRIARCH_REALM_CONFIG,
  PEAK_CONFIGS,
  REALM_DATA,
  SEASONS,
  SECT_RANKS,
  SECT_RANK_LUCK_COEFF,
  SPECIAL_DESTINIES,
} from '../cultivation/data';
import {
  computeSectLuck,
  getEffectiveMaxAge,
  getPatriarchBreakthroughChance,
  getPeakRelationMeta,
  getPeakRelations,
  getRealmDisplay,
} from '../cultivation/engine';
import { createPatriarchPortrait } from '../cultivation/portrait';
import { RealmIndex, SectGameState } from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface PatriarchAscensionViewProps {
  state: SectGameState;
  onAttemptBreakthrough: () => void;
  onOfferPillToPatriarch: (pillType: 'tribulation' | 'enlightenment') => void;
  onGoToMortalMirror: () => void;
  onInspectDisciple: (discipleId: string) => void;
  onGoToMap: () => void;
}

const REALM_STEPS: RealmIndex[] = [0, 1, 2, 3, 4, 5];

export function PatriarchAscensionView({
  state,
  onAttemptBreakthrough,
  onOfferPillToPatriarch,
  onGoToMortalMirror,
  onInspectDisciple,
  onGoToMap,
}: PatriarchAscensionViewProps) {
  const p = state.patriarch;
  const luck = computeSectLuck(state);
  const chance = getPatriarchBreakthroughChance(state);
  const chancePct = Math.round(chance * 100);
  const realmCfg = PATRIARCH_REALM_CONFIG[p.realm];
  const nextRealmName = p.realm < 5 ? REALM_DATA[(p.realm + 1) as RealmIndex].name : '飞升仙尊';
  const expPct = p.maxExp > 0 ? Math.min(100, Math.round((p.exp / p.maxExp) * 100)) : 100;
  const luckProgressPct =
    realmCfg.targetLuck > 0
      ? Math.min(100, Math.round((luck.currentLuck / realmCfg.targetLuck) * 100))
      : 100;
  const canBreakthrough = !p.ascended && p.realm < 5 && p.exp >= p.maxExp;

  const agingRisks = state.disciples
    .filter((d) => d.realm < 5 && getEffectiveMaxAge(d) - d.age <= 14)
    .sort((a, b) => getEffectiveMaxAge(a) - a.age - (getEffectiveMaxAge(b) - b.age));

  const loyaltyRisks = state.disciples
    .filter(
      (d) =>
        d.loyalty <= 62 ||
        ((d.specialDestiny === 'rebel_bone' || d.specialDestiny === 'demonic_seed') &&
          !d.title &&
          d.loyalty <= 75)
    )
    .sort((a, b) => a.loyalty - b.loyalty);

  const relevantRecords = (state.sectLogs ?? state.chronicle)
    .filter(
      (entry) =>
        entry.text.includes('宗主') ||
        entry.text.includes('飞升') ||
        entry.text.includes('坐化') ||
        entry.text.includes('叛逃') ||
        entry.text.includes('突破至') ||
        entry.text.includes('正式晋升为')
    )
    .slice(0, 18);

  const patriarchPortrait = createPatriarchPortrait(state.patriarchName);

  return (
    <div className="space-y-5">
      {/* HERO: Patriarch Ascension Sanctuary */}
      <section className="paper-surface rounded-2xl border border-[#C7B692]/60 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#182320] via-[#20302B] to-[#182320] px-6 py-5 text-[#F4EFE4] border-b border-[#D4A74F]/30">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            {/* Patriarch Portrait */}
            <div className="w-24 h-32 sm:w-28 sm:h-36 rounded-xl overflow-hidden border-2 border-[#DFBA69]/75 shadow-lg shrink-0 bg-[#1B2623]">
              <DisciplePortrait
                name={state.patriarchName}
                gender="男"
                portrait={patriarchPortrait}
                realm={p.realm}
                isPatriarch
              />
            </div>

            {/* Patriarch Identity & Action */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.22em] text-[#E6C782]">
                    <Crown className="w-3.5 h-3.5" />
                    <span>核心追求目标 · 宗主飞升</span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#FAF6EC] mt-1">
                    掌门 {state.patriarchName}
                    <span className="text-base sm:text-lg font-normal text-[#E6C782] ml-2.5">
                      {REALM_DATA[p.realm].name} · {realmCfg.title}
                    </span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[#D1D6CF] mt-1">
                    {realmCfg.breakthroughNote}
                  </p>
                </div>

                {p.ascended ? (
                  <div className="px-4 py-2 rounded-xl bg-[#267262]/30 border border-[#6CC4AD]/40 text-right">
                    <div className="font-serif text-sm font-bold text-[#A5F3DC]">已白日飞升</div>
                    <div className="font-mono text-[11px] text-[#D7ECE5] tabular-nums">
                      太初 {p.ascendedYear ?? state.year} 年证道仙尊
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBreakthrough}
                    onClick={onAttemptBreakthrough}
                    className={`px-5 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      canBreakthrough
                        ? 'bg-[#B5332A] hover:bg-[#992921] text-white shadow-lg border border-[#F3D79B]/50'
                        : 'bg-white/10 text-[#9DA7A2] border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {p.realm === 4
                      ? `引动九天飞升雷劫（成功率 ${chancePct}%）`
                      : `宗主渡劫破境 · 冲击${nextRealmName}（${chancePct}%）`}
                  </button>
                )}
              </div>

              {/* Exp Feedback Progress Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#E3DEC9] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#E6C782]" />
                    <span>宗主修为（主要靠弟子升级反哺，亦可共入尘缘镜悟道或吞服六/七阶仙丹精进）</span>
                  </span>
                  <span className="font-mono font-semibold text-[#F4D99B] tabular-nums">
                    {p.ascended ? '圆满飞升' : `${p.exp} / ${p.maxExp} (${expPct}%)`}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-black/35 overflow-hidden border border-white/10">
                  <div
                    className={`h-full transition-all duration-300 ${
                      canBreakthrough || p.ascended ? 'bg-[#D9554A]' : 'bg-[#48A88F]'
                    }`}
                    style={{ width: `${expPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#B9C2BC] flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span>
                    反哺细则：弟子每晋升一个小境界反哺 +28~116 修为；每成功突破一个大境界反哺 +165~465 修为。
                  </span>
                  {!p.ascended && (
                    <div className="flex flex-wrap items-center gap-2">
                      {(state.resources.tribulationPills ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onOfferPillToPatriarch('tribulation')}
                          className="px-2.5 py-1 rounded-md bg-[#B58225] hover:bg-[#996B1B] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                        >
                          吞服渡劫仙丹 ({state.resources.tribulationPills})
                        </button>
                      )}
                      {(state.resources.enlightenmentPills ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onOfferPillToPatriarch('enlightenment')}
                          className="px-2.5 py-1 rounded-md bg-[#B5332A] hover:bg-[#992921] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                        >
                          吞服悟道圣丹 ({state.resources.enlightenmentPills})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onGoToMortalMirror}
                        className="px-2.5 py-1 rounded-md bg-white/12 hover:bg-white/20 text-[#E8CA83] border border-[#E6C782]/35 text-[11px] font-semibold transition-colors whitespace-nowrap"
                      >
                        携徒入尘缘镜悟道
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6-Stage Realm Ascension Ladder */}
        <div className="p-5 sm:p-6 bg-[#F4EFE4]">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {REALM_STEPS.map((rIdx) => {
              const reached = rIdx < p.realm || (rIdx === 5 && p.ascended);
              const current = rIdx === p.realm && !p.ascended;
              const cfg = PATRIARCH_REALM_CONFIG[rIdx];
              return (
                <div
                  key={rIdx}
                  className={`p-3 rounded-xl border text-center space-y-1 transition-colors tabular-nums ${
                    reached
                      ? 'bg-[#E5F0EC] border-[#267262]/40 text-[#17362F]'
                      : current
                        ? 'bg-white border-[#B5332A]/60 text-[#B5332A] shadow-sm'
                        : 'bg-white/55 border-[#221F1A]/10 text-[#867C6D]'
                  }`}
                >
                  <div className="font-mono text-[10px]">第 0{rIdx + 1} 境</div>
                  <div className="font-serif text-base font-bold">{REALM_DATA[rIdx].name}</div>
                  <div className="text-[11px] font-mono">
                    {rIdx === 5
                      ? reached
                        ? '已飞升'
                        : '终极目标'
                      : reached
                        ? '已证道'
                        : `推荐气运 ${cfg.targetLuck}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CORE TWO-COLUMN QI LUCK & DIAGNOSTICS DASHBOARD */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 7 COLS: Sect Qi Luck Formula & Risk Diagnostics */}
        <div className="lg:col-span-7 space-y-5">
          {/* Sect Qi Luck Breakdown Card */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-xl font-bold text-[#1E1B16] flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#B58225]" />
                <span>门派气运推演台</span>
              </h2>
              <span className="font-mono text-lg font-bold text-[#9A6B16] tabular-nums">
                当前气运：{luck.currentLuck}
              </span>
            </div>

            {/* Visual Formula Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
              <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12">
                <div className="text-[11px] text-[#645C50]">平均忠诚度</div>
                <div className="font-mono text-lg font-bold text-[#267262] mt-0.5">
                  {luck.avgLoyalty}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12">
                <div className="text-[11px] text-[#645C50]">在籍弟子数</div>
                <div className="font-mono text-lg font-bold text-[#1E1B16] mt-0.5">
                  × {luck.discipleCount} 人
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12">
                <div className="text-[11px] text-[#645C50]">门派等级系数</div>
                <div className="font-mono text-lg font-bold text-[#9A6B16] mt-0.5">
                  × {luck.rankCoeff.toFixed(1)}
                </div>
                <div className="text-[10px] text-[#7A7163] truncate">
                  {SECT_RANKS[state.rankIndex].name}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12">
                <div className="text-[11px] text-[#645C50]">诸峰气运系数</div>
                <div
                  className={`font-mono text-lg font-bold mt-0.5 ${
                    luck.peakHarmonyCoeff > 1
                      ? 'text-[#1F6556]'
                      : luck.peakHarmonyCoeff < 1
                        ? 'text-[#B5332A]'
                        : 'text-[#9A6B16]'
                  }`}
                >
                  × {luck.peakHarmonyCoeff.toFixed(2)}
                </div>
                <div className="text-[10px] text-[#7A7163] truncate">
                  {luck.peakLuckDelta >= 0 ? `+${luck.peakLuckDelta}` : luck.peakLuckDelta} 气运
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/80 border border-[#221F1A]/12 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-[#645C50]">亡故 / 叛逃损耗</div>
                <div
                  className={`font-mono text-lg font-bold mt-0.5 ${
                    luck.penalty > 0 ? 'text-[#B5332A]' : 'text-[#267262]'
                  }`}
                >
                  -{luck.penalty}
                </div>
                <div className="text-[10px] text-[#7A7163]">
                  坐化 {state.deathCount} · 叛逃 {state.betrayalCount}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EFE9DA] border border-[#221F1A]/10 text-xs sm:text-sm font-mono text-[#2B261F] tabular-nums">
              门派气运 = {luck.avgLoyalty}（忠诚）× {luck.discipleCount}（人数）×{' '}
              {luck.rankCoeff.toFixed(1)}（品阶）× {luck.peakHarmonyCoeff.toFixed(2)}（诸峰关系） -{' '}
              {luck.penalty}（损耗） = <strong className="text-[#9A6B16]">{luck.currentLuck}</strong>
            </div>

            {/* Inter-Peak Qi Luck Resonance Summary */}
            <div className="rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 space-y-2.5 text-xs tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#221F1A]/8 pb-2">
                <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                  <Mountain className="w-4 h-4 text-[#267262]" />
                  <span>诸峰关系气运共振 · {luck.peakHarmonyLabel}</span>
                </span>
                <span
                  className={`font-mono font-bold ${
                    luck.peakHarmonyTone === 'jade'
                      ? 'text-[#1F6556]'
                      : luck.peakHarmonyTone === 'crimson'
                        ? 'text-[#B5332A]'
                        : luck.peakHarmonyTone === 'amber'
                          ? 'text-[#C2591A]'
                          : 'text-[#9A6B16]'
                  }`}
                >
                  系数 ×{luck.peakHarmonyCoeff.toFixed(2)}（
                  {luck.peakLuckDelta >= 0 ? `+${luck.peakLuckDelta}` : luck.peakLuckDelta} 点）
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#595146]">
                <span>
                  盟峰/相惜：<strong className="font-mono text-[#1F6556]">{luck.alliedPairCount}</strong> 组
                </span>
                <span>
                  暗潮/死敌：<strong className="font-mono text-[#B5332A]">{luck.hostilePairCount}</strong> 组
                </span>
                <span>
                  在任峰主：<strong className="font-mono text-[#9A6B16]">{luck.seatedPeakMasters}/4</strong> 位（+
                  {Math.round(luck.peakMasterLuckPct * 100)}%）
                </span>
                {luck.patternBonusPct !== 0 && (
                  <span>
                    格局额外：
                    <strong
                      className={`font-mono ${
                        luck.patternBonusPct > 0 ? 'text-[#1F6556]' : 'text-[#B5332A]'
                      }`}
                    >
                      {luck.patternBonusPct > 0
                        ? `+${Math.round(luck.patternBonusPct * 100)}%`
                        : `${Math.round(luck.patternBonusPct * 100)}%`}
                    </strong>
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 pt-1">
                {getPeakRelations(state).map((rel) => {
                  const rMeta = getPeakRelationMeta(rel.affinity);
                  return (
                    <div
                      key={rel.key}
                      className="flex items-center justify-between gap-2 text-[11px] py-0.5 border-b border-[#221F1A]/6 last:border-b-0"
                    >
                      <span className="text-[#2B261F] truncate">
                        {PEAK_CONFIGS[rel.peakA].shortName} × {PEAK_CONFIGS[rel.peakB].shortName} ·{' '}
                        <span style={{ color: rMeta.colorHex }}>{rMeta.label}</span>
                      </span>
                      <span
                        className="font-mono font-semibold shrink-0"
                        style={{ color: rMeta.colorHex }}
                      >
                        {rMeta.luckLabel}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#645C50]">
                <span>
                  生死盟峰 +6% · 惺惺相惜 +3% · 暗潮涌动 -4% · 宿世死敌 -8%（四峰同心再 +10%，内斗分裂再 -8%）。
                </span>
                <button
                  type="button"
                  onClick={onGoToMap}
                  className="text-[#1F6556] hover:text-[#B5332A] font-semibold underline underline-offset-2 whitespace-nowrap"
                >
                  前往诸峰调停解怨
                </button>
              </div>
            </div>

            {/* Breakthrough Probability Meter */}
            {!p.ascended && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm tabular-nums">
                  <span className="font-semibold text-[#1E1B16]">
                    冲击【{nextRealmName}】当前渡劫成功率
                  </span>
                  <span className="font-mono">
                    <strong className="text-base text-[#B5332A]">{chancePct}%</strong>
                    <span className="text-xs text-[#645C50] ml-2">
                      （推荐气运 {realmCfg.targetLuck} 可达约 95% 上限）
                    </span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E5DEC9] overflow-hidden">
                  <div
                    className="h-full bg-[#B58225] transition-all duration-300"
                    style={{ width: `${luckProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 pt-2 border-t border-[#221F1A]/10 text-xs text-[#595146] leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-[#B5332A] shrink-0 mt-0.5" />
              <span>
                气运损折铁律：每有一名弟子寿元耗尽坐化，门派气运永久折损{' '}
                <strong className="text-[#B5332A]">-{LUCK_PENALTY_DEATH}</strong>
                ；每有一名低忠心弟子叛逃出宗，气运骤降{' '}
                <strong className="text-[#B5332A]">-{LUCK_PENALTY_BETRAYAL}</strong>
                。广纳贤才、赐丹延寿、晋升门派品阶乃是飞升正道。
              </span>
            </div>
          </section>

          {/* Live Qi Luck Risk Diagnostics */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B5332A]" />
                <span>气运隐患实时排查</span>
              </h2>
              <span className="text-xs font-mono text-[#645C50] tabular-nums">
                寿元预警 {agingRisks.length} 人 · 忠心预警 {loyaltyRisks.length} 人
              </span>
            </div>

            {agingRisks.length === 0 && loyaltyRisks.length === 0 ? (
              <p className="text-sm text-[#267262] py-3">
                当前门下众弟子寿元充沛、忠心稳固，暂无坐化或叛逃折损气运之忧。
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Aging Risks */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#B5332A] flex items-center gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>寿元垂危（建议赐予延寿丹）</span>
                  </div>
                  {agingRisks.length === 0 ? (
                    <p className="text-xs text-[#7A7163]">暂无临近大限的弟子。</p>
                  ) : (
                    <div className="space-y-2">
                      {agingRisks.slice(0, 5).map((d) => {
                        const remain = Math.max(0, getEffectiveMaxAge(d) - d.age);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => onInspectDisciple(d.id)}
                            className="w-full p-2.5 rounded-lg bg-white/80 hover:bg-white border border-[#B5332A]/25 flex items-center justify-between gap-2 text-left transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-8 h-10 rounded overflow-hidden shrink-0 border border-[#221F1A]/15">
                                <DisciplePortrait
                                  name={d.name}
                                  gender={d.gender}
                                  classType={d.classType}
                                  portrait={d.portrait}
                                  realm={d.realm}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#1E1B16] truncate">
                                  {d.name}
                                </div>
                                <div className="text-[11px] text-[#645C50]">
                                  {getRealmDisplay(d.realm, d.stage)}
                                </div>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold text-[#B5332A] shrink-0 tabular-nums">
                              余 {remain} 年
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Loyalty Risks */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9A6B16] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>忠心偏低 / 叛逃风险</span>
                  </div>
                  {loyaltyRisks.length === 0 ? (
                    <p className="text-xs text-[#7A7163]">暂无低忠诚易叛逃弟子。</p>
                  ) : (
                    <div className="space-y-2">
                      {loyaltyRisks.slice(0, 5).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onInspectDisciple(d.id)}
                          className="w-full p-2.5 rounded-lg bg-white/80 hover:bg-white border border-[#B58225]/35 flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-10 rounded overflow-hidden shrink-0 border border-[#221F1A]/15">
                              <DisciplePortrait
                                name={d.name}
                                gender={d.gender}
                                classType={d.classType}
                                portrait={d.portrait}
                                realm={d.realm}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#1E1B16] truncate">
                                {d.name}
                                {d.specialDestiny && (
                                  <span
                                    className="font-normal ml-1"
                                    style={{
                                      color: SPECIAL_DESTINIES[d.specialDestiny].colorHex,
                                    }}
                                  >
                                    · {SPECIAL_DESTINIES[d.specialDestiny].name}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#645C50]">
                                {getRealmDisplay(d.realm, d.stage)}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#B5332A] shrink-0 tabular-nums">
                            忠 {d.loyalty}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT 5 COLS: Sect Rank Coefficients & Ascension Log */}
        <div className="lg:col-span-5 space-y-5">
          {/* Rank Multiplier Table */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#B58225]" />
                <span>门派等级气运系数</span>
              </h2>
              <button
                type="button"
                onClick={onGoToMap}
                className="text-xs text-[#267262] font-medium hover:underline whitespace-nowrap"
              >
                前往仙山建设
              </button>
            </div>

            <div className="space-y-2 tabular-nums">
              {SECT_RANKS.map((rank, idx) => {
                const isCurrent = idx === state.rankIndex;
                const reached = idx <= state.rankIndex;
                return (
                  <div
                    key={rank.name}
                    className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs sm:text-sm ${
                      isCurrent
                        ? 'bg-[#FFF9ED] border-[#B58225]/60 text-[#1E1B16] font-semibold'
                        : reached
                          ? 'bg-[#E5F0EC] border-[#267262]/30 text-[#17362F]'
                          : 'bg-white/55 border-[#221F1A]/10 text-[#7A7163]'
                    }`}
                  >
                    <span className="font-serif">
                      0{idx + 1}. {rank.name}
                    </span>
                    <span className="font-mono text-xs">
                      气运系数 <strong className="text-[#9A6B16]">×{(SECT_RANK_LUCK_COEFF[idx] ?? 1).toFixed(1)}</strong>
                    </span>
                    <span className="text-[11px] font-mono">
                      {isCurrent ? '当前品阶' : reached ? '已越过' : `声望${rank.prestigeReq}/殿Lv.${rank.hallReq}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Ascension & Qi Luck History */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 shadow-xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-[#B5332A]" />
                <span>宗主反哺与气运史录</span>
              </h2>
              <span className="text-[11px] font-mono text-[#645C50] tabular-nums">
                共 {relevantRecords.length} 条
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
              {relevantRecords.length === 0 ? (
                <p className="text-xs text-[#7A7163] py-6 text-center">
                  培育门下弟子突破晋境，即可在此见证宗主修为反哺与飞升之路。
                </p>
              ) : (
                relevantRecords.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-baseline gap-2.5 text-xs leading-relaxed py-1.5 border-b border-[#221F1A]/6 last:border-b-0"
                  >
                    <span className="font-mono text-[11px] text-[#7A7163] shrink-0 tabular-nums">
                      {entry.year}年{SEASONS[entry.season]}
                    </span>
                    <span
                      className={
                        entry.category === 'BREAKTHROUGH'
                          ? 'text-[#267262] font-medium'
                          : entry.category === 'CRISIS'
                            ? 'text-[#9E2A22] font-medium'
                            : 'text-[#2B261F]'
                      }
                    >
                      {entry.text}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
