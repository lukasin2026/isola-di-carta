import React from 'react';
import type { TermGlossaryEntry } from '../types/curriculum';
import { ttsService } from '../services/ttsService';

interface GlossaryTextProps {
  text: string;
  glossary?: TermGlossaryEntry[];
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
}

const LETTER_RE = /[a-zA-ZÀ-ÿ0-9]/;

export const GlossaryText: React.FC<GlossaryTextProps> = ({
  text,
  glossary,
  onSelectTerm,
}) => {
  if (!glossary || glossary.length === 0 || !onSelectTerm) {
    return <>{text}</>;
  }

  const uniqueByLower = new Map<string, TermGlossaryEntry>();
  for (const g of glossary) {
    const k = g.it.trim().toLowerCase();
    if (k && !uniqueByLower.has(k)) {
      uniqueByLower.set(k, g);
    }
  }
  const entries = Array.from(uniqueByLower.entries()).sort(
    (a, b) => b[0].length - a[0].length
  );
  if (entries.length === 0) {
    return <>{text}</>;
  }

  const escaped = entries.map(([k]) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const start = match.index;
    const matchedStr = match[0];
    const end = start + matchedStr.length;

    const prevChar = start > 0 ? text[start - 1] : '';
    const nextChar = end < text.length ? text[end] : '';
    const prevIsLetter = prevChar ? LETTER_RE.test(prevChar) : false;
    const nextIsLetter = nextChar ? LETTER_RE.test(nextChar) : false;

    if (prevIsLetter || nextIsLetter) {
      continue;
    }

    const entry = uniqueByLower.get(matchedStr.toLowerCase());
    if (!entry) continue;

    if (start > lastIndex) {
      nodes.push(<React.Fragment key={`t-${keyCounter++}`}>{text.slice(lastIndex, start)}</React.Fragment>);
    }

    nodes.push(
      <button
        key={`g-${keyCounter++}`}
        type="button"
        className="gloss-word"
        title={`${entry.it}: ${entry.zh}`}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTerm(entry);
        }}
      >
        {matchedStr}
      </button>
    );
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    nodes.push(<React.Fragment key={`t-${keyCounter++}`}>{text.slice(lastIndex)}</React.Fragment>);
  }

  return <>{nodes.length > 0 ? nodes : text}</>;
};

interface GlossaryPopoverProps {
  entry: TermGlossaryEntry;
  onSpeak?: (text: string) => void;
  onClose: () => void;
}

export const GlossaryPopover: React.FC<GlossaryPopoverProps> = ({
  entry,
  onSpeak,
  onClose,
}) => {
  const speakTerm = () => {
    const spoken = `${entry.it}. ${entry.simpleIt}`;
    if (onSpeak) {
      onSpeak(spoken);
    } else {
      ttsService.speakItalian(spoken);
    }
  };

  return (
    <div className="glossary-card" role="status" aria-label={`术语解释 ${entry.it}`}>
      <div className="glossary-card__head">
        <div className="glossary-card__title">
          <span>📖</span>
          <strong>{entry.it}</strong>
          <span className="glossary-card__zh-pill">{entry.zh}</span>
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button type="button" className="btn btn--tts btn--sm" onClick={speakTerm}>
            🔊 Ascolta
          </button>
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={onClose}
            aria-label="Chiudi scheda termine"
          >
            ✕
          </button>
        </div>
      </div>
      <p className="glossary-card__simple">
        💬 <strong>Spiegazione facile:</strong> {entry.simpleIt}
      </p>
    </div>
  );
};
