import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ParoleQuest } from '../data/quests/paroleQuests';
import type { AttemptRecord, NarrativeStep, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { buildQuestDictionary } from '../utils/dizionario';
import { QuestEmblemBadge } from './ComicIllustration';
import { getSubjectMeta } from '../utils/subjectEmblems';
import { ConceptMatchBoard } from './ConceptMatchBoard';
import { GlossaryText } from './GlossaryText';
import { QuestStageShell } from './QuestStageShell';
import type { DockMode } from './QuestStageShell';

interface ParoleGameProps {
  quest: ParoleQuest;
  sessionId: string;
  stageLabel?: string;
  sessionCombo?: number;
  bgmPlaying?: boolean;
  onToggleBgm?: () => void;
  ttsRate?: 0.78 | 0.88;
  onToggleTtsRate?: () => void;
  onBack?: () => void;
  onComplete: (attempt: AttemptRecord) => void;
  onOpenRule: () => void;
  onOpenOwlGuide?: () => void;
  onCompanionTalk: (
    it: string,
    zh: string,
    mood: 'idle' | 'happy' | 'thinking' | 'encouraging'
  ) => void;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'];

export const ParoleGame: React.FC<ParoleGameProps> = ({
  quest,
  sessionId,
  stageLabel,
  sessionCombo = 0,
  bgmPlaying = false,
  onToggleBgm,
  ttsRate,
  onToggleTtsRate,
  onBack,
  onComplete,
  onOpenRule,
  onOpenOwlGuide,
  onCompanionTalk,
}) => {
  const startTimeRef = useRef<number>(0);
  const firstActionRef = useRef<number | null>(null);

  const [usedHint, setUsedHint] = useState(false);
  const [ttsReplays, setTtsReplays] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [nudgeMessage, setNudgeMessage] = useState('');
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);

  const { questEntries, inlineEntries, allEntries } = useMemo(
    () => buildQuestDictionary(quest),
    [quest]
  );

  // Word choice / Narrative order / Match states
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<'none' | 'correct' | 'nudge'>('none');
  const [slots, setSlots] = useState<Array<string | null>>(() =>
    quest.kind === 'narrative_order' ? new Array(quest.correctOrder.length).fill(null) : []
  );
  const [matchProgress, setMatchProgress] = useState(() => ({
    matched: 0,
    total: quest.kind === 'concept_match' ? quest.items.length : 1,
    streak: 0,
  }));
  const [matchSolvedTries, setMatchSolvedTries] = useState<number | null>(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    firstActionRef.current = null;
  }, [quest.id]);

  const markFirstAction = () => {
    if (firstActionRef.current === null) {
      firstActionRef.current = Date.now() - startTimeRef.current;
    }
  };

  const speak = (text: string) => {
    audioEngine.unlock();
    setTtsReplays((n) => n + 1);
    ttsService.speakItalian(text);
  };

  const handleSelectTerm = (entry: TermGlossaryEntry) => {
    audioEngine.playHint();
    setActiveGlossary(entry);
  };

  const commitComplete = (totalTries: number, errorNotes?: string) => {
    const now = Date.now();
    onCompanionTalk(quest.celebrationIt, '词汇又丰富了一点点！', 'happy');
    onComplete({
      id: `att_${now}_${Math.random().toString(36).slice(2, 7)}`,
      sessionId,
      timestamp: new Date().toISOString(),
      module: 'parole',
      subSkill: quest.subSkill,
      questId: quest.id,
      questTitleIt: quest.titleIt,
      level: quest.level,
      schoolSubject: quest.schoolSubject,
      firstTrySuccess: totalTries <= 1,
      attemptCount: Math.max(1, totalTries),
      usedChineseHint: usedHint,
      ttsReplays,
      thinkingTimeMs: firstActionRef.current ?? now - startTimeRef.current,
      durationMs: now - startTimeRef.current,
      completed: true,
      errorNotes,
    });
  };

  const meta = getSubjectMeta(quest.schoolSubject, quest.sceneId);

  // ===== 1. Concept Match Wide Mini-Game =====
  if (quest.kind === 'concept_match') {
    const isAllMatched = matchSolvedTries !== null;
    const progressPct = Math.max(
      12,
      Math.round((matchProgress.matched / Math.max(1, matchProgress.total)) * 100)
    );
    const displayCombo = Math.max(sessionCombo, matchProgress.streak);

    let dockMode: DockMode = isAllMatched ? 'correct' : nudgeMessage ? 'nudge' : 'idle';
    let dockMessageIt = isAllMatched
      ? displayCombo >= 2
        ? `Perfetto! Combo x${displayCombo}! 🎉`
        : quest.celebrationIt
      : nudgeMessage || 'Tocca una tessera a sinistra, poi il cestino giusto!';
    if (!isAllMatched && !nudgeMessage && matchProgress.matched > 0) {
      dockMode = 'ready';
      dockMessageIt = `Brava! ${matchProgress.matched}/${matchProgress.total} collegate!`;
    }

    return (
      <QuestStageShell
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        module="parole"
        titleIt={quest.titleIt}
        titleZh={quest.titleZh}
        unitTagZh={quest.unitTagZh}
        stageLabel={stageLabel}
        level={quest.level}
        progressPct={progressPct}
        progressLabel={`${matchProgress.matched}/${matchProgress.total}`}
        sessionCombo={displayCombo}
        layout="wide"
        bgmPlaying={bgmPlaying}
        onToggleBgm={onToggleBgm}
        ttsRate={ttsRate}
        onToggleTtsRate={onToggleTtsRate}
        onBack={onBack}
        onSpeak={() => speak(quest.instructionIt)}
        hint={quest.hint}
        usedHint={usedHint}
        onHintToggle={(open) => {
          if (open) setUsedHint(true);
        }}
        mappaLampo={quest.mappaLampo}
        glossary={inlineEntries}
        onSelectTerm={handleSelectTerm}
        activeGlossary={activeGlossary}
        onCloseGlossary={() => setActiveGlossary(null)}
        dizionarioEntries={questEntries}
        allDizionarioEntries={allEntries}
        onSpeakText={speak}
        onOpenRule={onOpenRule}
        onOpenOwlGuide={onOpenOwlGuide}
        dockMode={dockMode}
        dockMessageIt={dockMessageIt}
        dockPrimaryLabel={isAllMatched ? 'COMPLETA ★' : 'ABBINA TUTTE'}
        dockPrimaryDisabled={!isAllMatched}
        onDockPrimary={
          isAllMatched
            ? () => {
                audioEngine.playTap();
                commitComplete(matchSolvedTries);
              }
            : undefined
        }
      >
        <div className="duo-wide-header">
          <QuestEmblemBadge
            sceneId={quest.sceneId}
            schoolSubject={quest.schoolSubject}
            variant="compact"
          />
          <div className="duo-wide-header__info">
            <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
              {meta.icon} {meta.labelIt}
            </span>
            <h2 className="duo-wide-header__title">
              <GlossaryText
                text={quest.instructionIt}
                glossary={inlineEntries}
                onSelectTerm={handleSelectTerm}
              />
            </h2>
          </div>
          <button
            type="button"
            className="quest-mini-audio quest-mini-audio--lg"
            onClick={() => speak(quest.instructionIt)}
            aria-label="Ascolta istruzione"
          >
            🔊
          </button>
        </div>

        <ConceptMatchBoard
          key={quest.id}
          quest={quest}
          glossary={inlineEntries}
          solved={isAllMatched}
          onSelectTerm={handleSelectTerm}
          onSpeak={speak}
          onNudge={(msg) => setNudgeMessage(msg)}
          onProgressChange={(matched, total, streak) => {
            markFirstAction();
            setMatchProgress({ matched, total, streak });
          }}
          onSolved={(tries) => {
            markFirstAction();
            audioEngine.playSuccess();
            setAttemptCount(tries);
            setMatchSolvedTries(tries);
          }}
        />
      </QuestStageShell>
    );
  }

  // ===== 2. Narrative Order Connected Track =====
  if (quest.kind === 'narrative_order') {
    const stepById = (id: string | null): NarrativeStep | undefined =>
      id ? quest.steps.find((s) => s.id === id) : undefined;

    const placedCount = slots.filter(Boolean).length;
    const allFilled = placedCount === slots.length;
    const progressPct =
      checkState === 'correct'
        ? 100
        : Math.max(15, Math.round((placedCount / Math.max(1, slots.length)) * 85));

    const placeStep = (stepId: string) => {
      if (checkState === 'correct') return;
      if (checkState === 'nudge') {
        setCheckState('none');
        setNudgeMessage('');
      }
      markFirstAction();
      audioEngine.playTap();
      const emptyIdx = slots.findIndex((s) => s === null);
      if (emptyIdx === -1) return;
      const next = [...slots];
      next[emptyIdx] = stepId;
      setSlots(next);
    };

    const removeSlot = (idx: number) => {
      if (checkState === 'correct') return;
      if (checkState === 'nudge') {
        setCheckState('none');
        setNudgeMessage('');
      }
      audioEngine.playTap();
      const next = [...slots];
      next[idx] = null;
      setSlots(next);
    };

    const speakFullSequence = () => {
      audioEngine.unlock();
      setTtsReplays((n) => n + 1);
      const ids = checkState === 'correct' ? quest.correctOrder : slots.filter((x): x is string => Boolean(x));
      const segments = (ids.length > 0 ? ids : quest.steps.map((s) => s.id))
        .map((id) => stepById(id))
        .filter((s): s is NarrativeStep => Boolean(s))
        .map((s) => `${s.connectorIt}, ${s.textIt}`);
      ttsService.speakItalianSequence(segments, undefined, 'warm');
    };

    let dockMode: DockMode = 'idle';
    let dockPrimaryLabel = 'VERIFICA';
    let dockPrimaryDisabled = !allFilled;
    let dockMessageIt = 'Tocca le tessere in ordine per costruire il racconto!';
    let onDockPrimary: (() => void) | undefined;

    if (checkState === 'correct') {
      dockMode = 'correct';
      dockPrimaryLabel = 'COMPLETA ★';
      dockPrimaryDisabled = false;
      dockMessageIt = quest.celebrationIt;
      onDockPrimary = () => commitComplete(Math.max(1, attemptCount));
    } else if (checkState === 'nudge') {
      dockMode = 'nudge';
      dockPrimaryLabel = 'RIPROVA ↻';
      dockPrimaryDisabled = false;
      dockMessageIt =
        nudgeMessage || 'Guarda i connettivi (Prima, Poi, Alla fine): tocca uno slot per spostarlo!';
      onDockPrimary = () => {
        audioEngine.playTap();
        setCheckState('none');
        setNudgeMessage('');
      };
    } else if (allFilled) {
      dockMode = 'ready';
      dockMessageIt = 'Tutta la storia è in fila! Controlliamo insieme.';
      onDockPrimary = () => {
        markFirstAction();
        setAttemptCount((t) => t + 1);
        if (slots.every((id, idx) => id === quest.correctOrder[idx])) {
          audioEngine.playSuccess();
          setCheckState('correct');
          setNudgeMessage('');
          speakFullSequence();
        } else {
          audioEngine.playGentleNudge();
          setCheckState('nudge');
          setNudgeMessage('Controlla i colori dei connettivi («Prima», «Poi», «Alla fine»).');
        }
      };
    }

    return (
      <QuestStageShell
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        module="parole"
        titleIt={quest.titleIt}
        titleZh={quest.titleZh}
        unitTagZh={quest.unitTagZh}
        stageLabel={stageLabel}
        level={quest.level}
        progressPct={progressPct}
        progressLabel={`${placedCount}/${slots.length}`}
        sessionCombo={sessionCombo}
        layout="wide"
        bgmPlaying={bgmPlaying}
        onToggleBgm={onToggleBgm}
        ttsRate={ttsRate}
        onToggleTtsRate={onToggleTtsRate}
        onBack={onBack}
        onSpeak={() => speak(quest.instructionIt)}
        hint={quest.hint}
        usedHint={usedHint}
        onHintToggle={(open) => {
          if (open) setUsedHint(true);
        }}
        mappaLampo={quest.mappaLampo}
        glossary={inlineEntries}
        onSelectTerm={handleSelectTerm}
        activeGlossary={activeGlossary}
        onCloseGlossary={() => setActiveGlossary(null)}
        dizionarioEntries={questEntries}
        allDizionarioEntries={allEntries}
        onSpeakText={speak}
        onOpenRule={onOpenRule}
        onOpenOwlGuide={onOpenOwlGuide}
        dockMode={dockMode}
        dockMessageIt={dockMessageIt}
        dockPrimaryLabel={dockPrimaryLabel}
        dockPrimaryDisabled={dockPrimaryDisabled}
        onDockPrimary={onDockPrimary}
        dockSecondaryLabel={placedCount > 0 ? '🔊 听故事' : undefined}
        onDockSecondary={placedCount > 0 ? speakFullSequence : undefined}
      >
        <div className="duo-wide-header">
          <QuestEmblemBadge
            sceneId={quest.sceneId}
            schoolSubject={quest.schoolSubject}
            variant="compact"
          />
          <div className="duo-wide-header__info">
            <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
              {meta.icon} {meta.labelIt}
            </span>
            <h2 className="duo-wide-header__title">
              <GlossaryText
                text={quest.instructionIt}
                glossary={inlineEntries}
                onSelectTerm={handleSelectTerm}
              />
            </h2>
          </div>
          <button
            type="button"
            className="quest-mini-audio quest-mini-audio--lg"
            onClick={speakFullSequence}
            aria-label="Ascolta tutta la storia"
          >
            🔊
          </button>
        </div>

        {/* Connected 3D Numbered Track */}
        <div className="duo-track" aria-label="Ordine della storia">
          {slots.map((sid, idx) => {
            const step = stepById(sid);
            return (
              <React.Fragment key={idx}>
                <button
                  type="button"
                  className={[
                    'duo-track-slot',
                    step ? 'duo-track-slot--filled' : '',
                    checkState === 'correct' ? 'duo-track-slot--correct' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => (step ? removeSlot(idx) : undefined)}
                >
                  <div className="duo-track-slot__top">
                    <span className="duo-track-slot__num">{idx + 1}</span>
                    {step && (
                      <span className="duo-connector-pill">{step.connectorIt}</span>
                    )}
                  </div>
                  {step ? (
                    <p className="duo-track-slot__text">{step.textIt}</p>
                  ) : (
                    <p className="duo-track-slot__empty">Tappa {idx + 1}</p>
                  )}
                </button>
                {idx < slots.length - 1 && (
                  <span className="duo-track-arrow" aria-hidden="true">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Word-bank tray */}
        <div className="duo-tray-grid">
          {quest.steps
            .filter((s) => !slots.includes(s.id))
            .map((step) => (
              <div
                key={step.id}
                role="button"
                tabIndex={0}
                className="duo-tile duo-tile--bank"
                onClick={() => placeStep(step.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    placeStep(step.id);
                  }
                }}
              >
                <div className="duo-tile__bank-head">
                  <span className="duo-connector-pill duo-connector-pill--teal">
                    {step.connectorIt}
                  </span>
                  <button
                    type="button"
                    className="quest-mini-audio"
                    aria-label={`Ascolta ${step.connectorIt}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      speak(`${step.connectorIt}, ${step.textIt}`);
                    }}
                  >
                    🔊
                  </button>
                </div>
                <p className="duo-tile__bank-txt">{step.textIt}</p>
              </div>
            ))}
        </div>
      </QuestStageShell>
    );
  }

  // ===== 3. Lexical Naming & Synonyms (Split Word-Bank Stage) =====
  const selectedOpt = quest.options.find((o) => o.id === selectedChoiceId);
  const previewWord = selectedOpt ? selectedOpt.textIt : '________';
  const progressPct = checkState === 'correct' ? 100 : selectedChoiceId ? 65 : 30;

  let dockMode: DockMode = 'idle';
  let dockPrimaryLabel = 'VERIFICA';
  let dockPrimaryDisabled = true;
  let dockMessageIt = 'Scegli la parola giusta per completare la frase!';
  let onDockPrimary: (() => void) | undefined;

  if (checkState === 'correct') {
    dockMode = 'correct';
    dockPrimaryLabel = 'COMPLETA ★';
    dockPrimaryDisabled = false;
    dockMessageIt = quest.celebrationIt;
    onDockPrimary = () => commitComplete(Math.max(1, attemptCount));
  } else if (checkState === 'nudge') {
    dockMode = 'nudge';
    dockPrimaryLabel = 'RIPROVA ↻';
    dockPrimaryDisabled = false;
    dockMessageIt = nudgeMessage || 'Guarda gli indizi attorno alla frase!';
    onDockPrimary = () => {
      audioEngine.playTap();
      setCheckState('none');
      setSelectedChoiceId(null);
      setNudgeMessage('');
    };
  } else if (selectedOpt) {
    dockMode = 'ready';
    dockPrimaryDisabled = false;
    dockMessageIt = `Suona bene con «${selectedOpt.textIt}»? Verifichiamo!`;
    onDockPrimary = () => {
      markFirstAction();
      setAttemptCount((t) => t + 1);
      if (selectedOpt.isCorrect) {
        audioEngine.playSuccess();
        setCheckState('correct');
        setNudgeMessage('');
        speak(quest.sentenceFrameIt.replace('________', selectedOpt.textIt));
      } else {
        audioEngine.playGentleNudge();
        setCheckState('nudge');
        setNudgeMessage(selectedOpt.gentleNudgeIt);
      }
    };
  }

  const [frameBefore = '', frameAfter = ''] = quest.sentenceFrameIt.split('________');

  const leftPane = (
    <div className="quest-story-card">
      <QuestEmblemBadge
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        variant="floating"
        highlightCue={checkState === 'correct'}
      />
      <div className="duo-tag-row">
        {quest.visualTagsIt.map((tag) => (
          <span key={tag} className="duo-mini-tag">
            🏷️ {tag}
          </span>
        ))}
      </div>
      <div
        className={`duo-sentence-frame ${
          checkState === 'correct' ? 'duo-sentence-frame--correct' : ''
        }`}
      >
        <GlossaryText
          text={frameBefore}
          glossary={inlineEntries}
          onSelectTerm={handleSelectTerm}
        />
        <span
          className={[
            'duo-blank-slot',
            selectedOpt ? 'duo-blank-slot--filled' : '',
            checkState === 'correct' ? 'duo-blank-slot--correct' : '',
            checkState === 'nudge' ? 'duo-blank-slot--nudge' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {previewWord}
        </span>
        <GlossaryText
          text={frameAfter}
          glossary={inlineEntries}
          onSelectTerm={handleSelectTerm}
        />
      </div>
    </div>
  );

  const rightPane = (
    <div className="quest-choice-pane">
      <div className="quest-choice-pane__top">
        <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
          {meta.icon} {meta.labelIt}
        </span>
      </div>
      <div className="quest-question-row">
        <h2 className="quest-question-heading">
          <GlossaryText
            text={quest.promptIt}
            glossary={inlineEntries}
            onSelectTerm={handleSelectTerm}
          />
        </h2>
        <button
          type="button"
          className="quest-mini-audio quest-mini-audio--lg"
          onClick={() => speak(`${quest.promptIt} ${quest.sentenceFrameIt.replace('________', '')}`)}
          aria-label="Ascolta frase"
        >
          🔊
        </button>
      </div>
      <div className="duo-tile-list">
        {quest.options.map((opt, idx) => {
          const isPicked = selectedChoiceId === opt.id;
          const stateCls =
            isPicked && checkState === 'correct'
              ? 'duo-tile--correct'
              : isPicked && checkState === 'nudge'
              ? 'duo-tile--nudge'
              : isPicked
              ? 'duo-tile--selected'
              : '';
          return (
            <button
              key={opt.id}
              type="button"
              className={`duo-tile duo-tile--choice ${stateCls}`}
              onClick={() => {
                if (checkState === 'correct') return;
                if (checkState === 'nudge') {
                  setCheckState('none');
                  setNudgeMessage('');
                }
                markFirstAction();
                audioEngine.playTap();
                setSelectedChoiceId(opt.id);
              }}
            >
              <span className="duo-tile__letter">{CHOICE_LETTERS[idx] ?? idx + 1}</span>
              <span className="duo-tile__text">{opt.textIt}</span>
              <span className="duo-tile__status" aria-hidden="true">
                {isPicked && checkState === 'correct'
                  ? '✓'
                  : isPicked && checkState === 'nudge'
                  ? '↻'
                  : isPicked
                  ? '●'
                  : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <QuestStageShell
      sceneId={quest.sceneId}
      schoolSubject={quest.schoolSubject}
      module="parole"
      titleIt={quest.titleIt}
      titleZh={quest.titleZh}
      unitTagZh={quest.unitTagZh}
      stageLabel={stageLabel}
      level={quest.level}
      progressPct={progressPct}
      sessionCombo={sessionCombo}
      layout="split"
      bgmPlaying={bgmPlaying}
      onToggleBgm={onToggleBgm}
      ttsRate={ttsRate}
      onToggleTtsRate={onToggleTtsRate}
      onBack={onBack}
      onSpeak={() => speak(`${quest.promptIt} ${quest.sentenceFrameIt.replace('________', '')}`)}
      hint={quest.hint}
      usedHint={usedHint}
      onHintToggle={(open) => {
        if (open) setUsedHint(true);
      }}
      mappaLampo={quest.mappaLampo}
      glossary={inlineEntries}
      onSelectTerm={handleSelectTerm}
      activeGlossary={activeGlossary}
      onCloseGlossary={() => setActiveGlossary(null)}
        dizionarioEntries={questEntries}
        allDizionarioEntries={allEntries}
        onSpeakText={speak}
      onOpenRule={onOpenRule}
      onOpenOwlGuide={onOpenOwlGuide}
      dockMode={dockMode}
      dockMessageIt={dockMessageIt}
      dockPrimaryLabel={dockPrimaryLabel}
      dockPrimaryDisabled={dockPrimaryDisabled}
      onDockPrimary={onDockPrimary}
      leftPane={leftPane}
      rightPane={rightPane}
    />
  );
};
