import { Crown, ShieldAlert, Sparkles, X, Zap } from 'lucide-react';
import {
  LUCK_PENALTY_BETRAYAL,
  LUCK_PENALTY_DEATH,
  PATRIARCH_REALM_CONFIG,
  REALM_DATA,
  SECT_RANKS,
} from '../cultivation/data';
import { computeSectLuck, getPatriarchBreakthroughChance } from '../cultivation/engine';
import { RealmIndex, SectGameState } from '../cultivation/types';

interface PatriarchAscensionModalProps {
  open: boolean;
  state: SectGameState;
  onClose: () => void;
  onAttemptBreakthrough: () => void;
  onAcknowledgeAscension: () => void;
  onReturnTitle: () => void;
}

const REALM_STEPS: RealmIndex[] = [0, 1, 2, 3, 4, 5];

export function PatriarchAscensionModal({
  open,
  state,
  onClose,
  onAttemptBreakthrough,
  onAcknowledgeAscension,
  onReturnTitle,
}: PatriarchAscensionModalProps) {
  if (!open) return null;

  const p = state.patriarch;
  const luck = computeSectLuck(state);
  const chance = getPatriarchBreakthroughChance(state);
  const chancePct = Math.round(chance * 100);
  const realmCfg = PATRIARCH_REALM_CONFIG[p.realm];
  const nextRealmName = p.realm < 5 ? REALM_DATA[(p.realm + 1) as RealmIndex].name : '飞升仙尊';
  const expPct = p.maxExp > 0 ? Math.min(100, Math.round((p.exp / p.maxExp) * 100)) : 100;
  const canBreakthrough = !p.ascended && p.realm < 5 && p.exp >= p.maxExp;
  const isVictoryCelebration = p.ascended && !p.ascensionAcknowledged;

  if (isVictoryCelebration) {
    return (
      <div className="fixed inset-0 z-50 bg-[#121A18]/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="paper-surface w-full max-w-xl rounded-2xl border-2 border-[#D4A74F]/75 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-br from-[#1C2A26] via-[#243731] to-[#1A2521] px-6 py-6 text-center space-y-2 border-b border-[#D4A74F]/40">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono tracking-[0.25em] text-[#E8CA83]">
              <Crown className="w-4 h-4" />
              <span>终极目标达成 · 白日飞升</span>
            </div>
            <h2 className="font-serif text-3xl font-bold text-[#FAF6EC] tracking-wider">
              宗主飞升 · 仙道大成
            </h2>
            <p className="text-xs sm:text-sm text-[#D7D2C3]">
              太初 {p.ascendedYear ?? state.year} 年 · {state.sectName} · 掌门「{state.patriarchName}」
            </p>
          </div>

          <div className="p-6 space-y-5 text-[#221F1A]">
            <p className="font-serif text-base leading-relaxed text-[#2D2821] text-center">
              紫气东来三万里，天门为「{state.sectName}」洞开！掌门「{state.patriarchName}」承门下历代弟子修为反哺，挟全宗鼎盛气运渡尽九天雷劫，终破虚空证道飞升，留下万世仙门传奇！
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 tabular-nums">
              <div className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/12 text-center">
                <div className="text-[11px] text-[#645C50]">飞升历时</div>
                <div className="font-mono text-lg font-bold text-[#1E1B16] mt-0.5">
                  {p.ascendedYear ?? state.year} 年
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/12 text-center">
                <div className="text-[11px] text-[#645C50]">飞升气运</div>
                <div className="font-mono text-lg font-bold text-[#9A6B16] mt-0.5">
                  {luck.currentLuck}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/12 text-center">
                <div className="text-[11px] text-[#645C50]">弟子大境突破</div>
                <div className="font-mono text-lg font-bold text-[#267262] mt-0.5">
                  {state.totalBreakthroughs} 次
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/12 text-center">
                <div className="text-[11px] text-[#645C50]">宗门品阶</div>
                <div className="font-serif text-sm font-bold text-[#B5332A] mt-1">
                  {SECT_RANKS[state.rankIndex].name}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#221F1A]/12">
              <button
                type="button"
                onClick={onReturnTitle}
                className="px-4 py-2.5 rounded-lg border border-[#221F1A]/20 text-sm font-medium text-[#453F36] hover:bg-white/80 transition-colors whitespace-nowrap"
              >
                重开仙途
              </button>
              <button
                type="button"
                onClick={onAcknowledgeAscension}
                className="px-5 py-2.5 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                留驻人间继续经营
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121A18]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="paper-surface w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-[#C7B692]/75 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#1B2623] text-[#F4EFE4] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#D4A74F]/35">
          <div>
            <div className="text-[11px] font-mono tracking-[0.2em] text-[#E6C782]">
              终极目标 · 宗主飞升
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold mt-0.5 flex items-center gap-2">
              <span>掌门 {state.patriarchName}</span>
              <span className="text-sm font-normal text-[#DFC99B]">
                · {REALM_DATA[p.realm].name}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭面板"
            className="p-2 rounded-lg text-[#C8CEC8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-[#221F1A]">
          {/* 6-Stage Ascension Ladder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#595146]">
              <span className="font-semibold text-[#1E1B16]">宗主飞升道途</span>
              <span>{realmCfg.breakthroughNote}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {REALM_STEPS.map((rIdx) => {
                const reached = rIdx < p.realm || (rIdx === 5 && p.ascended);
                const current = rIdx === p.realm && !p.ascended;
                return (
                  <div
                    key={rIdx}
                    className={`px-2 py-2 rounded-lg border text-center text-xs transition-colors ${
                      reached
                        ? 'bg-[#E5F0EC] border-[#267262]/40 text-[#17362F] font-semibold'
                        : current
                          ? 'bg-[#FFF9ED] border-[#B5332A]/60 text-[#B5332A] font-bold'
                          : 'bg-white/50 border-[#221F1A]/10 text-[#867C6D]'
                    }`}
                  >
                    <div className="font-serif">{REALM_DATA[rIdx].name}</div>
                    <div className="text-[10px] mt-0.5 font-mono">
                      {reached ? '已证道' : current ? '当前' : '未至'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Patriarch Cultivation Exp Feedback */}
          <div className="p-4 rounded-xl bg-white/75 border border-[#221F1A]/12 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-serif text-base font-bold text-[#1E1B16]">
                <Sparkles className="w-4 h-4 text-[#267262]" />
                <span>宗主反哺修为</span>
              </div>
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#267262]">
                {p.ascended ? '已飞升圆满' : `${p.exp} / ${p.maxExp} (${expPct}%)`}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5DEC9] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  canBreakthrough || p.ascended ? 'bg-[#B5332A]' : 'bg-[#267262]'
                }`}
                style={{ width: `${expPct}%` }}
              />
            </div>
            <p className="text-xs text-[#595146] leading-relaxed">
              宗主修为<strong className="text-[#1E1B16]">仅能依靠门下弟子升级反哺获取</strong>（弟子小境晋升反哺 +28~116，大境突破反哺 +165~465），不可自行打坐或服丹。
            </p>
          </div>

          {/* Sect Qi Luck Formula Breakdown */}
          <div className="p-4 rounded-xl bg-white/75 border border-[#221F1A]/12 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#221F1A]/10 pb-2.5">
              <div className="flex items-center gap-1.5 font-serif text-base font-bold text-[#1E1B16]">
                <Zap className="w-4 h-4 text-[#B58225]" />
                <span>门派气运与破境概率</span>
              </div>
              <span className="font-mono text-sm font-bold text-[#9A6B16] tabular-nums">
                当前气运 {luck.currentLuck}
              </span>
            </div>

            <dl className="space-y-2 text-xs sm:text-sm tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#595146]">基础气运公式</dt>
                <dd className="font-mono text-[#1E1B16] text-right">
                  忠诚度({luck.avgLoyalty}) × 弟子数({luck.discipleCount}) × 品阶系数(×{luck.rankCoeff.toFixed(1)}) ={' '}
                  <strong>{luck.baseLuck}</strong>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#595146]">诸峰关系气运共振（{luck.peakHarmonyLabel}）</dt>
                <dd
                  className={`font-mono font-semibold text-right ${
                    luck.peakHarmonyCoeff > 1
                      ? 'text-[#1F6556]'
                      : luck.peakHarmonyCoeff < 1
                        ? 'text-[#B5332A]'
                        : 'text-[#9A6B16]'
                  }`}
                >
                  ×{luck.peakHarmonyCoeff.toFixed(2)}（
                  {luck.peakLuckDelta >= 0 ? `+${luck.peakLuckDelta}` : luck.peakLuckDelta}）
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#595146]">亡故与叛逃气运损耗</dt>
                <dd
                  className={`font-mono font-semibold ${
                    luck.penalty > 0 ? 'text-[#B5332A]' : 'text-[#267262]'
                  }`}
                >
                  {luck.penalty > 0
                    ? `-${luck.penalty}（坐化 ${state.deathCount} 人 · 叛逃 ${state.betrayalCount} 人）`
                    : '0（门风稳固，暂无损折）'}
                </dd>
              </div>
              {!p.ascended && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#221F1A]/10">
                  <dt className="text-[#1E1B16] font-semibold">
                    冲击【{nextRealmName}】渡劫成功率
                  </dt>
                  <dd className="font-mono text-base font-bold text-[#B5332A]">
                    {chancePct}%{' '}
                    <span className="text-xs font-normal text-[#645C50]">
                      (推荐气运 {realmCfg.targetLuck})
                    </span>
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex items-start gap-2 pt-2 border-t border-[#221F1A]/8 text-xs text-[#645C50] leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-[#B5332A] shrink-0 mt-0.5" />
              <span>
                弟子寿元耗尽坐化（气运 -{LUCK_PENALTY_DEATH}）或低忠诚叛逃（气运 -{LUCK_PENALTY_BETRAYAL}）均会折损门派气运；请适时赐予延寿丹、安抚忠诚偏低或桀骜命格弟子，并扩充门人、晋升宗门品阶。
              </span>
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {p.ascended ? (
              <div className="text-sm font-semibold text-[#267262]">
                已于太初 {p.ascendedYear ?? state.year} 年圆满飞升，当前处于自由经营模式。
              </div>
            ) : (
              <div className="text-xs text-[#645C50]">
                {canBreakthrough
                  ? `宗主修为已臻圆满！当前成功率 ${chancePct}%，破境失利将震荡回落至 65% 修为。`
                  : `还需弟子反哺 ${Math.max(0, p.maxExp - p.exp)} 点修为方可引动破境天劫。`}
              </div>
            )}

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#221F1A]/20 text-sm text-[#453F36] hover:bg-white/80 transition-colors whitespace-nowrap"
              >
                关闭
              </button>
              {!p.ascended && (
                <button
                  type="button"
                  disabled={!canBreakthrough}
                  onClick={onAttemptBreakthrough}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    canBreakthrough
                      ? 'bg-[#B5332A] hover:bg-[#992921] text-white shadow-sm'
                      : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                  }`}
                >
                  {p.realm === 4
                    ? `引动飞升雷劫 (${chancePct}%)`
                    : `宗主破境 · ${nextRealmName} (${chancePct}%)`}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
