import { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Heart,
  LogOut,
  ScrollText,
  Sparkles,
  Users,
} from 'lucide-react';
import { CLASS_META, SEASONS, SPECIAL_DESTINIES } from '../cultivation/data';
import { getRealmDisplay } from '../cultivation/engine';
import {
  MORTAL_MIRROR_STONE_COST,
  MORTAL_REALMS,
  formatMortalText,
} from '../cultivation/mortalMirror';
import { createPatriarchPortrait } from '../cultivation/portrait';
import {
  MortalMirrorRecord,
  MortalRealmId,
  SectGameState,
} from '../cultivation/types';
import { DisciplePortrait } from './DisciplePortrait';

interface MortalMirrorViewProps {
  state: SectGameState;
  preselectedDiscipleId?: string | null;
  latestRecord: MortalMirrorRecord | null;
  onDismissLatestRecord: () => void;
  onEnterMirror: (discipleId: string, realmId: MortalRealmId) => void;
  onChooseOption: (choiceId: string) => void;
  onAbandonMirror: () => void;
  onInspectDisciple: (discipleId: string) => void;
}

export function MortalMirrorView({
  state,
  preselectedDiscipleId,
  latestRecord,
  onDismissLatestRecord,
  onEnterMirror,
  onChooseOption,
  onAbandonMirror,
  onInspectDisciple,
}: MortalMirrorViewProps) {
  const [selectedDiscipleId, setSelectedDiscipleId] = useState<string>(
    () => preselectedDiscipleId ?? state.disciples[0]?.id ?? ''
  );
  const [selectedRealmId, setSelectedRealmId] = useState<MortalRealmId>('border_snow');

  useEffect(() => {
    if (
      preselectedDiscipleId &&
      state.disciples.some((d) => d.id === preselectedDiscipleId)
    ) {
      setSelectedDiscipleId(preselectedDiscipleId);
    }
  }, [preselectedDiscipleId, state.disciples]);

  const validDiscipleId = state.disciples.some((d) => d.id === selectedDiscipleId)
    ? selectedDiscipleId
    : state.disciples[0]?.id ?? '';

  const selectedDisciple =
    state.disciples.find((d) => d.id === validDiscipleId) ?? null;
  const selectedRealm =
    MORTAL_REALMS.find((r) => r.id === selectedRealmId) ?? MORTAL_REALMS[0];

  const cooldown = state.mortalMirrorCooldown ?? 0;
  const canEnter =
    cooldown === 0 &&
    Boolean(selectedDisciple) &&
    state.resources.spiritStones >= MORTAL_MIRROR_STONE_COST &&
    !state.activeMortalSession;

  const patriarchPortrait = createPatriarchPortrait(state.patriarchName);
  const history = state.mortalMirrorHistory ?? [];

  // ============================================
  // ACTIVE STORY SESSION INSIDE THE MIRROR
  // ============================================
  if (state.activeMortalSession) {
    const session = state.activeMortalSession;
    const scenario =
      MORTAL_REALMS.find((r) => r.id === session.realmId) ?? MORTAL_REALMS[0];
    const companion = state.disciples.find((d) => d.id === session.discipleId);
    const companionName = companion?.name ?? '同门弟子';

    const actTitle = session.step === 1 ? scenario.act1Title : scenario.act2Title;
    const actPrompt = formatMortalText(
      session.step === 1 ? scenario.act1Prompt : scenario.act2Prompt,
      state.patriarchName,
      companionName
    );
    const choices =
      session.step === 1 ? scenario.act1Choices : scenario.act2Choices;

    return (
      <section className="paper-surface rounded-2xl border-2 border-[#C7B692]/65 shadow-2xl overflow-hidden">
        {/* Ink-wash Mirror Header */}
        <div className="bg-gradient-to-r from-[#182320] via-[#22332E] to-[#182320] px-6 py-5 text-[#F4EFE4] border-b border-[#D4A74F]/30 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono tracking-[0.2em] text-[#E6C782] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>尘缘镜幻境 · 第 {session.step}/2 幕 · {scenario.eraTag}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#FAF6EC]">
              {scenario.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onAbandonMirror}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-[#E3DEC9] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>强行出镜（不计感悟）</span>
          </button>
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          {/* Dual Companion Portraits + Live Insight Ledger */}
          <div className="grid md:grid-cols-12 gap-4 items-center rounded-xl bg-[#EAE3D2]/75 border border-[#221F1A]/12 p-4">
            <div className="md:col-span-6 flex items-center gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-16 rounded-lg overflow-hidden border border-[#B58225]/60 shrink-0">
                  <DisciplePortrait
                    name={state.patriarchName}
                    gender="男"
                    portrait={patriarchPortrait}
                    realm={state.patriarch.realm}
                    isPatriarch
                  />
                </div>
                <div className="text-xs">
                  <div className="font-serif font-bold text-[#1E1B16]">
                    掌门 · {state.patriarchName}
                  </div>
                  <div className="text-[#645C50]">入世化身</div>
                </div>
              </div>

              <span className="font-serif text-sm text-[#9A6B16] font-bold">×</span>

              {companion && (
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-16 rounded-lg overflow-hidden border border-[#267262]/60 shrink-0">
                    <DisciplePortrait
                      name={companion.name}
                      gender={companion.gender}
                      classType={companion.classType}
                      portrait={companion.portrait}
                      realm={companion.realm}
                    />
                  </div>
                  <div className="text-xs">
                    <div className="font-serif font-bold text-[#1E1B16]">
                      {companion.name}
                    </div>
                    <div className="text-[#645C50] font-mono tabular-nums">
                      忠心 {companion.loyalty}%
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="md:col-span-6 flex flex-wrap md:justify-end gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
              <span className="text-[#9A6B16] font-semibold">
                已累宗主悟道 +{session.accPatriarchExp}
              </span>
              <span className="text-[#267262] font-semibold">
                弟子修为 +{session.accDiscipleExp}
              </span>
              {session.accPower > 0 && (
                <span className="text-[#1E1B16]">根基 +{session.accPower}</span>
              )}
              {session.accLifespan > 0 && (
                <span className="text-[#267262]">寿元 +{session.accLifespan}年</span>
              )}
              <span
                className={`font-semibold ${
                  session.accLoyalty >= 0 ? 'text-[#267262]' : 'text-[#B5332A]'
                }`}
              >
                忠心波动 {session.accLoyalty >= 0 ? `+${session.accLoyalty}` : session.accLoyalty}
              </span>
            </div>
          </div>

          {/* Previous Act Narrative if on Act 2 */}
          {session.step === 2 && session.accLogSnippets.length > 0 && (
            <div className="rounded-xl bg-white/75 border border-[#221F1A]/12 p-4 space-y-1">
              <div className="text-[11px] font-mono text-[#7A7163]">前尘回响 · 第一幕结局</div>
              <p className="text-sm text-[#453F36] leading-relaxed">
                {session.accLogSnippets[0]}
              </p>
            </div>
          )}

          {/* Current Act Story Prompt */}
          <div className="space-y-2.5">
            <h3 className="font-serif text-xl font-bold text-[#B5332A]">{actTitle}</h3>
            <p className="text-sm sm:text-base text-[#1E1B16] leading-relaxed bg-white/85 rounded-xl border border-[#221F1A]/12 p-5">
              {actPrompt}
            </p>
          </div>

          {/* 3 Philosophical Choices */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#595146]">
              掌门一念抉择（将决定师徒各自的修炼感悟与弟子忠心走向）：
            </div>
            <div className="grid md:grid-cols-3 gap-3.5">
              {choices.map((choice) => {
                const lowersLoyalty = choice.loyaltyDelta < 0;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => onChooseOption(choice.id)}
                    className="text-left p-4 rounded-xl bg-white/90 hover:bg-[#FFFBF2] border border-[#221F1A]/16 hover:border-[#B5332A] transition-all flex flex-col justify-between gap-3 group shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            lowersLoyalty ? 'text-[#B5332A]' : 'text-[#267262]'
                          }`}
                        >
                          {choice.stance}
                        </span>
                      </div>
                      <div className="font-serif text-base font-bold text-[#1E1B16] group-hover:text-[#B5332A] transition-colors leading-snug">
                        {choice.label}
                      </div>
                      <p className="text-xs text-[#595146] leading-relaxed">{choice.hint}</p>
                    </div>

                    <div className="pt-2.5 border-t border-[#221F1A]/10 text-[11px] font-mono text-[#7A7163] flex items-center justify-between">
                      <span>点击定此因果</span>
                      <span className={lowersLoyalty ? 'text-[#B5332A]' : 'text-[#267262]'}>
                        {lowersLoyalty ? '忠心将降' : '忠心将升'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ============================================
  // SETUP & HISTORY VIEW
  // ============================================
  return (
    <div className="space-y-5">
      {/* Banner */}
      <section className="rounded-2xl overflow-hidden border-2 border-[#C7B692]/50 bg-gradient-to-r from-[#182320] via-[#21332E] to-[#182320] p-6 sm:p-7 text-[#F4EFE4] shadow-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono tracking-[0.2em] text-[#E6C782] uppercase flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>MORTAL REALM MIRROR · 尘缘镜</span>
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#FAF6EC]">
              尘缘镜 · 师徒共入红尘历心
            </h1>
            <p className="text-sm text-[#DDE2DA] leading-relaxed">
              择一名门下弟子，与掌门一同封禁修为坠入凡世经历两幕百年因果。大梦初醒后，宗主与弟子皆可获得珍贵修炼感悟、永久根基或稀有红尘词条；师尊在红尘中的严酷或温情抉择，亦将深刻增减弟子忠心！
            </p>
          </div>

          <div className="bg-[#121C19]/80 border border-[#DFC99B]/40 rounded-xl px-4 py-3 text-xs text-[#F5F1E8] tabular-nums shrink-0 space-y-1">
            <div>
              尘缘镜状态：
              {cooldown === 0 ? (
                <span className="text-[#8CE6CB] font-semibold">镜面澄明 · 可立即入梦</span>
              ) : (
                <span className="text-[#F1C27D]">因果余韵未消（剩余 {cooldown} 季）</span>
              )}
            </div>
            <div className="text-[#C8CEC8]">
              催动耗费：{MORTAL_MIRROR_STONE_COST} 灵石 · 历劫冷却 2 季
            </div>
          </div>
        </div>
      </section>

      {/* Latest Awakening Outcome Card */}
      {latestRecord && (
        <section className="paper-surface rounded-2xl border-2 border-[#B58225]/55 p-6 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#221F1A]/12 pb-3">
            <div>
              <div className="text-xs font-mono text-[#9A6B16]">
                一梦百年 · 红尘悟道录（{latestRecord.realmName}）
              </div>
              <h2 className="font-serif text-xl font-bold text-[#1E1B16] mt-0.5">
                {latestRecord.endingTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onInspectDisciple(latestRecord.discipleId)}
                className="px-3 py-1.5 rounded-lg bg-[#EAE3D2] hover:bg-[#DFD6C0] text-xs font-medium text-[#1E1B16] transition-colors whitespace-nowrap"
              >
                查看 {latestRecord.discipleName} 档案
              </button>
              <button
                type="button"
                onClick={onDismissLatestRecord}
                className="px-3 py-1.5 rounded-lg bg-[#182320] hover:bg-[#243430] text-xs font-medium text-[#F4EFE4] transition-colors whitespace-nowrap"
              >
                收起梦录
              </button>
            </div>
          </div>

          <p className="text-sm text-[#3B352C] leading-relaxed">{latestRecord.summary}</p>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-2 border-t border-[#221F1A]/10 text-xs font-mono tabular-nums">
            <span className="text-[#9A6B16] font-bold">
              宗主修为感悟 +{latestRecord.patriarchExpGain}
            </span>
            <span className="text-[#267262] font-bold">
              {latestRecord.discipleName} 修为 +{latestRecord.discipleExpGain}
            </span>
            {latestRecord.disciplePowerGain > 0 && (
              <span className="text-[#1E1B16] font-semibold">
                永久根基战力 +{latestRecord.disciplePowerGain}
              </span>
            )}
            {latestRecord.discipleLifespanGain > 0 && (
              <span className="text-[#267262] font-semibold">
                寿元 +{latestRecord.discipleLifespanGain}年
              </span>
            )}
            {latestRecord.gainedTraitName && (
              <span className="text-[#B5332A] font-bold">
                领悟红尘词条【{latestRecord.gainedTraitName}】
              </span>
            )}
            <span
              className={`font-bold ${
                latestRecord.loyaltyDelta >= 0 ? 'text-[#267262]' : 'text-[#B5332A]'
              }`}
            >
              弟子忠心{' '}
              {latestRecord.loyaltyDelta >= 0
                ? `+${latestRecord.loyaltyDelta}`
                : latestRecord.loyaltyDelta}
            </span>
          </div>
        </section>
      )}

      {/* Setup 2-Column Picker */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left 5 cols: Choose Companion Disciple */}
        <section className="lg:col-span-5 paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-3">
            <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#267262]" />
              <span>01. 择选同行弟子</span>
            </h2>
            {selectedDisciple && (
              <span className="text-xs font-medium text-[#267262]">
                已选：{selectedDisciple.name}
              </span>
            )}
          </div>

          <div className="space-y-2 max-h-[470px] overflow-y-auto pr-1">
            {state.disciples.map((d) => {
              const active = d.id === validDiscipleId;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDiscipleId(d.id)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-white border-[#B5332A] shadow-sm'
                      : 'bg-white/65 border-[#221F1A]/10 hover:bg-white'
                  }`}
                >
                  <div className="w-10 h-13 rounded-lg overflow-hidden border border-[#221F1A]/15 shrink-0">
                    <DisciplePortrait
                      name={d.name}
                      gender={d.gender}
                      classType={d.classType}
                      portrait={d.portrait}
                      realm={d.realm}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-sm font-bold text-[#1E1B16] truncate">
                        {d.name}
                        {d.specialDestiny && (
                          <span
                            className="ml-1.5 text-[11px] font-semibold"
                            style={{ color: SPECIAL_DESTINIES[d.specialDestiny].colorHex }}
                          >
                            · {SPECIAL_DESTINIES[d.specialDestiny].name}
                          </span>
                        )}
                      </span>
                      {active && <Check className="w-4 h-4 text-[#B5332A] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#595146] font-mono tabular-nums mt-0.5 flex items-center justify-between gap-2">
                      <span>
                        {getRealmDisplay(d.realm, d.stage)} · {CLASS_META[d.classType].label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          d.loyalty <= 65 ? 'text-[#B5332A]' : 'text-[#267262]'
                        }`}
                      >
                        <Heart className="w-3 h-3" /> 忠{d.loyalty}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right 7 cols: Choose Mortal Realm & Enter CTA */}
        <section className="lg:col-span-7 paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-3">
            <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#B58225]" />
              <span>02. 择选凡世尘缘（共六重幻境）</span>
            </h2>
            <span className="text-xs text-[#645C50]">不同抉择可升或降忠心</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {MORTAL_REALMS.map((realm) => {
              const active = realm.id === selectedRealmId;
              return (
                <button
                  key={realm.id}
                  type="button"
                  onClick={() => setSelectedRealmId(realm.id)}
                  className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    active
                      ? 'bg-white border-[#B5332A] shadow-sm'
                      : 'bg-white/65 border-[#221F1A]/12 hover:bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-base font-bold text-[#1E1B16]">
                        {realm.name}
                      </span>
                      <span
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: realm.accentHex }}
                      >
                        {realm.eraTag}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-[#267262]">
                      {realm.themeFocus}
                    </div>
                    <p className="text-xs text-[#453F36] leading-relaxed">{realm.summary}</p>
                  </div>
                  <div className="pt-2 border-t border-[#221F1A]/10 text-[11px] text-[#7A7163]">
                    {realm.insightPreview}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#221F1A]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#453F36]">
              同行：
              <strong className="text-[#1E1B16]">
                {selectedDisciple ? selectedDisciple.name : '未选'}
              </strong>{' '}
              · 凡世：<strong className="text-[#B5332A]">{selectedRealm.name}</strong>
            </div>

            <button
              type="button"
              disabled={!canEnter}
              onClick={() =>
                selectedDisciple && onEnterMirror(selectedDisciple.id, selectedRealmId)
              }
              className={`px-6 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                canEnter
                  ? 'bg-[#B5332A] hover:bg-[#992921] text-white shadow-md'
                  : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
              }`}
            >
              {cooldown > 0
                ? `尘缘镜温养中（还需 ${cooldown} 季）`
                : `共入尘缘镜（消耗 ${MORTAL_MIRROR_STONE_COST} 灵石）`}
            </button>
          </div>
        </section>
      </div>

      {/* History Log */}
      {history.length > 0 && (
        <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-2.5">
            <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-1.5">
              <ScrollText className="w-4 h-4 text-[#9A6B16]" />
              <span>往世红尘历心录（{history.length} 卷）</span>
            </h3>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {history.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl bg-white/75 border border-[#221F1A]/10 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-serif font-bold text-[#1E1B16]">
                    <span className="font-mono text-[11px] font-normal text-[#7A7163] mr-2 tabular-nums">
                      {rec.year}年{SEASONS[rec.season]}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectDisciple(rec.discipleId)}
                      className="text-[#267262] hover:underline mr-1.5"
                    >
                      {rec.discipleName}
                    </button>
                    · {rec.realmName}（{rec.endingTitle}）
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] tabular-nums shrink-0">
                  <span className="text-[#9A6B16]">宗主+{rec.patriarchExpGain}</span>
                  <span className="text-[#267262]">弟子+{rec.discipleExpGain}</span>
                  {rec.gainedTraitName && (
                    <span className="text-[#B5332A] font-semibold">【{rec.gainedTraitName}】</span>
                  )}
                  <span className={rec.loyaltyDelta >= 0 ? 'text-[#267262]' : 'text-[#B5332A]'}>
                    忠心 {rec.loyaltyDelta >= 0 ? `+${rec.loyaltyDelta}` : rec.loyaltyDelta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
