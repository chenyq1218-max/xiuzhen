import { Sparkles, UserCheck, UserMinus, X } from 'lucide-react';
import {
  CLASS_META,
  SPECIAL_DESTINIES,
  TIER_META,
} from '../cultivation/data';
import { getDiscipleCap, getTierCaps } from '../cultivation/engine';
import { CandidateRecruit, DiscipleTier, RootGrade, SectGameState } from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface AnnualRecruitmentModalProps {
  open: boolean;
  state: SectGameState;
  onTestOne: (candidateId: string) => void;
  onTestAll: () => void;
  onAdmit: (candidateId: string, tier: DiscipleTier) => void;
  onReject: (candidateId: string) => void;
  onClose: (dismissRemaining?: boolean) => void;
}

const ROOT_AURA_META: Record<
  RootGrade,
  { auraText: string; accentClass: string; surfaceClass: string; recommendedTier: DiscipleTier }
> = {
  天灵根: {
    auraText: '紫气冲霄 · 灵碑共鸣',
    accentClass: 'text-[#B5332A]',
    surfaceClass: 'bg-[#FDF1EE] border-[#B5332A]/40',
    recommendedTier: 'inner',
  },
  单灵根: {
    auraText: '鎏金华光 · 破云而起',
    accentClass: 'text-[#9A6B16]',
    surfaceClass: 'bg-[#FCF7E8] border-[#B58225]/45',
    recommendedTier: 'inner',
  },
  双灵根: {
    auraText: '湛蓝清光 · 灵韵流转',
    accentClass: 'text-[#1F6556]',
    surfaceClass: 'bg-[#EAF4F0] border-[#267262]/35',
    recommendedTier: 'outer',
  },
  三灵根: {
    auraText: '淡青微芒 · 气息尚稳',
    accentClass: 'text-[#4B5E63]',
    surfaceClass: 'bg-[#F2F4F3] border-[#221F1A]/15',
    recommendedTier: 'servant',
  },
  伪灵根: {
    auraText: '灰白微光 · 五灵驳杂',
    accentClass: 'text-[#6E6558]',
    surfaceClass: 'bg-[#F4F0E6] border-[#221F1A]/15',
    recommendedTier: 'servant',
  },
};

const TIER_CHOICES: DiscipleTier[] = ['servant', 'outer', 'inner'];

export function AnnualRecruitmentModal({
  open,
  state,
  onTestOne,
  onTestAll,
  onAdmit,
  onReject,
  onClose,
}: AnnualRecruitmentModalProps) {
  if (!open) return null;

  const discipleCap = getDiscipleCap(state);
  const tierCaps = getTierCaps(state);
  const tierCounts: Record<DiscipleTier, number> = {
    servant: state.disciples.filter((d) => d.tier === 'servant').length,
    outer: state.disciples.filter((d) => d.tier === 'outer').length,
    inner: state.disciples.filter((d) => d.tier === 'inner').length,
  };
  const totalFull = state.disciples.length >= discipleCap;
  const untestedCount = state.candidates.filter((c) => !c.tested).length;

  const renderCandidateCard = (cand: CandidateRecruit) => {
    const classInfo = CLASS_META[cand.classType];
    const aura = ROOT_AURA_META[cand.rootGrade];
    const canAfford = state.resources.spiritStones >= cand.recruitCost;
    const destinyInfo = cand.specialDestiny ? SPECIAL_DESTINIES[cand.specialDestiny] : null;

    return (
      <div
        key={cand.id}
        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
          !cand.tested
            ? 'bg-white/80 border-[#221F1A]/15'
            : !cand.hasSpiritRoot
              ? 'bg-[#ECE6D8]/80 border-[#221F1A]/15'
              : aura.surfaceClass
        }`}
      >
        {/* Top identity row */}
        <div className="flex items-start gap-3">
          <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 border border-[#221F1A]/18 bg-[#22312D]">
            <DisciplePortrait
              name={cand.name}
              gender={cand.gender}
              classType={cand.classType}
              portrait={cand.portrait}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif text-base font-bold text-[#1E1B16]">{cand.name}</span>
                <span className="text-xs text-[#645C50]">
                  {cand.gender} · {cand.age}岁
                </span>
              </div>
              {cand.tested ? (
                cand.hasSpiritRoot ? (
                  <span className={`text-xs font-bold ${aura.accentClass}`}>
                    {cand.element}系 · {cand.rootGrade}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#7A7163]">凡胎无灵根</span>
                )
              ) : (
                <span className="text-xs font-medium text-[#7A7163]">待测灵根</span>
              )}
            </div>

            <div className="text-xs text-[#595146]">
              志向：{classInfo.label}
              {cand.tested && cand.hasSpiritRoot && (
                <>
                  {' '}
                  · 推荐入{' '}
                  <strong className="text-[#1E1B16]">
                    {TIER_META[aura.recommendedTier].shortLabel}
                  </strong>
                  {' '}· 安家费{' '}
                  <strong className="font-mono text-[#9A6B16] tabular-nums">
                    {cand.recruitCost} 灵石
                  </strong>
                </>
              )}
            </div>

            <p className="text-xs text-[#4A443A] leading-relaxed">{cand.intro}</p>
          </div>
        </div>

        {/* Spirit-Root Test Result Area */}
        {!cand.tested ? (
          <div className="pt-2.5 border-t border-[#221F1A]/10 flex items-center justify-between gap-2">
            <span className="text-xs text-[#6B6254]">尚未触碰测灵碑，灵根与命格未显</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onReject(cand.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs text-[#645C50] hover:text-[#B5332A] hover:bg-[#EAE3D2] transition-colors whitespace-nowrap"
              >
                劝退
              </button>
              <button
                type="button"
                onClick={() => onTestOne(cand.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1B2623] hover:bg-[#273833] text-[#F4EFE4] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E6C782]" />
                <span>测灵根</span>
              </button>
            </div>
          </div>
        ) : !cand.hasSpiritRoot ? (
          <div className="pt-2.5 border-t border-[#221F1A]/12 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#6B6254]">
              <strong className="text-[#453F36]">测灵碑黯淡无光：</strong>
              此子并无修仙灵根，难以引气入体。
            </div>
            <button
              type="button"
              onClick={() => onReject(cand.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F7F3EA] border border-[#221F1A]/20 text-xs font-medium text-[#453F36] transition-colors whitespace-nowrap"
            >
              <UserMinus className="w-3.5 h-3.5" />
              <span>婉拒下山 (声望+2)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 pt-2.5 border-t border-[#221F1A]/12">
            <div className="space-y-1 text-xs">
              <div className={`font-serif font-semibold ${aura.accentClass}`}>
                测灵异象：{aura.auraText}
              </div>
              <div className="text-[#453F36]">
                词条：{cand.traits.map((t) => `${t.name}（${t.effectText}）`).join(' · ')}
              </div>
              {destinyInfo && (
                <div className="font-medium" style={{ color: destinyInfo.colorHex }}>
                  特殊命格【{destinyInfo.name}】：{destinyInfo.summary}
                </div>
              )}
            </div>

            {/* Tier admission buttons */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {TIER_CHOICES.map((tier) => {
                  const tierFull = tierCounts[tier] >= tierCaps[tier];
                  const disabled = totalFull || tierFull || !canAfford;
                  const isRecommended = aura.recommendedTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={disabled}
                      onClick={() => onAdmit(cand.id, tier)}
                      title={
                        totalFull
                          ? '宗门总编制已满'
                          : tierFull
                            ? `${TIER_META[tier].label}编制已满`
                            : !canAfford
                              ? `灵石不足（需 ${cand.recruitCost}）`
                              : `录为${TIER_META[tier].label}`
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        disabled
                          ? 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                          : isRecommended
                            ? 'bg-[#267262] hover:bg-[#1D5B4E] text-white'
                            : 'bg-white/90 hover:bg-white border border-[#221F1A]/20 text-[#1E1B16]'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>
                        入{TIER_META[tier].shortLabel}
                        {tierFull ? '(满)' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onReject(cand.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs text-[#645C50] hover:text-[#B5332A] hover:bg-white/70 transition-colors whitespace-nowrap"
              >
                不录
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121A18]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="paper-surface w-full max-w-5xl max-h-[92vh] rounded-2xl border-2 border-[#C7B692]/75 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#1B2623] text-[#F4EFE4] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#D4A74F]/35 shrink-0">
          <div>
            <div className="text-[11px] font-mono tracking-[0.2em] text-[#E6C782]">
              太初 {state.year} 年 · 年度开山收徒大典
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold mt-0.5">
              接引山门 · 测灵选拔大典
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {untestedCount > 0 && (
              <button
                type="button"
                onClick={onTestAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B58225] hover:bg-[#9B6E1D] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>一键全员测灵 ({untestedCount}人)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose(false)}
              aria-label="暂离大典"
              className="p-2 rounded-lg text-[#C8CEC8] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Quota & Instruction Strip */}
        <div className="px-5 sm:px-6 py-3 bg-[#EFE9DA] border-b border-[#221F1A]/12 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs tabular-nums shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[#1E1B16]">
            <span>
              总编制 <strong>{state.disciples.length}/{discipleCap}</strong>
            </span>
            <span>
              杂役 <strong className={tierCounts.servant >= tierCaps.servant ? 'text-[#B5332A]' : 'text-[#267262]'}>{tierCounts.servant}/{tierCaps.servant}</strong>
            </span>
            <span>
              外门 <strong className={tierCounts.outer >= tierCaps.outer ? 'text-[#B5332A]' : 'text-[#267262]'}>{tierCounts.outer}/{tierCaps.outer}</strong>
            </span>
            <span>
              内门 <strong className={tierCounts.inner >= tierCaps.inner ? 'text-[#B5332A]' : 'text-[#267262]'}>{tierCounts.inner}/{tierCaps.inner}</strong>
            </span>
            <span>
              灵石 <strong className="text-[#9A6B16]">{state.resources.spiritStones}</strong>
            </span>
          </div>
          <span className="text-[#645C50]">
            先触碰测灵碑验明灵根，再亲定录为杂役 / 外门 / 内门或不予录入
          </span>
        </div>

        {/* Candidates Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
          {state.candidates.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="font-serif text-xl font-bold text-[#1E1B16]">
                本届开山收徒大典已圆满落幕
              </div>
              <p className="text-sm text-[#645C50]">
                今年所有求道少年皆已测灵决断完毕，待来年春季将再启山门迎新。
              </p>
              <button
                type="button"
                onClick={() => onClose(false)}
                className="px-5 py-2.5 rounded-lg bg-[#267262] hover:bg-[#1E5C4F] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                返回仙山治理
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {state.candidates.map(renderCandidateCard)}
            </div>
          )}
        </div>

        {/* Footer */}
        {state.candidates.length > 0 && (
          <div className="px-5 sm:px-6 py-3.5 bg-[#EFE9DA] border-t border-[#221F1A]/12 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-[#595146] tabular-nums">
              尚余 <strong>{state.candidates.length}</strong> 位候补（未测灵{' '}
              <strong>{untestedCount}</strong> 位） · 暂离后仍可随时在「接引山门」继续选拔
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onClose(true)}
                className="px-3.5 py-2 rounded-lg border border-[#221F1A]/20 text-xs sm:text-sm text-[#645C50] hover:text-[#B5332A] hover:bg-white/70 transition-colors whitespace-nowrap"
              >
                遣散余众并结束
              </button>
              <button
                type="button"
                onClick={() => onClose(false)}
                className="px-4 py-2 rounded-lg bg-[#1B2623] hover:bg-[#263631] text-[#F4EFE4] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                暂离大典（留候山门）
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
