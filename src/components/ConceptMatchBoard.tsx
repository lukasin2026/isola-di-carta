import React, { useState } from 'react';
import type {
  ConceptMatchPair,
  ConceptMatchTarget,
  ParoleConceptMatchQuest,
  TermGlossaryEntry,
} from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { GlossaryText } from './GlossaryText';
import type { GlossaryMatchEntry } from './GlossaryText';

interface ConceptMatchBoardProps {
  quest: ParoleConceptMatchQuest;
  glossary?: GlossaryMatchEntry[];
  solved: boolean;
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
  onSpeak: (text: string) => void;
  onNudge: (message: string) => void;
  onProgressChange?: (matched: number, total: number, streak: number) => void;
  onSolved: (totalTries: number) => void;
}

export const ConceptMatchBoard: React.FC<ConceptMatchBoardProps> = ({
  quest,
  glossary,
  solved,
  onSelectTerm,
  onSpeak,
  onNudge,
  onProgressChange,
  onSolved,
}) => {
  const resolvedGlossary = glossary ?? quest.termGlossary;
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placedByItemId, setPlacedByItemId] = useState<Record<string, string>>({});
  const [wrongTries, setWrongTries] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastMatchedId, setLastMatchedId] = useState<string | null>(null);
  const [flashWrongTargetId, setFlashWrongTargetId] = useState<string | null>(null);

  const handleSelectItem = (item: ConceptMatchPair) => {
    if (solved || placedByItemId[item.id]) return;
    audioEngine.playTap();
    onNudge('');
    setFlashWrongTargetId(null);
    setSelectedItemId((prev) => (prev === item.id ? null : item.id));
    onSpeak(item.leftIt);
  };

  const handleSelectTarget = (target: ConceptMatchTarget) => {
    if (solved || !selectedItemId) return;
    const item = quest.items.find((it) => it.id === selectedItemId);
    if (!item || placedByItemId[item.id]) return;

    const alreadyPaired =
      quest.mode === 'pair' &&
      Object.values(placedByItemId).includes(target.id);
    if (alreadyPaired) return;

    if (item.rightId === target.id) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setLastMatchedId(item.id);
      audioEngine.playComboChime(nextStreak);
      onNudge('');
      setFlashWrongTargetId(null);
      const nextPlaced = { ...placedByItemId, [item.id]: target.id };
      setPlacedByItemId(nextPlaced);
      setSelectedItemId(null);

      const matchedCount = Object.keys(nextPlaced).length;
      onProgressChange?.(matchedCount, quest.items.length, nextStreak);

      if (quest.items.every((it) => Boolean(nextPlaced[it.id]))) {
        onSolved(1 + wrongTries);
      }
    } else {
      setStreak(0);
      setWrongTries((w) => w + 1);
      audioEngine.playGentleNudge();
      setFlashWrongTargetId(target.id);
      onProgressChange?.(Object.keys(placedByItemId).length, quest.items.length, 0);
      onNudge(item.gentleNudgeIt);
    }
  };

  return (
    <div className="duo-match-board">
      {/* Left column: chunky tactile source tiles */}
      <div className="duo-match-col">
        <div className="duo-match-col__label">
          <span>1️⃣</span>
          <span>Tocca una tessera</span>
        </div>
        <div className="duo-match-list">
          {quest.items.map((item) => {
            const isMatched = Boolean(placedByItemId[item.id]);
            const isSelected = selectedItemId === item.id;
            const isLatest = lastMatchedId === item.id;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={isMatched ? -1 : 0}
                aria-disabled={isMatched}
                data-match-item={item.id}
                className={[
                  'duo-match-tile',
                  isSelected ? 'duo-match-tile--selected' : '',
                  isMatched ? 'duo-match-tile--matched' : '',
                  isLatest ? 'duo-match-tile--sparkle' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleSelectItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectItem(item);
                  }
                }}
              >
                {isLatest && (
                  <span className="duo-match-tile__burst">+1 Stella! ✨</span>
                )}
                <span className="duo-match-tile__ico" aria-hidden="true">
                  {item.leftIcon}
                </span>
                <span className="duo-match-tile__txt">
                  <GlossaryText
                    text={item.leftIt}
                    glossary={resolvedGlossary}
                    onSelectTerm={onSelectTerm}
                  />
                </span>
                {isMatched ? (
                  <span className="duo-match-tile__check" aria-hidden="true">✓</span>
                ) : (
                  <button
                    type="button"
                    className="quest-mini-audio"
                    aria-label={`Ascolta ${item.leftIt}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSpeak(item.leftIt);
                    }}
                  >
                    🔊
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: sculpted colorful 3D target buckets */}
      <div className="duo-match-col">
        <div className="duo-match-col__label">
          <span>2️⃣</span>
          <span>
            {quest.mode === 'classify'
              ? 'Metti nel cestino giusto'
              : 'Collega al compagno giusto'}
          </span>
        </div>
        <div className="duo-match-list">
          {quest.targets.map((target) => {
            const attached = quest.items.filter((it) => placedByItemId[it.id] === target.id);
            const colorKey = target.color ?? 'teal';
            const isFlashing = flashWrongTargetId === target.id;
            const isFullPair = quest.mode === 'pair' && attached.length > 0;
            const isReady = Boolean(selectedItemId) && !isFullPair;

            return (
              <div
                key={target.id}
                role="button"
                tabIndex={0}
                data-match-target={target.id}
                className={[
                  'duo-bucket',
                  `duo-bucket--${colorKey}`,
                  isReady ? 'duo-bucket--ready' : '',
                  attached.length > 0 ? 'duo-bucket--filled' : '',
                  isFlashing ? 'duo-bucket--nudge' : '',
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
                <div className="duo-bucket__lip" aria-hidden="true" />
                <div className="duo-bucket__body">
                  <div className="duo-bucket__head">
                    <span className="duo-bucket__ico" aria-hidden="true">
                      {target.icon}
                    </span>
                    <div className="duo-bucket__titles">
                      <strong>
                        <GlossaryText
                          text={target.labelIt}
                          glossary={resolvedGlossary}
                          onSelectTerm={onSelectTerm}
                        />
                      </strong>
                      {target.subLabelIt && <small>{target.subLabelIt}</small>}
                    </div>
                    {isReady && <span className="duo-bucket__cue">＋ Qui</span>}
                  </div>

                  {attached.length > 0 && (
                    <div className="duo-bucket__chips">
                      {attached.map((it) => (
                        <span key={it.id} className="duo-bucket__chip">
                          {it.leftIcon} {it.leftIt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
