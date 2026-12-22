import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../services/audioEngine';
import { verifyDeviceAccessCode } from '../utils/deviceAccess';

interface DeviceAccessGateProps {
  onUnlocked: () => void | Promise<void>;
}

const MAX_INPUT_LEN = 12;
const MAX_FAILS_BEFORE_COOLDOWN = 5;
const COOLDOWN_SECONDS = 15;

export const DeviceAccessGate: React.FC<DeviceAccessGateProps> = ({ onUnlocked }) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [failCount, setFailCount] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const unlockingRef = useRef(false);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const triggerUnlock = useCallback(async () => {
    if (unlockingRef.current) return;
    unlockingRef.current = true;
    try {
      audioEngine.unlock();
      audioEngine.playSuccess();
    } catch {
      // ignore audio unlock errors on restricted browsers
    }
    await onUnlocked();
  }, [onUnlocked]);

  const handleSubmit = useCallback(
    async (valueOverride?: string) => {
      if (cooldown > 0 || unlockingRef.current || checking) return;
      const candidate = (valueOverride ?? entered).trim();
      if (!candidate) {
        setError('请输入密码');
        return;
      }

      setChecking(true);
      const ok = await verifyDeviceAccessCode(candidate);
      setChecking(false);

      if (ok) {
        setError('');
        await triggerUnlock();
        return;
      }

      const nextFails = failCount + 1;
      setFailCount(nextFails);
      setShaking(true);
      window.setTimeout(() => setShaking(false), 420);

      if (nextFails >= MAX_FAILS_BEFORE_COOLDOWN) {
        setCooldown(COOLDOWN_SECONDS);
        setFailCount(0);
        setError('');
      } else {
        setError('密码不正确，请重试');
      }

      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = window.setTimeout(() => {
        setEntered('');
      }, 300);
    },
    [checking, cooldown, entered, failCount, triggerUnlock]
  );

  const handleDigit = useCallback(
    (d: string) => {
      if (cooldown > 0 || unlockingRef.current) return;
      setError('');
      setEntered((prev) => {
        if (prev.length >= MAX_INPUT_LEN) return prev;
        const next = prev + d;
        // Silently check when enough digits are typed; never show an error automatically
        // so the interface does not reveal password length.
        if (next.length >= 6) {
          void verifyDeviceAccessCode(next).then((ok) => {
            if (ok && !unlockingRef.current) {
              void triggerUnlock();
            }
          });
        }
        return next;
      });
    },
    [cooldown, triggerUnlock]
  );

  const handleClear = useCallback(() => {
    if (unlockingRef.current) return;
    setEntered('');
    setError('');
  }, []);

  const handleBackspace = useCallback(() => {
    if (unlockingRef.current) return;
    setError('');
    setEntered((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleClear, handleDigit, handleSubmit]);

  const isCoolingDown = cooldown > 0;
  const statusText = isCoolingDown
    ? `尝试次数过多，请 ${cooldown} 秒后再试`
    : error;

  return (
    <main className="device-gate-shell" aria-label="访问验证">
      <div className="sky-ambient no-print" aria-hidden="true">
        <span className="sky-cloud sky-cloud--a" />
        <span className="sky-cloud sky-cloud--b" />
        <span className="sky-sparkle sky-sparkle--1">✦</span>
        <span className="sky-sparkle sky-sparkle--2">✦</span>
        <span className="sky-sparkle sky-sparkle--3">✦</span>
      </div>

      <section
        className={`device-gate-card ${shaking ? 'device-gate-card--shake' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-gate-title"
      >
        <div className="device-gate__badge" aria-hidden="true">
          🔒
        </div>
        <h1 id="device-gate-title" className="device-gate__title">
          L’Isola di Carta
        </h1>
        <p className="device-gate__sub">请输入访问密码</p>

        <div className="device-gate__display" aria-live="polite">
          {entered ? (
            <span className="device-gate__dots" aria-label={`已输入 ${entered.length} 位`}>
              {'●'.repeat(entered.length)}
            </span>
          ) : (
            <span className="device-gate__placeholder">请输入密码</span>
          )}
        </div>

        <div className="device-gate__error" role="alert">
          {statusText}
        </div>

        <div className="pin-pad device-gate__pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              className="pin-key"
              disabled={isCoolingDown}
              onClick={() => handleDigit(d)}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            className="pin-key device-gate__fn-key"
            disabled={isCoolingDown}
            onClick={handleClear}
          >
            清空
          </button>
          <button
            type="button"
            className="pin-key"
            disabled={isCoolingDown}
            onClick={() => handleDigit('0')}
          >
            0
          </button>
          <button
            type="button"
            className="pin-key device-gate__fn-key"
            disabled={isCoolingDown}
            onClick={handleBackspace}
            aria-label="删除一位"
          >
            ⌫
          </button>
        </div>

        <button
          type="button"
          className="duo-btn duo-btn--green device-gate__submit"
          disabled={isCoolingDown || checking}
          onClick={() => void handleSubmit()}
        >
          {checking ? '验证中…' : '解锁进入'}
        </button>
      </section>
    </main>
  );
};
