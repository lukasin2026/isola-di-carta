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
        <div className="wonder-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <img
              src="./assets/world3d/hero_owl_wonder.webp"
              alt="Wonder Owl"
              className="wonder-modal-mascot"
            />
            <div>
              <div className="game-stage__eyebrow">Prima di iniziare · 规则与示例</div>
              <h2 style={{ fontSize: '1.38rem', marginTop: '2px' }}>{titleIt}</h2>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={() => ttsService.speakItalian(`${ruleIt} Esempio: ${exampleNoteIt}`)}
          >
            🔊 Ascolta
          </button>
        </div>

        <div className="wonder-rule-box">
          {ruleIt}
        </div>

        <div className="wonder-example-box">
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
