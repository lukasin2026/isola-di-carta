import React from 'react';
import type { OrigamiCharm } from '../data/charms';
import { CharmSvg } from './ComicIllustration';
import { PieghettaAvatar } from './PieghettaAvatar';

interface RewardOverlayProps {
  celebrationIt: string;
  unlockedCharm?: OrigamiCharm;
  unlockedWorldCrest?: { icon: string; nameIt: string; nameZh: string };
  completedStageNumber?: number;
  dailyCompletedCount: number;
  dailyGoal: number;
  nextStageLabel?: string;
  onNextStage?: () => void;
  onOpenStudio: () => void;
  onReturnIsland: () => void;
}

export const RewardOverlay: React.FC<RewardOverlayProps> = ({
  celebrationIt,
  unlockedCharm,
  unlockedWorldCrest,
  completedStageNumber,
  dailyCompletedCount,
  dailyGoal,
  nextStageLabel,
  onNextStage,
  onOpenStudio,
  onReturnIsland,
}) => {
  const goalDone = dailyCompletedCount >= dailyGoal;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Bravissima">
      <div
        className="modal-panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '14px',
        }}
      >
        <div
          className="wonder-modal-head"
          style={{
            width: '100%',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '8px',
            padding: '18px 16px',
          }}
        >
          <PieghettaAvatar mood="celebrating" size={82} />
          {completedStageNumber && (
            <div
              style={{
                padding: '5px 15px',
                borderRadius: '999px',
                background: 'linear-gradient(180deg, #ffdd55 0%, #f59e0b 100%)',
                border: '2.5px solid #ffffff',
                boxShadow: '0 3px 0 #b45309',
                color: '#4a2603',
                fontFamily: 'var(--font-zh)',
                fontSize: '0.84rem',
                fontWeight: 800,
              }}
            >
              ⭐ 第 {completedStageNumber} 关惊奇点亮！
            </div>
          )}
          <h2 style={{ fontSize: '1.62rem', color: 'var(--teal-dark)' }}>
            Bravissima, Yumo! ✨
          </h2>
          <p style={{ fontSize: '1.02rem', fontWeight: 700, maxWidth: '460px' }}>
            {celebrationIt}
          </p>
        </div>

        {unlockedWorldCrest && (
          <div
            style={{
              background: 'linear-gradient(135deg, #fff8d9 0%, #fde68a 100%)',
              border: '2.5px solid #ffffff',
              boxShadow: '0 5px 0 #d97706, 0 10px 20px rgba(180, 83, 9, 0.2)',
              borderRadius: '20px',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              width: '100%',
              maxWidth: '480px',
            }}
          >
            <span style={{ fontSize: '2.2rem', lineHeight: 1 }}>{unlockedWorldCrest.icon}</span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#92400e' }}>
                🏅 本章全部点亮！解锁章节大勋章
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                {unlockedWorldCrest.nameZh}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
                {unlockedWorldCrest.nameIt}
              </div>
            </div>
          </div>
        )}

        {unlockedCharm && (
          <div
            style={{
              background: 'linear-gradient(135deg, #fffdf4 0%, #fff4cc 100%)',
              border: '2.5px solid #ffffff',
              boxShadow: '0 5px 0 #e5b84b, 0 8px 18px rgba(180, 120, 20, 0.16)',
              borderRadius: '20px',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              width: '100%',
              maxWidth: '480px',
            }}
          >
            <CharmSvg charm={unlockedCharm} size={58} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#92400e' }}>
                NUOVO ORIGAMI SBLOCCATO · 新折纸收集！
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.16rem' }}>
                {unlockedCharm.nameIt}
              </div>
              <div style={{ fontFamily: 'var(--font-zh)', fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                {unlockedCharm.nameZh}
              </div>
            </div>
          </div>
        )}

        {goalDone && (
          <div
            className="scaffold-box"
            style={{ width: '100%', textAlign: 'left', background: 'var(--sage-soft)', borderColor: 'rgba(78,138,101,0.3)', color: '#214B32' }}
          >
            <div className="scaffold-box__title">🌿 今日轻冒险已完成（{dailyCompletedCount}/{dailyGoal}）</div>
            <p style={{ fontSize: '0.92rem' }}>
              今天已经练习得很专注啦！可以回地图看看刚刚点亮的彩色节点，也可以合上 iPad 喝口水休息眼睛。
            </p>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
          {onNextStage && nextStageLabel && (
            <button type="button" className="btn btn--primary" onClick={onNextStage}>
              ➡️ {nextStageLabel}
            </button>
          )}
          <button type="button" className="btn btn--soft" onClick={onReturnIsland}>
            🗺️ 回到地图看点亮
          </button>
          <button type="button" className="btn btn--coral" onClick={onOpenStudio}>
            🎨 折纸画室
          </button>
        </div>
      </div>
    </div>
  );
};
