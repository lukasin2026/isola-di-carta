import React, { useState } from 'react';

interface ParentGateModalProps {
  expectedPin: string;
  onUnlock: () => void;
  onClose: () => void;
}

export const ParentGateModal: React.FC<ParentGateModalProps> = ({
  expectedPin,
  onUnlock,
  onClose,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (d: string) => {
    setError('');
    if (entered.length >= 6) return;
    const next = entered + d;
    setEntered(next);
    if (next === expectedPin) {
      onUnlock();
    } else if (next.length >= expectedPin.length) {
      setError('密码不正确（默认初始密码为 2015，可在设置中修改）');
      setTimeout(() => setEntered(''), 400);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="家长专区解锁">
      <div className="modal-panel" style={{ maxWidth: '420px', textAlign: 'center', fontFamily: 'var(--font-zh)' }}>
        <div className="wonder-modal-head" style={{ justifyContent: 'center', flexDirection: 'column', gap: '6px' }}>
          <h2 style={{ fontSize: '1.3rem' }}>🔒 家长数据与配置中心</h2>
          <p style={{ color: 'var(--ink-soft)', fontSize: '0.86rem' }}>
            请输入家长密码解锁分析图表与 Google Drive 同步（默认 2015）
          </p>
        </div>

        <div
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            borderRadius: '16px',
            background: '#eef8ff',
            border: '2px solid #c5dff5',
            fontSize: '1.55rem',
            letterSpacing: '0.35em',
            fontWeight: 800,
            color: 'var(--ink)',
            minHeight: '44px',
          }}
        >
          {entered ? '●'.repeat(entered.length) : '○ ○ ○ ○'}
        </div>

        {error && (
          <div style={{ color: 'var(--coral-dark)', fontSize: '0.85rem', marginTop: '6px', fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div className="pin-pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} type="button" className="pin-key" onClick={() => handleDigit(d)}>
              {d}
            </button>
          ))}
          <button
            type="button"
            className="pin-key"
            style={{ fontSize: '0.95rem' }}
            onClick={() => {
              setEntered('');
              setError('');
            }}
          >
            清空
          </button>
          <button type="button" className="pin-key" onClick={() => handleDigit('0')}>
            0
          </button>
          <button
            type="button"
            className="pin-key"
            style={{ fontSize: '0.95rem' }}
            onClick={() => setEntered((s) => s.slice(0, -1))}
          >
            ⌫
          </button>
        </div>

        <div style={{ marginTop: '18px' }}>
          <button type="button" className="btn btn--soft btn--sm" onClick={onClose}>
            返回羽墨界面
          </button>
        </div>
      </div>
    </div>
  );
};
