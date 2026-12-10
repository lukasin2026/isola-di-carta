import React, { useState } from 'react';
import { ttsService } from '../services/ttsService';

interface RuleExampleModalProps {
  titleIt: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  onStart: () => void;
}

export const RuleExampleModal: React.FC<RuleExampleModalProps> = ({
  titleIt,
  ruleIt,
  ruleZh,
  exampleNoteIt,
  onStart,
}) => {
  const [showZh, setShowZh] = useState(true);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={titleIt}>
      <div className="modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <div className="game-stage__eyebrow">Prima di iniziare · 规则与示例</div>
            <h2 style={{ fontSize: '1.45rem', marginTop: '4px' }}>{titleIt}</h2>
          </div>
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={() => ttsService.speakItalian(`${ruleIt} Esempio: ${exampleNoteIt}`)}
          >
            🔊 Ascolta
          </button>
        </div>

        <div
          style={{
            background: 'var(--bg-paper)',
            borderRadius: '16px',
            padding: '16px',
            border: '1px solid var(--border-paper)',
            fontSize: '1.05rem',
            fontWeight: 600,
          }}
        >
          {ruleIt}
        </div>

        <div
          style={{
            background: 'var(--teal-soft)',
            borderRadius: '16px',
            padding: '14px 16px',
            color: 'var(--teal-dark)',
            fontWeight: 600,
          }}
        >
          💡 <strong>Esempio visivo:</strong> {exampleNoteIt}
        </div>

        {showZh ? (
          <div className="scaffold-box">
            <div className="scaffold-box__title">🐼 中文小帮手（理解更安心）</div>
            <p>{ruleZh}</p>
          </div>
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--scaffold btn--sm"
            onClick={() => setShowZh((s) => !s)}
          >
            {showZh ? '隐藏中文提示' : '查看中文提示'}
          </button>
          <button type="button" className="btn btn--primary" onClick={onStart}>
            Ho capito, iniziamo! →
          </button>
        </div>
      </div>
    </div>
  );
};
