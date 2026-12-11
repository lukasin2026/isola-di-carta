import React from 'react';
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
            className="btn btn--soft btn--sm"
            onClick={onBack}
            aria-label="Torna all'isola"
          >
            ← Isola
          </button>
        )}
        <PieghettaAvatar mood={mood} size={52} />
        <div className="companion-bubble">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="companion-bubble__text">{messageIt}</div>
            {messageZh && <span className="companion-bubble__zh">{messageZh}</span>}
          </div>
          <button
            type="button"
            className="icon-pill"
            onClick={onSpeakMessage}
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
          className={`icon-pill ${bgmPlaying ? 'icon-pill--active' : ''}`}
          onClick={onToggleBgm}
          title={bgmPlaying ? '点击暂停动森风背景音乐' : '点击开启舒缓背景音乐'}
          aria-label="Musica di sottofondo"
        >
          {bgmPlaying ? '🎵 岛屿音乐' : '🔇 音乐关'}
        </button>

        <span className="icon-pill" title={syncTitle} aria-label={syncTitle}>
          <span className={dotClass} />
          <span style={{ fontSize: '0.8rem' }}>
            {syncState === 'ok' ? 'Drive' : syncState === 'pending' ? `${pendingCount}` : 'Locale'}
          </span>
        </span>

        <button
          type="button"
          className="icon-pill"
          onClick={onOpenParent}
          title="家长分析与设置"
          aria-label="家长后台"
        >
          🔒 家长
        </button>
      </div>
    </header>
  );
};
