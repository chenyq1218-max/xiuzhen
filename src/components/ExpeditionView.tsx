import { useState } from 'react';
import { Swords, Compass, Check, Trophy, AlertTriangle } from 'lucide-react';
import { CLASS_META, SECRET_REALMS, SECT_ASSETS, SPECIAL_DESTINIES } from '../cultivation/data';
import { computeDisciplePower, getRealmDisplay } from '../cultivation/engine';
import { SecretRealmConfig, SectGameState } from '../cultivation/types';
import { ResilientImage } from './ResilientImage';
import { DisciplePortrait } from './DisciplePortrait';

interface ExpeditionViewProps {
  state: SectGameState;
  onDispatch: (realmId: SecretRealmConfig['id'], squadIds: string[]) => void;
}

export function ExpeditionView({ state, onDispatch }: ExpeditionViewProps) {
  const [selectedRealm, setSelectedRealm] = useState<SecretRealmConfig['id']>('qingyun');
  const [squadIds, setSquadIds] = useState<string[]>(() =>
    state.disciples
      .slice()
      .sort((a, b) => b.power - a.power)
      .slice(0, Math.min(3, state.disciples.length))
      .map((d) => d.id)
  );

  // Filter out disciples who may have died or been expelled
  const validSquadIds = squadIds.filter((id) => state.disciples.some((d) => d.id === id));

  const toggleDisciple = (id: string) => {
    if (validSquadIds.includes(id)) {
      setSquadIds(validSquadIds.filter((x) => x !== id));
    } else if (validSquadIds.length < 3) {
      setSquadIds([...validSquadIds, id]);
    }
  };

  const realmCfg = SECRET_REALMS.find((r) => r.id === selectedRealm) ?? SECRET_REALMS[0];
  const squadPower = state.disciples
    .filter((d) => validSquadIds.includes(d.id))
    .reduce(
      (sum, d) => sum + computeDisciplePower(d, state.doctrine, state.buildings.arena.level),
      0
    );
  const estWinPct = Math.round(
    Math.max(20, Math.min(95, (0.52 + (squadPower / realmCfg.recommendedPower - 1) * 0.65) * 100))
  );
  const canLaunch =
    state.expeditionCooldown === 0 &&
    validSquadIds.length > 0 &&
    state.resources.spiritStones >= realmCfg.entryCostStones;

  return (
    <div className="space-y-5">
      {/* Ink-Wash Secret Realm Panorama Banner */}
      <section className="relative rounded-2xl overflow-hidden border-2 border-[#C7B692]/50 min-h-[240px] flex flex-col justify-end p-6 sm:p-8 shadow-xl">
        <div className="absolute inset-0">
          <ResilientImage
            src={SECT_ASSETS.secretRealm}
            alt="太虚秘境古剑云海画卷"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141E1C] via-[#141E1C]/60 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono tracking-[0.2em] text-[#E6C782] uppercase flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>SECRET REALM EXPEDITION · 御剑历练</span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FAF7F0]">
              云海秘境 · 组队夺宝斩妖
            </h1>
            <p className="text-sm text-[#E4E0D4] leading-relaxed">
              挑选最多 3 名精锐门人御剑探查上古遗迹。胜出可夺天地玄黄法宝与灵石灵草，历练归途更有概率触发老爷爷苏醒、随身空间、上古传承、入魔等修真奇遇！
            </p>
          </div>
          <div className="bg-[#182320]/90 border border-[#DFC99B]/40 rounded-xl px-4 py-3 text-xs text-[#F5F1E8] tabular-nums shrink-0">
            <div>
              传送阵状态：
              {state.expeditionCooldown === 0 ? (
                <span className="text-[#8CE6CB] font-semibold">灵力充盈 · 可立即出发</span>
              ) : (
                <span className="text-[#F1C27D]">聚灵冷却中（剩余 {state.expeditionCooldown} 季）</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Realm Selector + Squad Picker */}
        <div className="lg:col-span-7 space-y-5">
          {/* 3 Secret Realms */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
            <h2 className="font-serif text-lg font-bold text-[#1E1B16]">01. 选择历练秘境</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {SECRET_REALMS.map((realm) => {
                const active = selectedRealm === realm.id;
                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => setSelectedRealm(realm.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                      active
                        ? 'bg-white border-[#B5332A] shadow-sm'
                        : 'bg-white/60 border-[#221F1A]/12 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="font-serif text-base font-bold text-[#1E1B16]">
                          {realm.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#B58225] tabular-nums">
                          {realm.entryCostStones}灵石
                        </span>
                      </div>
                      <div className="text-[11px] text-[#645C50]">{realm.dangerLabel}</div>
                      <p className="text-xs text-[#453F36] leading-relaxed pt-1">
                        {realm.description}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#221F1A]/10 text-[11px] font-mono text-[#267262] tabular-nums">
                      推荐战力 {realm.recommendedPower}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Squad Picker */}
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#1E1B16]">
                02. 编选出征小队（已选 {validSquadIds.length}/3）
              </h2>
              <span className="font-mono text-xs text-[#B58225] font-semibold tabular-nums">
                小队总战力 {squadPower}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {state.disciples.map((d) => {
                const picked = validSquadIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDisciple(d.id)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                      picked
                        ? 'bg-white border-[#267262] shadow-sm'
                        : 'bg-white/60 border-[#221F1A]/10 hover:bg-white'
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
                        {picked && <Check className="w-4 h-4 text-[#267262] shrink-0" />}
                      </div>
                      <div className="text-[11px] text-[#595146] font-mono tabular-nums">
                        {getRealmDisplay(d.realm, d.stage)} · {CLASS_META[d.classType].label} · 战力 {d.power}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Dispatch Summary + Latest Report */}
        <aside className="lg:col-span-5 space-y-5">
          <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#1E1B16] border-b border-[#221F1A]/12 pb-3">
              出征战前推演 · {realmCfg.name}
            </h2>
            <div className="space-y-2.5 text-sm tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[#595146]">我方小队战力</span>
                <span className="font-mono font-bold text-[#1E1B16]">{squadPower}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#595146]">秘境推荐战力</span>
                <span className="font-mono font-semibold text-[#B58225]">{realmCfg.recommendedPower}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#595146]">天机推演胜率</span>
                <span
                  className={`font-mono font-bold ${
                    estWinPct >= 70 ? 'text-[#267262]' : estWinPct >= 45 ? 'text-[#B58225]' : 'text-[#B5332A]'
                  }`}
                >
                  约 {estWinPct}%
                </span>
              </div>
              <div className="pt-2 border-t border-[#221F1A]/10 text-xs text-[#453F36]">
                预期收获：{realmCfg.rewardPreview}
              </div>
            </div>

            <button
              type="button"
              disabled={!canLaunch}
              onClick={() => onDispatch(selectedRealm, validSquadIds)}
              className={`w-full py-3 px-5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                canLaunch
                  ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                  : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
              }`}
            >
              <Swords className="w-4 h-4" />
              <span>
                {state.expeditionCooldown > 0
                  ? `传送阵聚灵中（还需 ${state.expeditionCooldown} 季）`
                  : `开启传送阵出征（消耗 ${realmCfg.entryCostStones} 灵石）`}
              </span>
            </button>
          </section>

          {state.lastExpeditionReport && (
            <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-[#1E1B16] flex items-center gap-2">
                  {state.lastExpeditionReport.victory ? (
                    <Trophy className="w-4 h-4 text-[#B58225]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#B5332A]" />
                  )}
                  <span>最近战报 · {state.lastExpeditionReport.realmName}</span>
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    state.lastExpeditionReport.victory ? 'text-[#267262]' : 'text-[#B5332A]'
                  }`}
                >
                  {state.lastExpeditionReport.victory ? '大获全胜' : '遭遇伏击'}
                </span>
              </div>
              <p className="text-sm text-[#453F36] leading-relaxed">
                {state.lastExpeditionReport.narrative}
              </p>
              <div className="pt-2 border-t border-[#221F1A]/10 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-[#267262] tabular-nums">
                <span>灵石 +{state.lastExpeditionReport.gainedStones}</span>
                <span>灵草 +{state.lastExpeditionReport.gainedHerbs}</span>
                {state.lastExpeditionReport.gainedPills > 0 && (
                  <span>丹药 +{state.lastExpeditionReport.gainedPills}</span>
                )}
                {state.lastExpeditionReport.gainedArtifactName && (
                  <span className="text-[#9A6B16] font-semibold">
                    法器 【{state.lastExpeditionReport.gainedArtifactName}】
                  </span>
                )}
                {state.lastExpeditionReport.gainedPrestige > 0 && (
                  <span>声望 +{state.lastExpeditionReport.gainedPrestige}</span>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
