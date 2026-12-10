import React from 'react';
import type { OrigamiCharm } from '../data/charms';
import { CharmSvg } from './ComicIllustration';
import { PieghettaAvatar } from './PieghettaAvatar';

interface RewardOverlayProps {
  celebrationIt: string;
  unlockedCharm?: OrigamiCharm;
  dailyCompletedCount: number;
  dailyGoal: number;
  hasNextDaily: boolean;
  onNextDaily?: () => void;
  onOpenStudio: () => void;
  onReturnIsland: () => void;
}

export const RewardOverlay: React.FC<RewardOverlayProps> = ({
  celebrationIt,
  unlockedCharm,
  dailyCompletedCount,
  dailyGoal,
  hasNextDaily,
  onNextDaily,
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
          gap: '16px',
        }}
      >
        <PieghettaAvatar mood="celebrating" size={88} />
        <h2 style={{ fontSize: '1.65rem', color: 'var(--teal-dark)' }}>
          Bravissima, Yumo! ✨
        </h2>
        <p style={{ fontSize: '1.05rem', fontWeight: 600, maxWidth: '460px' }}>
          {celebrationIt}
        </p>

        {unlockedCharm && (
          <div
            style={{
              background: 'var(--marigold-soft)',
              border: '1px solid rgba(216,157,43,0.35)',
              borderRadius: '20px',
              padding: '16px 22px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <CharmSvg charm={unlockedCharm} size={62} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8A5C12' }}>
                NUOVO ORIGAMI SBLOCCATO · 新折纸收集！
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
                {unlockedCharm.nameIt}
              </div>
              <div style={{ fontFamily: 'var(--font-zh)', fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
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
              今天已经练习得很专注啦！可以去「折纸画室」贴上新折纸，也可以合上 iPad 喝口水休息眼睛。
            </p>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
          {hasNextDaily && onNextDaily && (
            <button type="button" className="btn btn--primary" onClick={onNextDaily}>
              Prossima tappa di oggi →
            </button>
          )}
          <button type="button" className="btn btn--coral" onClick={onOpenStudio}>
            🎨 Vai all’Atelier Origami
          </button>
          <button type="button" className="btn btn--soft" onClick={onReturnIsland}>
            Torna all’Isola
          </button>
        </div>
      </div>
    </div>
  );
};
