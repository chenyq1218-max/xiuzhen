import { useState } from 'react';
import { Crown, Flame, HeartHandshake, Mountain, ScrollText, Swords, Users } from 'lucide-react';
import { CLASS_META, PEAK_CONFIGS, PEAK_IDS, SEASONS } from '../cultivation/data';
import {
  computeDisciplePower,
  computeSectLuck,
  getDefaultPeakForClass,
  getPeakRelationMeta,
  getPeakRelations,
  getPeaksState,
  getPeakTournamentPool,
  getRealmDisplay,
} from '../cultivation/engine';
import { PeakId, SectGameState } from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface SectPeaksViewProps {
  state: SectGameState;
  onOpenTournamentModal: () => void;
  onAssignDisciplePeak: (discipleId: string, peakId: PeakId) => void;
  onMediateRelation: (peakA: PeakId, peakB: PeakId, mode: 'banquet' | 'sparring') => void;
  onInspectDisciple: (discipleId: string) => void;
}

export function SectPeaksView({
  state,
  onOpenTournamentModal,
  onAssignDisciplePeak,
  onMediateRelation,
  onInspectDisciple,
}: SectPeaksViewProps) {
  const [assignPickerPeak, setAssignPickerPeak] = useState<PeakId | null>(null);
  const peaks = getPeaksState(state);
  const relations = getPeakRelations(state);
  const sectLuck = computeSectLuck(state);
  const { elders, actingCandidates } = getPeakTournamentPool(state);
  const history = state.peakTournamentHistory ?? [];
  const latestRecord = history[0] ?? null;

  const canHoldTournamentNow =
    Boolean(state.annualPeakTournamentPending) ||
    (state.lastPeakTournamentYear ?? 0) < state.year ||
    PEAK_IDS.some((pid) => !peaks[pid].masterId);

  const arenaLv = state.buildings.arena.level;

  return (
    <div className="space-y-5">
      {/* Top Ceremony Banner */}
      <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono text-[#9A6B16] flex items-center gap-1.5">
            <Mountain className="w-3.5 h-3.5" />
            <span>仙山四峰 · 峰主承脉 · 年度长老大比</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E1B16]">
            诸峰脉络与长老峰主大比
          </h2>
          <p className="text-xs sm:text-sm text-[#453F36] leading-relaxed">
            宗门分立四座灵峰，每年秋季由<strong>护法长老</strong>经大比角逐产生各峰峰主。峰主享{' '}
            <strong>+35%～+40% 修炼速度</strong>、破境加成与专属季产，本峰弟子亦可蒙峰主讲道享 +10% 修炼加速；各峰之间更有深厚渊源与爱恨情仇。
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <div className="text-xs font-mono text-[#595146] tabular-nums">
            在籍护法长老 {elders.length} 位 · 准长老候补 {actingCandidates.length} 位 · 上届大比：
            {state.lastPeakTournamentYear ? `太初 ${state.lastPeakTournamentYear} 年` : '尚未召开'}
          </div>
          <button
            type="button"
            onClick={onOpenTournamentModal}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              canHoldTournamentNow
                ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                : 'bg-[#182320] hover:bg-[#22312D] text-[#E8CA83]'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>
              {state.annualPeakTournamentPending
                ? `开启太初 ${state.year} 年长老峰主大比`
                : canHoldTournamentNow
                  ? '召开长老峰主大比'
                  : '查看本届大比与长老席'}
            </span>
          </button>
        </div>
      </section>

      {/* 4 Peaks 2x2 Grid */}
      <section className="grid md:grid-cols-2 gap-4">
        {PEAK_IDS.map((pid) => {
          const cfg = PEAK_CONFIGS[pid];
          const pState = peaks[pid];
          const master = pState.masterId
            ? state.disciples.find((d) => d.id === pState.masterId) ?? null
            : null;
          const members = state.disciples
            .filter((d) => (d.peakId ?? getDefaultPeakForClass(d.classType)) === pid)
            .sort(
              (a, b) =>
                computeDisciplePower(b, state.doctrine, arenaLv) -
                computeDisciplePower(a, state.doctrine, arenaLv)
            );
          const outsiders = state.disciples.filter(
            (d) => (d.peakId ?? getDefaultPeakForClass(d.classType)) !== pid
          );
          const pickerOpen = assignPickerPeak === pid;

          return (
            <div
              key={pid}
              className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                {/* Peak Title Header */}
                <div className="flex items-start justify-between gap-3 border-b border-[#221F1A]/10 pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-baseline gap-2">
                      <h3
                        className="font-serif text-xl font-bold"
                        style={{ color: cfg.colorHex }}
                      >
                        {cfg.name}
                      </h3>
                      <span className="text-xs text-[#645C50]">
                        亲和 {CLASS_META[cfg.preferredClass].label} · 门人 {members.length} 位
                      </span>
                    </div>
                    <p className="text-xs text-[#595146] italic">「{cfg.motto}」</p>
                  </div>

                  <div className="text-right text-[11px] font-mono text-[#645C50] tabular-nums shrink-0">
                    <div>峰主修炼 +{Math.round(cfg.masterCultBonusPct * 100)}%</div>
                    <div>峰主破境 +{Math.round(cfg.masterBreakthroughBonus * 100)}%</div>
                  </div>
                </div>

                {/* Current Peak Master Showcase */}
                <div className="rounded-xl bg-white/80 border border-[#221F1A]/12 p-3.5 flex items-center gap-3.5">
                  {master ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onInspectDisciple(master.id)}
                        className="w-13 h-13 rounded-full overflow-hidden border-2 shrink-0"
                        style={{ borderColor: cfg.colorHex }}
                        title={`查看 ${master.name} 角色档案`}
                      >
                        <DisciplePortrait
                          name={master.name}
                          gender={master.gender}
                          classType={master.classType}
                          portrait={master.portrait}
                          realm={master.realm}
                        />
                      </button>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectDisciple(master.id)}
                            className="font-serif text-base font-bold text-[#1E1B16] hover:text-[#B5332A] transition-colors truncate flex items-center gap-1.5"
                          >
                            <Crown className="w-4 h-4 text-[#B58225] shrink-0" />
                            <span>{master.name}</span>
                          </button>
                          <span className="font-mono text-xs text-[#9A6B16] font-semibold tabular-nums shrink-0">
                            连任 {pState.termCount} 届 · 战力{' '}
                            {computeDisciplePower(master, state.doctrine, arenaLv)}
                          </span>
                        </div>
                        <div className="text-xs text-[#595146] font-mono tabular-nums">
                          {getRealmDisplay(master.realm, master.stage)} ·{' '}
                          {master.title === 'elder' ? '护法长老' : '大比夺魁峰主'} · 忠心{' '}
                          {master.loyalty}%
                        </div>
                        <div className="text-[11px] text-[#1F6556] font-medium">
                          {cfg.seasonalBonusLabel} · 本峰门人修炼 +{Math.round(cfg.discipleCultBonusPct * 100)}%
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="w-full py-1.5 flex items-center justify-between gap-3 text-xs text-[#645C50]">
                      <div>
                        <div className="font-serif text-sm font-bold text-[#1E1B16]">
                          峰主虚位以待
                        </div>
                        <div>需经长老年度峰主大比角逐产生，坐镇后立享修炼与季产加成。</div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenTournamentModal}
                        className="px-3 py-1.5 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-white font-semibold whitespace-nowrap shrink-0"
                      >
                        大比选拔
                      </button>
                    </div>
                  )}
                </div>

                {/* Members of This Peak */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-serif font-bold text-[#1E1B16] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#267262]" />
                      <span>本峰座下弟子</span>
                    </span>
                    {outsiders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAssignPickerPeak(pickerOpen ? null : pid)}
                        className="text-[#1F6556] hover:text-[#B5332A] font-medium underline decoration-dotted underline-offset-2"
                      >
                        {pickerOpen ? '收回调配' : '调入他峰弟子'}
                      </button>
                    )}
                  </div>

                  {members.length === 0 ? (
                    <p className="text-xs text-[#7A7163]">暂无弟子隶属此峰，可从他峰调入。</p>
                  ) : (
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                      {members.slice(0, 10).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onInspectDisciple(m.id)}
                          className="text-left text-[#2B261F] hover:text-[#B5332A] transition-colors"
                        >
                          <span className="font-serif font-semibold underline decoration-dotted underline-offset-2">
                            {m.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#645C50] ml-1 tabular-nums">
                            {getRealmDisplay(m.realm, m.stage)}
                          </span>
                        </button>
                      ))}
                      {members.length > 10 && (
                        <span className="text-[11px] text-[#7A7163]">
                          等共 {members.length} 人
                        </span>
                      )}
                    </div>
                  )}

                  {pickerOpen && outsiders.length > 0 && (
                    <div className="rounded-xl bg-white/90 border border-[#221F1A]/15 p-3 space-y-2">
                      <div className="text-[11px] text-[#645C50]">
                        点击下方弟子将其调入【{cfg.name}】：
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                        {outsiders.map((o) => {
                          const fromPeak =
                            PEAK_CONFIGS[o.peakId ?? getDefaultPeakForClass(o.classType)].shortName;
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                onAssignDisciplePeak(o.id, pid);
                                setAssignPickerPeak(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#F4EFE4] hover:bg-[#182320] hover:text-[#E8CA83] text-xs text-[#1E1B16] border border-[#221F1A]/12 transition-colors whitespace-nowrap"
                            >
                              {o.name}（{fromPeak} · {CLASS_META[o.classType].label}）
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Inter-Peak Love, Hate & Rivalry Matrix */}
      <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#221F1A]/12 pb-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#1E1B16] flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#B5332A]" />
              <span>诸峰爱恨情仇录</span>
            </h3>
            <p className="text-xs text-[#595146] mt-0.5">
              盟峰互助可享额外修炼加速并抬升全宗门派气运；宿怨深重则会引发内耗折损气运，并在换季触发夺脉、私恋、堵门叫阵等大戏。
            </p>
          </div>
          <span className="text-xs font-mono text-[#645C50] tabular-nums">
            共 {relations.length} 组山峰渊源
          </span>
        </div>

        {/* Inter-Peak Sect Qi Luck Impact Bar */}
        <div className="rounded-xl bg-[#182320] text-[#F4EFE4] border border-[#C8B48B]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs tabular-nums">
          <div className="space-y-1">
            <div className="font-serif text-sm sm:text-base font-bold text-[#E8CA83]">
              当前气运格局：{sectLuck.peakHarmonyLabel}
            </div>
            <div className="text-[#C8CEC8] leading-relaxed">
              生死盟峰 +6% · 惺惺相惜 +3% · 暗潮涌动 -4% · 宿世死敌 -8%；四峰峰主齐备再 +5%（当前{' '}
              {sectLuck.seatedPeakMasters}/4 位）；四峰全睦再 +10%，内斗分裂额外 -8%。
            </div>
          </div>
          <div className="sm:text-right shrink-0 space-y-0.5 font-mono">
            <div
              className={`text-base font-bold ${
                sectLuck.peakHarmonyCoeff > 1
                  ? 'text-[#7CD6B8]'
                  : sectLuck.peakHarmonyCoeff < 1
                    ? 'text-[#F29B95]'
                    : 'text-[#E8CA83]'
              }`}
            >
              诸峰气运系数 ×{sectLuck.peakHarmonyCoeff.toFixed(2)}
            </div>
            <div className="text-[11px] text-[#DFC99B]">
              门派气运影响：
              {sectLuck.peakLuckDelta >= 0 ? `+${sectLuck.peakLuckDelta}` : sectLuck.peakLuckDelta}{' '}
              点（现 {sectLuck.currentLuck}）
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5">
          {relations.map((rel) => {
            const cfgA = PEAK_CONFIGS[rel.peakA];
            const cfgB = PEAK_CONFIGS[rel.peakB];
            const meta = getPeakRelationMeta(rel.affinity);
            const barPct = Math.round(((rel.affinity + 100) / 200) * 100);
            const canBanquet = state.resources.spiritStones >= 80;
            const canSpar = state.resources.spiritStones >= 40;

            return (
              <div
                key={rel.key}
                className="rounded-xl bg-white/80 border border-[#221F1A]/12 p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-serif text-base font-bold text-[#1E1B16]">
                      <span style={{ color: cfgA.colorHex }}>{cfgA.name}</span>
                      <span className="mx-1.5 text-[#7A7163] font-sans text-xs">×</span>
                      <span style={{ color: cfgB.colorHex }}>{cfgB.name}</span>
                    </div>
                    <span
                      className="text-xs font-bold font-mono tabular-nums shrink-0"
                      style={{ color: meta.colorHex }}
                    >
                      {meta.label}（{rel.affinity >= 0 ? `+${rel.affinity}` : rel.affinity}）
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-[#453F36]">
                    旧事渊源 · 「{rel.loreTitle}」
                  </div>

                  {/* Affinity Progress Meter */}
                  <div className="w-full h-2 rounded-full bg-[#E6DFCF] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: meta.colorHex,
                      }}
                    />
                  </div>

                  <p className="text-xs text-[#453F36] leading-relaxed">{rel.recentDrama}</p>
                  <div className="text-[11px] font-medium" style={{ color: meta.colorHex }}>
                    {meta.effectText}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#221F1A]/8 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canBanquet}
                    onClick={() => onMediateRelation(rel.peakA, rel.peakB, 'banquet')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                      canBanquet
                        ? 'bg-[#267262] hover:bg-[#1E5D50] text-white'
                        : 'bg-[#E5DEC9] text-[#8A8172] cursor-not-allowed'
                    }`}
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>设宴解怨 (80灵石)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canSpar}
                    onClick={() => onMediateRelation(rel.peakA, rel.peakB, 'sparring')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                      canSpar
                        ? 'bg-[#F4EFE4] hover:bg-[#182320] hover:text-[#E8CA83] text-[#1E1B16] border border-[#221F1A]/15'
                        : 'bg-[#E5DEC9] text-[#8A8172] cursor-not-allowed'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>两峰论道 (40灵石)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Latest Annual Peak Tournament Chronicle */}
      {latestRecord && (
        <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#221F1A]/10 pb-2.5">
            <h3 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-[#B58225]" />
              <span>
                最近一届长老峰主大比 · 太初 {latestRecord.year} 年{SEASONS[latestRecord.season]}季
              </span>
            </h3>
            <span className="text-xs text-[#645C50]">{latestRecord.dramaSummary}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {latestRecord.bouts.map((bout) => {
              const cfg = PEAK_CONFIGS[bout.peakId];
              return (
                <div
                  key={bout.peakId}
                  className="rounded-xl bg-white/75 border border-[#221F1A]/10 p-3.5 space-y-1 text-xs"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif font-bold text-sm" style={{ color: cfg.colorHex }}>
                      {bout.peakName} · {bout.winnerName}
                    </span>
                    <span className="font-mono text-[#645C50] tabular-nums">
                      {bout.winnerRealm} · 战力 {bout.winnerPower}
                    </span>
                  </div>
                  <p className="text-[#453F36] leading-relaxed">{bout.narrative}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
