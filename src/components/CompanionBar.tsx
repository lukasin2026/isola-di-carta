import React from 'react';
import { audioEngine } from '../services/audioEngine';
import { PieghettaAvatar } from './PieghettaAvatar';
import type { CompanionMood } from './PieghettaAvatar';

interface CompanionBarProps {
  showBack: boolean;
  onBack: () => void;
  messageIt: string;
  messageZh?: string;
  mood: CompanionMood;
  bgmPlaying: boolean;
  onToggleBgm: () => void;
  onSpeakMessage: () => void;
  syncState: 'ok' | 'pending' | 'unconfigured';
  pendingCount: number;
  onOpenParent: () => void;
}

export const CompanionBar: React.FC<CompanionBarProps> = ({
  showBack,
  onBack,
  messageIt,
  messageZh,
  mood,
  bgmPlaying,
  onToggleBgm,
  onSpeakMessage,
  syncState,
  pendingCount,
  onOpenParent,
}) => {
  const dotClass =
    syncState === 'ok'
      ? 'sync-dot sync-dot--ok'
      : syncState === 'pending'
      ? 'sync-dot sync-dot--pending'
      : 'sync-dot sync-dot--off';

  const syncTitle =
    syncState === 'ok'
      ? 'Google Drive 已同步'
      : syncState === 'pending'
      ? `本地待上传 ${pendingCount} 条`
      : '本地离线存储（家长端可配 Drive）';

  return (
    <header className="companion-bar no-print">
      <div className="companion-bar__left">
        {showBack && (
          <button
            type="button"
            className="btn-back-3d"
            onClick={() => {
              audioEngine.playTap();
              onBack();
            }}
            aria-label="返回 3D 路线图"
            title="返回 3D 路线图"
          >
            <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
              <path
                d="M17 5L7 14l10 9"
                fill="none"
                stroke="#FFFDF9"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        <div className="companion-pill-3d">
          <div className="companion-owl-ring">
            <PieghettaAvatar mood={mood} size={40} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="companion-bubble__text">{messageIt}</div>
            {messageZh && <span className="companion-bubble__zh">{messageZh}</span>}
          </div>
          <button
            type="button"
            className="companion-tts-orb"
            onClick={() => {
              audioEngine.playTap();
              onSpeakMessage();
            }}
            title="Ascolta in italiano"
            aria-label="Ascolta messaggio in italiano"
          >
            🔊
          </button>
        </div>
      </div>

      <div className="companion-bar__actions">
        <button
          type="button"
          data-bgm-toggle="true"
          className={`sky-tool-btn ${bgmPlaying ? 'sky-tool-btn--on' : ''}`}
          onClick={onToggleBgm}
          title={bgmPlaying ? '关闭背景音乐' : '开启岛屿音乐'}
          aria-label="Musica di sottofondo"
        >
          <span className="sky-tool-btn__ico">{bgmPlaying ? '🎵' : '🔇'}</span>
          <span>{bgmPlaying ? '音乐开' : '音乐'}</span>
        </button>

        <span className="sky-tool-btn sky-tool-btn--status" title={syncTitle} aria-label={syncTitle}>
          <span className={dotClass} />
          <span>{syncState === 'ok' ? 'Drive' : syncState === 'pending' ? `${pendingCount}` : '本地'}</span>
        </span>

        <button
          type="button"
          className="sky-tool-btn"
          onClick={() => {
            audioEngine.playTap();
            onOpenParent();
          }}
          title="家长分析与设置"
          aria-label="家长后台"
        >
          <span className="sky-tool-btn__ico">🔒</span>
          <span>家长</span>
        </button>
      </div>
    </header>
  );
};
