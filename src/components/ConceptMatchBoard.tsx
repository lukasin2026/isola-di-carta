import React, { useEffect, useState } from 'react';
import type {
  ConceptMatchPair,
  ConceptMatchTarget,
  ParoleConceptMatchQuest,
  TermGlossaryEntry,
} from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { GlossaryText } from './GlossaryText';

interface ConceptMatchBoardProps {
  quest: ParoleConceptMatchQuest;
  solved: boolean;
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
  onSpeak: (text: string) => void;
  onNudge: (message: string) => void;
  onSolved: (totalTries: number) => void;
}

export const ConceptMatchBoard: React.FC<ConceptMatchBoardProps> = ({
  quest,
  solved,
  onSelectTerm,
  onSpeak,
  onNudge,
  onSolved,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placedByItemId, setPlacedByItemId] = useState<Record<string, string>>({});
  const [wrongTries, setWrongTries] = useState(0);
  const [flashWrongTargetId, setFlashWrongTargetId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedItemId(null);
    setPlacedByItemId({});
    setWrongTries(0);
    setFlashWrongTargetId(null);
  }, [quest]);

  const placedCount = Object.keys(placedByItemId).length;
  const unplacedItems = quest.items.filter((it) => !placedByItemId[it.id]);

  const handleSelectItem = (item: ConceptMatchPair) => {
    if (solved) return;
    audioEngine.playTap();
    onNudge('');
    setSelectedItemId((prev) => (prev === item.id ? null : item.id));
    onSpeak(item.leftIt);
  };

  const handleSelectTarget = (target: ConceptMatchTarget) => {
    if (solved || !selectedItemId) return;
    const item = quest.items.find((it) => it.id === selectedItemId);
    if (!item) return;

    if (item.rightId === target.id) {
      audioEngine.playTap();
      onNudge('');
      setFlashWrongTargetId(null);
      const nextPlaced = { ...placedByItemId, [item.id]: target.id };
      setPlacedByItemId(nextPlaced);
      setSelectedItemId(null);

      if (quest.items.every((it) => Boolean(nextPlaced[it.id]))) {
        onSolved(1 + wrongTries);
      }
    } else {
      setWrongTries((w) => w + 1);
      audioEngine.playGentleNudge();
      setFlashWrongTargetId(target.id);
      onNudge(item.gentleNudgeIt);
    }
  };

  return (
    <div className="match-wrap">
      <div className="instruction-strip">
        <span>
          🧩{' '}
          <GlossaryText
            text={quest.instructionIt}
            glossary={quest.termGlossary}
            onSelectTerm={onSelectTerm}
          />
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <span className="match-progress-pill">
            {placedCount}/{quest.items.length}
          </span>
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={() => onSpeak(quest.instructionIt)}
          >
            🔊
          </button>
        </div>
      </div>

      <div className="match-board">
        {/* Left: Unplaced source concepts */}
        <div className="match-col">
          <div className="match-col__label">
            1️⃣ Tocca una tessera ({unplacedItems.length} rimaste)
          </div>
          {unplacedItems.length === 0 ? (
            <div className="match-done-banner">
              ✨ Tutte le tessere collegate al posto giusto!
            </div>
          ) : (
            <div className="match-list">
              {unplacedItems.map((item) => {
                const isSelected = selectedItemId === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    data-match-item={item.id}
                    className={`match-item-card ${isSelected ? 'match-item-card--selected' : ''}`}
                    onClick={() => handleSelectItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectItem(item);
                      }
                    }}
                  >
                    <span className="match-item-card__main">
                      <span className="match-item-card__ico">{item.leftIcon}</span>
                      <span className="match-item-card__txt">
                        <GlossaryText
                          text={item.leftIt}
                          glossary={quest.termGlossary}
                          onSelectTerm={onSelectTerm}
                        />
                      </span>
                    </span>
                    <button
                      type="button"
                      className="icon-pill"
                      style={{ height: '32px', minWidth: '32px', padding: '0 8px' }}
                      aria-label={`Ascolta ${item.leftIt}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSpeak(item.leftIt);
                      }}
                    >
                      🔊
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Target slots or categories */}
        <div className="match-col">
          <div className="match-col__label">
            2️⃣ {quest.mode === 'classify' ? 'Metti nella categoria giusta' : 'Collega al compagno giusto'}
          </div>
          <div className="match-list">
            {quest.targets.map((target) => {
              const attached = quest.items.filter((it) => placedByItemId[it.id] === target.id);
              const colorKey = target.color ?? 'teal';
              const isFlashing = flashWrongTargetId === target.id;
              const isReady = Boolean(selectedItemId) && !(quest.mode === 'pair' && attached.length > 0);

              return (
                <div
                  key={target.id}
                  role="button"
                  tabIndex={0}
                  data-match-target={target.id}
                  className={[
                    'match-target-card',
                    `match-target-card--${colorKey}`,
                    isReady ? 'match-target-card--ready' : '',
                    attached.length > 0 ? 'match-target-card--filled' : '',
                    isFlashing ? 'match-target-card--nudge' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleSelectTarget(target)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectTarget(target);
                    }
                  }}
                >
                  <div className="match-target-card__head">
                    <span className="match-target-card__ico">{target.icon}</span>
                    <div className="match-target-card__titles">
                      <strong>
                        <GlossaryText
                          text={target.labelIt}
                          glossary={quest.termGlossary}
                          onSelectTerm={onSelectTerm}
                        />
                      </strong>
                      {target.subLabelIt && <small>{target.subLabelIt}</small>}
                    </div>
                    {isReady && (
                      <span className="match-target-card__cue">＋ Qui</span>
                    )}
                  </div>

                  {attached.length > 0 && (
                    <div className="match-attached-list">
                      {attached.map((it) => (
                        <span key={it.id} className="match-attached-chip">
                          ✓ {it.leftIcon} {it.leftIt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
