import React, { useEffect, useRef, useState } from 'react';
import type { FumettiQuest } from '../data/quests/fumettiQuests';
import type { AttemptRecord, ComicPanelItem, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { ComicIllustration } from './ComicIllustration';
import { GlossaryPopover, GlossaryText } from './GlossaryText';
import { MappaLampoCard } from './MappaLampoCard';

interface FumettiGameProps {
  quest: FumettiQuest;
  sessionId: string;
  onComplete: (attempt: AttemptRecord) => void;
  onOpenRule: () => void;
  onCompanionTalk: (it: string, zh: string, mood: 'idle' | 'happy' | 'thinking' | 'encouraging') => void;
}

export const FumettiGame: React.FC<FumettiGameProps> = ({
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
  const [nudgeMessage, setNudgeMessage] = useState<string>('');
  const [solved, setSolved] = useState(false);
  const [highlightCue, setHighlightCue] = useState(false);
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);

  // Sequence state
  const [slots, setSlots] = useState<Array<string | null>>([]);
  // Choice state
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [showLiteralMirror, setShowLiteralMirror] = useState(false);

  useEffect(() => {
    startTimeRef.current = Date.now();
    firstActionRef.current = null;
    setShowHint(false);
    setUsedHint(false);
    setTtsReplays(0);
    setAttemptCount(0);
    setNudgeMessage('');
    setSolved(false);
    setHighlightCue(false);
    setActiveGlossary(null);
    setSelectedChoiceId(null);
    setShowLiteralMirror(false);
    if (quest.kind === 'comic_sequence') {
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

  const toggleHint = () => {
    audioEngine.playHint();
    setShowHint((prev) => !prev);
    setUsedHint(true);
    setHighlightCue(true);
  };

  const finishQuest = (totalTries: number, errorNotes?: string) => {
    setSolved(true);
    audioEngine.playSuccess();
    onCompanionTalk(quest.celebrationIt, '太棒了！思路越来越清晰了。', 'happy');
    const now = Date.now();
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

  // Comic sequence handlers (iPad tap-to-place & tap-to-remove)
  const placePanel = (panelId: string) => {
    if (solved) return;
    markFirstAction();
    audioEngine.playTap();
    setNudgeMessage('');
    const idx = slots.findIndex((s) => s === null);
    if (idx === -1) return;
    const next = [...slots];
    next[idx] = panelId;
    setSlots(next);
  };

  const removeSlot = (slotIdx: number) => {
    if (solved) return;
    audioEngine.playTap();
    setNudgeMessage('');
    const next = [...slots];
    next[slotIdx] = null;
    setSlots(next);
  };

  const verifySequence = () => {
    if (quest.kind !== 'comic_sequence' || solved) return;
    markFirstAction();
    const nextTries = attemptCount + 1;
    setAttemptCount(nextTries);

    const isMatch = slots.every((id, i) => id === quest.correctOrder[i]);
    if (isMatch) {
      finishQuest(nextTries);
    } else {
      audioEngine.playGentleNudge();
      setHighlightCue(true);
      setNudgeMessage(
        'Ci sei quasi! Osserva chi fa la prima domanda e tocca una vignetta inserita per scambiarla con calma.'
      );
      onCompanionTalk(
        'Prendiamoci un attimo: guarda gli occhi e i punti di domanda!',
        '不着急，看看谁先发问、谁在回答。',
        'encouraging'
      );
    }
  };

  const handleChoice = (optionId: string) => {
    if (quest.kind === 'comic_sequence' || solved) return;
    markFirstAction();
    const opt = quest.options.find((o) => o.id === optionId);
    if (!opt) return;

    const nextTries = attemptCount + 1;
    setAttemptCount(nextTries);
    setSelectedChoiceId(optionId);

    if (opt.isCorrect) {
      setNudgeMessage('');
      finishQuest(nextTries);
    } else {
      audioEngine.playGentleNudge();
      setHighlightCue(true);
      setNudgeMessage(opt.gentleNudgeIt);
      onCompanionTalk(
        'Buona osservazione, guardiamo insieme un indizio nella scena!',
        '这个想法很接近，看看画面里的小线索吧！',
        'encouraging'
      );
    }
  };

  const panelById = (id: string | null): ComicPanelItem | undefined => {
    if (!id || quest.kind !== 'comic_sequence') return undefined;
    return quest.panels.find((p) => p.id === id);
  };

  return (
    <section className="paper-card game-stage">
      <div className="game-stage__head">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{ background: 'linear-gradient(145deg, #FF9E7D 0%, #DF6A4B 100%)' }}
            aria-hidden="true"
          >
            🎭
          </span>
          <div>
            <div className="game-stage__eyebrow">
              Piazza dei Fumetti · {quest.unitTagZh ? `${quest.unitTagZh} · ` : ''}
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
                quest.kind === 'comic_sequence'
                  ? quest.instructionIt
                  : `${quest.storySetupIt} ${quest.dialogueOrPhraseIt} ${quest.questionIt}`
              )
            }
          >
            🔊 Ascolta tutto
          </button>
          <button type="button" className="btn btn--scaffold btn--sm" onClick={toggleHint}>
            🐼 {showHint ? '收起中文提示' : '中文提示'}
          </button>
          <button type="button" className="btn btn--soft btn--sm" onClick={onOpenRule}>
            ? Regola
          </button>
        </div>
      </div>

      <ComicIllustration sceneId={quest.sceneId} highlightCue={highlightCue} />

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
          <div className="scaffold-box__title">🐼 中文脚手架 · 词义与语境线索</div>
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

      {quest.kind === 'comic_sequence' ? (
        <>
          <div className="instruction-strip">
            <span>
              <GlossaryText
                text={quest.instructionIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </span>
            <button
              type="button"
              className="btn btn--tts btn--sm"
              onClick={() => speak(quest.instructionIt)}
            >
              🔊
            </button>
          </div>

          <div className="comic-slots" aria-label="Ordine del fumetto">
            {slots.map((placedId, idx) => {
              const p = panelById(placedId);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`comic-slot ${p ? 'comic-slot--filled' : ''}`}
                  onClick={() => (p ? removeSlot(idx) : undefined)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="comic-slot__num">{idx + 1}°</span>
                    {p && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--teal-dark)', fontWeight: 700 }}>
                        {p.speaker} · tocca per togliere
                      </span>
                    )}
                  </div>
                  {p ? (
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem' }}>«{p.textIt}»</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', marginTop: '4px' }}>
                        👀 {p.poseCueIt}
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                      Tocca una vignetta qui sotto per metterla al {idx + 1}° posto
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="comic-tray">
            {quest.panels
              .filter((p) => !slots.includes(p.id))
              .map((panel) => (
                <div key={panel.id} className="comic-bubble-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--coral-dark)' }}>{panel.speaker}</strong>
                    <button
                      type="button"
                      className="icon-pill"
                      style={{ height: '34px', minWidth: '34px', padding: '0 10px' }}
                      onClick={() => speak(`${panel.speaker} dice: ${panel.textIt}`)}
                      aria-label={`Ascolta ${panel.speaker}`}
                    >
                      🔊
                    </button>
                  </div>
                  <p style={{ fontWeight: 600, fontSize: '0.98rem' }}>«{panel.textIt}»</p>
                  <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>👀 {panel.poseCueIt}</p>
                  <button
                    type="button"
                    className="btn btn--soft btn--sm"
                    style={{ marginTop: '6px' }}
                    onClick={() => placePanel(panel.id)}
                  >
                    + Metti nella storia
                  </button>
                </div>
              ))}
          </div>

          {slots.every((s) => s !== null) && !solved && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button type="button" className="btn btn--primary" onClick={verifySequence}>
                Controlla la storia insieme →
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="paper-card paper-card--warm" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ fontSize: '1.02rem' }}>
              <GlossaryText
                text={quest.storySetupIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </p>
            <div
              style={{
                background: '#ffffff',
                border: '2px solid rgba(28, 114, 184, 0.16)',
                borderRadius: '16px',
                padding: '12px 16px',
                fontWeight: 700,
                fontSize: '1.08rem',
                color: 'var(--teal-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <span>
                <GlossaryText
                  text={quest.dialogueOrPhraseIt}
                  glossary={quest.termGlossary}
                  onSelectTerm={handleSelectTerm}
                />
              </span>
              <button
                type="button"
                className="btn btn--tts btn--sm"
                onClick={() => speak(quest.dialogueOrPhraseIt)}
              >
                🔊
              </button>
            </div>
          </div>

          {quest.kind === 'metaphor' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => {
                  audioEngine.playTap();
                  setShowLiteralMirror((m) => !m);
                }}
              >
                🪞 {showLiteralMirror ? 'Nascondi' : 'Apri'} Specchio: Immagine buffa vs Senso vero
              </button>

              {showLiteralMirror && (
                <div className="metaphor-mirror">
                  <div className="mirror-pane mirror-pane--literal">
                    <strong>🎭 Specchio letterale (scherzo)</strong>
                    <span>{quest.literalVisualLabelIt}</span>
                  </div>
                  <div className="mirror-pane mirror-pane--real">
                    <strong>💡 Senso reale nella vita</strong>
                    <span>{quest.realMeaningLabelIt ?? 'Usa il contesto per capirlo!'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="instruction-strip">
            <span>
              🔎{' '}
              <GlossaryText
                text={quest.questionIt}
                glossary={quest.termGlossary}
                onSelectTerm={handleSelectTerm}
              />
            </span>
            <button type="button" className="btn btn--tts btn--sm" onClick={() => speak(quest.questionIt)}>
              🔊
            </button>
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
                  {isSelected && opt.isCorrect ? <span>✨</span> : null}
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
