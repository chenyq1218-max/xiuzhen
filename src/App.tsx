import { useEffect, useState, useCallback } from 'react';
import { AlchemyTreasuryView } from './components/AlchemyTreasuryView';
import { DiscipleRosterView } from './components/DiscipleRosterView';
import { ExpeditionView } from './components/ExpeditionView';
import { MountainMapView } from './components/MountainMapView';
import { SectEventModal } from './components/SectEventModal';
import { SectFoundingScreen } from './components/SectFoundingScreen';
import { SectTopBar } from './components/SectTopBar';
import { SEASONS, SECT_RANKS } from './cultivation/data';
import {
  advanceSeason,
  appointSectTitle,
  assignDiscipleRole,
  attemptBreakthrough,
  autoEquipBestForDisciple,
  batchAutoAssignNonInner,
  batchBreakthroughNonInner,
  batchExpelNonInner,
  batchFeedQiPillsNonInner,
  batchRecruitAllCandidates,
  batchSetTier,
  brewPill,
  calculateSeasonalRates,
  computeSectTotalPower,
  createInitialSectState,
  equipArtifact,
  expelDisciple,
  feedDisciplePill,
  forgeArtifact,
  getDiscipleCap,
  loadSectState,
  recruitCandidate,
  refreshCandidatesNow,
  resolveSectEvent,
  runExpedition,
  setDiscipleTier,
  smeltArtifact,
  unequipArtifact,
  upgradeBuilding,
} from './cultivation/engine';
import { sectAudio } from './cultivation/audio';
import {
  ArtifactCategory,
  BuildingId,
  DiscipleTier,
  GameSpeed,
  MapYieldPopup,
  NavTab,
  SecretRealmConfig,
  SectDoctrineId,
  SectGameState,
  SectTitle,
} from './cultivation/types';

export default function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<SectGameState | null>(() => loadSectState());
  const [state, setState] = useState<SectGameState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId>('hall');
  const [selectedDiscipleId, setSelectedDiscipleId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<GameSpeed>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [popups, setPopups] = useState<MapYieldPopup[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleStepSeason = useCallback(() => {
    setState((prev) => {
      if (!prev || prev.activeEvent) return prev;
      const { nextState, popups: newPopups } = advanceSeason(prev);
      setPopups(newPopups);
      if (nextState.activeEvent) {
        sectAudio.playTempleBell();
        setSpeed(0);
      }
      return nextState;
    });
  }, []);

  useEffect(() => {
    if (popups.length === 0) return;
    const t = window.setTimeout(() => setPopups([]), 1600);
    return () => window.clearTimeout(t);
  }, [popups]);

  useEffect(() => {
    if (!state || speed === 0 || state.activeEvent) return;
    const ms = speed === 2 ? 1500 : 2900;
    const interval = window.setInterval(() => {
      handleStepSeason();
    }, ms);
    return () => window.clearInterval(interval);
  }, [state, speed, handleStepSeason]);

  const handleFoundSect = (sectName: string, patriarchName: string, doctrine: SectDoctrineId) => {
    sectAudio.playBreakthrough();
    const fresh = createInitialSectState(sectName, patriarchName, doctrine);
    setState(fresh);
    setSavedSnapshot(fresh);
    setActiveTab('map');
    setSelectedBuilding('hall');
    setSpeed(1);
  };

  const handleContinueSave = () => {
    const loaded = loadSectState();
    if (!loaded) return;
    sectAudio.playJadeChime();
    setState(loaded);
    setActiveTab('map');
    setSpeed(0);
  };

  const handleReturnTitle = () => {
    sectAudio.playWoodTap();
    setSpeed(0);
    setSavedSnapshot(loadSectState());
    setState(null);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sectAudio.setMuted(next);
  };

  const handleUpgradeBuilding = (bId: BuildingId) => {
    if (!state) return;
    const { nextState, error } = upgradeBuilding(state, bId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(`修葺功成！建筑已升级至 Lv.${nextState.buildings[bId].level}。`);
  };

  const handleAssignDisciple = (discipleId: string, target: BuildingId | 'meditate') => {
    if (!state) return;
    const { nextState, error } = assignDiscipleRole(state, discipleId, target);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playWoodTap();
    setState(nextState);
  };

  const handleRecruit = (candidateId: string) => {
    if (!state) return;
    const { nextState, error } = recruitCandidate(state, candidateId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    showToast('新徒拜入山门！已按灵根自动分编杂役/外门/内门。');
  };

  const handleBatchRecruitAll = () => {
    if (!state) return;
    const { nextState, message } = batchRecruitAllCandidates(state);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleRefreshCandidates = () => {
    if (!state) return;
    const { nextState, error } = refreshCandidatesNow(state);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playWoodTap();
    setState(nextState);
    showToast('招徒榜已张贴，四位新散修已至山门外候见。');
  };

  const handleBrewPill = (pillType: 'qi' | 'foundation' | 'longevity') => {
    if (!state) return;
    const { nextState, error, message } = brewPill(state, pillType);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleForgeArtifact = (
    tierId: 'standard' | 'refined' | 'immortal',
    category?: ArtifactCategory
  ) => {
    if (!state) return;
    const { nextState, artifact, error } = forgeArtifact(state, tierId, category);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (artifact && (artifact.rarity === '仙品' || artifact.rarity === '宝品')) {
      sectAudio.playBreakthrough();
    } else {
      sectAudio.playJadeChime();
    }
    setState(nextState);
    if (artifact) {
      showToast(
        `锻造成功！喜得【${artifact.rarity} · ${artifact.name}】（战力 +${artifact.powerBonus}${
          artifact.skill ? ` · 附技 ${artifact.skill.name}` : ''
        }）！`
      );
    }
  };

  const handleSmeltArtifact = (artifactId: string) => {
    if (!state) return;
    const { nextState, message, error } = smeltArtifact(state, artifactId);
    if (error) {
      showToast(error);
      return;
    }
    sectAudio.playWoodTap();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleEquipArtifact = (discipleId: string, artifactId: string) => {
    if (!state) return;
    const { nextState, error, message } = equipArtifact(state, discipleId, artifactId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleUnequipArtifact = (discipleId: string, artifactId: string) => {
    if (!state) return;
    const { nextState, message } = unequipArtifact(state, discipleId, artifactId);
    sectAudio.playWoodTap();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleAutoEquipBest = (discipleId: string) => {
    if (!state) return;
    const { nextState, message } = autoEquipBestForDisciple(state, discipleId);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleSetTier = (discipleId: string, tier: DiscipleTier) => {
    if (!state) return;
    const { nextState, message } = setDiscipleTier(state, discipleId, tier);
    sectAudio.playWoodTap();
    setState(nextState);
    showToast(message);
  };

  const handleAppointTitle = (discipleId: string, title: SectTitle | null) => {
    if (!state) return;
    const { nextState, error, message } = appointSectTitle(state, discipleId, title);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (title) sectAudio.playBreakthrough();
    else sectAudio.playWoodTap();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleBatchAutoAssign = (ids?: string[]) => {
    if (!state) return;
    const { nextState, message } = batchAutoAssignNonInner(state, ids);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleBatchSetTier = (ids: string[], tier: DiscipleTier) => {
    if (!state) return;
    const { nextState, message } = batchSetTier(state, ids, tier);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleBatchFeedQiPills = (ids?: string[]) => {
    if (!state) return;
    const { nextState, message } = batchFeedQiPillsNonInner(state, ids);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleBatchBreakthrough = (ids?: string[]) => {
    if (!state) return;
    const { nextState, message } = batchBreakthroughNonInner(state, ids);
    sectAudio.playBreakthrough();
    setState(nextState);
    showToast(message);
  };

  const handleBatchExpel = (ids: string[]) => {
    if (!state) return;
    const { nextState, message } = batchExpelNonInner(state, ids);
    sectAudio.playWoodTap();
    setState(nextState);
    showToast(message);
  };

  const handleFeedPill = (discipleId: string, pillType: 'qi' | 'longevity') => {
    if (!state) return;
    const { nextState, error, message } = feedDisciplePill(state, discipleId, pillType);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleBreakthrough = (discipleId: string, usePill: boolean) => {
    if (!state) return;
    const { nextState, success, message, error } = attemptBreakthrough(state, discipleId, usePill);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (success) sectAudio.playBreakthrough();
    else sectAudio.playTempleBell();
    setState(nextState);
    showToast(message);
  };

  const handleExpel = (discipleId: string) => {
    if (!state) return;
    sectAudio.playWoodTap();
    const nextState = expelDisciple(state, discipleId);
    setState(nextState);
    showToast('已将该弟子礼送出山门并回收其随身法器。');
  };

  const handleResolveEvent = (choiceId: string) => {
    if (!state) return;
    const { nextState, outcomeMessage } = resolveSectEvent(state, choiceId);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(outcomeMessage);
  };

  const handleDispatchExpedition = (realmId: SecretRealmConfig['id'], squadIds: string[]) => {
    if (!state) return;
    const { nextState, report, error } = runExpedition(state, realmId, squadIds);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (report?.victory) sectAudio.playBreakthrough();
    else sectAudio.playTempleBell();
    setState(nextState);
    if (report) showToast(report.narrative);
  };

  if (!state) {
    return (
      <SectFoundingScreen
        existingSave={savedSnapshot}
        onContinueSave={handleContinueSave}
        onFoundSect={handleFoundSect}
      />
    );
  }

  const rates = calculateSeasonalRates(state);
  const totalPower = computeSectTotalPower(state);
  const discipleCap = getDiscipleCap(state);
  const readyBreakthroughCount = state.disciples.filter(
    (d) => d.realm < 5 && d.stage === 3 && d.exp >= d.maxExp
  ).length;

  return (
    <div className="min-h-screen bg-[#182320] flex flex-col">
      <SectTopBar
        state={state}
        activeTab={activeTab}
        speed={speed}
        muted={muted}
        readyBreakthroughCount={readyBreakthroughCount}
        onSelectTab={(tab) => {
          sectAudio.playWoodTap();
          setActiveTab(tab);
        }}
        onSetSpeed={(s) => {
          sectAudio.playWoodTap();
          setSpeed(s);
        }}
        onStepSeason={() => {
          sectAudio.playWoodTap();
          handleStepSeason();
        }}
        onToggleMute={handleToggleMute}
        onReturnTitle={handleReturnTitle}
      />

      {/* Rice-Paper Resource & Calendar Ledger Strip */}
      <div className="bg-[#EFE9DA] border-b border-[#221F1A]/15 text-[#221F1A]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs sm:text-sm tabular-nums">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
            <span className="font-serif font-bold text-[#1E1B16]">
              太初 {state.year} 年 · {SEASONS[state.season]}季
            </span>
            <span aria-hidden="true" className="text-[#221F1A]/25">
              /
            </span>
            <span className="text-[#B5332A] font-semibold">
              {SECT_RANKS[state.rankIndex].name}
            </span>
            <span aria-hidden="true" className="text-[#221F1A]/25">
              ·
            </span>
            <span className="text-[#595146]">掌门 {state.patriarchName}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs">
            <span>
              灵石 <strong className="text-[#9A6B16]">{state.resources.spiritStones}</strong>
              <span className="text-[#6B6254] ml-1">(+{rates.stonesPerSeason}/季)</span>
            </span>
            <span>
              灵草 <strong className="text-[#1F6556]">{state.resources.spiritHerbs}</strong>
              <span className="text-[#6B6254] ml-1">(+{rates.herbsPerSeason}/季)</span>
            </span>
            <span>
              宝库法器 <strong className="text-[#9A6B16]">{state.artifacts.length}件</strong>
            </span>
            <span>
              丹药{' '}
              <strong className="text-[#B5332A]">
                {state.resources.qiPills}/{state.resources.foundationPills}/
                {state.resources.longevityPills}
              </strong>
            </span>
            <span>
              声望 <strong className="text-[#1E1B16]">{state.resources.prestige}</strong>
            </span>
            <span>
              战力 <strong className="text-[#1E1B16]">{totalPower}</strong>
            </span>
            <span>
              门人{' '}
              <strong className="text-[#1E1B16]">
                {state.disciples.length}/{discipleCap}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'map' && (
          <MountainMapView
            state={state}
            selectedBuilding={selectedBuilding}
            popups={popups}
            toastMessage={toast}
            onSelectBuilding={(bId) => {
              sectAudio.playWoodTap();
              setSelectedBuilding(bId);
            }}
            onUpgradeBuilding={handleUpgradeBuilding}
            onAssignDisciple={handleAssignDisciple}
            onRecruitCandidate={handleRecruit}
            onBatchRecruitAll={handleBatchRecruitAll}
            onRefreshCandidates={handleRefreshCandidates}
            onQuickBrewPill={handleBrewPill}
            onQuickForgeArtifact={(tier) => handleForgeArtifact(tier)}
            onInspectDisciple={(dId) => {
              sectAudio.playWoodTap();
              setSelectedDiscipleId(dId);
              setActiveTab('disciples');
            }}
          />
        )}

        {activeTab === 'disciples' && (
          <div className="space-y-4">
            {toast && (
              <div className="paper-surface border border-[#B58225]/50 rounded-xl px-4 py-2.5 text-sm text-[#221F1A] font-medium">
                {toast}
              </div>
            )}
            <DiscipleRosterView
              state={state}
              selectedDiscipleId={selectedDiscipleId}
              onSelectDisciple={(id) => {
                sectAudio.playWoodTap();
                setSelectedDiscipleId(id);
              }}
              onAssignRole={handleAssignDisciple}
              onSetTier={handleSetTier}
              onFeedPill={handleFeedPill}
              onBreakthrough={handleBreakthrough}
              onExpel={handleExpel}
              onEquipArtifact={handleEquipArtifact}
              onUnequipArtifact={handleUnequipArtifact}
              onAutoEquipBest={handleAutoEquipBest}
              onAppointTitle={handleAppointTitle}
              onBatchAutoAssign={handleBatchAutoAssign}
              onBatchSetTier={handleBatchSetTier}
              onBatchFeedQiPills={handleBatchFeedQiPills}
              onBatchBreakthrough={handleBatchBreakthrough}
              onBatchExpel={handleBatchExpel}
            />
          </div>
        )}

        {activeTab === 'alchemy' && (
          <div className="space-y-4">
            {toast && (
              <div className="paper-surface border border-[#B58225]/50 rounded-xl px-4 py-2.5 text-sm text-[#221F1A] font-medium">
                {toast}
              </div>
            )}
            <AlchemyTreasuryView
              state={state}
              onBrewPill={handleBrewPill}
              onForgeArtifact={handleForgeArtifact}
              onSmeltArtifact={handleSmeltArtifact}
              onQuickEquipArtifact={handleEquipArtifact}
            />
          </div>
        )}

        {activeTab === 'expedition' && (
          <div className="space-y-4">
            {toast && (
              <div className="paper-surface border border-[#B58225]/50 rounded-xl px-4 py-2.5 text-sm text-[#221F1A] font-medium">
                {toast}
              </div>
            )}
            <ExpeditionView state={state} onDispatch={handleDispatchExpedition} />
          </div>
        )}
      </main>

      <SectEventModal
        event={state.activeEvent}
        resources={state.resources}
        onChoose={handleResolveEvent}
      />
    </div>
  );
}
