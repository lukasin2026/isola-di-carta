import React, { useState } from 'react';
import type { MappaLampo, SchoolSubject, TermGlossaryEntry } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { GlossaryText } from './GlossaryText';

interface MappaLampoCardProps {
  mappa: MappaLampo;
  glossary?: TermGlossaryEntry[];
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
  onSpeak?: (text: string) => void;
  defaultExpanded?: boolean;
  embeddedAction?: React.ReactNode;
}

const SUBJECT_BADGE: Record<
  SchoolSubject,
  { label: string; icon: string; accent: string; bg: string }
> = {
  antologia: {
    label: 'Antologia · 文学阅读',
    icon: '📖',
    accent: '#E11D48',
    bg: 'linear-gradient(135deg, #fff1f5 0%, #fffdf8 100%)',
  },
  epica: {
    label: 'Epica · 史诗神话',
    icon: '⚔️',
    accent: '#D97706',
    bg: 'linear-gradient(135deg, #fffbeb 0%, #fffdf8 100%)',
  },
  storia: {
    label: 'Storia · 历史脉络',
    icon: '🏛️',
    accent: '#7C3AED',
    bg: 'linear-gradient(135deg, #f5f3ff 0%, #fffdf8 100%)',
  },
  scienze: {
    label: 'Scienze · 自然科学',
    icon: '🔬',
    accent: '#059669',
    bg: 'linear-gradient(135deg, #ecfdf5 0%, #fffdf8 100%)',
  },
};

export const MappaLampoCard: React.FC<MappaLampoCardProps> = ({
  mappa,
  glossary,
  onSelectTerm,
  onSpeak,
  defaultExpanded = false,
  embeddedAction,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const badge = SUBJECT_BADGE[mappa.subject];

  const speakMappa = (e: React.MouseEvent) => {
    e.stopPropagation();
    const parts = [
      mappa.titleIt,
      ...mappa.nodes.map((n) => `${n.labelIt}: ${n.detailIt}`),
      mappa.takeawayIt,
    ];
    const spoken = parts.join('. ');
    if (onSpeak) {
      onSpeak(spoken);
    } else {
      ttsService.speakItalian(spoken, undefined, 'gentle');
    }
  };

  return (
    <div
      className={`mappa-card ${expanded ? 'mappa-card--open' : ''}`}
      style={
        {
          '--mappa-accent': badge.accent,
          background: badge.bg,
        } as React.CSSProperties
      }
    >
      <div
        className="mappa-card__header"
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => {
          audioEngine.playTap();
          setExpanded((v) => !v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            audioEngine.playTap();
            setExpanded((v) => !v);
          }
        }}
      >
        <div className="mappa-card__title-group">
          <span
            className="mappa-card__subject-pill"
            style={{ background: badge.accent }}
          >
            {badge.icon} {badge.label}
          </span>
          <div className="mappa-card__titles">
            <strong>
              🗺️ 闪电导图 · {mappa.titleZh}
            </strong>
            <span>
              {mappa.titleIt} · {mappa.unitTagZh}
            </span>
          </div>
        </div>

        <div className="mappa-card__controls">
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={speakMappa}
          >
            🔊 听导图
          </button>
          <span className="mappa-card__toggle-pill">
            {expanded ? '收起导图 ▴' : '展开一图先懂 ▾'}
          </span>
        </div>
      </div>

      {expanded && (
        <div className="mappa-card__body">
          <div className="mappa-nodes">
            {mappa.nodes.map((node, idx) => (
              <React.Fragment key={`${node.labelIt}-${idx}`}>
                <div className="mappa-node">
                  <div className="mappa-node__top">
                    <span className="mappa-node__icon">{node.icon}</span>
                    <div>
                      <div className="mappa-node__it">{node.labelIt}</div>
                      <div className="mappa-node__zh">{node.labelZh}</div>
                    </div>
                  </div>
                  <p className="mappa-node__detail">
                    <GlossaryText
                      text={node.detailIt}
                      glossary={glossary}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>
                {idx < mappa.nodes.length - 1 && (
                  <span className="mappa-node__arrow" aria-hidden="true">
                    ➜
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="mappa-card__takeaway">
            <div className="mappa-card__takeaway-text">
              <div>
                <strong>💡 Chiave:</strong>{' '}
                <GlossaryText
                  text={mappa.takeawayIt}
                  glossary={glossary}
                  onSelectTerm={onSelectTerm}
                />
              </div>
              <div className="mappa-card__takeaway-zh">
                📌 {mappa.takeawayZh}
              </div>
            </div>
            {embeddedAction}
          </div>
        </div>
      )}
    </div>
  );
};
