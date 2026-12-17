import React, { useEffect, useRef, useState } from 'react';
import type { FaroQuest } from '../data/quests/faroQuests';
import type { AttemptRecord, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { ComicIllustration } from './ComicIllustration';
import { GlossaryPopover, GlossaryText } from './GlossaryText';
import { MappaLampoCard } from './MappaLampoCard';

interface FaroGameProps {
  quest: FaroQuest;
  sessionId: string;
  onComplete: (attempt: AttemptRecord) => void;
  onOpenRule: () => void;
  onCompanionTalk: (it: string, zh: string, mood: 'idle' | 'happy' | 'thinking' | 'encouraging') => void;
}

export const FaroGame: React.FC<FaroGameProps> = ({
  quest,
  sessionId,
  onComplete,
  onOpenRule,
  onCompanionTalk,
}) => {
  const startTimeRef = useRef<number>(Date.now());
  const firstActionRef = useRef<number | null>(null);

  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [ttsReplays, setTtsReplays] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [nudgeMessage, setNudgeMessage] = useState('');
  const [solved, setSolved] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);

  // Math state
  const [selectedClauses, setSelectedClauses] = useState<string[]>([]);
  const [opSolved, setOpSolved] = useState(false);
  const [selectedNum, setSelectedNum] = useState<number | null>(null);

  // Reading state
  const [questionIdx, setQuestionIdx] = useState(0);
  const [activeGloss, setActiveGloss] = useState<{ word: string; zh: string } | null>(null);
  const [evidenceCardIdx, setEvidenceCardIdx] = useState<number | null>(null);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    firstActionRef.current = null;
    setShowHint(false);
    setUsedHint(false);
    setTtsReplays(0);
    setAttemptCount(0);
    setNudgeMessage('');
    setSolved(false);
    setActiveGlossary(null);
    setSelectedClauses([]);
    setOpSolved(false);
    setSelectedNum(null);
    setQuestionIdx(0);
    setActiveGloss(null);
    setEvidenceCardIdx(null);
    setSelectedChoiceId(null);
  }, [quest]);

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

  const finishQuest = (totalTries: number, errorNotes?: string) => {
    setSolved(true);
    audioEngine.playSuccess();
    onCompanionTalk(quest.celebrationIt, '太厉害了，文字和图形都难不倒你！', 'happy');
    const now = Date.now();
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
      firstTrySuccess: totalTries === 1,
      attemptCount: totalTries,
      usedChineseHint: usedHint,
      ttsReplays,
      thinkingTimeMs: firstActionRef.current ?? now - startTimeRef.current,
      durationMs: now - startTimeRef.current,
      completed: true,
      errorNotes,
    });
  };

  // Render inline clickable vocabulary glosses (and Prima Media termGlossary) inside a reading paragraph
  const renderCardWithGloss = (cardText: string, gloss: Record<string, string>) => {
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
    if (entries.length === 0) return cardText;
    const escaped = entries
      .map(([k]) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length);
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = cardText.split(regex);

    return parts.map((part, idx) => {
      const matchEntry = mergedMap.get(part.toLowerCase());
      if (!matchEntry) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          className="gloss-word"
          onClick={() => {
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

  const toggleClause = (clauseId: string, isKey: boolean) => {
    markFirstAction();
    audioEngine.playTap();
    if (!isKey) {
      setNudgeMessage('Questa parte è solo di contorno: tocca i pezzi che contengono numeri o azioni!');
      return;
    }
    setNudgeMessage('');
    setSelectedClauses((prev) =>
      prev.includes(clauseId) ? prev.filter((id) => id !== clauseId) : [...prev, clauseId]
    );
  };

  return (
    <section className="paper-card game-stage">
      <div className="game-stage__head">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{
              background:
                quest.kind === 'math_word_problem'
                  ? 'linear-gradient(145deg, #74B0FF 0%, #3A67C2 100%)'
                  : 'linear-gradient(145deg, #FFD166 0%, #D98A16 100%)',
            }}
            aria-hidden="true"
          >
            {quest.kind === 'math_word_problem' ? '🧮' : '🏮'}
          </span>
          <div>
            <div className="game-stage__eyebrow">
              Faro delle Storie e dei Numeri · {quest.unitTagZh ? `${quest.unitTagZh} · ` : ''}
              {quest.level} · {quest.titleZh}
            </div>
            <h2 className="game-stage__title">{quest.titleIt}</h2>
          </div>
        </div>

        <div className="game-stage__tools">
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={() =>
              speak(
                quest.kind === 'math_word_problem'
                  ? quest.fullProblemIt
                  : quest.storyCardsIt.join(' ')
              )
            }
          >
            🔊 Ascolta testo
          </button>
          <button
            type="button"
            className="btn btn--scaffold btn--sm"
            onClick={() => {
              audioEngine.playHint();
              setShowHint((s) => !s);
              setUsedHint(true);
            }}
          >
            🐼 {showHint ? '收起中文提示' : '中文提示'}
          </button>
          <button type="button" className="btn btn--soft btn--sm" onClick={onOpenRule}>
            ? Regola
          </button>
        </div>
      </div>

      <ComicIllustration sceneId={quest.sceneId} />

      {quest.mappaLampo && (
        <MappaLampoCard
          mappa={quest.mappaLampo}
          glossary={quest.termGlossary}
          onSelectTerm={handleSelectTerm}
          onSpeak={speak}
        />
      )}

      {activeGlossary && (
        <GlossaryPopover
          entry={activeGlossary}
          onSpeak={speak}
          onClose={() => setActiveGlossary(null)}
        />
      )}

      {showHint && (
        <div className="scaffold-box">
          <div className="scaffold-box__title">🐼 中文脚手架 · 审题与词义卡</div>
          <p>{quest.hint.zhSummary}</p>
          <div className="scaffold-chips">
            {quest.hint.keyWords.map((kw) => (
              <span key={kw.it} className="scaffold-chip">
                <strong>{kw.it}</strong> = {kw.zh}
              </span>
            ))}
          </div>
        </div>
      )}

      {quest.kind === 'math_word_problem' ? (
        <>
          <div className="instruction-strip">
            <span>
              1️⃣ Tocca i pezzi con i numeri chiave per trasformare il problema in barre visive:
            </span>
          </div>

          <div className="clause-cloud">
            {quest.clauses.map((cl) => {
              const selected = selectedClauses.includes(cl.id);
              return (
                <button
                  key={cl.id}
                  type="button"
                  className={`clause-token ${selected ? 'clause-token--selected' : ''}`}
                  onClick={() => toggleClause(cl.id, cl.isKeyClue)}
                >
                  {selected ? '✓ ' : ''}
                  {cl.textIt}
                </button>
              );
            })}
          </div>

          {/* Visual Bar Model built dynamically from tapped clauses */}
          {(() => {
            const keyClauses = quest.clauses.filter((c) => c.isKeyClue && c.barValue !== undefined);
            const activeBars = keyClauses.filter((c) => selectedClauses.includes(c.id));
            const maxVal = Math.max(...keyClauses.map((c) => c.barValue ?? 10), 10);
            const allKeysSelected = keyClauses.every((c) => selectedClauses.includes(c.id));

            return (
              <>
                {activeBars.length > 0 && (
                  <div className="bar-model-box">
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--teal-dark)' }}>
                      📊 Modello visivo dei dati scoperti:
                    </div>
                    {activeBars.map((bar) => (
                      <div key={bar.id} className="bar-row">
                        <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                          {bar.barLabelIt}: <strong>{bar.barValue}</strong>
                        </span>
                        <div className="bar-track">
                          <div
                            className={`bar-fill bar-fill--${bar.barColor ?? 'teal'}`}
                            style={{
                              width: `${Math.max(18, Math.round(((bar.barValue ?? 1) / maxVal) * 100))}%`,
                            }}
                          >
                            {bar.barValue}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!allKeysSelected ? (
                  <div style={{ fontSize: '0.92rem', color: 'var(--ink-soft)', textAlign: 'center' }}>
                    Indizio: ci sono ancora {keyClauses.length - activeBars.length} dati numerici da toccare sopra!
                  </div>
                ) : !opSolved ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="instruction-strip">
                      <span>
                        2️⃣{' '}
                        <GlossaryText
                          text={quest.questionIt}
                          glossary={quest.termGlossary}
                          onSelectTerm={handleSelectTerm}
                        />{' '}
                        Quale operazione scegli?
                      </span>
                    </div>
                    <div className="choice-grid">
                      {quest.operationChoices.map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          className="choice-card"
                          onClick={() => {
                            markFirstAction();
                            const tries = attemptCount + 1;
                            setAttemptCount(tries);
                            if (op.isCorrect) {
                              audioEngine.playTap();
                              setNudgeMessage('');
                              setOpSolved(true);
                            } else {
                              audioEngine.playGentleNudge();
                              setNudgeMessage(op.gentleNudgeIt);
                            }
                          }}
                        >
                          <span>{op.labelIt}</span>
                          <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--teal)' }}>
                            {op.symbol}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="instruction-strip">
                      <span>
                        3️⃣ Ora usa il tuo super calcolo!{' '}
                        {/^(gru|pagine|matite|stelle)/i.test(quest.unitIt) ? 'Quante' : 'Quanti'}{' '}
                        {quest.unitIt}?
                      </span>
                    </div>
                    <div className="choice-grid">
                      {quest.numberChoices.map((num) => {
                        const isCorrect = num === quest.correctAnswer;
                        const isPicked = selectedNum === num;
                        const cls =
                          isPicked && isCorrect
                            ? 'choice-card choice-card--correct'
                            : isPicked && !isCorrect
                            ? 'choice-card choice-card--nudge'
                            : 'choice-card';
                        return (
                          <button
                            key={num}
                            type="button"
                            className={cls}
                            onClick={() => {
                              markFirstAction();
                              setSelectedNum(num);
                              if (isCorrect) {
                                finishQuest(Math.max(1, attemptCount));
                              } else {
                                const tries = attemptCount + 1;
                                setAttemptCount(tries);
                                audioEngine.playGentleNudge();
                                setNudgeMessage(
                                  'Controlla ancora una volta le due barre disegnate sopra: sei vicinissima!'
                                );
                              }
                            }}
                          >
                            <span style={{ fontSize: '1.2rem' }}>
                              {num} {quest.unitIt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </>
      ) : (
        <>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-soft)', fontWeight: 600 }}>
            💡 Tocca qualsiasi parola sottolineata in verde per leggere il significato subito!
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {quest.storyCardsIt.map((card, idx) => {
              const isEvidence = evidenceCardIdx === idx;
              return (
                <div
                  key={idx}
                  className="reading-card"
                  style={{
                    borderColor: isEvidence ? 'var(--marigold-bright)' : undefined,
                    background: isEvidence ? 'var(--marigold-soft)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div>{renderCardWithGloss(card, quest.inlineGloss)}</div>
                    <button
                      type="button"
                      className="icon-pill"
                      style={{ flexShrink: 0 }}
                      onClick={() => speak(card)}
                      aria-label={`Ascolta carta ${idx + 1}`}
                    >
                      🔊
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {activeGloss && (
            <div className="scaffold-box" role="status">
              <div className="scaffold-box__title">📖 词义小卡：{activeGloss.word}</div>
              <p style={{ fontWeight: 600 }}>{activeGloss.zh}</p>
            </div>
          )}

          {(() => {
            const currentQ = quest.questions[questionIdx];
            if (!currentQ) return null;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="instruction-strip">
                  <span>
                    Domanda {questionIdx + 1}/{quest.questions.length}:{' '}
                    <GlossaryText
                      text={currentQ.questionIt}
                      glossary={quest.termGlossary}
                      onSelectTerm={handleSelectTerm}
                    />
                  </span>
                  <button
                    type="button"
                    className="btn btn--tts btn--sm"
                    onClick={() => speak(currentQ.questionIt)}
                  >
                    🔊
                  </button>
                </div>

                <div className="choice-grid">
                  {currentQ.options.map((opt) => {
                    const isPicked = selectedChoiceId === opt.id;
                    const cls =
                      isPicked && opt.isCorrect
                        ? 'choice-card choice-card--correct'
                        : isPicked && !opt.isCorrect
                        ? 'choice-card choice-card--nudge'
                        : 'choice-card';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={cls}
                        onClick={() => {
                          if (solved) return;
                          markFirstAction();
                          const tries = attemptCount + 1;
                          setAttemptCount(tries);
                          setSelectedChoiceId(opt.id);
                          if (opt.isCorrect) {
                            setNudgeMessage('');
                            setEvidenceCardIdx(currentQ.evidenceCardIndex);
                            if (questionIdx + 1 < quest.questions.length) {
                              audioEngine.playHint();
                              setTimeout(() => {
                                setQuestionIdx((q) => q + 1);
                                setSelectedChoiceId(null);
                                setEvidenceCardIdx(null);
                              }, 650);
                            } else {
                              finishQuest(tries - (quest.questions.length - 1));
                            }
                          } else {
                            audioEngine.playGentleNudge();
                            setEvidenceCardIdx(currentQ.evidenceCardIndex);
                            setNudgeMessage(opt.gentleNudgeIt);
                          }
                        }}
                      >
                        <span>{opt.textIt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </>
      )}

      {nudgeMessage && !solved && (
        <div className="gentle-nudge" role="status">
          <span>💛</span>
          <span>{nudgeMessage}</span>
        </div>
      )}
    </section>
  );
};
