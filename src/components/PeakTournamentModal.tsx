import { Crown, Sparkles, Swords, X } from 'lucide-react';
import { CLASS_META, PEAK_CONFIGS, SEASONS } from '../cultivation/data';
import {
  computeDiscipleBasePower,
  getDefaultPeakForClass,
  getPeakTournamentPool,
  getRealmDisplay,
} from '../cultivation/engine';
import { PeakTournamentRecord, SectGameState } from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface PeakTournamentModalProps {
  open: boolean;
  state: SectGameState;
  latestResult: PeakTournamentRecord | null;
  onRunTournament: () => void;
  onClose: () => void;
  onInspectDisciple: (discipleId: string) => void;
}

export function PeakTournamentModal({
  open,
  state,
  latestResult,
  onRunTournament,
  onClose,
  onInspectDisciple,
}: PeakTournamentModalProps) {
  if (!open) return null;

  const { elders, actingCandidates } = getPeakTournamentPool(state);
  const arenaLv = state.buildings.arena.level;
  const alreadyHeldThisYear =
    !state.annualPeakTournamentPending && (state.lastPeakTournamentYear ?? 0) >= state.year;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121917]/78 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="peak-tournament-title"
    >
      <div className="paper-surface rounded-2xl border-2 border-[#C8B48B] max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#221F1A]/12 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#B5332A] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" />
              <span>
                太初 {state.year} 年{SEASONS[state.season]}季 · 年度宗门大典
              </span>
            </p>
            <h2
              id="peak-tournament-title"
              className="font-serif text-2xl sm:text-3xl font-bold text-[#1E1B16]"
            >
              长老峰主大比 · 四峰演武夺魁
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭大比界面"
            className="p-2 rounded-lg text-[#595146] hover:text-[#1E1B16] hover:bg-[#221F1A]/8 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {latestResult ? (
          /* TOURNAMENT RESULT VIEW */
          <div className="space-y-4">
            <div className="rounded-xl bg-[#182320] text-[#F4EFE4] border border-[#DFC99B]/40 p-4 space-y-1">
              <div className="text-xs font-mono text-[#E8CA83] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>大比落幕 · 四峰峰主金榜</span>
              </div>
              <p className="text-sm text-[#EFECE4] leading-relaxed">{latestResult.dramaSummary}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              {latestResult.bouts.map((bout) => {
                const cfg = PEAK_CONFIGS[bout.peakId];
                const winnerDisc = state.disciples.find((d) => d.id === bout.winnerId);
                return (
                  <div
                    key={bout.peakId}
                    className="rounded-xl bg-white/85 border border-[#221F1A]/15 p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-3">
                      {winnerDisc && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectDisciple(winnerDisc.id);
                          }}
                          className="w-12 h-12 rounded-full overflow-hidden border-2 shrink-0"
                          style={{ borderColor: cfg.colorHex }}
                        >
                          <DisciplePortrait
                            name={winnerDisc.name}
                            gender={winnerDisc.gender}
                            classType={winnerDisc.classType}
                            portrait={winnerDisc.portrait}
                            realm={winnerDisc.realm}
                          />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-serif text-base font-bold"
                            style={{ color: cfg.colorHex }}
                          >
                            {bout.peakName}峰主
                          </span>
                          {bout.wasUpset && (
                            <span className="text-[11px] font-bold text-[#B5332A]">爆冷夺魁</span>
                          )}
                        </div>
                        <div className="font-serif text-lg font-bold text-[#1E1B16] truncate">
                          {bout.winnerName}
                          <span className="ml-1.5 text-xs font-mono font-normal text-[#595146] tabular-nums">
                            {bout.winnerRealm} · 战力 {bout.winnerPower}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#453F36] leading-relaxed">{bout.narrative}</p>

                    <div className="pt-2 border-t border-[#221F1A]/10 text-[11px] font-mono text-[#1F6556] tabular-nums">
                      峰主加成：修炼 +{Math.round(cfg.masterCultBonusPct * 100)}% · 破境 +
                      {Math.round(cfg.masterBreakthroughBonus * 100)}% · 修为 +75 · 根基 +18
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-5 rounded-xl bg-[#182320] hover:bg-[#22312D] text-[#E8CA83] text-sm font-semibold transition-colors"
            >
              礼成归位，诸峰各司其职
            </button>
          </div>
        ) : (
          /* PRE-TOURNAMENT ROSTER & LAUNCH VIEW */
          <div className="space-y-4">
            <p className="text-sm text-[#3A352E] leading-relaxed">
              每年秋季，宗门召开<strong>长老峰主大比</strong>：由门下护法长老（长老席位未满四席时，由战力前列的内门/外门高徒以准长老身份补席）在演武台依次角逐「青锋剑峰」「百草丹峰」「天工器峰」「玄冥灵峰」四座峰主令旗。胜者荣膺峰主享巨额修炼加成，跨峰对决亦将牵动诸峰爱恨情仇！
            </p>

            {/* Eligible Contenders */}
            <div className="rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-serif text-sm font-bold text-[#1E1B16]">
                  本届参选长老与高徒名单
                </span>
                <span className="font-mono text-[#645C50] tabular-nums">
                  护法长老 {elders.length} 位 · 准长老候补 {actingCandidates.length} 位
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {[...elders, ...actingCandidates].map((d) => {
                  const isElder = d.title === 'elder';
                  const pId = d.peakId ?? getDefaultPeakForClass(d.classType);
                  const bp = computeDiscipleBasePower(d, state.doctrine, arenaLv);
                  return (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-xl bg-[#F4EFE4]/85 border border-[#221F1A]/10 flex items-center gap-2.5"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-[#221F1A]/15 shrink-0">
                        <DisciplePortrait
                          name={d.name}
                          gender={d.gender}
                          classType={d.classType}
                          portrait={d.portrait}
                          realm={d.realm}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-serif text-sm font-bold text-[#1E1B16] truncate">
                            {d.name}
                          </span>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              isElder ? 'text-[#9A6B16]' : 'text-[#595146]'
                            }`}
                          >
                            {isElder ? '护法长老 (+18%)' : '准长老参选'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#595146] tabular-nums truncate">
                          {PEAK_CONFIGS[pId].shortName} · {getRealmDisplay(d.realm, d.stage)} ·{' '}
                          {CLASS_META[d.classType].label} · 战力 {bp}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={alreadyHeldThisYear}
                onClick={onRunTournament}
                className={`flex-1 py-3 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  alreadyHeldThisYear
                    ? 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                    : 'bg-[#B5332A] hover:bg-[#992921] text-white'
                }`}
              >
                <Swords className="w-4 h-4" />
                <span>
                  {alreadyHeldThisYear
                    ? `太初 ${state.year} 年大比已举行（明年秋季再启）`
                    : '敲响演武钟，开启四峰峰主大比'}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-xl bg-white/80 hover:bg-white border border-[#221F1A]/15 text-sm font-medium text-[#453F36] transition-colors whitespace-nowrap"
              >
                稍后再议
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
