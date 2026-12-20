import React, { useEffect, useRef, useState } from 'react';
import type { FaroQuest } from '../data/quests/faroQuests';
import type { AttemptRecord, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { QuestEmblemBadge } from './ComicIllustration';
import { getSubjectMeta } from '../utils/subjectEmblems';
import { GlossaryText } from './GlossaryText';
import { QuestStageShell } from './QuestStageShell';
import type { DockMode } from './QuestStageShell';

interface FaroGameProps {
  quest: FaroQuest;
  sessionId: string;
  stageLabel?: string;
  sessionCombo?: number;
  bgmPlaying?: boolean;
  onToggleBgm?: () => void;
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

export const FaroGame: React.FC<FaroGameProps> = ({
  quest,
  sessionId,
  stageLabel,
  sessionCombo = 0,
  bgmPlaying = false,
  onToggleBgm,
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
  const [activeGloss, setActiveGloss] = useState<{ word: string; zh: string } | null>(null);

  // Reading state
  const [questionIdx, setQuestionIdx] = useState(0);
  const [clueHuntMode, setClueHuntMode] = useState(false);
  const [foundEvidenceIdx, setFoundEvidenceIdx] = useState<number | null>(null);
  const [clueToast, setClueToast] = useState('');
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<'none' | 'correct' | 'nudge'>('none');

  // Math state
  const [selectedClauses, setSelectedClauses] = useState<string[]>([]);
  const [opSolved, setOpSolved] = useState(false);
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null);
  const [selectedNum, setSelectedNum] = useState<number | null>(null);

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
    setTtsReplays((n) => n + 1);
    ttsService.speakItalian(text);
  };

  const handleSelectTerm = (entry: TermGlossaryEntry) => {
    audioEngine.playHint();
    setUsedHint(true);
    setActiveGloss(null);
    setActiveGlossary(entry);
  };

  const commitComplete = (totalTries: number, errorNotes?: string) => {
    const now = Date.now();
    onCompanionTalk(quest.celebrationIt, '太厉害了，文字和图形都难不倒你！', 'happy');
    onComplete({
      id: `att_${now}_${Math.random().toString(36).slice(2, 7)}`,
      sessionId,
      timestamp: new Date().toISOString(),
      module: 'faro',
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

  const renderGlossSlice = (text: string, gloss: Record<string, string>, keyPrefix: string) => {
    const termByLower = new Map<string, TermGlossaryEntry>();
    for (const tg of quest.termGlossary ?? []) {
      termByLower.set(tg.it.trim().toLowerCase(), tg);
    }
    const mergedMap = new Map<string, { zh: string; term?: TermGlossaryEntry }>();
    for (const [k, zh] of Object.entries(gloss)) {
      const kLow = k.trim().toLowerCase();
      mergedMap.set(kLow, { zh, term: termByLower.get(kLow) });
    }
    for (const [kLow, tg] of termByLower.entries()) {
      if (!mergedMap.has(kLow)) {
        mergedMap.set(kLow, { zh: tg.zh, term: tg });
      }
    }

    const entries = Array.from(mergedMap.entries());
    if (entries.length === 0) return text;
    const escaped = entries
      .map(([k]) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length);
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      const matchEntry = mergedMap.get(part.toLowerCase());
      if (!matchEntry) return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
      return (
        <button
          key={`${keyPrefix}-${idx}`}
          type="button"
          className="gloss-word"
          onClick={(e) => {
            e.stopPropagation();
            audioEngine.playHint();
            setUsedHint(true);
            if (matchEntry.term) {
              setActiveGloss(null);
              setActiveGlossary(matchEntry.term);
            } else {
              setActiveGlossary(null);
              setActiveGloss({ word: part, zh: matchEntry.zh });
            }
          }}
        >
          {part}
        </button>
      );
    });
  };

  const renderCardText = (
    cardText: string,
    gloss: Record<string, string>,
    highlightQuote?: string
  ) => {
    if (!highlightQuote) {
      return renderGlossSlice(cardText, gloss, 'full');
    }
    const lowerText = cardText.toLowerCase();
    const lowerQuote = highlightQuote.trim().toLowerCase();
    const foundAt = lowerQuote ? lowerText.indexOf(lowerQuote) : -1;
    if (foundAt === -1) {
      return renderGlossSlice(cardText, gloss, 'miss');
    }
    const before = cardText.slice(0, foundAt);
    const middle = cardText.slice(foundAt, foundAt + highlightQuote.trim().length);
    const after = cardText.slice(foundAt + highlightQuote.trim().length);
    return (
      <>
        {before && renderGlossSlice(before, gloss, 'pre')}
        <mark className="clue-highlight">{renderGlossSlice(middle, gloss, 'hit')}</mark>
        {after && renderGlossSlice(after, gloss, 'post')}
      </>
    );
  };

  const meta = getSubjectMeta(quest.schoolSubject, quest.sceneId);

  // ===== Math Word Problem View =====
  if (quest.kind === 'math_word_problem') {
    const keyClauses = quest.clauses.filter((c) => c.isKeyClue && c.barValue !== undefined);
    const activeBars = keyClauses.filter((c) => selectedClauses.includes(c.id));
    const maxVal = Math.max(...keyClauses.map((c) => c.barValue ?? 10), 10);
    const allKeysSelected = keyClauses.every((c) => selectedClauses.includes(c.id));

    const toggleClause = (clauseId: string, isKey: boolean) => {
      markFirstAction();
      if (!isKey) {
        audioEngine.playGentleNudge();
        setNudgeMessage('Questa parte è solo di contorno: tocca i dati con i numeri!');
        return;
      }
      audioEngine.playComboChime(selectedClauses.length + 1);
      setNudgeMessage('');
      setSelectedClauses((prev) =>
        prev.includes(clauseId) ? prev.filter((id) => id !== clauseId) : [...prev, clauseId]
      );
    };

    const progressPct = !allKeysSelected
      ? 22 + Math.round((activeBars.length / Math.max(1, keyClauses.length)) * 30)
      : !opSolved
      ? 60
      : checkState === 'correct'
      ? 100
      : 85;

    let dockMode: DockMode = 'idle';
    let dockPrimaryLabel = 'VERIFICA';
    let dockPrimaryDisabled = true;
    let dockMessageIt = allKeysSelected
      ? 'Scegli l’operazione e poi il numero giusto!'
      : `Tocca i ${keyClauses.length - activeBars.length} dati numerici a sinistra!`;
    let onDockPrimary: (() => void) | undefined;

    if (allKeysSelected && !opSolved) {
      if (checkState === 'nudge') {
        dockMode = 'nudge';
        dockPrimaryLabel = 'RIPROVA ↻';
        dockPrimaryDisabled = false;
        dockMessageIt = nudgeMessage || 'Guarda ancora le barre colorate sopra!';
        onDockPrimary = () => {
          audioEngine.playTap();
          setCheckState('none');
          setSelectedOpId(null);
          setNudgeMessage('');
        };
      } else if (selectedOpId) {
        dockMode = 'ready';
        dockPrimaryLabel = 'VERIFICA';
        dockPrimaryDisabled = false;
        dockMessageIt = 'Pronta? Controlliamo l’operazione!';
        onDockPrimary = () => {
          const op = quest.operationChoices.find((o) => o.id === selectedOpId);
          if (!op) return;
          markFirstAction();
          const tries = attemptCount + 1;
          setAttemptCount(tries);
          if (op.isCorrect) {
            audioEngine.playComboChime(3);
            setNudgeMessage('');
            setOpSolved(true);
            setCheckState('none');
          } else {
            audioEngine.playGentleNudge();
            setNudgeMessage(op.gentleNudgeIt);
            setCheckState('nudge');
          }
        };
      }
    } else if (opSolved) {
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
          nudgeMessage || 'Controlla le barre disegnate sopra: sei vicinissima!';
        onDockPrimary = () => {
          audioEngine.playTap();
          setCheckState('none');
          setSelectedNum(null);
          setNudgeMessage('');
        };
      } else if (selectedNum !== null) {
        dockMode = 'ready';
        dockPrimaryLabel = 'VERIFICA';
        dockPrimaryDisabled = false;
        dockMessageIt = `Hai scelto ${selectedNum} ${quest.unitIt}. Verifichiamo!`;
        onDockPrimary = () => {
          markFirstAction();
          if (selectedNum === quest.correctAnswer) {
            audioEngine.playSuccess();
            setCheckState('correct');
            setNudgeMessage('');
          } else {
            setAttemptCount((t) => t + 1);
            audioEngine.playGentleNudge();
            setCheckState('nudge');
            setNudgeMessage('Controlla ancora le due barre: sei vicinissima!');
          }
        };
      }
    }

    const leftPane = (
      <div className="quest-story-card quest-story-card--math">
        <QuestEmblemBadge
          sceneId={quest.sceneId}
          schoolSubject={quest.schoolSubject}
          variant="floating"
          highlightCue={activeBars.length === keyClauses.length}
        />
        <div className="quest-story-card__head">
          <span className="quest-step-tag">
            1️⃣ Tocca i numeri chiave ({activeBars.length}/{keyClauses.length})
          </span>
          <button
            type="button"
            className="quest-mini-audio"
            onClick={() => speak(quest.fullProblemIt)}
            aria-label="Ascolta problema"
          >
            🔊
          </button>
        </div>
        <div className="duo-clause-cloud">
          {quest.clauses.map((cl) => {
            const selected = selectedClauses.includes(cl.id);
            return (
              <button
                key={cl.id}
                type="button"
                className={`duo-clause-gem ${selected ? 'duo-clause-gem--lit' : ''}`}
                onClick={() => toggleClause(cl.id, cl.isKeyClue)}
              >
                {selected ? '✓ ' : ''}
                {cl.textIt}
              </button>
            );
          })}
        </div>
        {nudgeMessage && !allKeysSelected && (
          <div className="quest-inline-nudge">💛 {nudgeMessage}</div>
        )}
      </div>
    );

    const rightPane = (
      <div className="quest-choice-pane">
        <div className="quest-choice-pane__top">
          <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
            🧮 Matematica · {meta.labelIt}
          </span>
        </div>

        {/* Live 3D Bar Model */}
        <div className="duo-bars-card">
          <div className="duo-bars-card__title">📊 Modello a barre</div>
          {activeBars.length === 0 ? (
            <div className="duo-bars-card__empty">
              Tocca le gemme con i numeri a sinistra per costruire il grafico!
            </div>
          ) : (
            <div className="duo-bars-list">
              {activeBars.map((bar) => (
                <div key={bar.id} className="duo-bar-row">
                  <div className="duo-bar-row__meta">
                    <span>{bar.barLabelIt}</span>
                    <strong>{bar.barValue}</strong>
                  </div>
                  <div className="duo-bar-track">
                    <div
                      className={`duo-bar-fill duo-bar-fill--${bar.barColor ?? 'teal'}`}
                      style={{
                        width: `${Math.max(20, Math.round(((bar.barValue ?? 1) / maxVal) * 100))}%`,
                      }}
                    >
                      {bar.barValue}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!allKeysSelected ? (
          <div className="duo-wait-pill">
            ✨ Trova ancora {keyClauses.length - activeBars.length} gemma/e numerica/e per sbloccare il calcolo!
          </div>
        ) : !opSolved ? (
          <>
            <h2 className="quest-question-heading">
              2️⃣{' '}
              <GlossaryText
                text={quest.questionIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </h2>
            <div className="duo-tile-grid duo-tile-grid--2col">
              {quest.operationChoices.map((op) => {
                const isSelected = selectedOpId === op.id;
                const cls = [
                  'duo-tile',
                  isSelected && checkState === 'nudge'
                    ? 'duo-tile--nudge'
                    : isSelected
                    ? 'duo-tile--selected'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={op.id}
                    type="button"
                    className={cls}
                    onClick={() => {
                      if (checkState === 'nudge') {
                        setCheckState('none');
                        setNudgeMessage('');
                      }
                      markFirstAction();
                      audioEngine.playTap();
                      setSelectedOpId(op.id);
                    }}
                  >
                    <span className="duo-tile__op-symbol">{op.symbol}</span>
                    <span className="duo-tile__label">{op.labelIt}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h2 className="quest-question-heading">
              3️⃣{' '}
              {/^(gru|pagine|matite|stelle)/i.test(quest.unitIt) ? 'Quante' : 'Quanti'}{' '}
              {quest.unitIt}?
            </h2>
            <div className="duo-tile-grid duo-tile-grid--2col">
              {quest.numberChoices.map((num) => {
                const isPicked = selectedNum === num;
                const cls = [
                  'duo-tile',
                  isPicked && checkState === 'correct'
                    ? 'duo-tile--correct'
                    : isPicked && checkState === 'nudge'
                    ? 'duo-tile--nudge'
                    : isPicked
                    ? 'duo-tile--selected'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={num}
                    type="button"
                    className={cls}
                    onClick={() => {
                      if (checkState === 'correct') return;
                      if (checkState === 'nudge') {
                        setCheckState('none');
                        setNudgeMessage('');
                      }
                      markFirstAction();
                      audioEngine.playTap();
                      setSelectedNum(num);
                    }}
                  >
                    <span className="duo-tile__num">
                      {num} {quest.unitIt}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    );

    return (
      <QuestStageShell
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        module="faro"
        titleIt={quest.titleIt}
        titleZh={quest.titleZh}
        unitTagZh={quest.unitTagZh}
        stageLabel={stageLabel}
        level={quest.level}
        progressPct={progressPct}
        progressLabel={!allKeysSelected ? '1/3' : !opSolved ? '2/3' : '3/3'}
        sessionCombo={sessionCombo}
        layout="split"
        bgmPlaying={bgmPlaying}
        onToggleBgm={onToggleBgm}
        onBack={onBack}
        onSpeak={() => speak(quest.fullProblemIt)}
        hint={quest.hint}
        usedHint={usedHint}
        onHintToggle={(open) => {
          if (open) setUsedHint(true);
        }}
        mappaLampo={quest.mappaLampo}
        glossary={quest.termGlossary}
        onSelectTerm={handleSelectTerm}
        activeGlossary={activeGlossary}
        onCloseGlossary={() => setActiveGlossary(null)}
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
  }

  // ===== Reading Comprehension View (Split Stage + Detective Clue Hunt) =====
  const currentQ = quest.questions[questionIdx];
  const totalQs = quest.questions.length;
  const isLastQ = questionIdx + 1 >= totalQs;
  const progressPct = Math.round(
    ((questionIdx + (checkState === 'correct' ? 1 : 0.3)) / Math.max(1, totalQs)) * 100
  );

  const handleStoryCardClick = (idx: number) => {
    if (!currentQ) return;
    markFirstAction();
    if (!clueHuntMode) {
      speak(quest.storyCardsIt[idx]);
      return;
    }
    if (idx === currentQ.evidenceCardIndex) {
      audioEngine.playComboChime(2);
      setFoundEvidenceIdx(idx);
      setClueToast('INDIZIO TROVATO! ✨');
      setClueHuntMode(false);
    } else {
      audioEngine.playGentleNudge();
      setClueToast('Prova un’altra carta del racconto!');
    }
  };

  let dockMode: DockMode = 'idle';
  let dockPrimaryLabel = 'VERIFICA';
  let dockPrimaryDisabled = true;
  let dockMessageIt = clueHuntMode
    ? '🔍 Tocca la carta dove si nasconde la prova!'
    : 'Scegli una risposta, poi premi VERIFICA!';
  let onDockPrimary: (() => void) | undefined;

  if (currentQ) {
    if (checkState === 'correct') {
      dockMode = 'correct';
      dockPrimaryLabel = isLastQ ? 'COMPLETA ★' : 'AVANTI →';
      dockPrimaryDisabled = false;
      dockMessageIt = isLastQ
        ? quest.celebrationIt
        : 'Ottimo lavoro! Continua così! 🎉';
      onDockPrimary = () => {
        audioEngine.playTap();
        if (isLastQ) {
          commitComplete(Math.max(1, attemptCount - (totalQs - 1)));
        } else {
          setQuestionIdx((q) => q + 1);
          setSelectedChoiceId(null);
          setCheckState('none');
          setFoundEvidenceIdx(null);
          setClueHuntMode(false);
          setClueToast('');
          setNudgeMessage('');
        }
      };
    } else if (checkState === 'nudge') {
      dockMode = 'nudge';
      dockPrimaryLabel = 'RIPROVA ↻';
      dockPrimaryDisabled = false;
      dockMessageIt =
        nudgeMessage || 'Rileggi la carta dorata a sinistra: l’indizio è lì!';
      onDockPrimary = () => {
        audioEngine.playTap();
        setCheckState('none');
        setSelectedChoiceId(null);
        setNudgeMessage('');
      };
    } else if (selectedChoiceId) {
      dockMode = 'ready';
      dockPrimaryLabel = 'VERIFICA';
      dockPrimaryDisabled = false;
      dockMessageIt = 'Ottima scelta! Controlliamo insieme.';
      onDockPrimary = () => {
        const opt = currentQ.options.find((o) => o.id === selectedChoiceId);
        if (!opt) return;
        markFirstAction();
        setAttemptCount((t) => t + 1);
        setFoundEvidenceIdx(currentQ.evidenceCardIndex);
        if (opt.isCorrect) {
          audioEngine.playSuccess();
          setCheckState('correct');
          setClueToast('INDIZIO TROVATO! ✨');
          setNudgeMessage('');
        } else {
          audioEngine.playGentleNudge();
          setCheckState('nudge');
          setNudgeMessage(opt.gentleNudgeIt);
        }
      };
    }
  }

  const leftPane = (
    <div className="quest-story-card">
      <QuestEmblemBadge
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        variant="floating"
        highlightCue={foundEvidenceIdx !== null}
      />
      <div className="quest-story-card__head">
        <button
          type="button"
          className={`clue-hunt-btn ${clueHuntMode ? 'clue-hunt-btn--active' : ''}`}
          onClick={() => {
            audioEngine.playTap();
            setClueHuntMode((m) => !m);
            setClueToast('');
          }}
        >
          🔍 {clueHuntMode ? '正在找线索…' : '找线索'}
        </button>
        {clueToast && <span className="clue-hunt-toast">{clueToast}</span>}
      </div>

      <div className="quest-story-sentences">
        {quest.storyCardsIt.map((card, idx) => {
          const isEvidence = foundEvidenceIdx === idx;
          const quote =
            isEvidence && currentQ ? currentQ.evidenceQuoteIt : undefined;
          return (
            <div
              key={idx}
              role="button"
              tabIndex={0}
              className={[
                'duo-sentence-card',
                isEvidence ? 'duo-sentence-card--evidence' : '',
                clueHuntMode ? 'duo-sentence-card--huntable' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => handleStoryCardClick(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleStoryCardClick(idx);
                }
              }}
            >
              {isEvidence && (
                <div className="duo-sentence-card__badge">✨ INDIZIO TROVATO</div>
              )}
              <div className="duo-sentence-card__row">
                <button
                  type="button"
                  className="quest-mini-audio"
                  aria-label={`Ascolta carta ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    speak(card);
                  }}
                >
                  🔊
                </button>
                <p className="duo-sentence-card__text">
                  {renderCardText(card, quest.inlineGloss, quote)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {activeGloss && (
        <div className="quest-inline-gloss" role="status">
          <strong>📖 {activeGloss.word}</strong>
          <span>{activeGloss.zh}</span>
          <button
            type="button"
            className="quest-mini-close"
            aria-label="关闭词义"
            onClick={() => setActiveGloss(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );

  const rightPane = currentQ ? (
    <div className="quest-choice-pane">
      <div className="quest-choice-pane__top">
        <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
          {meta.icon} {meta.labelIt}
        </span>
        <span className="quest-q-counter">
          Domanda {questionIdx + 1}/{totalQs}
        </span>
      </div>

      <div className="quest-question-row">
        <h2 className="quest-question-heading">
          <GlossaryText
            text={currentQ.questionIt}
            glossary={quest.termGlossary}
            onSelectTerm={handleSelectTerm}
          />
        </h2>
        <button
          type="button"
          className="quest-mini-audio quest-mini-audio--lg"
          onClick={() => speak(currentQ.questionIt)}
          aria-label="朗读问题"
        >
          🔊
        </button>
      </div>

      <div className="duo-tile-list">
        {currentQ.options.map((opt, idx) => {
          const isPicked = selectedChoiceId === opt.id;
          const letter = CHOICE_LETTERS[idx] ?? String(idx + 1);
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
              <span className="duo-tile__letter">{letter}</span>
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
  ) : null;

  return (
    <QuestStageShell
      sceneId={quest.sceneId}
      schoolSubject={quest.schoolSubject}
      module="faro"
      titleIt={quest.titleIt}
      titleZh={quest.titleZh}
      unitTagZh={quest.unitTagZh}
      stageLabel={stageLabel}
      level={quest.level}
      progressPct={progressPct}
      progressLabel={`${questionIdx + 1}/${totalQs}`}
      sessionCombo={sessionCombo}
      layout="split"
      bgmPlaying={bgmPlaying}
      onToggleBgm={onToggleBgm}
      onBack={onBack}
      onSpeak={() => speak(quest.storyCardsIt.join(' '))}
      hint={quest.hint}
      usedHint={usedHint}
      onHintToggle={(open) => {
        if (open) setUsedHint(true);
      }}
      mappaLampo={quest.mappaLampo}
      glossary={quest.termGlossary}
      onSelectTerm={handleSelectTerm}
      activeGlossary={activeGlossary}
      onCloseGlossary={() => setActiveGlossary(null)}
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
