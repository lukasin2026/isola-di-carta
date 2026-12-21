import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FumettiQuest } from '../data/quests/fumettiQuests';
import type { AttemptRecord, ComicPanelItem, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { buildQuestDictionary } from '../utils/dizionario';
import { QuestEmblemBadge } from './ComicIllustration';
import { getSubjectMeta } from '../utils/subjectEmblems';
import { GlossaryText } from './GlossaryText';
import { QuestStageShell } from './QuestStageShell';
import type { DockMode } from './QuestStageShell';

interface FumettiGameProps {
  quest: FumettiQuest;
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

export const FumettiGame: React.FC<FumettiGameProps> = ({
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
  const [highlightCue, setHighlightCue] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);

  const { questEntries, inlineEntries, allEntries } = useMemo(
    () => buildQuestDictionary(quest),
    [quest]
  );

  // Sequence state
  const [slots, setSlots] = useState<Array<string | null>>(() =>
    quest.kind === 'comic_sequence' ? new Array(quest.correctOrder.length).fill(null) : []
  );
  // Choice / Mirror states
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<'none' | 'correct' | 'nudge'>('none');
  const [mirrorFlipped, setMirrorFlipped] = useState(false);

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
    onCompanionTalk(quest.celebrationIt, '太棒了！思路越来越清晰了。', 'happy');
    onComplete({
      id: `att_${now}_${Math.random().toString(36).slice(2, 7)}`,
      sessionId,
      timestamp: new Date().toISOString(),
      module: 'fumetti',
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

  // ===== 1. Comic Sequence Connected Track =====
  if (quest.kind === 'comic_sequence') {
    const panelById = (id: string | null): ComicPanelItem | undefined =>
      id ? quest.panels.find((p) => p.id === id) : undefined;

    const placedCount = slots.filter(Boolean).length;
    const allFilled = placedCount === slots.length;
    const progressPct =
      checkState === 'correct'
        ? 100
        : Math.max(15, Math.round((placedCount / Math.max(1, slots.length)) * 85));

    const placePanel = (panelId: string) => {
      if (checkState === 'correct') return;
      if (checkState === 'nudge') {
        setCheckState('none');
        setNudgeMessage('');
      }
      markFirstAction();
      audioEngine.playTap();
      const idx = slots.findIndex((s) => s === null);
      if (idx === -1) return;
      const next = [...slots];
      next[idx] = panelId;
      setSlots(next);
    };

    const removeSlot = (slotIdx: number) => {
      if (checkState === 'correct') return;
      if (checkState === 'nudge') {
        setCheckState('none');
        setNudgeMessage('');
      }
      audioEngine.playTap();
      const next = [...slots];
      next[slotIdx] = null;
      setSlots(next);
    };

    let dockMode: DockMode = 'idle';
    let dockPrimaryLabel = 'VERIFICA';
    let dockPrimaryDisabled = !allFilled;
    let dockMessageIt = 'Metti le vignette in ordine dal 1° al 3°!';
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
        nudgeMessage || 'Guarda chi fa la domanda per primo e chi risponde!';
      onDockPrimary = () => {
        audioEngine.playTap();
        setCheckState('none');
        setNudgeMessage('');
      };
    } else if (allFilled) {
      dockMode = 'ready';
      dockMessageIt = 'Fumetto completo! Controlliamo insieme.';
      onDockPrimary = () => {
        markFirstAction();
        setAttemptCount((t) => t + 1);
        if (slots.every((id, i) => id === quest.correctOrder[i])) {
          audioEngine.playSuccess();
          setCheckState('correct');
          setNudgeMessage('');
        } else {
          audioEngine.playGentleNudge();
          setHighlightCue(true);
          setCheckState('nudge');
          setNudgeMessage('Ci sei quasi! Tocca una vignetta inserita per scambiarla.');
        }
      };
    }

    return (
      <QuestStageShell
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        module="fumetti"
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
          if (open) {
            setUsedHint(true);
            setHighlightCue(true);
          }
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
      >
        <div className="duo-wide-header">
          <QuestEmblemBadge
            sceneId={quest.sceneId}
            schoolSubject={quest.schoolSubject}
            variant="compact"
            highlightCue={highlightCue}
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

        <div className="duo-track">
          {slots.map((placedId, idx) => {
            const p = panelById(placedId);
            return (
              <React.Fragment key={idx}>
                <button
                  type="button"
                  className={[
                    'duo-track-slot',
                    p ? 'duo-track-slot--filled' : '',
                    checkState === 'correct' ? 'duo-track-slot--correct' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => (p ? removeSlot(idx) : undefined)}
                >
                  <div className="duo-track-slot__top">
                    <span className="duo-track-slot__num">{idx + 1}°</span>
                    {p && <span className="duo-connector-pill">{p.speaker}</span>}
                  </div>
                  {p ? (
                    <>
                      <p className="duo-track-slot__text">«{p.textIt}»</p>
                      <small className="duo-track-slot__cue">👀 {p.poseCueIt}</small>
                    </>
                  ) : (
                    <p className="duo-track-slot__empty">Vignetta {idx + 1}°</p>
                  )}
                </button>
                {idx < slots.length - 1 && (
                  <span className="duo-track-arrow" aria-hidden="true">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="duo-tray-grid">
          {quest.panels
            .filter((p) => !slots.includes(p.id))
            .map((panel) => (
              <div
                key={panel.id}
                role="button"
                tabIndex={0}
                className="duo-tile duo-tile--bank"
                onClick={() => placePanel(panel.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    placePanel(panel.id);
                  }
                }}
              >
                <div className="duo-tile__bank-head">
                  <strong className="duo-speaker-tag">{panel.speaker}</strong>
                  <button
                    type="button"
                    className="quest-mini-audio"
                    aria-label={`Ascolta ${panel.speaker}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      speak(`${panel.speaker} dice: ${panel.textIt}`);
                    }}
                  >
                    🔊
                  </button>
                </div>
                <p className="duo-tile__bank-txt">«{panel.textIt}»</p>
                <small className="duo-track-slot__cue">👀 {panel.poseCueIt}</small>
              </div>
            ))}
        </div>
      </QuestStageShell>
    );
  }

  // ===== 2. Metaphor / Implicit Meaning / Social Situation (Split Stage) =====
  const selectedOpt = quest.options.find((o) => o.id === selectedChoiceId);
  const progressPct = checkState === 'correct' ? 100 : selectedChoiceId ? 65 : 30;

  let dockMode: DockMode = 'idle';
  let dockPrimaryLabel = 'VERIFICA';
  let dockPrimaryDisabled = true;
  let dockMessageIt =
    quest.kind === 'metaphor'
      ? 'Prova a girare lo Specchio Magico, poi scegli la risposta!'
      : 'Leggi la scena e scegli la risposta più adatta!';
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
    dockMessageIt = nudgeMessage || 'Guardiamo insieme un indizio nella scena!';
    onDockPrimary = () => {
      audioEngine.playTap();
      setCheckState('none');
      setSelectedChoiceId(null);
      setNudgeMessage('');
    };
  } else if (selectedOpt) {
    dockMode = 'ready';
    dockPrimaryDisabled = false;
    dockMessageIt = 'Pronta? Verifichiamo la tua risposta!';
    onDockPrimary = () => {
      markFirstAction();
      setAttemptCount((t) => t + 1);
      if (selectedOpt.isCorrect) {
        audioEngine.playSuccess();
        setCheckState('correct');
        setNudgeMessage('');
      } else {
        audioEngine.playGentleNudge();
        setHighlightCue(true);
        setCheckState('nudge');
        setNudgeMessage(selectedOpt.gentleNudgeIt);
      }
    };
  }

  const leftPane = (
    <div className="quest-story-card">
      <QuestEmblemBadge
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        variant="floating"
        highlightCue={highlightCue || checkState === 'correct'}
      />

      <p className="duo-setup-text">
        <GlossaryText
          text={quest.storySetupIt}
          glossary={inlineEntries}
          onSelectTerm={handleSelectTerm}
        />
      </p>

      <div className="duo-dialogue-bubble">
        <span>
          <GlossaryText
            text={quest.dialogueOrPhraseIt}
            glossary={inlineEntries}
            onSelectTerm={handleSelectTerm}
          />
        </span>
        <button
          type="button"
          className="quest-mini-audio"
          onClick={() => speak(quest.dialogueOrPhraseIt)}
          aria-label="Ascolta frase"
        >
          🔊
        </button>
      </div>

      {quest.kind === 'metaphor' ? (
        <div
          className={`mirror-flip-wrap ${mirrorFlipped ? 'mirror-flip-wrap--flipped' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={mirrorFlipped}
          onClick={() => {
            markFirstAction();
            audioEngine.playFlipCard();
            setMirrorFlipped((f) => !f);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              markFirstAction();
              audioEngine.playFlipCard();
              setMirrorFlipped((f) => !f);
            }
          }}
        >
          <div className="mirror-flip-inner">
            <div className="mirror-flip-face mirror-flip-face--literal">
              <div className="mirror-flip-tag">🎭 Specchio Letterale · 字面搞笑</div>
              <p>{quest.literalVisualLabelIt || quest.dialogueOrPhraseIt}</p>
              <span className="mirror-flip-cta">🪞 点我翻转看真实含义</span>
            </div>
            <div className="mirror-flip-face mirror-flip-face--real">
              <div className="mirror-flip-tag">💡 Senso Reale · 真实含义</div>
              <p>{quest.realMeaningLabelIt || 'Usa il contesto per capirlo!'}</p>
              <span className="mirror-flip-cta">↻ 点我翻回字面画面</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="duo-clue-toggle-area">
          <button
            type="button"
            className={`clue-hunt-btn ${highlightCue ? 'clue-hunt-btn--active' : ''}`}
            onClick={() => {
              audioEngine.playHint();
              setHighlightCue((h) => !h);
            }}
          >
            🔍 {highlightCue ? '已点亮线索' : 'Illumina indizio · 点亮线索'}
          </button>
          {highlightCue && (
            <div className="quest-inline-gloss" role="status">
              <span>💡 {quest.hint.clueIt}</span>
            </div>
          )}
        </div>
      )}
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
            text={quest.questionIt}
            glossary={inlineEntries}
            onSelectTerm={handleSelectTerm}
          />
        </h2>
        <button
          type="button"
          className="quest-mini-audio quest-mini-audio--lg"
          onClick={() => speak(quest.questionIt)}
          aria-label="Ascolta domanda"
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
      module="fumetti"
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
      onSpeak={() => {
        audioEngine.unlock();
        setTtsReplays((n) => n + 1);
        ttsService.speakItalianSequence(
          [quest.storySetupIt, quest.dialogueOrPhraseIt, quest.questionIt].filter(Boolean),
          undefined,
          'warm'
        );
      }}
      hint={quest.hint}
      usedHint={usedHint}
      onHintToggle={(open) => {
        if (open) {
          setUsedHint(true);
          setHighlightCue(true);
        }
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
