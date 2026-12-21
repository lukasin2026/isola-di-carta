import React, { useState } from 'react';
import type {
  BilingualHint,
  Level,
  MappaLampo,
  ModuleId,
  SchoolSubject,
  TermGlossaryEntry,
} from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { DizionarioModal } from './DizionarioModal';
import { GlossaryPopover } from './GlossaryText';
import type { GlossaryMatchEntry } from './GlossaryText';
import { MappaFlipDeckModal } from './MappaFlipDeckModal';
import type { DizionarioEntry } from '../utils/dizionario';

export type DockMode = 'idle' | 'ready' | 'correct' | 'nudge' | 'custom';

export interface QuestStageShellProps {
  sceneId: string;
  schoolSubject?: SchoolSubject;
  module: ModuleId;
  titleIt: string;
  titleZh: string;
  unitTagZh?: string;
  stageLabel?: string;
  level: Level;
  progressPct: number;
  progressLabel?: string;
  sessionCombo?: number;
  layout?: 'split' | 'wide';
  bgmPlaying?: boolean;
  onToggleBgm?: () => void;
  ttsRate?: 0.78 | 0.88;
  onToggleTtsRate?: () => void;
  onBack?: () => void;
  onSpeak?: () => void;
  onSpeakText?: (text: string) => void;
  hint?: BilingualHint;
  usedHint?: boolean;
  onHintToggle?: (open: boolean) => void;
  mappaLampo?: MappaLampo;
  glossary?: GlossaryMatchEntry[];
  dizionarioEntries?: DizionarioEntry[];
  allDizionarioEntries?: DizionarioEntry[];
  onSelectTerm?: (entry: TermGlossaryEntry) => void;
  activeGlossary?: TermGlossaryEntry | null;
  onCloseGlossary?: () => void;
  onOpenRule?: () => void;
  onOpenOwlGuide?: () => void;
  dockMode?: DockMode;
  dockMessageIt?: string;
  dockMessageZh?: string;
  dockPrimaryLabel?: string;
  dockPrimaryDisabled?: boolean;
  onDockPrimary?: () => void;
  dockSecondaryLabel?: string;
  onDockSecondary?: () => void;
  dockRightSlot?: React.ReactNode;
  leftPane?: React.ReactNode;
  rightPane?: React.ReactNode;
  children?: React.ReactNode;
}

function getZoneBackdrop(module: ModuleId, schoolSubject?: SchoolSubject): string {
  if (schoolSubject === 'antologia' || module === 'faro' || module === 'voce') {
    return './assets/world3d/road_zone_3_wonder.webp';
  }
  if (schoolSubject === 'scienze' || module === 'parole') {
    return './assets/world3d/road_zone_2_wonder.webp';
  }
  return './assets/world3d/road_zone_1_wonder.webp';
}

const BURST_ANGLES = [0, 40, 80, 120, 160, 200, 240, 280, 320];

export const QuestStageShell: React.FC<QuestStageShellProps> = ({
  schoolSubject,
  module,
  titleIt,
  titleZh,
  unitTagZh,
  stageLabel,
  level,
  progressPct,
  progressLabel,
  sessionCombo = 0,
  layout = 'split',
  bgmPlaying = false,
  onToggleBgm,
  ttsRate = 0.88,
  onToggleTtsRate,
  onBack,
  onSpeak,
  onSpeakText,
  hint,
  onHintToggle,
  mappaLampo,
  glossary,
  dizionarioEntries,
  allDizionarioEntries,
  onSelectTerm,
  activeGlossary,
  onCloseGlossary,
  onOpenRule,
  onOpenOwlGuide,
  dockMode = 'idle',
  dockMessageIt,
  dockMessageZh,
  dockPrimaryLabel = 'VERIFICA',
  dockPrimaryDisabled = false,
  onDockPrimary,
  dockSecondaryLabel,
  onDockSecondary,
  dockRightSlot,
  leftPane,
  rightPane,
  children,
}) => {
  const [hintOpen, setHintOpen] = useState(false);
  const [mappaOpen, setMappaOpen] = useState(false);
  const [mappaSeen, setMappaSeen] = useState(false);
  const [dizOpen, setDizOpen] = useState(false);

  const clampedPct = Math.max(8, Math.min(100, Math.round(progressPct)));
  const backdropUrl = getZoneBackdrop(module, schoolSubject);

  const handleToggleHint = () => {
    const next = !hintOpen;
    if (next) audioEngine.playHint();
    else audioEngine.playTap();
    setHintOpen(next);
    onHintToggle?.(next);
  };

  const handleOpenMappa = () => {
    audioEngine.playFlipCard();
    setMappaSeen(true);
    setMappaOpen(true);
  };

  const owlDefaultSpeech =
    dockMode === 'correct'
      ? dockMessageIt || 'Ottimo lavoro! Continua così! 🎉'
      : dockMode === 'nudge'
      ? dockMessageIt || 'Ci sei quasi! Riprova con calma.'
      : dockMode === 'ready'
      ? dockMessageIt || 'Pronta? Premi VERIFICA!'
      : dockMessageIt || 'Chiedi al Gufo se hai dubbi!';

  const showCombo = sessionCombo >= 2;

  return (
    <div className="quest-shell">
      <div className="quest-shell__bg-layer" aria-hidden="true">
        <div
          className="quest-shell__backdrop"
          style={{ backgroundImage: `url('${backdropUrl}')` }}
        />
        <div className="quest-shell__scrim" />
      </div>

      {/* Top HUD */}
      <header className="quest-hud no-print">
        <div className="quest-hud__left">
          <button
            type="button"
            className="btn-back-3d quest-hud__back"
            aria-label="返回 3D 路线图"
            onClick={() => {
              audioEngine.playTap();
              onBack?.();
            }}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
              <path d="M9 12h10" />
            </svg>
          </button>
          <div className="quest-hud__stage-meta">
            <span className="quest-hud__stage-num">{stageLabel ?? level}</span>
            <span className="quest-hud__stage-title" title={`${titleIt} · ${titleZh}`}>
              {unitTagZh || titleZh}
            </span>
          </div>
        </div>

        <div className="quest-hud__center">
          <div className="duo-progress" role="progressbar" aria-valuenow={clampedPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="duo-progress__track">
              <div className="duo-progress__fill" style={{ width: `${clampedPct}%` }}>
                <span className="duo-progress__shine" />
                <span className="duo-progress__star" aria-hidden="true">★</span>
              </div>
            </div>
            {(progressLabel || showCombo) && (
              <div className="duo-progress__meta">
                {progressLabel && <span className="duo-progress__count">{progressLabel}</span>}
                {showCombo && (
                  <span className="duo-combo-pill">🔥 x{sessionCombo}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="quest-hud__right">
          {mappaLampo && (
            <button
              type="button"
              className={`quest-tool-pill quest-tool-pill--map ${!mappaSeen ? 'quest-tool-pill--unread' : ''}`}
              onClick={handleOpenMappa}
              aria-label="打开闪电导图翻转卡"
              title="🗺️ 闪电导图翻转卡"
            >
              <span>🗺️</span>
              <span className="quest-tool-pill__txt">导图</span>
            </button>
          )}
          {dizionarioEntries && (
            <button
              type="button"
              className={`quest-tool-pill quest-tool-pill--dict ${dizOpen ? 'quest-tool-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                onCloseGlossary?.();
                setDizOpen(true);
              }}
              aria-label="打开双语词典 Dizionario"
              title="📖 Dizionario · 双语词典"
            >
              <span>📖</span>
              <span className="quest-tool-pill__txt">Dizionario</span>
              {dizionarioEntries.length > 0 && (
                <span className="quest-tool-pill__count">{dizionarioEntries.length}</span>
              )}
            </button>
          )}
          {hint && (
            <button
              type="button"
              className={`quest-tool-pill quest-tool-pill--hint ${hintOpen ? 'quest-tool-pill--active' : ''}`}
              onClick={handleToggleHint}
              aria-label="中文提示"
              aria-expanded={hintOpen}
              title="中文提示"
            >
              <span>💡</span>
            </button>
          )}
          {onSpeak && (
            <button
              type="button"
              className="quest-tool-pill quest-tool-pill--tts"
              onClick={onSpeak}
              aria-label="朗读题目"
              title="朗读题目"
            >
              <span>🔊</span>
            </button>
          )}
          {onToggleTtsRate && (
            <button
              type="button"
              className={`quest-tool-pill quest-tool-pill--speed ${ttsRate === 0.78 ? 'quest-tool-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                onToggleTtsRate();
              }}
              aria-label={ttsRate === 0.78 ? '当前慢速，点击切回正常语速' : '点击切换慢速女老师朗读'}
              title={ttsRate === 0.78 ? '慢速女老师 (0.85x) · 点此切回 1x' : '正常语速 (1.0x) · 点此切换慢速'}
            >
              <span>{ttsRate === 0.78 ? '🐢' : '🗣️'}</span>
              <span className="quest-tool-pill__txt">{ttsRate === 0.78 ? '慢速' : '1x'}</span>
            </button>
          )}
          {onOpenRule && (
            <button
              type="button"
              className="quest-tool-pill quest-tool-pill--rule"
              onClick={() => {
                audioEngine.playTap();
                onOpenRule();
              }}
              aria-label="规则说明"
              title="规则说明"
            >
              <span>?</span>
            </button>
          )}
          {onToggleBgm && (
            <button
              type="button"
              className={`quest-tool-pill quest-tool-pill--bgm ${bgmPlaying ? 'quest-tool-pill--active' : ''}`}
              onClick={onToggleBgm}
              aria-label={bgmPlaying ? '关闭背景音乐' : '开启背景音乐'}
              title={bgmPlaying ? '背景音乐：开' : '背景音乐：关'}
            >
              <span>{bgmPlaying ? '🎵' : '🔇'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Hint floating popover */}
      {hintOpen && hint && (
        <div className="quest-popover-layer no-print" onClick={() => setHintOpen(false)}>
          <div
            className="quest-hint-popover"
            role="status"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="quest-hint-popover__head">
              <strong>🐼 中文小提示</strong>
              <div className="quest-hint-popover__actions">
                <button
                  type="button"
                  className="btn btn--scaffold btn--sm"
                  onClick={() => {
                    audioEngine.unlock();
                    ttsService.speakChinese(hint.zhSummary, undefined, 'gentle');
                  }}
                >
                  🔊 听女老师讲解
                </button>
                <button
                  type="button"
                  className="quest-mini-close"
                  aria-label="收起提示"
                  onClick={() => setHintOpen(false)}
                >
                  ✕
                </button>
              </div>
            </div>
            <p className="quest-hint-popover__text">{hint.zhSummary}</p>
            {hint.keyWords.length > 0 && (
              <div className="scaffold-chips">
                {hint.keyWords.map((kw) => (
                  <span key={kw.it} className="scaffold-chip">
                    <strong>{kw.it}</strong> = {kw.zh}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Stage Body */}
      <div className={`quest-body quest-body--${layout}`}>
        {layout === 'split' ? (
          <div className="quest-split-grid">
            <div className="quest-split-grid__left">{leftPane}</div>
            <div className="quest-split-grid__right">{rightPane}</div>
          </div>
        ) : (
          <div className="quest-wide-board">{children}</div>
        )}
      </div>

      {/* Floating Term Glossary Card above dock */}
      {activeGlossary && onCloseGlossary && (
        <div className="quest-glossary-float no-print">
          <GlossaryPopover
            entry={activeGlossary}
            onSpeak={onSpeakText ?? onSpeak}
            onOpenDizionario={
              dizionarioEntries
                ? () => {
                    audioEngine.playTap();
                    onCloseGlossary();
                    setDizOpen(true);
                  }
                : undefined
            }
            onClose={onCloseGlossary}
          />
        </div>
      )}

      {/* Sticky Bottom Duolingo × Wonder Action Dock */}
      <footer className={`quest-dock quest-dock--${dockMode} no-print`}>
        {dockMode === 'correct' && (
          <div className="quest-celebration-burst" aria-hidden="true">
            {BURST_ANGLES.map((deg, idx) => (
              <span
                key={deg}
                className="quest-burst-star"
                style={
                  {
                    '--burst-angle': `${deg}deg`,
                    '--burst-delay': `${idx * 0.03}s`,
                  } as React.CSSProperties
                }
              >
                {idx % 2 === 0 ? '★' : '✦'}
              </span>
            ))}
          </div>
        )}

        <div className="quest-dock__inner">
          <button
            type="button"
            className={`quest-dock__owl ${dockMode === 'correct' ? 'quest-dock__owl--jump' : ''}`}
            onClick={() => {
              audioEngine.playHint();
              onOpenOwlGuide?.();
            }}
            aria-label="问猫头鹰博士获取一步步提示"
          >
            <img
              src="./assets/world3d/hero_owl_wonder.webp"
              alt="Gufo Wonder"
              className="quest-dock__owl-img"
              draggable={false}
            />
            <span className="quest-dock__owl-badge">问博士</span>
          </button>

          <div className={`quest-dock__speech quest-dock__speech--${dockMode}`}>
            <span className="quest-dock__speech-it">{owlDefaultSpeech}</span>
            {dockMessageZh && (
              <span className="quest-dock__speech-zh">{dockMessageZh}</span>
            )}
          </div>

          <div className="quest-dock__actions">
            {dockSecondaryLabel && onDockSecondary && (
              <button
                type="button"
                className="duo-btn duo-btn--ghost"
                onClick={() => {
                  audioEngine.playTap();
                  onDockSecondary();
                }}
              >
                {dockSecondaryLabel}
              </button>
            )}
            {dockRightSlot}
            {!dockRightSlot && (
              <button
                type="button"
                className={`duo-btn ${
                  dockMode === 'nudge'
                    ? 'duo-btn--amber'
                    : dockPrimaryDisabled
                    ? 'duo-btn--disabled'
                    : 'duo-btn--green'
                }`}
                disabled={dockPrimaryDisabled}
                onClick={dockPrimaryDisabled ? undefined : onDockPrimary}
              >
                {dockPrimaryLabel}
              </button>
            )}
          </div>
        </div>
      </footer>

      {mappaOpen && mappaLampo && (
        <MappaFlipDeckModal
          mappa={mappaLampo}
          glossary={glossary}
          onSelectTerm={onSelectTerm}
          onSpeak={onSpeakText ?? onSpeak}
          onClose={() => setMappaOpen(false)}
        />
      )}

      {dizOpen && dizionarioEntries && (
        <DizionarioModal
          questEntries={dizionarioEntries}
          allEntries={allDizionarioEntries ?? dizionarioEntries}
          schoolSubject={schoolSubject}
          onSpeak={onSpeakText ?? onSpeak}
          onClose={() => setDizOpen(false)}
        />
      )}
    </div>
  );
};
