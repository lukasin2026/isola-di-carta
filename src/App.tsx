import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompanionBar } from './components/CompanionBar';
import { DeviceAccessGate } from './components/DeviceAccessGate';
import type { CompanionMood } from './components/PieghettaAvatar';
import { FaroGame } from './components/FaroGame';
import { FumettiGame } from './components/FumettiGame';
import { OrigamiStudio } from './components/OrigamiStudio';
import { OwlGuide } from './components/OwlGuide';
import { ParentDashboard } from './components/ParentDashboard';
import { ParentGateModal } from './components/ParentGateModal';
import { ParoleGame } from './components/ParoleGame';
import { PavilionDrawerModal } from './components/PavilionDrawerModal';
import { RewardOverlay } from './components/RewardOverlay';
import { RuleExampleModal } from './components/RuleExampleModal';
import { ScenicRoadmap3D } from './components/ScenicRoadmap3D';
import { ThemeParkPlaza } from './components/ThemeParkPlaza';
import { VoceGame } from './components/VoceGame';
import { stripZhNote } from './data/adventureMap';
import type { ChallengePavilionId } from './data/adventureMap';
import {
  buildAllSeasons,
  buildSeasonStageMap,
  getSeasonProgress,
  getUnassignedBonusQuests,
  isRetiredCustomPack,
  pickDefaultSeason,
} from './data/seasons';
import { ORIGAMI_CHARMS, getCharmById } from './data/charms';
import type { OrigamiCharm } from './data/charms';
import { DEMO_ATTEMPTS, DEMO_SESSIONS } from './data/demoData';
import { mergeQuests } from './data/questRegistry';
import { audioEngine } from './services/audioEngine';
import { driveSyncService } from './services/driveSyncService';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, DEFAULT_STUDIO, storageService } from './services/storageService';
import { ttsService } from './services/ttsService';
import {
  getLocalDeviceAccessState,
  hasLegacyLocalAudioManifest,
  setLocalDeviceAccessState,
} from './utils/deviceAccess';
import type {
  AttemptRecord,
  CustomQuestPack,
  MoodOption,
  ParentSettings,
  PlayMonitorState,
  Quest,
  QuestCatalogItem,
  SessionRecord,
  StudioCanvasState,
  UserProfile,
  VoiceClipRecord,
} from './types/curriculum';

type Screen =
  | { view: 'roadmap'; focusStage?: number; navNonce?: number }
  | { view: 'plaza' }
  | { view: 'quest'; quest: Quest }
  | { view: 'studio' }
  | { view: 'parent' };

const DEFAULT_HUB_COMPANION_MSG: { it: string; zh?: string; mood: CompanionMood } = {
  it: 'Ciao Yumo! Scegli una tappa sulla mappa del regno.',
  zh: '羽墨你好！挑一个喜欢的章节或关卡，按自己的节奏慢慢玩吧。',
  mood: 'idle',
};

export function App() {
  const [sessionId] = useState(() => `sess_${Date.now()}`);
  const sessionStartRef = useRef<number>(0);
  const questOwlClicksRef = useRef(0);
  const lastWorldViewRef = useRef<'roadmap' | 'plaza'>('roadmap');
  const playStartedAtRef = useRef<string | null>(null);
  const lastPlayActivityAtRef = useRef<number>(0);
  const sessionQuestsCountRef = useRef<number>(0);
  const hasNotifiedSessionEndRef = useRef<boolean>(false);
  const hasNotifiedSessionStartRef = useRef<boolean>(false);

  const [ready, setReady] = useState(false);
  const [deviceAuthorized, setDeviceAuthorized] = useState(false);
  const mountedRef = useRef(true);
  const [screen, setScreen] = useState<Screen>({ view: 'roadmap' });
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<ParentSettings>(DEFAULT_SETTINGS);
  const [studioState, setStudioState] = useState<StudioCanvasState>(DEFAULT_STUDIO);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [voiceClips, setVoiceClips] = useState<VoiceClipRecord[]>([]);
  const [customPacks, setCustomPacks] = useState<CustomQuestPack[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [seenRuleKinds, setSeenRuleKinds] = useState<string[]>([]);
  const [inspectedSeasonId, setInspectedSeasonId] = useState<string | null>(null);
  const [playMonitor, setPlayMonitor] = useState<PlayMonitorState>({
    questsInSession: 0,
  });

  const [recentlyCompletedId, setRecentlyCompletedId] = useState<string | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<
    | null
    | { mode: 'overview' }
    | { mode: 'pavilion'; pavilionId: Exclude<ChallengePavilionId, 'studio'> }
  >(null);

  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [companionMsg, setCompanionMsg] = useState<{
    it: string;
    zh?: string;
    mood: CompanionMood;
  }>(DEFAULT_HUB_COMPANION_MSG);

  const [showRuleModal, setShowRuleModal] = useState(false);
  const [rewardState, setRewardState] = useState<{
    celebrationIt: string;
    unlockedCharm?: OrigamiCharm;
    unlockedWorldCrest?: { icon: string; nameIt: string; nameZh: string };
    completedStageNumber?: number;
    nextQuest?: Quest;
    nextStageLabel?: string;
  } | null>(null);
  const [showParentGate, setShowParentGate] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [sessionCombo, setSessionCombo] = useState(0);
  const [questOwlOpen, setQuestOwlOpen] = useState(false);

  const allQuests = useMemo(() => mergeQuests(customPacks), [customPacks]);
  const seasons = useMemo(
    () => buildAllSeasons(customPacks, allQuests),
    [customPacks, allQuests]
  );
  const bonusExtraQuests = useMemo(
    () => getUnassignedBonusQuests(seasons, allQuests),
    [seasons, allQuests]
  );
  const activeAutoSeason = useMemo(
    () => pickDefaultSeason(seasons, profile.completedQuestIds),
    [seasons, profile.completedQuestIds]
  );
  const archivedSeasons = useMemo(
    () =>
      seasons.filter(
        (s) =>
          s.id !== activeAutoSeason.id &&
          getSeasonProgress(s, profile.completedQuestIds).isAllDone
      ),
    [seasons, activeAutoSeason.id, profile.completedQuestIds]
  );
  const currentSeason = useMemo(
    () =>
      inspectedSeasonId
        ? seasons.find((s) => s.id === inspectedSeasonId) ?? activeAutoSeason
        : activeAutoSeason,
    [seasons, inspectedSeasonId, activeAutoSeason]
  );
  const isViewingArchived = Boolean(
    inspectedSeasonId &&
      currentSeason.id !== activeAutoSeason.id &&
      getSeasonProgress(currentSeason, profile.completedQuestIds).isAllDone
  );
  const currentBonusQuests = useMemo(
    () => (currentSeason.id === seasons[seasons.length - 1]?.id ? bonusExtraQuests : []),
    [currentSeason.id, seasons, bonusExtraQuests]
  );
  const stageMap = useMemo(
    () => buildSeasonStageMap(currentSeason, allQuests, currentBonusQuests),
    [currentSeason, allQuests, currentBonusQuests]
  );
  const questCatalog: QuestCatalogItem[] = useMemo(
    () =>
      allQuests.map((q) => ({
        id: q.id,
        module: q.module,
        subSkill: q.subSkill,
        level: q.level,
        schoolSubject: q.schoolSubject,
        titleIt: q.titleIt,
        titleZh: q.titleZh,
      })),
    [allQuests]
  );

  const settingsRef = useRef(settings);
  const catalogRef = useRef<QuestCatalogItem[]>(questCatalog);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    catalogRef.current = questCatalog;
  }, [questCatalog]);

  const initializeAuthorizedApp = useCallback(async () => {
    const [p, st, stud, att, sess, vc, packs, q, seen, bgmMigrated] = await Promise.all([
      storageService.getProfile(),
      storageService.getSettings(),
      storageService.getStudioState(),
      storageService.getAttempts(),
      storageService.getSessions(),
      storageService.getVoiceClips(),
      storageService.getCustomPacks(),
      storageService.getSyncQueue(),
      storageService.getSeenRuleKinds(),
      storageService.getBgmAutoEnabledV4(),
    ]);
    if (!mountedRef.current) return;

    const pairedSettings = driveSyncService.applyPairingHashIfPresent(st);
    let activeSettings = pairedSettings ?? st;
    if (!bgmMigrated) {
      activeSettings = {
        ...activeSettings,
        bgmEnabled: true,
        bgmVolume: activeSettings.bgmVolume ?? 'soft',
      };
      await storageService.saveSettings(activeSettings);
      await storageService.setBgmAutoEnabledV4(true);
    } else if (pairedSettings) {
      await storageService.saveSettings(activeSettings);
    }
    if (!mountedRef.current) return;

    const voiceMigratedV24 = await storageService.getVoiceEngineMigratedV24();
    if (!voiceMigratedV24) {
      if ((activeSettings.voiceEngine ?? 'browser') === 'browser') {
        activeSettings = { ...activeSettings, voiceEngine: 'neural_pack' };
        await storageService.saveSettings(activeSettings);
      }
      await storageService.setVoiceEngineMigratedV24(true);
    }

    ttsService.init();
    ttsService.configure(activeSettings);
    void ttsService.preloadManifest();
    audioEngine.setBgmVolume(activeSettings.bgmVolume ?? 'soft');

    const activePacks = packs.filter((pack) => !isRetiredCustomPack(pack));
    const staleRetiredPacks = packs.filter((pack) => isRetiredCustomPack(pack));
    for (const stale of staleRetiredPacks) {
      void storageService.deleteCustomPack(stale.packId);
    }

    let latestCompletedIds = p.completedQuestIds;
    const merged = mergeQuests(activePacks);

    setProfile(p);
    setSettings(activeSettings);
    setStudioState(stud);
    setAttempts(att);
    setSessions(sess);
    setVoiceClips(vc);
    setCustomPacks(activePacks);
    setPendingSyncCount(q.length);
    setSeenRuleKinds(seen);
    setDeviceAuthorized(true);
    setReady(true);

    const startupCatalog: QuestCatalogItem[] = merged.map((item) => ({
      id: item.id,
      module: item.module,
      subSkill: item.subSkill,
      level: item.level,
      schoolSubject: item.schoolSubject,
      titleIt: item.titleIt,
      titleZh: item.titleZh,
    }));

    // Sync pending queue, custom packs, and cloud completion progress silently
    if (activeSettings.appsScriptUrl && activeSettings.syncToken) {
      void driveSyncService.flushQueue(activeSettings, startupCatalog).then(async () => {
        const nextQueue = await storageService.getSyncQueue();
        if (mountedRef.current) setPendingSyncCount(nextQueue.length);
      });
      void driveSyncService.pullCustomPacks(activeSettings).then(async (res) => {
        if ((res.ok || (res.packsLoaded ?? 0) > 0) && mountedRef.current) {
          const refreshed = await storageService.getCustomPacks();
          if (mountedRef.current) {
            setCustomPacks(refreshed.filter((pack) => !isRetiredCustomPack(pack)));
          }
        }
      });
      void driveSyncService.pullCloudProgress(activeSettings).then(async (cloud) => {
        if (!mountedRef.current || !cloud.ok || cloud.completedQuestIds.length === 0) return;
        const localSet = new Set(latestCompletedIds);
        const hasNewFromCloud = cloud.completedQuestIds.some((id) => !localSet.has(id));
        if (!hasNewFromCloud) return;

        const currentProfile = await storageService.getProfile();
        const unioned = Array.from(
          new Set([...currentProfile.completedQuestIds, ...cloud.completedQuestIds])
        );
        latestCompletedIds = unioned;
        const updatedProfile: UserProfile = {
          ...currentProfile,
          completedQuestIds: unioned,
          totalQuestsCompleted: Math.max(currentProfile.totalQuestsCompleted, unioned.length),
        };
        await storageService.saveProfile(updatedProfile);
        if (mountedRef.current) setProfile(updatedProfile);
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const initTs = Date.now();
    sessionStartRef.current = initTs;
    lastPlayActivityAtRef.current = initTs;

    async function checkDeviceAndBoot() {
      const [kvAccessState, bgmMigrated, voiceMigratedV24, p, st, att, sess, seen] =
        await Promise.all([
          storageService.getDeviceAccessState(),
          storageService.getBgmAutoEnabledV4(),
          storageService.getVoiceEngineMigratedV24(),
          storageService.getProfile(),
          storageService.getSettings(),
          storageService.getAttempts(),
          storageService.getSessions(),
          storageService.getSeenRuleKinds(),
        ]);
      if (!mountedRef.current) return;

      const lsAccessState = getLocalDeviceAccessState();
      if (kvAccessState === 'locked' || lsAccessState === 'locked') {
        setDeviceAuthorized(false);
        setReady(true);
        return;
      }

      const isTrustedExistingDevice =
        kvAccessState === 'granted' ||
        lsAccessState === 'granted' ||
        hasLegacyLocalAudioManifest() ||
        bgmMigrated ||
        voiceMigratedV24 ||
        Boolean(st.appsScriptUrl?.trim() || st.syncToken?.trim()) ||
        att.length > 0 ||
        sess.length > 0 ||
        p.completedQuestIds.length > 0 ||
        seen.length > 0;

      if (isTrustedExistingDevice) {
        if (kvAccessState !== 'granted') {
          await storageService.setDeviceAccessState('granted');
        }
        setLocalDeviceAccessState('granted');
        await initializeAuthorizedApp();
        return;
      }

      // Brand-new device: stay locked without running migrations, pairing, manifest fetch, or sync
      setDeviceAuthorized(false);
      setReady(true);
    }

    void checkDeviceAndBoot();
    return () => {
      mountedRef.current = false;
    };
  }, [initializeAuthorizedApp]);

  const handleDeviceUnlocked = useCallback(async () => {
    await storageService.setDeviceAccessState('granted');
    setLocalDeviceAccessState('granted');
    setReady(false);
    await initializeAuthorizedApp();
  }, [initializeAuthorizedApp]);

  const handleLockDevice = useCallback(async () => {
    ttsService.stop();
    audioEngine.setBgmEnabled(false);
    setBgmPlaying(false);
    await storageService.setDeviceAccessState('locked');
    setLocalDeviceAccessState('locked');
    setShowParentGate(false);
    setActiveDrawer(null);
    setScreen({ view: 'roadmap' });
    setDeviceAuthorized(false);
  }, []);

  const recordPlayActivity = useCallback(
    (markStart = false) => {
      const nowIso = new Date().toISOString();
      lastPlayActivityAtRef.current = Date.now();
      if (markStart && !playStartedAtRef.current) {
        playStartedAtRef.current = nowIso;
      }
      setPlayMonitor((prev) => ({
        ...prev,
        startedAt: playStartedAtRef.current ?? prev.startedAt,
        lastActivityAt: nowIso,
        questsInSession: sessionQuestsCountRef.current,
      }));

      if (
        markStart &&
        !hasNotifiedSessionStartRef.current &&
        settingsRef.current.appsScriptUrl &&
        settingsRef.current.syncToken
      ) {
        hasNotifiedSessionStartRef.current = true;
        const startedIso = playStartedAtRef.current ?? nowIso;
        setPlayMonitor((prev) => ({
          ...prev,
          startedAt: startedIso,
          lastActivityAt: nowIso,
          lastSignalEvent: 'session_started',
          lastSignalAt: nowIso,
        }));
        void driveSyncService.sendPlayEvent(settingsRef.current, {
          event: 'session_started',
          reason: 'quest_opened',
          sessionId,
          startedAt: startedIso,
          lastActivityAt: nowIso,
          questsInSession: sessionQuestsCountRef.current,
        });
      }
    },
    [sessionId]
  );

  // Unlock Web Audio on first iPad tap (and auto-start Animal Crossing BGM if enabled)
  useEffect(() => {
    const unlockAudio = (ev: PointerEvent) => {
      audioEngine.unlock();
      const targetEl = ev.target as HTMLElement | null;
      if (targetEl?.closest('[data-bgm-toggle]')) return;
      if (settingsRef.current.bgmEnabled && !audioEngine.isBgmPlaying()) {
        audioEngine.setBgmVolume(settingsRef.current.bgmVolume ?? 'soft');
        audioEngine.startBgm();
        setBgmPlaying(true);
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
    };
  }, []);

  // Auto flush sync queue when back online
  useEffect(() => {
    const handleOnline = () => {
      if (settings.appsScriptUrl && settings.syncToken) {
        void driveSyncService.flushQueue(settings, catalogRef.current).then(async () => {
          setPendingSyncCount((await storageService.getSyncQueue()).length);
        });
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [settings]);

  // Detect when Yumo finishes playing (5 min idle timeout or iPad background/screen lock)
  useEffect(() => {
    const IDLE_FINISH_MS = 5 * 60 * 1000;

    const handleLeave = (reason: string) => {
      if (sessionQuestsCountRef.current <= 0 || hasNotifiedSessionEndRef.current) return;
      const activeSettings = settingsRef.current;
      if (!activeSettings.appsScriptUrl || !activeSettings.syncToken) return;

      const nowIso = new Date().toISOString();
      const startedIso =
        playStartedAtRef.current ?? new Date(sessionStartRef.current).toISOString();
      driveSyncService.sendSessionBeacon(activeSettings, {
        event: 'session_paused',
        reason,
        sessionId,
        startedAt: startedIso,
        lastActivityAt: new Date(lastPlayActivityAtRef.current).toISOString(),
        endedAt: nowIso,
        questsInSession: sessionQuestsCountRef.current,
        triggerEmailNow: false,
      });
      setPlayMonitor((prev) => ({
        ...prev,
        lastSignalEvent: 'session_paused',
        lastSignalAt: nowIso,
      }));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        ttsService.stop();
        audioEngine.pauseForBackground();
        handleLeave('visibilitychange');
      } else if (document.visibilityState === 'visible') {
        audioEngine.resumeFromBackground();
        if (sessionQuestsCountRef.current > 0) {
          const nowIso = new Date().toISOString();
          lastPlayActivityAtRef.current = Date.now();
          setPlayMonitor((prev) => ({ ...prev, lastActivityAt: nowIso }));
          const activeSettings = settingsRef.current;
          if (activeSettings.appsScriptUrl && activeSettings.syncToken) {
            void driveSyncService.sendPlayEvent(activeSettings, {
              event: 'session_resumed',
              reason: 'visibility_visible',
              sessionId,
              startedAt:
                playStartedAtRef.current ?? new Date(sessionStartRef.current).toISOString(),
              lastActivityAt: nowIso,
              questsInSession: sessionQuestsCountRef.current,
            });
          }
        }
      }
    };

    const handlePageHide = () => {
      handleLeave('pagehide');
    };

    const idleInterval = window.setInterval(() => {
      if (sessionQuestsCountRef.current <= 0 || hasNotifiedSessionEndRef.current) return;
      const idleElapsed = Date.now() - lastPlayActivityAtRef.current;
      if (idleElapsed < IDLE_FINISH_MS) return;

      hasNotifiedSessionEndRef.current = true;
      const activeSettings = settingsRef.current;
      if (!activeSettings.appsScriptUrl || !activeSettings.syncToken) return;

      const nowIso = new Date().toISOString();
      const startedIso =
        playStartedAtRef.current ?? new Date(sessionStartRef.current).toISOString();

      void (async () => {
        await driveSyncService.flushQueue(activeSettings, catalogRef.current);
        setPendingSyncCount((await storageService.getSyncQueue()).length);
        await driveSyncService.sendPlayEvent(activeSettings, {
          event: 'session_ended',
          reason: 'idle_timeout',
          sessionId,
          startedAt: startedIso,
          lastActivityAt: new Date(lastPlayActivityAtRef.current).toISOString(),
          endedAt: nowIso,
          questsInSession: sessionQuestsCountRef.current,
          triggerEmailNow: true,
        });
        setPlayMonitor((prev) => ({
          ...prev,
          lastSignalEvent: 'session_ended',
          lastSignalAt: nowIso,
        }));
      })();
    }, 30000);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(idleInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [sessionId]);

  const returnToRoadmap = (explicitStage?: number) => {
    ttsService.stop();
    setRewardState(null);
    setQuestOwlOpen(false);
    const fallbackStage =
      screen.view === 'quest'
        ? stageMap.stageByQuestId.get(screen.quest.id)?.stageNumber
        : undefined;
    setScreen({
      view: 'roadmap',
      focusStage: explicitStage ?? fallbackStage,
      navNonce: Date.now(),
    });
    setCompanionMsg(DEFAULT_HUB_COMPANION_MSG);
  };

  const returnFromUtility = () => {
    ttsService.stop();
    setRewardState(null);
    setScreen(
      lastWorldViewRef.current === 'plaza'
        ? { view: 'plaza' }
        : { view: 'roadmap', navNonce: Date.now() }
    );
    setCompanionMsg(DEFAULT_HUB_COMPANION_MSG);
  };

  const openPavilion = (id: ChallengePavilionId) => {
    if (id === 'studio') {
      lastWorldViewRef.current = screen.view === 'plaza' ? 'plaza' : 'roadmap';
      setScreen({ view: 'studio' });
      return;
    }
    setActiveDrawer({ mode: 'pavilion', pavilionId: id });
  };

  const openQuest = async (quest: Quest) => {
    questOwlClicksRef.current = 0;
    setQuestOwlOpen(false);
    recordPlayActivity(true);
    setActiveDrawer(null);
    setRewardState(null);
    setScreen({ view: 'quest', quest });
    const titleLabel = quest.titleIt.startsWith('«') ? quest.titleIt : `«${quest.titleIt}»`;
    setCompanionMsg({
      it: `Esploriamo insieme ${titleLabel}!`,
      zh: quest.titleZh,
      mood: 'idle',
    });
    if (!seenRuleKinds.includes(quest.kind)) {
      const nextSeen = [...seenRuleKinds, quest.kind];
      setSeenRuleKinds(nextSeen);
      await storageService.saveSeenRuleKinds(nextSeen);
      setShowRuleModal(true);
    }
  };

  const handleCompleteAttempt = async (
    attempt: AttemptRecord,
    voiceClip?: VoiceClipRecord
  ) => {
    const enrichedAttempt: AttemptRecord = {
      ...attempt,
      owlHelpClicks: questOwlClicksRef.current,
    };
    setSessionCombo((prev) => (enrichedAttempt.firstTrySuccess ? prev + 1 : 0));
    await storageService.saveAttempt(enrichedAttempt);
    await storageService.enqueueSync({
      id: `sync_${enrichedAttempt.id}`,
      kind: 'attempt',
      createdAt: enrichedAttempt.timestamp,
      data: enrichedAttempt,
    });

    if (voiceClip) {
      await storageService.saveVoiceClip(voiceClip);
      await storageService.enqueueSync({
        id: `sync_${voiceClip.id}`,
        kind: 'voice',
        createdAt: voiceClip.createdAt,
        data: voiceClip,
      });
      setVoiceClips((prev) => [...prev, voiceClip]);
    }

    const updatedAttempts = [...attempts, enrichedAttempt];
    setAttempts(updatedAttempts);

    // Unlock a new origami charm if available
    const lockedCharm = ORIGAMI_CHARMS.find(
      (c) => !profile.unlockedCharmIds.includes(c.id)
    );
    const today = new Date().toISOString().slice(0, 10);
    const nextCompletedIds = Array.from(
      new Set([...profile.completedQuestIds, attempt.questId])
    );
    const nextUnlocked = lockedCharm
      ? [...profile.unlockedCharmIds, lockedCharm.id]
      : profile.unlockedCharmIds;

    const nextProfile: UserProfile = {
      ...profile,
      completedQuestIds: nextCompletedIds,
      unlockedCharmIds: nextUnlocked,
      totalQuestsCompleted: profile.totalQuestsCompleted + 1,
      lastActiveDate: today,
    };
    setProfile(nextProfile);
    await storageService.saveProfile(nextProfile);

    // Save/update session summary record
    const sessionRecord: SessionRecord = {
      id: sessionId,
      startedAt: new Date(sessionStartRef.current).toISOString(),
      endedAt: new Date().toISOString(),
      moodBefore: profile.lastMood,
      questsCompleted: updatedAttempts.filter((a) => a.sessionId === sessionId).length,
      modulesVisited: Array.from(
        new Set(
          updatedAttempts
            .filter((a) => a.sessionId === sessionId)
            .map((a) => a.module)
        )
      ),
      totalDurationMs: Date.now() - sessionStartRef.current,
      unlockedCharmId: lockedCharm?.id,
    };
    await storageService.saveSession(sessionRecord);
    await storageService.enqueueSync({
      id: `sync_${sessionRecord.id}`,
      kind: 'session',
      createdAt: sessionRecord.endedAt,
      data: sessionRecord,
    });
    setSessions((prev) => [
      ...prev.filter((s) => s.id !== sessionRecord.id),
      sessionRecord,
    ]);

    sessionQuestsCountRef.current += 1;
    hasNotifiedSessionEndRef.current = false;
    if (!playStartedAtRef.current) {
      playStartedAtRef.current = new Date().toISOString();
    }
    const activityIso = new Date().toISOString();
    lastPlayActivityAtRef.current = Date.now();
    setPlayMonitor((prev) => ({
      ...prev,
      startedAt: playStartedAtRef.current ?? prev.startedAt,
      lastActivityAt: activityIso,
      questsInSession: sessionQuestsCountRef.current,
    }));

    setPendingSyncCount((await storageService.getSyncQueue()).length);

    if (settings.appsScriptUrl && settings.syncToken) {
      void driveSyncService.flushQueue(settings, questCatalog).then(async () => {
        setPendingSyncCount((await storageService.getSyncQueue()).length);
      });
    }

    const ownerSeason =
      seasons.find((s) => s.questIds.includes(attempt.questId)) ?? currentSeason;
    const ownerMap =
      ownerSeason.id === currentSeason.id
        ? stageMap
        : buildSeasonStageMap(ownerSeason, allQuests);
    const completedEntry = ownerMap.stageByQuestId.get(attempt.questId);
    let unlockedWorldCrest: { icon: string; nameIt: string; nameZh: string } | undefined;
    if (completedEntry) {
      const worldStages = ownerMap.worldStagesMap.get(completedEntry.worldId) ?? [];
      const wasDone =
        worldStages.length > 0 &&
        worldStages.every((s) => profile.completedQuestIds.includes(s.quest.id));
      const isNowDone =
        worldStages.length > 0 &&
        worldStages.every((s) => nextCompletedIds.includes(s.quest.id));
      if (!wasDone && isNowDone) {
        const worldMeta = ownerSeason.worlds.find((w) => w.id === completedEntry.worldId);
        if (worldMeta) {
          unlockedWorldCrest = {
            icon: worldMeta.crestIcon,
            nameIt: worldMeta.crestNameIt,
            nameZh: worldMeta.crestNameZh,
          };
        }
      }
    }
    setRecentlyCompletedId(attempt.questId);

    const nextSet = new Set(nextCompletedIds);
    const sequentialNext = completedEntry
      ? ownerMap.stages.find((s) => s.stageNumber === completedEntry.stageNumber + 1)
      : undefined;
    const nextUncompleted = ownerMap.stages.find((s) => !nextSet.has(s.quest.id));
    let nextStageEntry =
      sequentialNext && !nextSet.has(sequentialNext.quest.id)
        ? sequentialNext
        : nextUncompleted ?? sequentialNext;

    // If current season just became 100% done and a new season awaits, offer Stage 1 of the new season
    if (!nextUncompleted) {
      const followingSeason = seasons.find(
        (s) =>
          s.seasonNumber > ownerSeason.seasonNumber &&
          !s.questIds.every((id) => nextSet.has(id))
      );
      if (followingSeason) {
        const followingMap = buildSeasonStageMap(followingSeason, allQuests);
        const firstNext = followingMap.stages.find((s) => !nextSet.has(s.quest.id));
        if (firstNext) {
          nextStageEntry = firstNext;
          if (inspectedSeasonId === ownerSeason.id) {
            setInspectedSeasonId(null);
          }
        }
      }
    }

    const activeQuest = screen.view === 'quest' ? screen.quest : undefined;
    setRewardState({
      celebrationIt: activeQuest?.celebrationIt ?? 'Bravissima!',
      unlockedCharm: lockedCharm ? getCharmById(lockedCharm.id) : undefined,
      unlockedWorldCrest,
      completedStageNumber: completedEntry?.stageNumber,
      nextQuest: nextStageEntry?.quest,
      nextStageLabel: nextStageEntry
        ? `第 ${nextStageEntry.stageNumber} 关 · ${stripZhNote(nextStageEntry.quest.titleZh)}`
        : undefined,
    });
  };

  const handleSelectMood = async (mood: MoodOption) => {
    const next = { ...profile, lastMood: mood };
    setProfile(next);
    await storageService.saveProfile(next);
    if (mood === 'stanca') {
      setCompanionMsg({
        it: 'Nessun problema! Oggi possiamo fare solo un piccolo passo dolce.',
        zh: '有点累也没关系！我们今天只轻松玩一两小关。',
        mood: 'encouraging',
      });
    } else {
      setCompanionMsg({
        it: 'Evviva! Siamo pronte per volare tra le pagine dell’isola.',
        zh: '太棒了，我们一起在折纸小岛慢慢探索吧！',
        mood: 'happy',
      });
    }
  };

  const toggleBgm = () => {
    audioEngine.unlock();
    const next = !audioEngine.isBgmPlaying();
    audioEngine.setBgmVolume(settings.bgmVolume ?? 'soft');
    audioEngine.setBgmEnabled(next);
    setBgmPlaying(next);
    const updated: ParentSettings = { ...settings, bgmEnabled: next };
    setSettings(updated);
    void storageService.saveSettings(updated);
  };

  const toggleTtsRate = () => {
    audioEngine.unlock();
    audioEngine.playTap();
    const nextRate: 0.78 | 0.88 = settings.ttsRate === 0.78 ? 0.88 : 0.78;
    ttsService.setRate(nextRate);
    const updated: ParentSettings = { ...settings, ttsRate: nextRate };
    setSettings(updated);
    void storageService.saveSettings(updated);
  };

  const syncState: 'ok' | 'pending' | 'unconfigured' = !settings.appsScriptUrl
    ? 'unconfigured'
    : pendingSyncCount > 0
    ? 'pending'
    : 'ok';

  const displayedAttempts = demoMode ? [...attempts, ...DEMO_ATTEMPTS] : attempts;
  const displayedSessions = demoMode ? [...sessions, ...DEMO_SESSIONS] : sessions;

  const [todayIsoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const todayCompletedCount = useMemo(
    () =>
      new Set(
        attempts
          .filter((a) => a.timestamp.slice(0, 10) === todayIsoDate)
          .map((a) => a.questId)
      ).size,
    [attempts, todayIsoDate]
  );

  if (!ready) {
    return (
      <main className="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
          Caricamento dell’Isola di Carta…
        </p>
      </main>
    );
  }

  if (!deviceAuthorized) {
    return <DeviceAccessGate onUnlocked={handleDeviceUnlocked} />;
  }

  const isWorld3d = screen.view === 'roadmap' || screen.view === 'plaza';
  const isQuestStage = screen.view === 'quest';

  return (
    <main className={isWorld3d ? 'world3d-shell' : isQuestStage ? 'quest-world-shell' : 'app-shell'}>
      {!isWorld3d && !isQuestStage && (
        <div className="sky-ambient no-print" aria-hidden="true">
          <span className="sky-cloud sky-cloud--a" />
          <span className="sky-cloud sky-cloud--b" />
          <span className="sky-sparkle sky-sparkle--1">✦</span>
          <span className="sky-sparkle sky-sparkle--2">✦</span>
          <span className="sky-sparkle sky-sparkle--3">✦</span>
        </div>
      )}
      {!isWorld3d && !isQuestStage && screen.view !== 'parent' && (
        <CompanionBar
          showBack
          onBack={screen.view === 'studio' ? returnFromUtility : () => returnToRoadmap()}
          messageIt={companionMsg.it}
          messageZh={companionMsg.zh}
          mood={companionMsg.mood}
          bgmPlaying={bgmPlaying}
          onToggleBgm={toggleBgm}
          onSpeakMessage={() =>
            ttsService.speakItalian(
              companionMsg.it,
              undefined,
              companionMsg.mood === 'happy'
                ? 'cheerful'
                : companionMsg.mood === 'encouraging'
                ? 'gentle'
                : 'warm'
            )
          }
          syncState={syncState}
          pendingCount={pendingSyncCount}
          onOpenParent={() => {
            lastWorldViewRef.current = 'roadmap';
            setShowParentGate(true);
          }}
        />
      )}

      {screen.view === 'roadmap' && (
        <ScenicRoadmap3D
          allQuests={allQuests}
          currentSeason={currentSeason}
          bonusQuests={currentBonusQuests}
          archivedSeasons={archivedSeasons}
          activeAutoSeason={activeAutoSeason}
          isViewingArchived={isViewingArchived}
          onSelectArchivedSeason={(id) => {
            setInspectedSeasonId(id);
            setScreen({ view: 'roadmap', focusStage: 1, navNonce: Date.now() });
          }}
          onReturnToActiveSeason={() => {
            setInspectedSeasonId(null);
            setScreen({ view: 'roadmap', navNonce: Date.now() });
          }}
          profile={profile}
          attempts={attempts}
          dailyGoal={settings.dailyGoal}
          todayCompletedCount={todayCompletedCount}
          focusStageNumber={screen.focusStage}
          navNonce={screen.navNonce}
          recentlyCompletedId={recentlyCompletedId}
          bgmPlaying={bgmPlaying}
          syncState={syncState}
          pendingCount={pendingSyncCount}
          onOpenPlaza={() => setScreen({ view: 'plaza' })}
          onSelectMood={(m) => void handleSelectMood(m)}
          onStartQuest={(q) => void openQuest(q)}
          onOpenPavilion={openPavilion}
          onOpenOverview={() => setActiveDrawer({ mode: 'overview' })}
          onToggleBgm={toggleBgm}
          onOpenParent={() => {
            lastWorldViewRef.current = 'roadmap';
            setShowParentGate(true);
          }}
        />
      )}

      {screen.view === 'plaza' && (
        <ThemeParkPlaza
          allQuests={allQuests}
          currentSeason={currentSeason}
          bonusQuests={currentBonusQuests}
          archivedSeasons={archivedSeasons}
          activeAutoSeason={activeAutoSeason}
          isViewingArchived={isViewingArchived}
          onSelectArchivedSeason={(id) => setInspectedSeasonId(id)}
          onReturnToActiveSeason={() => setInspectedSeasonId(null)}
          profile={profile}
          dailyGoal={settings.dailyGoal}
          todayCompletedCount={todayCompletedCount}
          bgmPlaying={bgmPlaying}
          syncState={syncState}
          pendingCount={pendingSyncCount}
          onSelectMood={(m) => void handleSelectMood(m)}
          onEnterTierOnRoadmap={(stageNum) =>
            setScreen({
              view: 'roadmap',
              focusStage: stageNum,
              navNonce: Date.now(),
            })
          }
          onStartQuest={(q) => void openQuest(q)}
          onOpenPavilion={openPavilion}
          onOpenOverview={() => setActiveDrawer({ mode: 'overview' })}
          onToggleBgm={toggleBgm}
          onOpenParent={() => {
            lastWorldViewRef.current = 'plaza';
            setShowParentGate(true);
          }}
        />
      )}

      {screen.view === 'quest' && (() => {
        const entry = stageMap.stageByQuestId.get(screen.quest.id);
        const stageLabel = entry ? `第 ${entry.stageNumber}/${stageMap.stages.length} 关` : undefined;
        const openQuestOwl = () => {
          recordPlayActivity(false);
          questOwlClicksRef.current += 1;
          setQuestOwlOpen(true);
        };
        const commonProps = {
          stageLabel,
          sessionCombo,
          bgmPlaying,
          onToggleBgm: toggleBgm,
          ttsRate: settings.ttsRate,
          onToggleTtsRate: toggleTtsRate,
          onBack: () => returnToRoadmap(),
          onOpenRule: () => setShowRuleModal(true),
          onOpenOwlGuide: openQuestOwl,
        };
        return (
          <>
            {screen.quest.module === 'fumetti' && (
              <FumettiGame
                key={screen.quest.id}
                quest={screen.quest}
                sessionId={sessionId}
                onComplete={(att) => void handleCompleteAttempt(att)}
                onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
                {...commonProps}
              />
            )}
            {screen.quest.module === 'parole' && (
              <ParoleGame
                key={screen.quest.id}
                quest={screen.quest}
                sessionId={sessionId}
                onComplete={(att) => void handleCompleteAttempt(att)}
                onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
                {...commonProps}
              />
            )}
            {screen.quest.module === 'faro' && (
              <FaroGame
                key={screen.quest.id}
                quest={screen.quest}
                sessionId={sessionId}
                onComplete={(att) => void handleCompleteAttempt(att)}
                onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
                {...commonProps}
              />
            )}
            {screen.quest.module === 'voce' && (
              <VoceGame
                key={screen.quest.id}
                quest={screen.quest}
                sessionId={sessionId}
                onComplete={(att, vc) => void handleCompleteAttempt(att, vc)}
                onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
                {...commonProps}
              />
            )}
          </>
        );
      })()}

      {screen.view === 'studio' && (
        <OrigamiStudio
          unlockedCharmIds={profile.unlockedCharmIds}
          studioState={studioState}
          onSaveStudio={(next) => {
            setStudioState(next);
            void storageService.saveStudioState(next);
          }}
          onBack={returnFromUtility}
        />
      )}

      {screen.view === 'parent' && (
        <ParentDashboard
          attempts={displayedAttempts}
          sessions={displayedSessions}
          voiceClips={voiceClips}
          customPacks={customPacks}
          allQuests={allQuests}
          completedQuestIds={profile.completedQuestIds}
          playMonitor={playMonitor}
          settings={settings}
          pendingSyncCount={pendingSyncCount}
          demoMode={demoMode}
          onToggleDemoMode={() => setDemoMode((d) => !d)}
          onSaveSettings={async (next) => {
            setSettings(next);
            ttsService.configure(next);
            audioEngine.setBgmVolume(next.bgmVolume ?? 'soft');
            audioEngine.setBgmEnabled(next.bgmEnabled);
            setBgmPlaying(next.bgmEnabled);
            await storageService.saveSettings(next);
          }}
          onRefreshData={async () => {
            const [p, st, stud, att, sess, vc, packs, q, seen] = await Promise.all([
              storageService.getProfile(),
              storageService.getSettings(),
              storageService.getStudioState(),
              storageService.getAttempts(),
              storageService.getSessions(),
              storageService.getVoiceClips(),
              storageService.getCustomPacks(),
              storageService.getSyncQueue(),
              storageService.getSeenRuleKinds(),
            ]);
            setProfile(p);
            setSettings(st);
            setStudioState(stud);
            setAttempts(att);
            setSessions(sess);
            setVoiceClips(vc);
            setCustomPacks(packs);
            setPendingSyncCount(q.length);
            setSeenRuleKinds(seen);
          }}
          onLockDevice={() => void handleLockDevice()}
          onBack={returnFromUtility}
        />
      )}

      {activeDrawer && (
        <PavilionDrawerModal
          mode={activeDrawer.mode}
          pavilionId={activeDrawer.mode === 'pavilion' ? activeDrawer.pavilionId : undefined}
          allQuests={allQuests}
          currentSeason={currentSeason}
          bonusQuests={currentBonusQuests}
          archivedSeasons={archivedSeasons}
          activeAutoSeason={activeAutoSeason}
          isViewingArchived={isViewingArchived}
          onSelectArchivedSeason={(id) => {
            setInspectedSeasonId(id);
            setActiveDrawer(null);
            setScreen((prev) =>
              prev.view === 'plaza' ? { view: 'plaza' } : { view: 'roadmap', focusStage: 1, navNonce: Date.now() }
            );
          }}
          onReturnToActiveSeason={() => {
            setInspectedSeasonId(null);
            setActiveDrawer(null);
            setScreen((prev) =>
              prev.view === 'plaza' ? { view: 'plaza' } : { view: 'roadmap', navNonce: Date.now() }
            );
          }}
          completedQuestIds={profile.completedQuestIds}
          attempts={attempts}
          onSelectQuest={(q) => void openQuest(q)}
          onLocateOnMap={(stageNum) =>
            setScreen({
              view: 'roadmap',
              focusStage: stageNum,
              navNonce: Date.now(),
            })
          }
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {showRuleModal && screen.view === 'quest' && (
        <RuleExampleModal
          titleIt={screen.quest.titleIt}
          ruleIt={screen.quest.ruleIt}
          ruleZh={screen.quest.ruleZh}
          exampleNoteIt={screen.quest.exampleNoteIt}
          onStart={() => setShowRuleModal(false)}
        />
      )}

      {rewardState && (
        <RewardOverlay
          celebrationIt={rewardState.celebrationIt}
          unlockedCharm={rewardState.unlockedCharm}
          unlockedWorldCrest={rewardState.unlockedWorldCrest}
          completedStageNumber={rewardState.completedStageNumber}
          dailyCompletedCount={todayCompletedCount}
          dailyGoal={settings.dailyGoal}
          nextStageLabel={rewardState.nextStageLabel}
          onNextStage={
            rewardState.nextQuest ? () => void openQuest(rewardState.nextQuest!) : undefined
          }
          onOpenStudio={() => {
            lastWorldViewRef.current = 'roadmap';
            setRewardState(null);
            setScreen({ view: 'studio' });
          }}
          onReturnIsland={() => returnToRoadmap(rewardState.completedStageNumber)}
        />
      )}

      {showParentGate && (
        <ParentGateModal
          expectedPin={settings.pinCode}
          onUnlock={() => {
            setShowParentGate(false);
            setScreen({ view: 'parent' });
          }}
          onClose={() => setShowParentGate(false)}
        />
      )}

      {(screen.view === 'roadmap' || screen.view === 'plaza' || screen.view === 'quest') && (
        <OwlGuide
          key={screen.view === 'quest' ? screen.quest.id : screen.view}
          variant="world3d"
          quest={screen.view === 'quest' ? screen.quest : undefined}
          hideFab={screen.view === 'quest'}
          externalOpen={screen.view === 'quest' ? questOwlOpen : undefined}
          onExternalClose={screen.view === 'quest' ? () => setQuestOwlOpen(false) : undefined}
          onOwlOpen={() => {
            recordPlayActivity(false);
            if (screen.view === 'quest') {
              questOwlClicksRef.current += 1;
            }
          }}
        />
      )}
    </main>
  );
}

export default App;
