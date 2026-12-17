import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  PackageCheck,
  Pause,
  Play,
  Plus,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { CLASS_META, SECRET_REALMS, SECT_ASSETS, SPECIAL_DESTINIES } from '../cultivation/data';
import {
  computeDisciplePower,
  getDailyLuckMeta,
  getIdleExpeditionState,
  getRealmDisplay,
} from '../cultivation/engine';
import {
  DiscipleClass,
  MortalMirrorRecord,
  MortalRealmId,
  SecretRealmConfig,
  SectGameState,
} from '../cultivation/types';
import { ResilientImage } from './ResilientImage';
import { DisciplePortrait } from './DisciplePortrait';
import { MortalMirrorView } from './MortalMirrorView';

interface ExpeditionViewProps {
  state: SectGameState;
  subTab: 'expedition' | 'mirror';
  onChangeSubTab: (tab: 'expedition' | 'mirror') => void;
  preselectedMirrorDiscipleId?: string | null;
  latestMirrorRecord: MortalMirrorRecord | null;
  onDismissLatestMirrorRecord: () => void;
  onConfigureIdle: (patch: {
    realmId?: SecretRealmConfig['id'];
    squadIds?: string[];
    running?: boolean;
  }) => void;
  onCompleteIdleWave: (isEliteBoss: boolean) => void;
  onClaimIdleLoot: () => void;
  onEnterMortalMirror: (discipleId: string, realmId: MortalRealmId) => void;
  onChooseMortalMirror: (choiceId: string) => void;
  onAbandonMortalMirror: () => void;
  onInspectDisciple: (discipleId: string) => void;
}

interface RealmMonsterSpec {
  name: string;
  title: string;
  accentHex: string;
  hpBase: number;
  isBoss: boolean;
}

interface DamagePop {
  id: number;
  text: string;
  crit: boolean;
  offsetX: number;
}

function getMonsterForWave(
  realmId: SecretRealmConfig['id'],
  waveNumber: number
): RealmMonsterSpec {
  const isBoss = waveNumber % 5 === 0;
  if (realmId === 'taixu') {
    if (isBoss) {
      return {
        name: '混沌妖皇',
        title: '太虚镇殿魔尊',
        accentHex: '#C9473A',
        hpBase: 2600,
        isBoss: true,
      };
    }
    const pool = ['太虚古圣傀', '裂空剑灵', '九霄雷兽'];
    return {
      name: pool[(waveNumber - 1) % pool.length],
      title: '太虚古殿守卫',
      accentHex: '#B58225',
      hpBase: 1450,
      isBoss: false,
    };
  }
  if (realmId === 'chiyan') {
    if (isBoss) {
      return {
        name: '炎狱魔将',
        title: '赤炎窟主',
        accentHex: '#D14B33',
        hpBase: 1450,
        isBoss: true,
      };
    }
    const pool = ['赤炎火蛟', '熔岩魔傀', '焚天妖鸦'];
    return {
      name: pool[(waveNumber - 1) % pool.length],
      title: '魔窟妖将',
      accentHex: '#C9632B',
      hpBase: 820,
      isBoss: false,
    };
  }
  if (isBoss) {
    return {
      name: '青云古剑灵王',
      title: '古墟镇碑妖王',
      accentHex: '#267262',
      hpBase: 760,
      isBoss: true,
    };
  }
  const pool = ['青鳞妖狼', '古墓剑傀', '玄石灵猿'];
  return {
    name: pool[(waveNumber - 1) % pool.length],
    title: '古墟妖兽',
    accentHex: '#3A8B78',
    hpBase: 440,
    isBoss: false,
  };
}

function getSlashColor(classType: DiscipleClass): string {
  switch (classType) {
    case 'sword':
      return '#F2D28B';
    case 'talisman':
      return '#7CE0CA';
    case 'alchemy':
      return '#F08C54';
    default:
      return '#E5E0D0';
  }
}

function MonsterEmblemSvg({
  realmId,
  isBoss,
  accentHex,
}: {
  realmId: SecretRealmConfig['id'];
  isBoss: boolean;
  accentHex: string;
}) {
  return (
    <svg viewBox="0 0 120 120" className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-lg">
      <defs>
        <radialGradient id={`m-aura-${realmId}-${isBoss ? 'b' : 'n'}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accentHex} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#141E1C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="54" fill={`url(#m-aura-${realmId}-${isBoss ? 'b' : 'n'})`} />
      {/* Ink-wash ring */}
      <circle
        cx="60"
        cy="60"
        r={isBoss ? 44 : 38}
        fill="#161E1C"
        stroke={accentHex}
        strokeWidth={isBoss ? 2.8 : 2}
        strokeDasharray={isBoss ? '8 4' : 'none'}
      />
      {/* Stylized horns & demon mask silhouette */}
      <path
        d="M32 48 C24 30, 34 18, 45 26 C42 35, 44 41, 48 44 Z"
        fill={accentHex}
        opacity="0.92"
      />
      <path
        d="M88 48 C96 30, 86 18, 75 26 C78 35, 76 41, 72 44 Z"
        fill={accentHex}
        opacity="0.92"
      />
      <path
        d="M35 58 C35 38, 85 38, 85 58 C85 80, 72 92, 60 95 C48 92, 35 80, 35 58 Z"
        fill="#242E2B"
        stroke="#DFC99B"
        strokeWidth="1.6"
      />
      {/* Glowing eyes */}
      <path d="M44 58 L54 62 L45 64 Z" fill="#F8D27C" />
      <path d="M76 58 L66 62 L75 64 Z" fill="#F8D27C" />
      {/* Forehead seal */}
      <path d="M60 44 L64 52 L60 56 L56 52 Z" fill={accentHex} />
      {/* Fang smile */}
      <path
        d="M47 76 Q60 83 73 76"
        fill="none"
        stroke="#DFC99B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M51 77 L53 83 L55 78 M65 78 L67 83 L69 77" fill="#FAF7F0" />
    </svg>
  );
}

export function ExpeditionView({
  state,
  subTab,
  onChangeSubTab,
  preselectedMirrorDiscipleId,
  latestMirrorRecord,
  onDismissLatestMirrorRecord,
  onConfigureIdle,
  onCompleteIdleWave,
  onClaimIdleLoot,
  onEnterMortalMirror,
  onChooseMortalMirror,
  onAbandonMortalMirror,
  onInspectDisciple,
}: ExpeditionViewProps) {
  const idle = getIdleExpeditionState(state);
  const rosterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (state.activeMortalSession && subTab !== 'mirror') {
      onChangeSubTab('mirror');
    }
  }, [state.activeMortalSession, subTab, onChangeSubTab]);

  const realmCfg = SECRET_REALMS.find((r) => r.id === idle.realmId) ?? SECRET_REALMS[0];
  const squad = idle.squadIds
    .map((id) => state.disciples.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const squadPower = squad.reduce(
    (sum, d) => sum + computeDisciplePower(d, state.doctrine, state.buildings.arena.level),
    0
  );
  const powerRatio = squadPower / Math.max(1, realmCfg.recommendedPower);
  const efficiencyPct = Math.round(Math.max(45, Math.min(210, (0.72 + powerRatio * 0.45) * 100)));
  const dailyLuck = state.dailyLuck ?? 55;
  const luckMeta = getDailyLuckMeta(dailyLuck);

  const currentWaveNumber = idle.wavesCleared + 1;
  const monster = getMonsterForWave(idle.realmId, currentWaveNumber);

  // Live animated battle state
  const [monsterHp, setMonsterHp] = useState<number>(monster.hpBase);
  const [monsterMaxHp, setMonsterMaxHp] = useState<number>(monster.hpBase);
  const [activeAttackerIdx, setActiveAttackerIdx] = useState<number>(-1);
  const [slashColor, setSlashColor] = useState<string>('#F2D28B');
  const [slashKey, setSlashKey] = useState<number>(0);
  const [bossHitKey, setBossHitKey] = useState<number>(0);
  const [bossCounterKey, setBossCounterKey] = useState<number>(0);
  const [damagePops, setDamagePops] = useState<DamagePop[]>([]);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);

  const turnIdxRef = useRef(0);
  const popIdRef = useRef(1);
  const onCompleteWaveRef = useRef(onCompleteIdleWave);
  onCompleteWaveRef.current = onCompleteIdleWave;

  // Reset monster HP when switching realms or wave number advances
  useEffect(() => {
    const spec = getMonsterForWave(idle.realmId, idle.wavesCleared + 1);
    setMonsterMaxHp(spec.hpBase);
    setMonsterHp(spec.hpBase);
  }, [idle.realmId, idle.wavesCleared]);

  // Real-time idle combat tick loop when viewing the Secret Realm tab
  useEffect(() => {
    if (subTab !== 'expedition' || !idle.running || squad.length === 0 || state.activeEvent) {
      return;
    }

    const interval = window.setInterval(() => {
      const attackerIdx = turnIdxRef.current % squad.length;
      const attacker = squad[attackerIdx];
      turnIdxRef.current += 1;

      if (!attacker) return;
      const power = computeDisciplePower(attacker, state.doctrine, state.buildings.arena.level);
      const isCrit = Math.random() < 0.2 + Math.max(0, (dailyLuck - 50) * 0.002);
      const baseDmg = Math.max(26, Math.round(power * (0.48 + Math.random() * 0.16)));
      const dmg = isCrit ? Math.round(baseDmg * 1.65) : baseDmg;

      setActiveAttackerIdx(attackerIdx);
      setSlashColor(getSlashColor(attacker.classType));
      setSlashKey((k) => k + 1);
      setBossHitKey((k) => k + 1);

      const newPop: DamagePop = {
        id: popIdRef.current++,
        text: isCrit ? `会心 -${dmg}` : `-${dmg}`,
        crit: isCrit,
        offsetX: Math.round((Math.random() - 0.5) * 44),
      };
      setDamagePops((prev) => [...prev.slice(-4), newPop]);

      setMonsterHp((prevHp) => {
        const nextHp = Math.max(0, prevHp - dmg);
        if (nextHp <= 0) {
          const isBossWave = (idle.wavesCleared + 1) % 5 === 0;
          setWaveBanner(
            isBossWave
              ? `斩灭【${monster.name}】！首领重宝已入战利宝囊`
              : `击破【${monster.name}】！战利品已自动入囊`
          );
          window.setTimeout(() => {
            onCompleteWaveRef.current(isBossWave);
          }, 180);
          return 0;
        }
        // Occasional monster counter animation for dynamic feel
        if (turnIdxRef.current % 3 === 0) {
          window.setTimeout(() => setBossCounterKey((k) => k + 1), 320);
        }
        return nextHp;
      });
    }, 950);

    return () => window.clearInterval(interval);
  }, [
    subTab,
    idle.running,
    idle.wavesCleared,
    idle.realmId,
    squad,
    state.doctrine,
    state.buildings.arena.level,
    state.activeEvent,
    dailyLuck,
    monster.name,
  ]);

  useEffect(() => {
    if (!waveBanner) return;
    const t = window.setTimeout(() => setWaveBanner(null), 1650);
    return () => window.clearTimeout(t);
  }, [waveBanner]);

  const toggleDisciple = (id: string) => {
    if (idle.squadIds.includes(id)) {
      onConfigureIdle({ squadIds: idle.squadIds.filter((x) => x !== id) });
    } else if (idle.squadIds.length < 3) {
      onConfigureIdle({ squadIds: [...idle.squadIds, id], running: true });
    }
  };

  const handleAutoPickStrongest = () => {
    const top3 = state.disciples
      .slice()
      .sort(
        (a, b) =>
          computeDisciplePower(b, state.doctrine, state.buildings.arena.level) -
          computeDisciplePower(a, state.doctrine, state.buildings.arena.level)
      )
      .slice(0, 3)
      .map((d) => d.id);
    onConfigureIdle({ squadIds: top3, running: top3.length > 0 });
  };

  const pendingLoot = idle.pendingLoot;
  const hasPendingLoot =
    pendingLoot.spiritStones > 0 ||
    pendingLoot.spiritHerbs > 0 ||
    pendingLoot.artifactEssence > 0 ||
    pendingLoot.qiPills > 0 ||
    pendingLoot.foundationPills > 0 ||
    pendingLoot.prestige > 0 ||
    pendingLoot.artifactNames.length > 0;

  const hpPct = monsterMaxHp > 0 ? Math.max(0, Math.min(100, Math.round((monsterHp / monsterMaxHp) * 100))) : 0;

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher: Secret Realm Idle vs Mortal Realm Mirror */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#22312D] border border-white/10">
          <button
            type="button"
            onClick={() => onChangeSubTab('expedition')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'expedition'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            云海秘境 · 挂机历练
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('mirror')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              subTab === 'mirror'
                ? 'bg-[#F4EFE4] text-[#1E1B16] shadow-sm'
                : 'text-[#C8CEC8] hover:text-white'
            }`}
          >
            尘缘镜 · 红尘历心{state.activeMortalSession ? '（入镜中）' : ''}
          </button>
        </div>

        <div className="text-xs font-mono text-[#E3DEC9] tabular-nums">
          已斩破 {idle.wavesCleared} 波妖兽 · 今日运势 {dailyLuck}（{luckMeta.label}）· 尘缘镜冷却{' '}
          {state.mortalMirrorCooldown ?? 0} 季
        </div>
      </div>

      {subTab === 'mirror' ? (
        <MortalMirrorView
          state={state}
          preselectedDiscipleId={preselectedMirrorDiscipleId}
          latestRecord={latestMirrorRecord}
          onDismissLatestRecord={onDismissLatestMirrorRecord}
          onEnterMirror={onEnterMortalMirror}
          onChooseOption={onChooseMortalMirror}
          onAbandonMirror={onAbandonMortalMirror}
          onInspectDisciple={onInspectDisciple}
        />
      ) : (
        <>
          {/* LIVE ANIMATED IDLE COMBAT ARENA */}
          <section className="relative rounded-2xl overflow-hidden border-2 border-[#C7B692]/55 shadow-2xl">
            <div className="absolute inset-0">
              <ResilientImage
                src={SECT_ASSETS.secretRealm}
                alt="太虚秘境古剑云海画卷"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#131C1A]/85 via-[#131C1A]/70 to-[#131C1A]/92" />
            </div>

            <div className="relative z-10 p-5 sm:p-6 space-y-5">
              {/* Arena Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-3.5">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-mono tracking-[0.18em] text-[#E6C782] uppercase flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>IDLE SECRET REALM · 自动斩妖挂机产出</span>
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#FAF7F0]">
                      {realmCfg.name} · 第 {currentWaveNumber} 波
                    </h1>
                    <span className="text-xs font-mono text-[#D5D0BE] tabular-nums">
                      小队战力 {squadPower} / 推荐 {realmCfg.recommendedPower} · 产出效率{' '}
                      <strong className="text-[#8CE6CB]">{efficiencyPct}%</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={squad.length === 0}
                    onClick={() => onConfigureIdle({ running: !idle.running })}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      squad.length === 0
                        ? 'bg-white/10 text-white/40 cursor-not-allowed'
                        : idle.running
                          ? 'bg-[#267262] hover:bg-[#1E5D50] text-white'
                          : 'bg-[#B58225] hover:bg-[#9A6B16] text-white'
                    }`}
                  >
                    {idle.running ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>挂机激战中 · 暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>开启挂机历练</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Battle Stage: Left 3 Clickable Disciple Slots | Center Slash Clash | Right Monster */}
              <div className="grid md:grid-cols-12 gap-4 items-center min-h-[220px]">
                {/* Left 5 cols: 3 Clickable Squad Slots */}
                <div className="md:col-span-5 space-y-2.5">
                  {[0, 1, 2].map((slotIdx) => {
                    const disc = squad[slotIdx];
                    const isAttacking = idle.running && activeAttackerIdx === slotIdx && slashKey > 0;
                    if (!disc) {
                      return (
                        <button
                          key={`empty-${slotIdx}`}
                          type="button"
                          onClick={() =>
                            rosterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          }
                          className="w-full h-[64px] rounded-xl border border-dashed border-[#DFC99B]/40 bg-[#182320]/60 hover:bg-[#22312D]/80 text-[#DFC99B] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          <span>空置阵位 · 点击下方配置出战弟子</span>
                        </button>
                      );
                    }
                    const dPower = computeDisciplePower(
                      disc,
                      state.doctrine,
                      state.buildings.arena.level
                    );
                    return (
                      <div
                        key={`${disc.id}-${isAttacking ? slashKey : 0}`}
                        className={`relative rounded-xl border px-3 py-2 flex items-center gap-3 transition-colors ${
                          isAttacking
                            ? 'bg-[#283B35]/95 border-[#E6C782] animate-arena-lunge'
                            : 'bg-[#182320]/85 border-white/15'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onInspectDisciple(disc.id)}
                          className="w-11 h-11 rounded-full overflow-hidden border border-[#DFC99B]/60 shrink-0"
                          title={`查看 ${disc.name} 档案`}
                        >
                          <DisciplePortrait
                            name={disc.name}
                            gender={disc.gender}
                            classType={disc.classType}
                            portrait={disc.portrait}
                            realm={disc.realm}
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-serif text-sm font-bold text-[#FAF7F0] truncate">
                              {disc.name}
                              <span className="ml-1.5 text-[11px] font-sans font-normal text-[#DFC99B]">
                                {CLASS_META[disc.classType].label}
                              </span>
                            </span>
                            <span className="font-mono text-xs font-bold text-[#F2D28B] tabular-nums">
                              战力 {dPower}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#B8C4BF] font-mono tabular-nums mt-0.5">
                            <span>{getRealmDisplay(disc.realm, disc.stage)}</span>
                            <span>{isAttacking ? '施诀破敌中' : '御剑列阵'}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleDisciple(disc.id)}
                          title="撤下该弟子"
                          className="p-1.5 rounded-lg text-[#C8CEC8] hover:text-white hover:bg-white/10 transition-colors shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Center 2 cols: Animated Sword / Spell Beam Clash */}
                <div className="md:col-span-2 flex flex-col items-center justify-center relative h-20 md:h-40 select-none">
                  {idle.running && squad.length > 0 && slashKey > 0 ? (
                    <div
                      key={`slash-${slashKey}`}
                      className="w-full flex items-center justify-center animate-arena-slash"
                    >
                      <div
                        className="h-1.5 w-24 rounded-full"
                        style={{
                          background: `linear-gradient(90deg, transparent, ${slashColor}, #FFFFFF)`,
                          boxShadow: `0 0 14px ${slashColor}`,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="text-center text-xs text-[#C8CEC8]/80 space-y-1">
                      <Swords className="w-6 h-6 mx-auto text-[#DFC99B]/70" />
                      <span>{squad.length === 0 ? '请先点选弟子' : '已暂停挂机'}</span>
                    </div>
                  )}

                  {waveBanner && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#182320]/95 border border-[#E6C782]/60 text-[#F2D28B] text-[11px] font-medium px-3 py-1 rounded-lg shadow-lg">
                      {waveBanner}
                    </div>
                  )}
                </div>

                {/* Right 5 cols: Realm Demon / Boss Target */}
                <div className="md:col-span-5">
                  <div className="relative rounded-2xl bg-[#182320]/88 border border-[#DFC99B]/35 p-4 flex flex-col items-center text-center space-y-2.5 overflow-visible">
                    {/* Floating Damage Popups */}
                    <div className="pointer-events-none absolute top-4 left-1/2 z-20">
                      {damagePops.map((pop) => (
                        <div
                          key={pop.id}
                          style={{ marginLeft: `${pop.offsetX}px` }}
                          className={`absolute left-0 top-0 whitespace-nowrap font-mono font-bold tabular-nums animate-damage-pop ${
                            pop.crit
                              ? 'text-base text-[#F7C95B] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]'
                              : 'text-sm text-[#FAF7F0] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]'
                          }`}
                        >
                          {pop.text}
                        </div>
                      ))}
                    </div>

                    <div
                      key={`boss-${bossHitKey}-${bossCounterKey}`}
                      className={
                        bossHitKey > 0
                          ? 'animate-arena-hit'
                          : bossCounterKey > 0
                            ? 'animate-arena-boss-strike'
                            : ''
                      }
                    >
                      <MonsterEmblemSvg
                        realmId={idle.realmId}
                        isBoss={monster.isBoss}
                        accentHex={monster.accentHex}
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="text-[11px] font-mono text-[#E6C782]">
                        {monster.isBoss ? '【秘境首领 · 双倍重宝】' : monster.title}
                      </div>
                      <div className="font-serif text-lg font-bold text-[#FAF7F0]">
                        {monster.name}
                      </div>
                    </div>

                    {/* Monster HP Bar */}
                    <div className="w-full space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#D5D0BE] tabular-nums">
                        <span>气血</span>
                        <span>
                          {monsterHp} / {monsterMaxHp} ({hpPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white/12 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${hpPct}%`,
                            backgroundColor: monster.isBoss ? '#C9473A' : '#D48A3B',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* LOWER 12-COL CONTROL & LOOT SECTION */}
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Left 7 Cols: Realm Switcher + Clickable Disciple Configuration */}
            <div className="lg:col-span-7 space-y-5">
              {/* 3 Secret Realms */}
              <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold text-[#1E1B16]">
                    01. 切换挂机秘境（随时免费切换）
                  </h2>
                  <span className="text-xs text-[#645C50]">
                    切屏或过季同样持续产出战利
                  </span>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {SECRET_REALMS.map((realm) => {
                    const active = idle.realmId === realm.id;
                    const rEff = Math.round(
                      Math.max(
                        45,
                        Math.min(210, (0.72 + (squadPower / realm.recommendedPower) * 0.45) * 100)
                      )
                    );
                    return (
                      <button
                        key={realm.id}
                        type="button"
                        onClick={() => onConfigureIdle({ realmId: realm.id })}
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
                            {active && (
                              <span className="text-[11px] font-semibold text-[#B5332A]">
                                挂机中
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#645C50]">{realm.dangerLabel}</div>
                          <p className="text-xs text-[#453F36] leading-relaxed pt-1">
                            {realm.rewardPreview}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#221F1A]/10 flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span className="text-[#645C50]">推荐 {realm.recommendedPower}</span>
                          <span className="text-[#267262] font-semibold">效率 {rEff}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Clickable Disciple Configuration Roster */}
              <section
                ref={rosterRef}
                className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold text-[#1E1B16] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#267262]" />
                    <span>02. 点击配置挂机弟子（已选 {squad.length}/3）</span>
                  </h2>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={handleAutoPickStrongest}
                      className="text-[#1F6556] hover:text-[#B5332A] font-semibold underline decoration-dotted underline-offset-2"
                    >
                      一键编入最强三人
                    </button>
                    {squad.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onConfigureIdle({ squadIds: [], running: false })}
                        className="text-[#7A7163] hover:text-[#B5332A]"
                      >
                        清空阵位
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {state.disciples.map((d) => {
                    const picked = idle.squadIds.includes(d.id);
                    const full = !picked && idle.squadIds.length >= 3;
                    const dPower = computeDisciplePower(
                      d,
                      state.doctrine,
                      state.buildings.arena.level
                    );
                    return (
                      <button
                        key={d.id}
                        type="button"
                        disabled={full}
                        onClick={() => toggleDisciple(d.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                          picked
                            ? 'bg-white border-[#267262] shadow-sm'
                            : full
                              ? 'bg-white/40 border-[#221F1A]/8 opacity-60 cursor-not-allowed'
                              : 'bg-white/70 border-[#221F1A]/12 hover:bg-white'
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
                            {getRealmDisplay(d.realm, d.stage)} · {CLASS_META[d.classType].label} · 战力{' '}
                            {dPower}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right 5 Cols: Pending Idle Loot Vault + Recent Wave Feed */}
            <aside className="lg:col-span-5 space-y-5">
              <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-3">
                  <h2 className="font-serif text-xl font-bold text-[#1E1B16] flex items-center gap-2">
                    <PackageCheck className="w-5 h-5 text-[#B58225]" />
                    <span>挂机战利宝囊</span>
                  </h2>
                  <span className="font-mono text-xs text-[#645C50] tabular-nums">
                    每 5 波现身秘境妖王
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
                  <div className="rounded-xl bg-white/80 border border-[#221F1A]/10 p-3">
                    <div className="text-[#645C50]">待收灵石</div>
                    <div className="text-lg font-bold text-[#9A6B16] mt-0.5">
                      +{pendingLoot.spiritStones}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-[#221F1A]/10 p-3">
                    <div className="text-[#645C50]">待收灵草</div>
                    <div className="text-lg font-bold text-[#1F6556] mt-0.5">
                      +{pendingLoot.spiritHerbs}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-[#221F1A]/10 p-3">
                    <div className="text-[#645C50]">器魂精金</div>
                    <div className="text-lg font-bold text-[#9A6B16] mt-0.5">
                      +{pendingLoot.artifactEssence}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-[#221F1A]/10 p-3">
                    <div className="text-[#645C50]">丹药 · 声望</div>
                    <div className="text-sm font-bold text-[#B5332A] mt-1">
                      丹 ×{pendingLoot.qiPills + pendingLoot.foundationPills} · 声 +{pendingLoot.prestige}
                    </div>
                  </div>
                </div>

                {pendingLoot.discipleExp > 0 && (
                  <div className="text-xs text-[#267262] font-mono tabular-nums">
                    小队成员已实时吸收实战修为 +{pendingLoot.discipleExp}
                  </div>
                )}

                {pendingLoot.artifactNames.length > 0 && (
                  <div className="rounded-xl bg-[#FAF4E5] border border-[#B58225]/35 p-3 space-y-1 text-xs">
                    <div className="font-serif font-bold text-[#9A6B16] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>挂机爆出法器（已自动存入宗门宝库）</span>
                    </div>
                    <div className="text-[#453F36] leading-relaxed">
                      {pendingLoot.artifactNames.join(' · ')}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!hasPendingLoot}
                  onClick={onClaimIdleLoot}
                  className={`w-full py-3 px-5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                    hasPendingLoot
                      ? 'bg-[#B5332A] hover:bg-[#992921] text-white'
                      : 'bg-[#DDD5C3] text-[#7A7163] cursor-not-allowed'
                  }`}
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>{hasPendingLoot ? '一键收取挂机战利' : '正在斩妖积攒战利中…'}</span>
                </button>
              </section>

              {/* Recent Wave Combat Feed */}
              <section className="paper-surface rounded-2xl border border-[#221F1A]/15 p-5 space-y-3">
                <h3 className="font-serif text-base font-bold text-[#1E1B16]">实时斩妖战报</h3>
                {idle.recentLogs.length === 0 ? (
                  <p className="text-xs text-[#645C50]">
                    配置弟子并开启挂机后，每斩破一波秘境妖兽都将在此记录战利。
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {idle.recentLogs.map((line, i) => (
                      <div
                        key={i}
                        className="text-xs text-[#3A352E] leading-relaxed pb-2 border-b border-[#221F1A]/8 last:border-b-0"
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
