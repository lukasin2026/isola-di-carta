import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompanionBar } from './components/CompanionBar';
import type { CompanionMood } from './components/PieghettaAvatar';
import { FaroGame } from './components/FaroGame';
import { FumettiGame } from './components/FumettiGame';
import { IslandHub } from './components/IslandHub';
import { OrigamiStudio } from './components/OrigamiStudio';
import { OwlGuide } from './components/OwlGuide';
import { ParentDashboard } from './components/ParentDashboard';
import { ParentGateModal } from './components/ParentGateModal';
import { ParoleGame } from './components/ParoleGame';
import { RewardOverlay } from './components/RewardOverlay';
import { RuleExampleModal } from './components/RuleExampleModal';
import { VoceGame } from './components/VoceGame';
import { ORIGAMI_CHARMS, getCharmById } from './data/charms';
import type { OrigamiCharm } from './data/charms';
import { DEMO_ATTEMPTS, DEMO_SESSIONS } from './data/demoData';
import { mergeQuests } from './data/questRegistry';
import { selectDailyAdventureQuests } from './services/adaptiveEngine';
import { audioEngine } from './services/audioEngine';
import { driveSyncService } from './services/driveSyncService';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, DEFAULT_STUDIO, storageService } from './services/storageService';
import { ttsService } from './services/ttsService';
import type {
  AttemptRecord,
  CustomQuestPack,
  Level,
  ModuleId,
  MoodOption,
  ParentSettings,
  Quest,
  SessionRecord,
  StudioCanvasState,
  UserProfile,
  VoiceClipRecord,
} from './types/curriculum';

type Screen =
  | { view: 'hub' }
  | { view: 'quest'; quest: Quest; fromDaily: boolean }
  | { view: 'studio' }
  | { view: 'parent' };

export function App() {
  const sessionIdRef = useRef(`sess_${Date.now()}`);
  const sessionStartRef = useRef(Date.now());
  const questOwlClicksRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>({ view: 'hub' });
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<ParentSettings>(DEFAULT_SETTINGS);
  const [studioState, setStudioState] = useState<StudioCanvasState>(DEFAULT_STUDIO);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [voiceClips, setVoiceClips] = useState<VoiceClipRecord[]>([]);
  const [customPacks, setCustomPacks] = useState<CustomQuestPack[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [seenRuleKinds, setSeenRuleKinds] = useState<string[]>([]);

  const [selectedLevels, setSelectedLevels] = useState<Record<ModuleId, Level>>({
    fumetti: 'L1',
    parole: 'L1',
    faro: 'L1',
    voce: 'L1',
  });

  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [companionMsg, setCompanionMsg] = useState<{
    it: string;
    zh?: string;
    mood: CompanionMood;
  }>({
    it: 'Ciao Yumo! Scegli un’isola tranquilla per iniziare insieme.',
    zh: '羽墨你好！挑一个喜欢的小岛，按自己的节奏慢慢玩吧。',
    mood: 'idle',
  });

  const [showRuleModal, setShowRuleModal] = useState(false);
  const [rewardState, setRewardState] = useState<{
    celebrationIt: string;
    unlockedCharm?: OrigamiCharm;
    fromDaily: boolean;
  } | null>(null);
  const [showParentGate, setShowParentGate] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  const loadAllState = useCallback(async () => {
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

    const pairedSettings = driveSyncService.applyPairingHashIfPresent(st);
    const activeSettings = pairedSettings ?? st;
    if (pairedSettings) {
      await storageService.saveSettings(pairedSettings);
    }

    ttsService.init();
    ttsService.setRate(activeSettings.ttsRate);

    setProfile(p);
    setSettings(activeSettings);
    setStudioState(stud);
    setAttempts(att);
    setSessions(sess);
    setVoiceClips(vc);
    setCustomPacks(packs);
    setPendingSyncCount(q.length);
    setSeenRuleKinds(seen);
    setReady(true);

    // Pull latest custom packs silently if Drive sync is configured
    if (activeSettings.appsScriptUrl && activeSettings.syncToken) {
      void driveSyncService.flushQueue(activeSettings).then(async () => {
        const nextQueue = await storageService.getSyncQueue();
        setPendingSyncCount(nextQueue.length);
      });
      void driveSyncService.pullCustomPacks(activeSettings).then(async (res) => {
        if ((res.packsLoaded ?? 0) > 0) {
          setCustomPacks(await storageService.getCustomPacks());
        }
      });
    }
  }, []);

  useEffect(() => {
    void loadAllState();
  }, [loadAllState]);

  // Unlock Web Audio on first iPad tap + auto flush sync queue when back online
  useEffect(() => {
    const unlockAudio = () => audioEngine.unlock();
    const handleOnline = () => {
      if (settings.appsScriptUrl && settings.syncToken) {
        void driveSyncService.flushQueue(settings).then(async () => {
          setPendingSyncCount((await storageService.getSyncQueue()).length);
        });
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('online', handleOnline);
    };
  }, [settings]);

  const allQuests = useMemo(() => mergeQuests(customPacks), [customPacks]);
  const dailyQuests = useMemo(
    () => selectDailyAdventureQuests(allQuests, attempts, profile, settings),
    [allQuests, attempts, profile, settings]
  );

  const openQuest = async (quest: Quest, fromDaily: boolean) => {
    questOwlClicksRef.current = 0;
    setRewardState(null);
    setScreen({ view: 'quest', quest, fromDaily });
    setCompanionMsg({
      it: `Esploriamo insieme «${quest.titleIt}»!`,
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

  const handleStartModule = (moduleId: ModuleId) => {
    const lvl = selectedLevels[moduleId];
    const completedSet = new Set(profile.completedQuestIds);
    const pool = allQuests.filter((q) => q.module === moduleId && q.level === lvl);
    const fallbackPool = pool.length > 0 ? pool : allQuests.filter((q) => q.module === moduleId);
    const chosen =
      fallbackPool.find((q) => !completedSet.has(q.id)) ?? fallbackPool[0];
    if (chosen) {
      void openQuest(chosen, false);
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
      id: sessionIdRef.current,
      startedAt: new Date(sessionStartRef.current).toISOString(),
      endedAt: new Date().toISOString(),
      moodBefore: profile.lastMood,
      questsCompleted: updatedAttempts.filter((a) => a.sessionId === sessionIdRef.current).length,
      modulesVisited: Array.from(
        new Set(
          updatedAttempts
            .filter((a) => a.sessionId === sessionIdRef.current)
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

    setPendingSyncCount((await storageService.getSyncQueue()).length);

    if (settings.appsScriptUrl && settings.syncToken) {
      void driveSyncService.flushQueue(settings).then(async () => {
        setPendingSyncCount((await storageService.getSyncQueue()).length);
      });
    }

    const activeQuest = screen.view === 'quest' ? screen.quest : undefined;
    const fromDaily = screen.view === 'quest' ? screen.fromDaily : false;
    setRewardState({
      celebrationIt: activeQuest?.celebrationIt ?? 'Bravissima!',
      unlockedCharm: lockedCharm ? getCharmById(lockedCharm.id) : undefined,
      fromDaily,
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
    const next = !bgmPlaying;
    audioEngine.setBgmEnabled(next);
    setBgmPlaying(next);
  };

  const syncState: 'ok' | 'pending' | 'unconfigured' = !settings.appsScriptUrl
    ? 'unconfigured'
    : pendingSyncCount > 0
    ? 'pending'
    : 'ok';

  const displayedAttempts = demoMode ? [...attempts, ...DEMO_ATTEMPTS] : attempts;
  const displayedSessions = demoMode ? [...sessions, ...DEMO_SESSIONS] : sessions;

  const dailyDoneCount = dailyQuests.filter((q) =>
    profile.completedQuestIds.includes(q.id)
  ).length;
  const nextDailyQuest = dailyQuests.find(
    (q) => !profile.completedQuestIds.includes(q.id)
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

  return (
    <main className="app-shell">
      {screen.view !== 'parent' && (
        <CompanionBar
          showBack={screen.view !== 'hub'}
          onBack={() => {
            ttsService.stop();
            setRewardState(null);
            setScreen({ view: 'hub' });
          }}
          messageIt={companionMsg.it}
          messageZh={companionMsg.zh}
          mood={companionMsg.mood}
          bgmPlaying={bgmPlaying}
          onToggleBgm={toggleBgm}
          onSpeakMessage={() => ttsService.speakItalian(companionMsg.it)}
          syncState={syncState}
          pendingCount={pendingSyncCount}
          onOpenParent={() => setShowParentGate(true)}
        />
      )}

      {screen.view === 'hub' && (
        <IslandHub
          profile={profile}
          dailyQuests={dailyQuests}
          dailyGoal={settings.dailyGoal}
          selectedLevels={selectedLevels}
          onSelectLevel={(mod, lvl) =>
            setSelectedLevels((prev) => ({ ...prev, [mod]: lvl }))
          }
          onSelectMood={(m) => void handleSelectMood(m)}
          onStartQuest={(q, fromDaily) => void openQuest(q, fromDaily)}
          onStartModule={handleStartModule}
          onOpenStudio={() => setScreen({ view: 'studio' })}
        />
      )}

      {screen.view === 'quest' && (
        <>
          {screen.quest.module === 'fumetti' && (
            <FumettiGame
              key={screen.quest.id}
              quest={screen.quest}
              sessionId={sessionIdRef.current}
              onComplete={(att) => void handleCompleteAttempt(att)}
              onOpenRule={() => setShowRuleModal(true)}
              onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
            />
          )}
          {screen.quest.module === 'parole' && (
            <ParoleGame
              key={screen.quest.id}
              quest={screen.quest}
              sessionId={sessionIdRef.current}
              onComplete={(att) => void handleCompleteAttempt(att)}
              onOpenRule={() => setShowRuleModal(true)}
              onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
            />
          )}
          {screen.quest.module === 'faro' && (
            <FaroGame
              key={screen.quest.id}
              quest={screen.quest}
              sessionId={sessionIdRef.current}
              onComplete={(att) => void handleCompleteAttempt(att)}
              onOpenRule={() => setShowRuleModal(true)}
              onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
            />
          )}
          {screen.quest.module === 'voce' && (
            <VoceGame
              key={screen.quest.id}
              quest={screen.quest}
              sessionId={sessionIdRef.current}
              onComplete={(att, vc) => void handleCompleteAttempt(att, vc)}
              onOpenRule={() => setShowRuleModal(true)}
              onCompanionTalk={(it, zh, mood) => setCompanionMsg({ it, zh, mood })}
            />
          )}
        </>
      )}

      {screen.view === 'studio' && (
        <OrigamiStudio
          unlockedCharmIds={profile.unlockedCharmIds}
          studioState={studioState}
          onSaveStudio={(next) => {
            setStudioState(next);
            void storageService.saveStudioState(next);
          }}
          onBack={() => setScreen({ view: 'hub' })}
        />
      )}

      {screen.view === 'parent' && (
        <ParentDashboard
          attempts={displayedAttempts}
          sessions={displayedSessions}
          voiceClips={voiceClips}
          customPacks={customPacks}
          settings={settings}
          pendingSyncCount={pendingSyncCount}
          demoMode={demoMode}
          onToggleDemoMode={() => setDemoMode((d) => !d)}
          onSaveSettings={async (next) => {
            setSettings(next);
            ttsService.setRate(next.ttsRate);
            await storageService.saveSettings(next);
          }}
          onRefreshData={loadAllState}
          onBack={() => setScreen({ view: 'hub' })}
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
          dailyCompletedCount={dailyDoneCount}
          dailyGoal={settings.dailyGoal}
          hasNextDaily={Boolean(nextDailyQuest && rewardState.fromDaily)}
          onNextDaily={
            nextDailyQuest ? () => void openQuest(nextDailyQuest, true) : undefined
          }
          onOpenStudio={() => {
            setRewardState(null);
            setScreen({ view: 'studio' });
          }}
          onReturnIsland={() => {
            setRewardState(null);
            setScreen({ view: 'hub' });
          }}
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

      {(screen.view === 'hub' || screen.view === 'quest') && (
        <OwlGuide
          key={screen.view === 'quest' ? screen.quest.id : 'hub'}
          quest={screen.view === 'quest' ? screen.quest : undefined}
          onOwlOpen={() => {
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
