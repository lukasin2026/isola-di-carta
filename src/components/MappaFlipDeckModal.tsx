import React, { useState } from 'react';
import type { MappaLampo, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { getSubjectMeta } from '../utils/subjectEmblems';
import { GlossaryText } from './GlossaryText';
import type { GlossaryMatchEntry } from './GlossaryText';

interface MappaFlipDeckModalProps {
  mappa: MappaLampo;
  glossary?: GlossaryMatchEntry[];
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
  onSpeak?: (text: string) => void;
  onClose: () => void;
}

export const MappaFlipDeckModal: React.FC<MappaFlipDeckModalProps> = ({
  mappa,
  glossary,
  onSelectTerm,
  onSpeak,
  onClose,
}) => {
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const meta = getSubjectMeta(mappa.subject);
  const total = mappa.nodes.length;
  const allFlipped = flippedIndices.length >= total;

  const speakText = (text: string) => {
    if (onSpeak) {
      onSpeak(text);
    } else {
      ttsService.speakItalian(text, undefined, 'gentle');
    }
  };

  const toggleCard = (idx: number) => {
    const already = flippedIndices.includes(idx);
    audioEngine.playFlipCard();
    if (!already) {
      const next = [...flippedIndices, idx];
      setFlippedIndices(next);
      audioEngine.playComboChime(next.length);
      const node = mappa.nodes[idx];
      if (node) {
        speakText(`${node.labelIt}. ${node.detailIt}`);
      }
    } else {
      setFlippedIndices((prev) => prev.filter((i) => i !== idx));
    }
  };

  const flipAll = () => {
    audioEngine.playFlipCard();
    setFlippedIndices(mappa.nodes.map((_, i) => i));
    audioEngine.playComboChime(total);
  };

  const speakAll = () => {
    audioEngine.unlock();
    const parts = [
      mappa.titleIt,
      ...mappa.nodes.map((n) => `${n.labelIt}. ${n.detailIt}`),
      mappa.takeawayIt,
    ].filter(Boolean);
    ttsService.speakItalianSequence(parts, undefined, 'gentle');
  };

  return (
    <div
      className="modal-backdrop no-print mappa-flip-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`闪电导图翻转卡 · ${mappa.titleZh}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioEngine.playTap();
          onClose();
        }
      }}
    >
      <div className="modal-panel mappa-flip-modal">
        <div className="mappa-flip-head">
          <div className="mappa-flip-head__left">
            <img src={meta.src} alt={meta.labelIt} className="mappa-flip-head__emblem" />
            <div>
              <div className="mappa-flip-head__badges">
                <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
                  {meta.icon} {meta.labelIt}
                </span>
                <span className="mappa-flip-progress">
                  已点亮 {flippedIndices.length} / {total}
                </span>
              </div>
              <h2 className="mappa-flip-head__title">🗺️ {mappa.titleZh}</h2>
              <p className="mappa-flip-head__sub">
                {mappa.titleIt} · {mappa.unitTagZh}
              </p>
            </div>
          </div>

          <div className="mappa-flip-head__actions">
            <button type="button" className="btn btn--tts btn--sm" onClick={speakAll}>
              🔊 朗读
            </button>
            {!allFlipped && (
              <button type="button" className="btn btn--soft btn--sm" onClick={flipAll}>
                ✨ 全翻开
              </button>
            )}
            <button
              type="button"
              className="mappa-flip-close"
              aria-label="关闭导图"
              onClick={() => {
                audioEngine.playTap();
                onClose();
              }}
            >
              ✕
            </button>
          </div>
        </div>

        <div className={`mappa-flip-grid ${total === 3 ? 'mappa-flip-grid--three' : ''}`}>
          {mappa.nodes.map((node, idx) => {
            const isFlipped = flippedIndices.includes(idx);
            return (
              <div
                key={`${node.labelIt}-${idx}`}
                className={`mappa-flip-card ${isFlipped ? 'mappa-flip-card--flipped' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={isFlipped}
                onClick={() => toggleCard(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleCard(idx);
                  }
                }}
              >
                <div className="mappa-flip-card__inner">
                  {/* Front */}
                  <div className="mappa-flip-card__face mappa-flip-card__front">
                    <span className="mappa-flip-card__step">{idx + 1}</span>
                    <span className="mappa-flip-card__icon">{node.icon}</span>
                    <strong className="mappa-flip-card__it">{node.labelIt}</strong>
                    <span className="mappa-flip-card__zh">{node.labelZh}</span>
                    <span className="mappa-flip-card__tap-cue">👆 点我翻开</span>
                  </div>
                  {/* Back */}
                  <div className="mappa-flip-card__face mappa-flip-card__back">
                    <div className="mappa-flip-card__back-head">
                      <span>
                        {node.icon} <strong>{node.labelIt}</strong>
                      </span>
                      <button
                        type="button"
                        className="quest-mini-audio"
                        aria-label={`朗读 ${node.labelIt}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(`${node.labelIt}. ${node.detailIt}`);
                        }}
                      >
                        🔊
                      </button>
                    </div>
                    <p className="mappa-flip-card__detail">
                      <GlossaryText
                        text={node.detailIt}
                        glossary={glossary}
                        onSelectTerm={onSelectTerm}
                      />
                    </p>
                    <span className="mappa-flip-card__back-zh">{node.labelZh}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={`mappa-flip-takeaway ${allFlipped ? 'mappa-flip-takeaway--unlocked' : ''}`}>
          {allFlipped ? (
            <>
              <div className="mappa-flip-takeaway__body">
                <div className="mappa-flip-takeaway__it">
                  <strong>💡 Chiave:</strong>{' '}
                  <GlossaryText
                    text={mappa.takeawayIt}
                    glossary={glossary}
                    onSelectTerm={onSelectTerm}
                  />
                </div>
                <div className="mappa-flip-takeaway__zh">📌 {mappa.takeawayZh}</div>
              </div>
              <button
                type="button"
                className="duo-btn duo-btn--green"
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                }}
              >
                ✨ 开始闯关 →
              </button>
            </>
          ) : (
            <div className="mappa-flip-takeaway__locked">
              <span>🔓 翻开全部 {total} 张知识卡，解锁黄金口诀！</span>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                }}
              >
                先去答题 →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
