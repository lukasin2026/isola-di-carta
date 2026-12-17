import React, { useEffect, useRef, useState } from 'react';
import type { ParoleQuest } from '../data/quests/paroleQuests';
import type { AttemptRecord, NarrativeStep, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { ComicIllustration } from './ComicIllustration';
import { ConceptMatchBoard } from './ConceptMatchBoard';
import { GlossaryPopover, GlossaryText } from './GlossaryText';
import { MappaLampoCard } from './MappaLampoCard';

interface ParoleGameProps {
  quest: ParoleQuest;
  sessionId: string;
  onComplete: (attempt: AttemptRecord) => void;
  onOpenRule: () => void;
  onCompanionTalk: (it: string, zh: string, mood: 'idle' | 'happy' | 'thinking' | 'encouraging') => void;
}

export const ParoleGame: React.FC<ParoleGameProps> = ({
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

  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [slots, setSlots] = useState<Array<string | null>>([]);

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
    setSelectedChoiceId(null);
    if (quest.kind === 'narrative_order') {
      setSlots(new Array(quest.correctOrder.length).fill(null));
    } else {
      setSlots([]);
    }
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
    setActiveGlossary(entry);
  };

  const finishQuest = (totalTries: number, errorNotes?: string) => {
    setSolved(true);
    audioEngine.playSuccess();
    onCompanionTalk(quest.celebrationIt, '词汇又丰富了一点点！', 'happy');
    const now = Date.now();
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

  const handleChoice = (optId: string) => {
    if (quest.kind === 'narrative_order' || quest.kind === 'concept_match' || solved) return;
    markFirstAction();
    const opt = quest.options.find((o) => o.id === optId);
    if (!opt) return;
    const tries = attemptCount + 1;
    setAttemptCount(tries);
    setSelectedChoiceId(optId);

    if (opt.isCorrect) {
      setNudgeMessage('');
      speak(quest.sentenceFrameIt.replace('________', opt.textIt));
      finishQuest(tries);
    } else {
      audioEngine.playGentleNudge();
      setNudgeMessage(opt.gentleNudgeIt);
      onCompanionTalk(
        'Guardiamo le parole-indizio attorno al disegno!',
        '看看图画旁边的关键词提示哦！',
        'encouraging'
      );
    }
  };

  const stepById = (id: string | null): NarrativeStep | undefined => {
    if (!id || quest.kind !== 'narrative_order') return undefined;
    return quest.steps.find((s) => s.id === id);
  };

  const placeStep = (stepId: string) => {
    if (solved) return;
    markFirstAction();
    audioEngine.playTap();
    setNudgeMessage('');
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const next = [...slots];
    next[emptyIdx] = stepId;
    setSlots(next);
  };

  const removeSlot = (idx: number) => {
    if (solved) return;
    audioEngine.playTap();
    setNudgeMessage('');
    const next = [...slots];
    next[idx] = null;
    setSlots(next);
  };

  const verifyNarrative = () => {
    if (quest.kind !== 'narrative_order' || solved) return;
    markFirstAction();
    const tries = attemptCount + 1;
    setAttemptCount(tries);

    if (slots.every((id, idx) => id === quest.correctOrder[idx])) {
      const fullStory = quest.correctOrder
        .map((id) => stepById(id))
        .filter((s): s is NarrativeStep => Boolean(s))
        .map((s) => `${s.connectorIt}, ${s.textIt}`)
        .join(' ');
      speak(fullStory);
      finishQuest(tries);
    } else {
      audioEngine.playGentleNudge();
      setNudgeMessage(
        'Controlla i colori dei connettivi («Prima», «Poi», «All’improvviso», «Alla fine»). Tocca una carta inserita per spostarla.'
      );
    }
  };

  const filledWord =
    quest.kind !== 'narrative_order' && quest.kind !== 'concept_match' && solved
      ? quest.options.find((o) => o.isCorrect)?.textIt ?? '________'
      : '________';

  return (
    <section className="paper-card game-stage">
      <div className="game-stage__head">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{
              background:
                quest.kind === 'concept_match'
                  ? 'linear-gradient(145deg, #A97CF8 0%, #6D46C9 100%)'
                  : 'linear-gradient(145deg, #4FD1C5 0%, #23867C 100%)',
            }}
            aria-hidden="true"
          >
            {quest.kind === 'concept_match' ? '🧩' : '🦢'}
          </span>
          <div>
            <div className="game-stage__eyebrow">
              Atelier delle Parole · {quest.unitTagZh ? `${quest.unitTagZh} · ` : ''}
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
                quest.kind === 'narrative_order' || quest.kind === 'concept_match'
                  ? quest.instructionIt
                  : `${quest.promptIt} ${quest.sentenceFrameIt.replace('________', '')}`
              )
            }
          >
            🔊 Ascolta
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
          <div className="scaffold-box__title">🐼 中文脚手架</div>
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

      {quest.kind === 'concept_match' ? (
        <ConceptMatchBoard
          quest={quest}
          solved={solved}
          onSelectTerm={handleSelectTerm}
          onSpeak={speak}
          onNudge={(msg) => setNudgeMessage(msg)}
          onSolved={(tries) => {
            markFirstAction();
            setAttemptCount(tries);
            finishQuest(tries);
          }}
        />
      ) : quest.kind === 'narrative_order' ? (
        <>
          <div className="instruction-strip">
            <span>
              📖{' '}
              <GlossaryText
                text={quest.instructionIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </span>
          </div>

          <div className="comic-slots">
            {slots.map((sid, idx) => {
              const step = stepById(sid);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`comic-slot ${step ? 'comic-slot--filled' : ''}`}
                  onClick={() => (step ? removeSlot(idx) : undefined)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="comic-slot__num">{idx + 1}</span>
                    {step && (
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          background: 'var(--marigold-soft)',
                          color: '#7A510E',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                        }}
                      >
                        {step.connectorIt}
                      </span>
                    )}
                  </div>
                  {step ? (
                    <div style={{ fontWeight: 600 }}>
                      <strong>{step.connectorIt},</strong> {step.textIt}
                    </div>
                  ) : (
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                      Tappa {idx + 1} della storia
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="comic-tray">
            {quest.steps
              .filter((s) => !slots.includes(s.id))
              .map((step) => (
                <div key={step.id} className="comic-bubble-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        background: 'var(--teal-soft)',
                        color: 'var(--teal-dark)',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                      }}
                    >
                      {step.connectorIt}
                    </span>
                    <button
                      type="button"
                      className="icon-pill"
                      style={{ height: '34px', minWidth: '34px', padding: '0 10px' }}
                      onClick={() => speak(`${step.connectorIt}, ${step.textIt}`)}
                    >
                      🔊
                    </button>
                  </div>
                  <p style={{ fontWeight: 600 }}>{step.textIt}</p>
                  <button
                    type="button"
                    className="btn btn--soft btn--sm"
                    onClick={() => placeStep(step.id)}
                  >
                    + Aggiungi alla storia
                  </button>
                </div>
              ))}
          </div>

          {slots.every((s) => s !== null) && !solved && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button type="button" className="btn btn--primary" onClick={verifyNarrative}>
                Leggi tutta la storia →
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="paper-card paper-card--warm" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <p style={{ fontWeight: 700, fontSize: '1.04rem' }}>
              <GlossaryText
                text={quest.promptIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {quest.visualTagsIt.map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: '#fff',
                    border: '1px solid var(--border-paper)',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                  }}
                >
                  🏷️ {tag}
                </span>
              ))}
            </div>
            <div
              style={{
                background: '#ffffff',
                border: '2px solid rgba(28, 114, 184, 0.16)',
                borderRadius: '16px',
                padding: '14px 16px',
                fontSize: '1.08rem',
                fontWeight: 600,
              }}
            >
              <GlossaryText
                text={quest.sentenceFrameIt.split('________')[0] ?? ''}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
              <span
                style={{
                  color: solved ? 'var(--sage)' : 'var(--teal-dark)',
                  borderBottom: '3px solid var(--teal)',
                  padding: '0 6px',
                  fontWeight: 800,
                }}
              >
                {filledWord}
              </span>
              <GlossaryText
                text={quest.sentenceFrameIt.split('________')[1] ?? ''}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </div>
          </div>

          <div className="choice-grid">
            {quest.options.map((opt) => {
              const isSelected = selectedChoiceId === opt.id;
              const cls =
                isSelected && opt.isCorrect
                  ? 'choice-card choice-card--correct'
                  : isSelected && !opt.isCorrect
                  ? 'choice-card choice-card--nudge'
                  : 'choice-card';
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={cls}
                  onClick={() => handleChoice(opt.id)}
                >
                  <span>{opt.textIt}</span>
                  <span style={{ fontSize: '0.88rem', opacity: 0.7 }}>✨</span>
                </button>
              );
            })}
          </div>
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
