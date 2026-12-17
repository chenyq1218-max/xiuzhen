import { useState } from 'react';
import { ArrowLeft, Check, Mountain, ScrollText, ShieldAlert, Sparkles, Swords, User } from 'lucide-react';
import {
  ARTIFACT_RARITY_META,
  CLASS_META,
  PEAK_CONFIGS,
  SEASONS,
  SPECIAL_DESTINIES,
  TIER_META,
  TITLE_META,
} from '../cultivation/data';
import {
  evaluateDemonRaidOdds,
  evaluateGateChallengeOdds,
  getDailyLuckMeta,
  getEffectiveMaxAge,
  getPeakRelationKey,
  getPeakRelationMeta,
  getPeakRelations,
  getRealmDisplay,
} from '../cultivation/engine';
import { ActiveSectEvent, Disciple, SectGameState } from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface SectEventModalProps {
  event: ActiveSectEvent | null;
  state: SectGameState;
  onChoose: (choiceId: string, selectedDiscipleId?: string) => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderClickableText(
  text: string,
  disciples: Disciple[],
  onInspect: (id: string) => void
) {
  if (disciples.length === 0) return text;

  const sorted = [...disciples].sort((a, b) => b.name.length - a.name.length);
  const nameToId = new Map<string, string>();
  for (const d of sorted) {
    if (!nameToId.has(d.name)) nameToId.set(d.name, d.id);
  }
  const pattern = new RegExp(`(${sorted.map((d) => escapeRegExp(d.name)).join('|')})`, 'g');
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    const discId = nameToId.get(part);
    if (!discId) return <span key={idx}>{part}</span>;
    return (
      <button
        key={`${discId}-${idx}`}
        type="button"
        onClick={() => onInspect(discId)}
        title={`点击查看 ${part} 角色档案`}
        className="inline font-serif font-bold text-[#1F6556] underline decoration-dotted underline-offset-4 hover:text-[#B5332A] transition-colors cursor-pointer mx-0.5"
      >
        {part}
      </button>
    );
  });
}

export function SectEventModal({ event, state, onChoose }: SectEventModalProps) {
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [selectedChampionId, setSelectedChampionId] = useState<string | null>(null);
  const [lastEventId, setLastEventId] = useState<string | null>(null);

  if (!event) return null;

  const { resources, disciples } = state;

  if (event.id !== lastEventId) {
    setLastEventId(event.id);
    if (inspectedId !== null) setInspectedId(null);
    if (event.kind === 'GATE_CHALLENGE') {
      const healthySorted = disciples
        .slice()
        .sort((a, b) => {
          const injDiff = (a.injuredSeasons > 0 ? 1 : 0) - (b.injuredSeasons > 0 ? 1 : 0);
          if (injDiff !== 0) return injDiff;
          return b.power - a.power;
        });
      setSelectedChampionId(healthySorted[0]?.id ?? null);
    } else {
      setSelectedChampionId(null);
    }
  }

  const inspectedDisciple = inspectedId
    ? disciples.find((d) => d.id === inspectedId) ?? null
    : null;

  const involvedDisciples = event.involvedDiscipleIds
    .map((id) => disciples.find((d) => d.id === id))
    .filter((d): d is Disciple => Boolean(d));

  const isSpecialFortune =
    event.kind === 'GRANDPA_RING' ||
    event.kind === 'PORTABLE_SPACE' ||
    event.kind === 'ANCIENT_INHERITANCE' ||
    event.kind === 'UNDERDOG_AWAKENING' ||
    event.kind === 'BROKEN_ENGAGEMENT' ||
    event.kind === 'SIGN_IN_FORTUNE';
  const isSpecialCalamity =
    event.kind === 'FALL_INTO_DEMON' || event.kind === 'BEAUTY_CALAMITY';
  const isChildBirth = event.kind === 'CHILD_BIRTH';
  const isDemonRaid = event.kind === 'DEMON_RAID';
  const isGateChallenge = event.kind === 'GATE_CHALLENGE' && Boolean(event.challengerData);
  const isPeakConflict = event.kind === 'PEAK_CONFLICT' && Boolean(event.peakConflictData);

  const sealColor = isChildBirth
    ? event.childData?.hasSpiritRoot
      ? '#267262'
      : '#6E634D'
    : isPeakConflict
      ? '#B5332A'
      : isGateChallenge
        ? '#B5332A'
        : isDemonRaid
          ? '#9E2A22'
          : isSpecialFortune
            ? '#B58225'
            : isSpecialCalamity
              ? '#9E2A22'
              : '#B5332A';
  const sealLines: [string, string] = isChildBirth
    ? event.childData?.hasSpiritRoot
      ? ['道侣', '添丁']
      : ['仙凡', '殊途']
    : isPeakConflict
      ? ['诸峰', '情仇']
      : isGateChallenge
        ? ['踢馆', '叫阵']
        : isDemonRaid
          ? ['外敌', '入侵']
          : isSpecialFortune
            ? ['天命', '奇遇']
            : isSpecialCalamity
              ? ['修真', '劫难']
              : ['宗门', '急报'];

  const peakConflictRel =
    isPeakConflict && event.peakConflictData
      ? getPeakRelations(state).find(
          (r) =>
            getPeakRelationKey(r.peakA, r.peakB) ===
            getPeakRelationKey(event.peakConflictData!.peakA, event.peakConflictData!.peakB)
        ) ?? null
      : null;

  const raidOdds = isDemonRaid
    ? evaluateDemonRaidOdds(state, event.recommendedPower ?? 300)
    : null;
  const dailyLuckMeta = getDailyLuckMeta(state.dailyLuck ?? 55);

  const sortedChampions = isGateChallenge
    ? disciples.slice().sort((a, b) => b.power - a.power)
    : [];
  const chosenChampion =
    isGateChallenge && sortedChampions.length > 0
      ? sortedChampions.find((d) => d.id === selectedChampionId) ?? sortedChampions[0]
      : null;
  const chosenDuelOdds =
    isGateChallenge && chosenChampion && event.challengerData
      ? evaluateGateChallengeOdds(state, chosenChampion, event.challengerData.power)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121917]/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sect-event-title"
    >
      <div className="paper-surface rounded-2xl border-2 border-[#C8B48B] max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {inspectedDisciple ? (
          /* INLINE CHARACTER DOSSIER VIEW */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[#221F1A]/12 pb-3">
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#267262] hover:text-[#B5332A] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>返回宗门轶事裁决</span>
              </button>
              <span className="text-xs font-serif text-[#645C50]">门人角色档案</span>
            </div>

            <div className="grid grid-cols-12 gap-4 items-start">
              <div className="col-span-4 aspect-[3/4] rounded-xl overflow-hidden border border-[#221F1A]/20 shadow-sm">
                <DisciplePortrait
                  name={inspectedDisciple.name}
                  gender={inspectedDisciple.gender}
                  classType={inspectedDisciple.classType}
                  portrait={inspectedDisciple.portrait}
                  realm={inspectedDisciple.realm}
                />
              </div>

              <div className="col-span-8 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl font-bold text-[#1E1B16]">
                    {inspectedDisciple.name}
                  </h3>
                  <span
                    className="text-xs font-bold"
                    style={{
                      color: inspectedDisciple.title
                        ? TITLE_META[inspectedDisciple.title].colorHex
                        : TIER_META[inspectedDisciple.tier].colorHex,
                    }}
                  >
                    {inspectedDisciple.title
                      ? TITLE_META[inspectedDisciple.title].label
                      : TIER_META[inspectedDisciple.tier].label}
                  </span>
                </div>

                <p className="text-xs text-[#595146] tabular-nums">
                  {getRealmDisplay(inspectedDisciple.realm, inspectedDisciple.stage)} ·{' '}
                  {inspectedDisciple.rootGrade}（{inspectedDisciple.element}）·{' '}
                  {CLASS_META[inspectedDisciple.classType].label}
                </p>

                {inspectedDisciple.specialDestiny && (
                  <div className="text-xs space-y-0.5">
                    <span
                      className="font-serif font-bold"
                      style={{
                        color: SPECIAL_DESTINIES[inspectedDisciple.specialDestiny].colorHex,
                      }}
                    >
                      命格 · {SPECIAL_DESTINIES[inspectedDisciple.specialDestiny].name}
                    </span>
                    <span className="text-[11px] text-[#453F36] ml-2">
                      {SPECIAL_DESTINIES[inspectedDisciple.specialDestiny].summary}
                    </span>
                  </div>
                )}

                {inspectedDisciple.traits.length > 0 && (
                  <p className="text-[11px] text-[#595146]">
                    词条：
                    {inspectedDisciple.traits
                      .map((t) => `${t.name}(${t.effectText})`)
                      .join(' · ')}
                  </p>
                )}

                <p className="text-xs text-[#453F36] leading-relaxed">
                  {inspectedDisciple.biography}
                </p>

                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#221F1A]/10 text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#7A7163]">战力</div>
                    <div className="font-bold text-[#B58225]">{inspectedDisciple.power}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#7A7163]">寿元</div>
                    <div className="font-bold text-[#1E1B16]">
                      {inspectedDisciple.age}/{getEffectiveMaxAge(inspectedDisciple)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#7A7163]">忠心</div>
                    <div className="font-bold text-[#267262]">{inspectedDisciple.loyalty}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#7A7163]">道侣</div>
                    <div className="font-bold text-[#B5332A] truncate">
                      {inspectedDisciple.partnerName ?? '尚无'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {inspectedDisciple.equipment.length > 0 && (
              <div className="pt-2 border-t border-[#221F1A]/10 space-y-1.5">
                <div className="text-xs font-serif font-bold text-[#1E1B16]">随身法器</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {inspectedDisciple.equipment.map((art) => (
                    <span key={art.id}>
                      <strong style={{ color: ARTIFACT_RARITY_META[art.rarity].colorHex }}>
                        {art.rarity}·{art.name}
                      </strong>
                      <span className="text-[#645C50] font-mono ml-1 tabular-nums">
                        (战力+{art.powerBonus})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#221F1A]/10 space-y-1.5">
              <div className="text-xs font-serif font-bold text-[#1E1B16]">生平记事</div>
              <div className="rounded-xl bg-white/75 border border-[#221F1A]/12 p-3 max-h-36 overflow-y-auto space-y-1.5">
                {(inspectedDisciple.lifeEvents ?? []).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-baseline gap-2 text-xs py-1 border-b border-[#221F1A]/6 last:border-b-0"
                  >
                    <span className="font-mono text-[11px] text-[#7A7163] shrink-0 tabular-nums">
                      {ev.year}年{SEASONS[ev.season]}
                    </span>
                    <span className="text-[#2B261F]">{ev.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInspectedId(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#182320] hover:bg-[#22312D] text-[#E8CA83] text-sm font-semibold transition-colors"
            >
              返回事件抉择
            </button>
          </div>
        ) : (
          /* STANDARD EVENT DECISION VIEW */
          <>
            <div className="flex items-start justify-between gap-4 border-b border-[#221F1A]/12 pb-4">
              <div className="space-y-1">
                <p
                  className="text-xs font-medium flex items-center gap-1.5"
                  style={{ color: sealColor }}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>{event.subtitle}</span>
                </p>
                <h2 id="sect-event-title" className="font-serif text-2xl font-bold text-[#1E1B16]">
                  {event.title}
                </h2>
              </div>
              <div
                className="w-10 h-10 rounded border-2 font-serif text-[11px] font-bold flex items-center justify-center leading-tight shrink-0 select-none text-center"
                style={{ borderColor: sealColor, color: sealColor }}
              >
                {sealLines[0]}
                <br />
                {sealLines[1]}
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#2E2922] leading-relaxed">
              {renderClickableText(event.description, disciples, (id) => setInspectedId(id))}
            </p>

            {/* INTER-PEAK LOVE/HATE AFFINITY BRIEFING */}
            {isPeakConflict && event.peakConflictData && peakConflictRel && (
              <div className="rounded-xl bg-white/85 border border-[#C8B48B]/60 p-4 space-y-2 text-xs tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#221F1A]/10 pb-2">
                  <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                    <Mountain className="w-4 h-4 text-[#B5332A]" />
                    <span>
                      {PEAK_CONFIGS[event.peakConflictData.peakA].name} ×{' '}
                      {PEAK_CONFIGS[event.peakConflictData.peakB].name} · {peakConflictRel.loreTitle}
                    </span>
                  </span>
                  <span
                    className="font-mono font-bold"
                    style={{ color: getPeakRelationMeta(peakConflictRel.affinity).colorHex }}
                  >
                    {getPeakRelationMeta(peakConflictRel.affinity).label}（关系{' '}
                    {peakConflictRel.affinity > 0
                      ? `+${peakConflictRel.affinity}`
                      : peakConflictRel.affinity}
                    ）
                  </span>
                </div>
                <p className="text-[#453F36] leading-relaxed">{peakConflictRel.recentDrama}</p>
              </div>
            )}

            {/* DEMON RAID COMPOSITE COMBAT BREAKDOWN */}
            {isDemonRaid && raidOdds && (
              <div className="rounded-xl bg-white/85 border border-[#B5332A]/25 p-4 space-y-3 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/10 pb-2">
                  <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#B5332A]" />
                    <span>护山大阵 · 战前胜负推演</span>
                  </span>
                  <span
                    className={`font-mono font-bold text-sm ${
                      raidOdds.winChance >= 0.65
                        ? 'text-[#1F6556]'
                        : raidOdds.winChance >= 0.45
                          ? 'text-[#B58225]'
                          : 'text-[#B5332A]'
                    }`}
                  >
                    预估胜率 {Math.round(raidOdds.winChance * 100)}%
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
                  <div className="bg-[#F4EFE4] rounded-lg p-2.5 border border-[#221F1A]/8">
                    <div className="text-[11px] text-[#645C50]">全宗基础战力</div>
                    <div className="text-sm font-bold text-[#1E1B16] mt-0.5">
                      {raidOdds.basePower}
                    </div>
                  </div>
                  <div className="bg-[#F4EFE4] rounded-lg p-2.5 border border-[#221F1A]/8">
                    <div className="text-[11px] text-[#645C50]">
                      全宗忠诚 ({raidOdds.avgLoyalty}%)
                    </div>
                    <div
                      className={`text-sm font-bold mt-0.5 ${
                        raidOdds.loyaltyBonusPct >= 0 ? 'text-[#1F6556]' : 'text-[#B5332A]'
                      }`}
                    >
                      {raidOdds.loyaltyBonusPct >= 0
                        ? `+${raidOdds.loyaltyBonusPct}%`
                        : `${raidOdds.loyaltyBonusPct}%`}
                    </div>
                  </div>
                  <div className="bg-[#F4EFE4] rounded-lg p-2.5 border border-[#221F1A]/8">
                    <div className="text-[11px] text-[#645C50]">
                      今日幸运 ({raidOdds.dailyLuck}·{dailyLuckMeta.label})
                    </div>
                    <div
                      className="text-sm font-bold mt-0.5"
                      style={{ color: dailyLuckMeta.colorHex }}
                    >
                      {raidOdds.luckBonusPct >= 0
                        ? `+${raidOdds.luckBonusPct}%`
                        : `${raidOdds.luckBonusPct}%`}
                    </div>
                  </div>
                  <div className="bg-[#F4EFE4] rounded-lg p-2.5 border border-[#221F1A]/8">
                    <div className="text-[11px] text-[#645C50]">综合战力 vs 敌军</div>
                    <div className="text-sm font-bold text-[#9A6B16] mt-0.5">
                      {raidOdds.effectivePower} / {event.recommendedPower ?? 300}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* GATE CHALLENGE (踢山门) CHALLENGER CARD & CHAMPION SELECTOR */}
            {isGateChallenge && event.challengerData && (
              <div className="space-y-3.5">
                <div className="rounded-xl bg-[#182320] text-[#F4EFE4] border border-[#C8B48B]/40 p-4 flex items-center gap-4">
                  <div className="w-16 h-20 rounded-lg overflow-hidden border border-[#DFC99B]/50 shrink-0">
                    <DisciplePortrait
                      name={event.challengerData.name}
                      gender={event.challengerData.gender}
                      classType={event.challengerData.classType}
                      portrait={event.challengerData.portrait}
                      realm={2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="font-serif text-base font-bold text-[#FAF7F0]">
                        {event.challengerData.sectName} · {event.challengerData.title}【
                        {event.challengerData.name}】
                      </div>
                      <span className="font-mono text-xs font-bold text-[#F0C878] tabular-nums">
                        战力 {event.challengerData.power}
                      </span>
                    </div>
                    <div className="text-xs text-[#C8CEC8]">
                      {event.challengerData.realmLabel} · {event.challengerData.element}灵根 ·{' '}
                      {CLASS_META[event.challengerData.classType].label}
                    </div>
                    <p className="text-xs text-[#E3DEC9] italic leading-relaxed pt-0.5">
                      {event.challengerData.taunt}
                    </p>
                  </div>
                </div>

                {/* Clickable Disciple Champion Picker */}
                <div className="rounded-xl bg-white/85 border border-[#221F1A]/15 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                      <Swords className="w-4 h-4 text-[#B5332A]" />
                      <span>择选一名弟子登台迎战</span>
                    </span>
                    <span className="text-xs font-mono text-[#645C50] tabular-nums">
                      今日幸运 {state.dailyLuck ?? 55}（{dailyLuckMeta.label}）
                    </span>
                  </div>

                  {sortedChampions.length === 0 ? (
                    <p className="text-xs text-[#8C3B35]">宗门暂无弟子可出战，只得闭门谢客。</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {sortedChampions.map((d) => {
                        const selected = chosenChampion?.id === d.id;
                        const dOdds = evaluateGateChallengeOdds(
                          state,
                          d,
                          event.challengerData!.power
                        );
                        const pct = Math.round(dOdds.winChance * 100);
                        return (
                          <div
                            key={d.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedChampionId(d.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedChampionId(d.id);
                              }
                            }}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              selected
                                ? 'bg-[#FAF5E9] border-[#B5332A] shadow-sm'
                                : 'bg-white border-[#221F1A]/10 hover:border-[#221F1A]/30'
                            }`}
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
                                  {d.injuredSeasons > 0 && (
                                    <span className="ml-1 text-[11px] text-[#B5332A] font-sans">
                                      (负伤)
                                    </span>
                                  )}
                                </span>
                                <span
                                  className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                    pct >= 65
                                      ? 'text-[#1F6556]'
                                      : pct >= 45
                                        ? 'text-[#B58225]'
                                        : 'text-[#B5332A]'
                                  }`}
                                >
                                  胜率 {pct}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#595146] tabular-nums">
                                <span className="truncate">
                                  {getRealmDisplay(d.realm, d.stage)} · 战力 {dOdds.effectivePower}
                                </span>
                                {selected && <Check className="w-3.5 h-3.5 text-[#B5332A] shrink-0" />}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {chosenChampion && chosenDuelOdds && (
                    <div className="pt-2 border-t border-[#221F1A]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#453F36] tabular-nums">
                      <span>
                        已点将：<strong className="font-serif text-[#1E1B16]">{chosenChampion.name}</strong>
                        （基础战力 {chosenDuelOdds.basePower} · 忠心{' '}
                        {chosenDuelOdds.loyaltyBonusPct >= 0
                          ? `+${chosenDuelOdds.loyaltyBonusPct}%`
                          : `${chosenDuelOdds.loyaltyBonusPct}%`}{' '}
                        · 运势{' '}
                        {chosenDuelOdds.luckBonusPct >= 0
                          ? `+${chosenDuelOdds.luckBonusPct}%`
                          : `${chosenDuelOdds.luckBonusPct}%`}
                        {chosenDuelOdds.injuredPenaltyPct < 0 ? ' · 负伤 -25%' : ''}）
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectedId(chosenChampion.id)}
                        className="text-[#1F6556] hover:text-[#B5332A] underline decoration-dotted underline-offset-2 font-medium"
                      >
                        查看档案
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Newborn Spirit-Root Test Summary Card */}
            {event.kind === 'CHILD_BIRTH' && event.childData && (
              <div className="rounded-xl bg-white/80 border border-[#221F1A]/14 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#221F1A]/8 pb-2">
                  <span className="font-serif text-sm font-bold text-[#1E1B16] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#B58225]" />
                    <span>
                      新生儿测灵录 · {event.childData.name}（{event.childData.gender}）
                    </span>
                  </span>
                  <span
                    className={`font-semibold ${
                      event.childData.hasSpiritRoot ? 'text-[#267262]' : 'text-[#8C3B35]'
                    }`}
                  >
                    {event.childData.hasSpiritRoot
                      ? `${event.childData.rootGrade} · 可入仙门`
                      : '无灵根凡胎 · 无缘修仙'}
                  </span>
                </div>

                {event.childData.hasSpiritRoot ? (
                  <div className="space-y-1 text-[#453F36]">
                    <div>
                      灵脉五行：{event.childData.element}属性 · 契合道途：
                      {CLASS_META[event.childData.classType].label}
                    </div>
                    <div>
                      先天词条：{event.childData.traits.map((t) => `${t.name}(${t.effectText})`).join(' · ')}
                    </div>
                    {event.childData.specialDestiny && (
                      <div>
                        特殊命格：
                        <strong
                          style={{
                            color: SPECIAL_DESTINIES[event.childData.specialDestiny].colorHex,
                          }}
                        >
                          【{SPECIAL_DESTINIES[event.childData.specialDestiny].name}】
                        </strong>
                        <span className="text-[#645C50] ml-1.5">
                          {SPECIAL_DESTINIES[event.childData.specialDestiny].summary}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[#645C50] leading-relaxed">
                    测灵石毫无灵气波动，乃普通凡人之躯，无法引气入体，只得归返凡尘自生自灭。
                  </p>
                )}
              </div>
            )}

            {/* Quick Clickable Involved Disciples Bar */}
            {involvedDisciples.length > 0 && !isGateChallenge && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#645C50] pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#267262]" />
                  <span>点击查看角色档案：</span>
                </span>
                {involvedDisciples.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setInspectedId(d.id)}
                    className="font-serif font-bold text-[#1F6556] hover:text-[#B5332A] underline decoration-dotted underline-offset-4 transition-colors"
                  >
                    {d.name}（{getRealmDisplay(d.realm, d.stage)} · {d.rootGrade}）
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {event.choices.map((choice) => {
                const lacksStones = Boolean(
                  choice.costStones && resources.spiritStones < choice.costStones
                );
                const lacksHerbs = Boolean(
                  choice.costHerbs && resources.spiritHerbs < choice.costHerbs
                );
                const isAcceptDuel = isGateChallenge && choice.id === 'accept_duel';
                const disabled = lacksStones || lacksHerbs || (isAcceptDuel && !chosenChampion);

                let displayLabel = choice.label;
                if (isAcceptDuel && chosenChampion && chosenDuelOdds) {
                  displayLabel = `派【${chosenChampion.name}】登台迎战（预估胜率 ${Math.round(
                    chosenDuelOdds.winChance * 100
                  )}%）`;
                } else if (isDemonRaid && choice.id === 'fight' && raidOdds) {
                  displayLabel = `开启护山剑阵，全宗迎战（综合战力 ${raidOdds.effectivePower} · 胜率 ${Math.round(
                    raidOdds.winChance * 100
                  )}%）`;
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setInspectedId(null);
                      onChoose(choice.id, isAcceptDuel ? chosenChampion?.id : undefined);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-all space-y-1 ${
                      disabled
                        ? 'bg-[#E5DEC9]/60 border-[#221F1A]/10 text-[#8A8172] cursor-not-allowed'
                        : isAcceptDuel || (isDemonRaid && choice.id === 'fight')
                          ? 'bg-[#B5332A] hover:bg-[#992921] border-[#8D231C] text-white'
                          : 'bg-white/85 hover:bg-white border-[#221F1A]/15 hover:border-[#B5332A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-sm font-semibold ${
                          !disabled && (isAcceptDuel || (isDemonRaid && choice.id === 'fight'))
                            ? 'text-white'
                            : 'text-[#1E1B16]'
                        }`}
                      >
                        {displayLabel}
                      </span>
                      {disabled && (
                        <span className="text-xs text-[#B5332A] shrink-0">
                          {isAcceptDuel ? '无可战弟子' : '资源不足'}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs ${
                        !disabled && (isAcceptDuel || (isDemonRaid && choice.id === 'fight'))
                          ? 'text-[#F8E4DF]'
                          : 'text-[#595146]'
                      }`}
                    >
                      {choice.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
