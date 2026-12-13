import React, { useRef, useState } from 'react';
import { ORIGAMI_CHARMS, getCharmById } from '../data/charms';
import type { StudioCanvasState, StudioPlacement } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { CharmSvg } from './ComicIllustration';

interface OrigamiStudioProps {
  unlockedCharmIds: string[];
  studioState: StudioCanvasState;
  onSaveStudio: (next: StudioCanvasState) => void;
  onBack: () => void;
}

export const OrigamiStudio: React.FC<OrigamiStudioProps> = ({
  unlockedCharmIds,
  studioState,
  onSaveStudio,
  onBack,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(
    studioState.placements[0]?.uid ?? null
  );
  const [exportMessage, setExportMessage] = useState('');

  const addCharm = (charmId: string) => {
    audioEngine.playOrigamiFold();
    const newNode: StudioPlacement = {
      uid: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      charmId,
      xPercent: 25 + Math.round(Math.random() * 50),
      yPercent: 25 + Math.round(Math.random() * 50),
      scale: 1,
    };
    const next: StudioCanvasState = {
      ...studioState,
      placements: [...studioState.placements, newNode],
    };
    setSelectedUid(newNode.uid);
    onSaveStudio(next);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 || !selectedUid || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.min(94, Math.max(6, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100));
    onSaveStudio({
      ...studioState,
      placements: studioState.placements.map((p) =>
        p.uid === selectedUid ? { ...p, xPercent: Math.round(x), yPercent: Math.round(y) } : p
      ),
    });
  };

  const scaleSelected = (delta: number) => {
    if (!selectedUid) return;
    audioEngine.playTap();
    onSaveStudio({
      ...studioState,
      placements: studioState.placements.map((p) =>
        p.uid === selectedUid
          ? { ...p, scale: Math.min(1.8, Math.max(0.6, Number((p.scale + delta).toFixed(2)))) }
          : p
      ),
    });
  };

  const removeSelected = () => {
    if (!selectedUid) return;
    audioEngine.playTap();
    const remaining = studioState.placements.filter((p) => p.uid !== selectedUid);
    setSelectedUid(remaining[0]?.uid ?? null);
    onSaveStudio({ ...studioState, placements: remaining });
  };

  const exportPostcard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Paint background matching selected theme
    const grad = ctx.createLinearGradient(0, 0, 0, 540);
    if (studioState.backgroundId === 'lagoon') {
      grad.addColorStop(0, '#D2ECEF');
      grad.addColorStop(0.55, '#6EC2BA');
      grad.addColorStop(1, '#3A938B');
    } else if (studioState.backgroundId === 'atelier') {
      grad.addColorStop(0, '#FAF2E4');
      grad.addColorStop(0.68, '#E5C49B');
      grad.addColorStop(1, '#CFA478');
    } else {
      grad.addColorStop(0, '#DDF0EE');
      grad.addColorStop(0.58, '#A5D2A7');
      grad.addColorStop(1, '#82B987');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Draw stylized origami diamonds & labels
    for (const p of studioState.placements) {
      const ch = getCharmById(p.charmId);
      const cx = (p.xPercent / 100) * 960;
      const cy = (p.yPercent / 100) * 540;
      const r = 34 * p.scale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = ch.color;
      ctx.strokeStyle = ch.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2C2825';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ch.nameIt, 0, r + 18);
      ctx.restore();
    }

    ctx.fillStyle = '#2C2825';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText("L'Isola di Carta di Yumo", 28, 42);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `isola_origami_yumo_${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    setExportMessage('Cartolina PNG salvata!');
  };

  return (
    <section className="paper-card game-stage">
      <div className="game-stage__head">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{ background: 'linear-gradient(145deg, #C792F5 0%, #8351BC 100%)' }}
            aria-hidden="true"
          >
            🎨
          </span>
          <div>
            <div className="game-stage__eyebrow">Premio Creativo · 折纸作品画室</div>
            <h2 className="game-stage__title">Atelier Origami di Yumo</h2>
          </div>
        </div>

        <div className="game-stage__tools">
          {(['meadow', 'atelier', 'lagoon'] as const).map((bg) => (
            <button
              key={bg}
              type="button"
              className={`level-pill ${studioState.backgroundId === bg ? 'level-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                onSaveStudio({ ...studioState, backgroundId: bg });
              }}
            >
              {bg === 'meadow' ? '🌿 Prato' : bg === 'atelier' ? '🎨 Atelier' : '⛵ Laguna'}
            </button>
          ))}
          <button type="button" className="btn btn--primary btn--sm" onClick={exportPostcard}>
            📸 Salva Cartolina
          </button>
          <button type="button" className="btn btn--soft btn--sm" onClick={onBack}>
            ← 返回地图
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="success-banner">
          <span>✨ {exportMessage}</span>
        </div>
      )}

      <div className="studio-layout">
        <div>
          <div
            ref={canvasRef}
            className={`studio-canvas studio-canvas--${studioState.backgroundId}`}
            onPointerMove={handleCanvasPointerMove}
          >
            {studioState.placements.map((p) => {
              const charm = getCharmById(p.charmId);
              const isSel = selectedUid === p.uid;
              return (
                <button
                  key={p.uid}
                  type="button"
                  className={`studio-charm-node ${isSel ? 'studio-charm-node--selected' : ''}`}
                  style={{
                    left: `${p.xPercent}%`,
                    top: `${p.yPercent}%`,
                    transform: `translate(-50%, -50%) scale(${p.scale})`,
                  }}
                  onPointerDown={() => setSelectedUid(p.uid)}
                  onClick={() => setSelectedUid(p.uid)}
                >
                  <CharmSvg charm={charm} size={58} />
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
              Trascina un origami sulla tela oppure usa i tasti:
            </span>
            <button type="button" className="btn btn--soft btn--sm" onClick={() => scaleSelected(0.15)}>
              ➕ Più grande
            </button>
            <button type="button" className="btn btn--soft btn--sm" onClick={() => scaleSelected(-0.15)}>
              ➖ Più piccolo
            </button>
            <button type="button" className="btn btn--soft btn--sm" onClick={removeSelected}>
              🗑️ Togli selezionato
            </button>
          </div>
        </div>

        <aside className="paper-card paper-card--warm" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ fontSize: '1.08rem' }}>
            Collezione ({unlockedCharmIds.length}/{ORIGAMI_CHARMS.length})
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            Tocca un origami sbloccato per aggiungerlo alla tua scena!
          </p>
          <div className="studio-tray">
            {ORIGAMI_CHARMS.map((ch) => {
              const unlocked = unlockedCharmIds.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!unlocked}
                  className={`charm-tile ${unlocked ? '' : 'charm-tile--locked'}`}
                  onClick={() => unlocked && addCharm(ch.id)}
                  title={`${ch.nameIt} · ${ch.nameZh}`}
                >
                  <CharmSvg charm={ch} size={36} />
                  <span>{unlocked ? ch.nameIt.split(' ')[0] : '🔒'}</span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
};
