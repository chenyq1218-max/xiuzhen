import { useEffect, useState, useCallback } from 'react';
import { AlchemyTreasuryView } from './components/AlchemyTreasuryView';
import { AnnualRecruitmentModal } from './components/AnnualRecruitmentModal';
import { DiscipleRosterView } from './components/DiscipleRosterView';
import { ExpeditionView } from './components/ExpeditionView';
import { MountainMapView } from './components/MountainMapView';
import { PatriarchAscensionModal } from './components/PatriarchAscensionModal';
import { PatriarchAscensionView } from './components/PatriarchAscensionView';
import { PeakTournamentModal } from './components/PeakTournamentModal';
import { SectEventModal } from './components/SectEventModal';
import { SectFoundingScreen } from './components/SectFoundingScreen';
import { SectTopBar } from './components/SectTopBar';
import { REALM_DATA, SEASONS, SECT_RANKS, TIER_META } from './cultivation/data';
import {
  abandonMortalMirror,
  acknowledgePatriarchAscension,
  advanceSeason,
  arrangeMarriage,
  ascendArtifactRarity,
  assignDisciplePeak,
  assignDiscipleRole,
  attemptBreakthrough,
  attemptPatriarchBreakthrough,
  autoEquipBestForDisciple,
  batchAutoAssignNonInner,
  batchBreakthroughNonInner,
  batchExpelNonInner,
  batchFeedQiPillsNonInner,
  batchRecruitAllCandidates,
  batchSetTier,
  batchSmeltLowArtifacts,
  brewPill,
  calculateSeasonalRates,
  chooseMortalMirrorOption,
  claimIdleExpeditionLoot,
  closeAnnualPeakTournamentNotice,
  closeAnnualTrial,
  computeSectLuck,
  computeSectTotalPower,
  configureIdleExpedition,
  createInitialSectState,
  enterMortalMirror,
  equipArtifact,
  expelDisciple,
  feedDisciplePill,
  forgeArtifact,
  getDailyLuckMeta,
  getDiscipleCap,
  loadSectState,
  mediatePeakRelation,
  offerPillToPatriarch,
  prayForChild,
  recruitCandidate,
  reforgeArtifactSkill,
  refreshCandidatesNow,
  rejectCandidate,
  resolveSectEvent,
  runAnnualPeakTournament,
  settleIdleExpeditionWave,
  smeltArtifact,
  temperArtifact,
  testAllCandidatesRoot,
  testCandidateRoot,
  unequipArtifact,
  upgradeBuilding,
  upgradeSpiritFlame,
} from './cultivation/engine';
import { sectAudio } from './cultivation/audio';
import {
  ArtifactCategory,
  BuildingId,
  DiscipleTier,
  ForgeTierId,
  GameSpeed,
  MapYieldPopup,
  MortalMirrorRecord,
  MortalRealmId,
  NavTab,
  PeakId,
  PeakTournamentRecord,
  PillType,
  SecretRealmConfig,
  SectDoctrineId,
  SectGameState,
} from './cultivation/types';

export default function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<SectGameState | null>(() => loadSectState());
  const [state, setState] = useState<SectGameState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [expeditionSubTab, setExpeditionSubTab] = useState<'expedition' | 'mirror'>('expedition');
  const [mirrorPreselectDiscipleId, setMirrorPreselectDiscipleId] = useState<string | null>(null);
  const [latestMirrorRecord, setLatestMirrorRecord] = useState<MortalMirrorRecord | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId>('hall');
  const [selectedDiscipleId, setSelectedDiscipleId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<GameSpeed>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [popups, setPopups] = useState<MapYieldPopup[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [ascensionModalOpen, setAscensionModalOpen] = useState<boolean>(false);
  const [trialModalOpen, setTrialModalOpen] = useState<boolean>(false);
  const [peakTournamentModalOpen, setPeakTournamentModalOpen] = useState<boolean>(false);
  const [latestPeakTournamentRecord, setLatestPeakTournamentRecord] =
    useState<PeakTournamentRecord | null>(null);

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
      if (
        !prev ||
        prev.activeEvent ||
        prev.annualTrialPending ||
        prev.annualPeakTournamentPending ||
        prev.activeMortalSession
      ) {
        return prev;
      }
      const { nextState, popups: newPopups } = advanceSeason(prev);
      setPopups(newPopups);
      if (
        nextState.activeEvent ||
        nextState.annualTrialPending ||
        nextState.annualPeakTournamentPending
      ) {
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
    if (
      !state ||
      speed === 0 ||
      state.activeEvent ||
      state.activeMortalSession ||
      ascensionModalOpen ||
      trialModalOpen ||
      peakTournamentModalOpen ||
      state.annualTrialPending ||
      state.annualPeakTournamentPending ||
      (state.patriarch.ascended && !state.patriarch.ascensionAcknowledged)
    ) {
      return;
    }
    const ms = speed === 2 ? 1500 : 2900;
    const interval = window.setInterval(() => {
      handleStepSeason();
    }, ms);
    return () => window.clearInterval(interval);
  }, [state, speed, ascensionModalOpen, trialModalOpen, peakTournamentModalOpen, handleStepSeason]);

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
    setAscensionModalOpen(false);
    setTrialModalOpen(false);
    setPeakTournamentModalOpen(false);
    setLatestPeakTournamentRecord(null);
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

  const handleAssignDisciplePeak = (discipleId: string, peakId: PeakId) => {
    if (!state) return;
    const { nextState, message, error } = assignDisciplePeak(state, discipleId, peakId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleMediatePeakRelation = (
    peakA: PeakId,
    peakB: PeakId,
    mode: 'banquet' | 'sparring'
  ) => {
    if (!state) return;
    const { nextState, message, error } = mediatePeakRelation(state, peakA, peakB, mode);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleRunPeakTournament = () => {
    if (!state) return;
    const { nextState, record, error } = runAnnualPeakTournament(state);
    if (error || !record) {
      sectAudio.playTempleBell();
      showToast(error ?? '大比暂无法启幕。');
      return;
    }
    sectAudio.playBreakthrough();
    setState(nextState);
    setLatestPeakTournamentRecord(record);
    setPeakTournamentModalOpen(true);
    showToast(`太初 ${record.year} 年长老峰主大比落幕，四峰新任峰主金榜已定！`);
  };

  const handleClosePeakTournament = () => {
    sectAudio.playWoodTap();
    setPeakTournamentModalOpen(false);
    setLatestPeakTournamentRecord(null);
    if (state?.annualPeakTournamentPending) {
      setState(closeAnnualPeakTournamentNotice(state));
    }
  };

  const handleTestCandidate = (candidateId: string) => {
    if (!state) return;
    const { nextState, candidate, message, error } = testCandidateRoot(state, candidateId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (candidate?.hasSpiritRoot && (candidate.rootGrade === '天灵根' || candidate.rootGrade === '单灵根')) {
      sectAudio.playBreakthrough();
    } else if (candidate?.hasSpiritRoot) {
      sectAudio.playJadeChime();
    } else {
      sectAudio.playWoodTap();
    }
    setState(nextState);
    if (message) showToast(message);
  };

  const handleTestAllCandidates = () => {
    if (!state) return;
    const { nextState, message } = testAllCandidatesRoot(state);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(message);
  };

  const handleRejectCandidate = (candidateId: string) => {
    if (!state) return;
    const { nextState, message, error } = rejectCandidate(state, candidateId);
    if (error) {
      showToast(error);
      return;
    }
    sectAudio.playWoodTap();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleCloseTrialModal = (dismissRemaining = false) => {
    if (!state) return;
    sectAudio.playWoodTap();
    const nextState = closeAnnualTrial(state, dismissRemaining);
    setState(nextState);
    setTrialModalOpen(false);
    if (dismissRemaining) {
      showToast('本届开山收徒大典已散场，余众皆已礼辞下山。');
    }
  };

  const handleRecruit = (candidateId: string, tier?: DiscipleTier) => {
    if (!state) return;
    const { nextState, error } = recruitCandidate(state, candidateId, tier);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(
      tier
        ? `新徒已按掌门谕令录为【${TIER_META[tier].label}】！`
        : '新徒拜入山门！已按灵根自动分编杂役/外门/内门。'
    );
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
    setTrialModalOpen(true);
    showToast('招徒榜已张贴，新一批求道少年已抵山门，请主持测灵选拔！');
  };

  const handleBrewPill = (pillType: PillType, batchCount = 1) => {
    if (!state) return;
    const { nextState, error, message } = brewPill(state, pillType, batchCount);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleOfferPillToPatriarch = (pillType: 'tribulation' | 'enlightenment') => {
    if (!state) return;
    const { nextState, error, message } = offerPillToPatriarch(state, pillType);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playBreakthrough();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleForgeArtifact = (tierId: ForgeTierId, category?: ArtifactCategory) => {
    if (!state) return;
    const { nextState, artifact, error } = forgeArtifact(state, tierId, category);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (
      artifact &&
      (artifact.rarity === '天阶' || artifact.rarity === '地阶' || artifact.quality === '神品')
    ) {
      sectAudio.playBreakthrough();
    } else {
      sectAudio.playJadeChime();
    }
    setState(nextState);
    if (artifact) {
      showToast(
        `锻造成功！喜得【${artifact.rarity}·${artifact.quality ?? '凡品'}·${artifact.name}】（战力 +${artifact.powerBonus}${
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

  const handleBatchSmeltArtifacts = (maxRarity: '黄阶' | '玄阶') => {
    if (!state) return;
    const { nextState, message, error } = batchSmeltLowArtifacts(state, maxRarity);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playWoodTap();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleTemperArtifact = (artifactId: string, ownerDiscipleId?: string) => {
    if (!state) return;
    const { nextState, success, message, error } = temperArtifact(
      state,
      artifactId,
      ownerDiscipleId
    );
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (success) {
      sectAudio.playBreakthrough();
    } else {
      sectAudio.playTempleBell();
    }
    setState(nextState);
    if (message) showToast(message);
  };

  const handleAscendArtifact = (artifactId: string, ownerDiscipleId?: string) => {
    if (!state) return;
    const { nextState, message, error } = ascendArtifactRarity(
      state,
      artifactId,
      ownerDiscipleId
    );
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playBreakthrough();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleReforgeArtifactSkill = (artifactId: string, ownerDiscipleId?: string) => {
    if (!state) return;
    const { nextState, message, error } = reforgeArtifactSkill(
      state,
      artifactId,
      ownerDiscipleId
    );
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handleUpgradeSpiritFlame = () => {
    if (!state) return;
    const { nextState, message, error } = upgradeSpiritFlame(state);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playBreakthrough();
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

  const handleFeedPill = (discipleId: string, pillType: PillType) => {
    if (!state) return;
    const { nextState, error, message } = feedDisciplePill(state, discipleId, pillType);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (pillType === 'marrowWash' || pillType === 'enlightenment') {
      sectAudio.playBreakthrough();
    } else {
      sectAudio.playJadeChime();
    }
    setState(nextState);
    if (message) showToast(message);
  };

  const handleBreakthrough = (
    discipleId: string,
    pillMode: 'none' | 'foundation' | 'tribulation'
  ) => {
    if (!state) return;
    const { nextState, success, message, error } = attemptBreakthrough(
      state,
      discipleId,
      pillMode
    );
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (nextState.activeEvent) {
      sectAudio.playTempleBell();
      setSpeed(0);
    } else if (success) {
      sectAudio.playBreakthrough();
    } else {
      sectAudio.playTempleBell();
    }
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

  const handleArrangeMarriage = (discAId: string, discBId: string) => {
    if (!state) return;
    const { nextState, message, error } = arrangeMarriage(state, discAId, discBId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setState(nextState);
    if (message) showToast(message);
  };

  const handlePrayForChild = (discipleId: string) => {
    if (!state) return;
    const { nextState, error } = prayForChild(state, discipleId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playTempleBell();
    setSpeed(0);
    setState(nextState);
  };

  const handleResolveEvent = (choiceId: string, selectedDiscipleId?: string) => {
    if (!state) return;
    const { nextState, outcomeMessage } = resolveSectEvent(state, choiceId, selectedDiscipleId);
    sectAudio.playJadeChime();
    setState(nextState);
    showToast(outcomeMessage);
  };

  const handleConfigureIdleExpedition = useCallback(
    (patch: {
      realmId?: SecretRealmConfig['id'];
      squadIds?: string[];
      running?: boolean;
    }) => {
      sectAudio.playWoodTap();
      setState((prev) => (prev ? configureIdleExpedition(prev, patch) : prev));
    },
    []
  );

  const handleCompleteIdleWave = useCallback((isEliteBoss: boolean) => {
    setState((prev) => {
      if (!prev) return prev;
      const { nextState, waveSummary } = settleIdleExpeditionWave(prev, isEliteBoss);
      if (waveSummary?.artifactName) {
        sectAudio.playBreakthrough();
      }
      return nextState;
    });
  }, []);

  const handleClaimIdleLoot = () => {
    if (!state) return;
    const { nextState, message, claimedAny } = claimIdleExpeditionLoot(state);
    if (claimedAny) {
      sectAudio.playJadeChime();
    } else {
      sectAudio.playWoodTap();
    }
    setState(nextState);
    showToast(message);
  };

  const handleEnterMortalMirror = (discipleId: string, realmId: MortalRealmId) => {
    if (!state) return;
    const { nextState, error } = enterMortalMirror(state, discipleId, realmId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    sectAudio.playJadeChime();
    setSpeed(0);
    setLatestMirrorRecord(null);
    setState(nextState);
  };

  const handleChooseMortalMirror = (choiceId: string) => {
    if (!state) return;
    const { nextState, completedRecord, error } = chooseMortalMirrorOption(state, choiceId);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    setState(nextState);
    if (completedRecord) {
      sectAudio.playBreakthrough();
      setLatestMirrorRecord(completedRecord);
      showToast(
        `尘缘梦醒！宗主悟道 +${completedRecord.patriarchExpGain}，${completedRecord.discipleName} 修为 +${completedRecord.discipleExpGain}（忠心 ${
          completedRecord.loyaltyDelta >= 0
            ? `+${completedRecord.loyaltyDelta}`
            : completedRecord.loyaltyDelta
        }）！`
      );
    } else {
      sectAudio.playJadeChime();
    }
  };

  const handleAbandonMortalMirror = () => {
    if (!state) return;
    sectAudio.playWoodTap();
    setState(abandonMortalMirror(state));
    showToast('已催动法诀强行离开尘缘镜幻境。');
  };

  const handleOpenMirrorForDisciple = (discipleId?: string) => {
    sectAudio.playWoodTap();
    if (discipleId) setMirrorPreselectDiscipleId(discipleId);
    setExpeditionSubTab('mirror');
    setActiveTab('expedition');
  };

  const handlePatriarchBreakthrough = () => {
    if (!state) return;
    const { nextState, success, ascendedNow, message, error } = attemptPatriarchBreakthrough(state);
    if (error) {
      sectAudio.playTempleBell();
      showToast(error);
      return;
    }
    if (success) {
      sectAudio.playBreakthrough();
      if (ascendedNow) {
        setSpeed(0);
      }
    } else {
      sectAudio.playTempleBell();
    }
    setState(nextState);
    showToast(message);
  };

  const handleAcknowledgeAscension = () => {
    if (!state) return;
    sectAudio.playJadeChime();
    const nextState = acknowledgePatriarchAscension(state);
    setState(nextState);
    setAscensionModalOpen(false);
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
  const sectLuck = computeSectLuck(state);
  const dailyLuck = state.dailyLuck ?? 55;
  const dailyLuckMeta = getDailyLuckMeta(dailyLuck);
  const discipleCap = getDiscipleCap(state);
  const readyBreakthroughCount = state.disciples.filter(
    (d) => d.realm < 5 && d.stage === 3 && d.exp >= d.maxExp
  ).length;
  const patriarchExpPct =
    state.patriarch.maxExp > 0
      ? Math.min(100, Math.round((state.patriarch.exp / state.patriarch.maxExp) * 100))
      : 100;
  const patriarchReady =
    !state.patriarch.ascended &&
    state.patriarch.realm < 5 &&
    state.patriarch.exp >= state.patriarch.maxExp;

  return (
    <div className="min-h-screen bg-[#182320] flex flex-col">
      <SectTopBar
        state={state}
        activeTab={activeTab}
        speed={speed}
        muted={muted}
        readyBreakthroughCount={readyBreakthroughCount}
        patriarchReady={patriarchReady}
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
            <button
              type="button"
              onClick={() => {
                sectAudio.playWoodTap();
                setActiveTab('ascension');
              }}
              className={`inline-flex items-center gap-1.5 text-left transition-colors hover:underline underline-offset-2 ${
                patriarchReady
                  ? 'text-[#B5332A] font-bold'
                  : state.patriarch.ascended
                    ? 'text-[#267262] font-semibold'
                    : 'text-[#453F36] hover:text-[#B5332A]'
              }`}
              title="前往宗主飞升与门派气运专页"
            >
              <span>
                宗主 {state.patriarchName}（{REALM_DATA[state.patriarch.realm].name}
                {state.patriarch.ascended
                  ? ' · 已飞升'
                  : patriarchReady
                    ? ' · 可渡劫破境'
                    : ` ${patriarchExpPct}%`}
                ）
              </span>
              <span aria-hidden="true" className="text-[#221F1A]/25">
                ·
              </span>
              <span className="font-mono text-[#9A6B16] font-semibold">
                气运 {sectLuck.currentLuck}
              </span>
            </button>
            <span aria-hidden="true" className="text-[#221F1A]/25">
              ·
            </span>
            <span
              className="font-mono font-semibold"
              style={{ color: dailyLuckMeta.colorHex }}
              title={dailyLuckMeta.desc}
            >
              今日幸运 {dailyLuck}（{dailyLuckMeta.label}）
            </span>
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
              精金 <strong className="text-[#9A6B16]">{state.resources.artifactEssence ?? 0}</strong>
            </span>
            <span>
              法器 <strong className="text-[#9A6B16]">{state.artifacts.length}件</strong>
            </span>
            <span>
              丹药{' '}
              <strong className="text-[#B5332A]">
                {state.resources.qiPills +
                  state.resources.foundationPills +
                  (state.resources.spiritCorePills ?? 0) +
                  state.resources.longevityPills +
                  (state.resources.marrowWashPills ?? 0) +
                  (state.resources.tribulationPills ?? 0) +
                  (state.resources.enlightenmentPills ?? 0)}
                枚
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
            onTestCandidate={handleTestCandidate}
            onRejectCandidate={handleRejectCandidate}
            onOpenTrialModal={() => {
              sectAudio.playWoodTap();
              setSpeed(0);
              setTrialModalOpen(true);
            }}
            onOpenPeakTournamentModal={() => {
              sectAudio.playWoodTap();
              setSpeed(0);
              setLatestPeakTournamentRecord(null);
              setPeakTournamentModalOpen(true);
            }}
            onAssignDisciplePeak={handleAssignDisciplePeak}
            onMediatePeakRelation={handleMediatePeakRelation}
            onBatchRecruitAll={handleBatchRecruitAll}
            onRefreshCandidates={handleRefreshCandidates}
            onQuickBrewPill={handleBrewPill}
            onQuickForgeArtifact={(tier) => handleForgeArtifact(tier)}
            onInspectDisciple={(dId) => {
              sectAudio.playWoodTap();
              setSelectedDiscipleId(dId);
              setActiveTab('disciples');
            }}
            onOpenAscensionModal={() => {
              sectAudio.playWoodTap();
              setActiveTab('ascension');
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
              onAssignPeak={handleAssignDisciplePeak}
              onFeedPill={handleFeedPill}
              onBreakthrough={handleBreakthrough}
              onExpel={handleExpel}
              onEquipArtifact={handleEquipArtifact}
              onUnequipArtifact={handleUnequipArtifact}
              onAutoEquipBest={handleAutoEquipBest}
              onBatchAutoAssign={handleBatchAutoAssign}
              onBatchSetTier={handleBatchSetTier}
              onBatchFeedQiPills={handleBatchFeedQiPills}
              onBatchBreakthrough={handleBatchBreakthrough}
              onBatchExpel={handleBatchExpel}
              onArrangeMarriage={handleArrangeMarriage}
              onPrayForChild={handlePrayForChild}
              onInviteMortalMirror={(dId) => handleOpenMirrorForDisciple(dId)}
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
              onFeedPill={handleFeedPill}
              onOfferPillToPatriarch={handleOfferPillToPatriarch}
              onForgeArtifact={handleForgeArtifact}
              onSmeltArtifact={handleSmeltArtifact}
              onBatchSmeltArtifacts={handleBatchSmeltArtifacts}
              onTemperArtifact={handleTemperArtifact}
              onAscendArtifact={handleAscendArtifact}
              onReforgeArtifactSkill={handleReforgeArtifactSkill}
              onUpgradeSpiritFlame={handleUpgradeSpiritFlame}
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
            <ExpeditionView
              state={state}
              subTab={expeditionSubTab}
              onChangeSubTab={(tab) => {
                sectAudio.playWoodTap();
                setExpeditionSubTab(tab);
              }}
              preselectedMirrorDiscipleId={mirrorPreselectDiscipleId}
              latestMirrorRecord={latestMirrorRecord}
              onDismissLatestMirrorRecord={() => setLatestMirrorRecord(null)}
              onConfigureIdle={handleConfigureIdleExpedition}
              onCompleteIdleWave={handleCompleteIdleWave}
              onClaimIdleLoot={handleClaimIdleLoot}
              onEnterMortalMirror={handleEnterMortalMirror}
              onChooseMortalMirror={handleChooseMortalMirror}
              onAbandonMortalMirror={handleAbandonMortalMirror}
              onInspectDisciple={(dId) => {
                sectAudio.playWoodTap();
                setSelectedDiscipleId(dId);
                setActiveTab('disciples');
              }}
            />
          </div>
        )}

        {activeTab === 'ascension' && (
          <div className="space-y-4">
            {toast && (
              <div className="paper-surface border border-[#B58225]/50 rounded-xl px-4 py-2.5 text-sm text-[#221F1A] font-medium">
                {toast}
              </div>
            )}
            <PatriarchAscensionView
              state={state}
              onAttemptBreakthrough={handlePatriarchBreakthrough}
              onOfferPillToPatriarch={handleOfferPillToPatriarch}
              onGoToMortalMirror={() => handleOpenMirrorForDisciple()}
              onInspectDisciple={(dId) => {
                sectAudio.playWoodTap();
                setSelectedDiscipleId(dId);
                setActiveTab('disciples');
              }}
              onGoToMap={() => {
                sectAudio.playWoodTap();
                setActiveTab('map');
              }}
            />
          </div>
        )}
      </main>

      <SectEventModal
        event={state.activeEvent}
        state={state}
        onChoose={handleResolveEvent}
      />

      <PatriarchAscensionModal
        open={
          ascensionModalOpen ||
          (state.patriarch.ascended && !state.patriarch.ascensionAcknowledged)
        }
        state={state}
        onClose={() => setAscensionModalOpen(false)}
        onAttemptBreakthrough={handlePatriarchBreakthrough}
        onAcknowledgeAscension={handleAcknowledgeAscension}
        onReturnTitle={handleReturnTitle}
      />

      <AnnualRecruitmentModal
        open={
          !state.activeEvent &&
          !(state.patriarch.ascended && !state.patriarch.ascensionAcknowledged) &&
          !ascensionModalOpen &&
          (trialModalOpen || state.annualTrialPending)
        }
        state={state}
        onTestOne={handleTestCandidate}
        onTestAll={handleTestAllCandidates}
        onAdmit={handleRecruit}
        onReject={handleRejectCandidate}
        onClose={handleCloseTrialModal}
      />

      <PeakTournamentModal
        open={
          !state.activeEvent &&
          !(state.patriarch.ascended && !state.patriarch.ascensionAcknowledged) &&
          !ascensionModalOpen &&
          !trialModalOpen &&
          !state.annualTrialPending &&
          (peakTournamentModalOpen || Boolean(state.annualPeakTournamentPending))
        }
        state={state}
        latestResult={latestPeakTournamentRecord}
        onRunTournament={handleRunPeakTournament}
        onClose={handleClosePeakTournament}
        onInspectDisciple={(dId) => {
          sectAudio.playWoodTap();
          setPeakTournamentModalOpen(false);
          setSelectedDiscipleId(dId);
          setActiveTab('disciples');
        }}
      />
    </div>
  );
}
