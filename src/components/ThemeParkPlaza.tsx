import React, { useMemo, useState } from 'react';
import type { ChallengePavilionId, StageEntry } from '../data/adventureMap';
import {
  buildSeasonStageMap,
  type AdventureSeason,
} from '../data/seasons';
import { audioEngine } from '../services/audioEngine';
import type { MoodOption, Quest, UserProfile } from '../types/curriculum';
import { PieghettaAvatar } from './PieghettaAvatar';

interface ThemeParkPlazaProps {
  allQuests: Quest[];
  currentSeason: AdventureSeason;
  bonusQuests: Quest[];
  archivedSeasons: AdventureSeason[];
  activeAutoSeason: AdventureSeason;
  isViewingArchived: boolean;
  onSelectArchivedSeason: (seasonId: string) => void;
  onReturnToActiveSeason: () => void;
  profile: UserProfile;
  dailyGoal: number;
  todayCompletedCount: number;
  bgmPlaying: boolean;
  syncState: 'ok' | 'pending' | 'unconfigured';
  pendingCount: number;
  onSelectMood: (mood: MoodOption) => void;
  onEnterTierOnRoadmap: (focusStageNumber: number) => void;
  onStartQuest: (quest: Quest) => void;
  onOpenPavilion: (id: ChallengePavilionId) => void;
  onOpenOverview: () => void;
  onToggleBgm: () => void;
  onOpenParent: () => void;
}

const MOOD_ITEMS: Array<{ id: MoodOption; icon: string; zh: string }> = [
  { id: 'serena', icon: '☀️', zh: '平静' },
  { id: 'curiosa', icon: '✨', zh: '好奇' },
  { id: 'stanca', icon: '☁️', zh: '有点累' },
];

export const ThemeParkPlaza: React.FC<ThemeParkPlazaProps> = ({
  allQuests,
  currentSeason,
  bonusQuests,
  archivedSeasons,
  activeAutoSeason,
  isViewingArchived,
  onSelectArchivedSeason,
  onReturnToActiveSeason,
  profile,
  dailyGoal,
  todayCompletedCount,
  bgmPlaying,
  syncState,
  pendingCount,
  onSelectMood,
  onEnterTierOnRoadmap,
  onStartQuest,
  onOpenPavilion,
  onOpenOverview,
  onToggleBgm,
  onOpenParent,
}) => {
  const [moodOpen, setMoodOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const ADVENTURE_WORLDS = currentSeason.worlds;
  const THEME_TIERS = currentSeason.tiers;

  const completedSet = useMemo(() => new Set(profile.completedQuestIds), [profile.completedQuestIds]);

  const { stages, worldStagesMap } = useMemo(
    () => buildSeasonStageMap(currentSeason, allQuests, bonusQuests),
    [currentSeason, allQuests, bonusQuests]
  );

  const seasonDone = useMemo(
    () => stages.filter((s) => completedSet.has(s.quest.id)).length,
    [stages, completedSet]
  );

  const unlockedCrests = useMemo(() => {
    let count = 0;
    for (const w of ADVENTURE_WORLDS) {
      const ws = worldStagesMap.get(w.id) ?? [];
      if (ws.length > 0 && ws.every((s) => completedSet.has(s.quest.id))) {
        count += 1;
      }
    }
    return count;
  }, [ADVENTURE_WORLDS, worldStagesMap, completedSet]);

  const nextStage: StageEntry | undefined = useMemo(
    () => stages.find((s) => !completedSet.has(s.quest.id)) ?? stages[0],
    [stages, completedSet]
  );

  const activeTierId = useMemo(() => {
    const targetWorld = nextStage?.worldId ?? ADVENTURE_WORLDS[0]?.id ?? 'world_1';
    return THEME_TIERS.find((t) => t.worldIds.includes(targetWorld))?.id ?? 'tier_1';
  }, [nextStage, ADVENTURE_WORLDS, THEME_TIERS]);

  const activeMood =
    MOOD_ITEMS.find((m) => m.id === profile.lastMood) ?? MOOD_ITEMS[0];

  return (
    <div className="plaza-root" data-view="theme-park-plaza">
      {/* Unified Wonder 3D Diorama Backdrop */}
      <img
        src="./assets/world3d/plaza_wonder.webp"
        alt="L'Isola di Carta Wonder 3D Theme Park Plaza"
        className="plaza-backdrop-img"
      />

      {/* Ambient drifting paper clouds & sunlit sparkles */}
      <div className="sky-ambient" aria-hidden="true">
        <span className="sky-cloud sky-cloud--a" />
        <span className="sky-cloud sky-cloud--b" />
        <span className="sky-sparkle sky-sparkle--1">✦</span>
        <span className="sky-sparkle sky-sparkle--2">✦</span>
        <span className="sky-sparkle sky-sparkle--3">✦</span>
      </div>

      {/* Top Floating Sky HUD */}
      <header className="world3d-hud no-print">
        <div className="world3d-hud__left">
          <div className="hud-profile-pill">
            <PieghettaAvatar
              mood={profile.lastMood === 'stanca' ? 'encouraging' : 'happy'}
              size={38}
            />
            <div className="hud-profile-pill__info">
              <div className="hud-profile-pill__name">
                <strong>Yumo</strong>
                <span className="hud-stat-chip">
                  ⭐ {seasonDone}/{stages.length}
                </span>
                <span className="hud-stat-chip hud-stat-chip--gold">
                  🏅 {unlockedCrests}/{ADVENTURE_WORLDS.length}
                </span>
              </div>
              <div className="hud-profile-pill__sub">
                <span>🌿 今日 {todayCompletedCount}/{dailyGoal}</span>
                <button
                  type="button"
                  className="hud-mood-btn"
                  onClick={() => {
                    audioEngine.playTap();
                    setMoodOpen((v) => !v);
                  }}
                >
                  {activeMood.icon} {activeMood.zh} ▾
                </button>
              </div>
            </div>
          </div>

          {moodOpen && (
            <div className="hud-mood-popover" role="menu">
              {MOOD_ITEMS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`hud-mood-option ${
                    profile.lastMood === m.id ? 'hud-mood-option--active' : ''
                  }`}
                  onClick={() => {
                    audioEngine.playTap();
                    onSelectMood(m.id);
                    setMoodOpen(false);
                  }}
                >
                  {m.icon} {m.zh}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="world3d-hud__center">
          <div className="plaza-welcome-banner">
            ✨ 星语惊奇花之王国 · 点击任意 3D 主题馆出发
          </div>
        </div>

        <div className="world3d-hud__right">
          <button
            type="button"
            className="sky-tool-btn"
            onClick={() => {
              audioEngine.playTap();
              onOpenOverview();
            }}
            title={`打开 ${stages.length} 关全景进度表`}
          >
            <span className="sky-tool-btn__ico">📋</span>
            <span>{stages.length}关表</span>
          </button>

          <button
            type="button"
            data-bgm-toggle="true"
            className={`sky-tool-btn ${bgmPlaying ? 'sky-tool-btn--on' : ''}`}
            onClick={onToggleBgm}
            title={bgmPlaying ? '关闭背景音乐' : '开启岛屿音乐'}
          >
            <span className="sky-tool-btn__ico">{bgmPlaying ? '🎵' : '🔇'}</span>
            <span>{bgmPlaying ? '音乐开' : '音乐'}</span>
          </button>

          <span
            className="sky-tool-btn sky-tool-btn--status"
            title={
              syncState === 'ok'
                ? 'Google Drive 已同步'
                : syncState === 'pending'
                ? `待同步 ${pendingCount} 条`
                : '本地存储中'
            }
          >
            <span
              className={`sync-dot ${
                syncState === 'ok'
                  ? 'sync-dot--ok'
                  : syncState === 'pending'
                  ? 'sync-dot--pending'
                  : 'sync-dot--off'
              }`}
            />
            <span>{syncState === 'ok' ? 'Drive' : syncState === 'pending' ? `${pendingCount}` : '本地'}</span>
          </span>

          <button
            type="button"
            className="sky-tool-btn"
            onClick={() => {
              audioEngine.playTap();
              onOpenParent();
            }}
          >
            <span className="sky-tool-btn__ico">🔒</span>
            <span>家长</span>
          </button>
        </div>
      </header>

      {/* Active Season Status & Discreet Completed-Season Archive Strip */}
      <div className="plaza-season-strip no-print">
        <span className="plaza-season-pill">
          <span>{currentSeason.badgeIcon}</span>
          <span>
            {currentSeason.titleZh}（{seasonDone}/{stages.length}）
          </span>
        </span>
        {isViewingArchived && (
          <button
            type="button"
            className="season-return-btn"
            onClick={() => {
              audioEngine.playTap();
              onReturnToActiveSeason();
            }}
          >
            ✨ 返回第 {activeAutoSeason.seasonNumber} 季新课程 →
          </button>
        )}
        {!isViewingArchived && archivedSeasons.length === 1 && (
          <button
            type="button"
            className="plaza-archive-pill"
            onClick={() => {
              audioEngine.playTap();
              onSelectArchivedSeason(archivedSeasons[0].id);
            }}
          >
            🏆 已通关旧季档案（第 {archivedSeasons[0].seasonNumber} 季 · {archivedSeasons[0].questIds.length}/{archivedSeasons[0].questIds.length}）
          </button>
        )}
        {!isViewingArchived && archivedSeasons.length > 1 && (
          <div className="plaza-archive-wrap">
            <button
              type="button"
              className="plaza-archive-pill"
              aria-expanded={archiveOpen}
              onClick={() => {
                audioEngine.playTap();
                setArchiveOpen((v) => !v);
              }}
            >
              <span>🏆 已通关旧季档案（{archivedSeasons.length} 季）</span>
              <span>{archiveOpen ? '▴' : '▾'}</span>
            </button>
            {archiveOpen && (
              <div className="plaza-archive-popover" role="menu">
                {archivedSeasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="plaza-archive-pill"
                    onClick={() => {
                      audioEngine.playTap();
                      setArchiveOpen(false);
                      onSelectArchivedSeason(s.id);
                    }}
                  >
                    <span>🏆 第 {s.seasonNumber} 季 · {s.titleZh}</span>
                    <span>{s.questIds.length}/{s.questIds.length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sky Floating Special Portals (matching HongEn top flying balloons/dragons) */}
      <div className="plaza-sky-portals no-print">
        <button
          type="button"
          className="sky-portal sky-portal--left"
          onClick={() => {
            audioEngine.playTap();
            onOpenPavilion('studio');
          }}
        >
          <span className="sky-portal__emoji">🎨</span>
          <span className="sky-portal__bubble">
            <strong>折纸工坊</strong>
            <small>已收藏 {profile.unlockedCharmIds.length} 枚</small>
          </span>
        </button>

        <button
          type="button"
          className="sky-portal sky-portal--right"
          onClick={() => {
            audioEngine.playTap();
            onOpenPavilion('voce');
          }}
        >
          <span className="sky-portal__emoji">🌳</span>
          <span className="sky-portal__bubble">
            <strong>心声树洞</strong>
            <small>自由口语表达馆</small>
          </span>
        </button>
      </div>

      {/* 3 Interactive 3D Landmark Hotspots */}
      <div className="plaza-hotspots">
        {THEME_TIERS.map((tier) => {
          const tierStages = tier.worldIds.flatMap((wid) => worldStagesMap.get(wid) ?? []);
          const tierDone = tierStages.filter((s) => completedSet.has(s.quest.id)).length;
          const isTierAllDone = tierStages.length > 0 && tierDone === tierStages.length;
          const isCurrentActive = tier.id === activeTierId;
          const tierNextStage =
            tierStages.find((s) => !completedSet.has(s.quest.id)) ?? tierStages[0];

          return (
            <button
              key={tier.id}
              type="button"
              data-tier-id={tier.id}
              className={`plaza-tier ${isCurrentActive ? 'plaza-tier--active' : ''} ${
                isTierAllDone ? 'plaza-tier--complete' : ''
              }`}
              style={
                {
                  '--tier-x': `${tier.anchorXPercent}%`,
                  '--tier-accent': tier.accentColor,
                  '--tier-gradient': tier.badgeGradient,
                } as React.CSSProperties
              }
              onClick={() => {
                audioEngine.playTap();
                onEnterTierOnRoadmap(tierNextStage?.stageNumber ?? tier.startStage);
              }}
            >
              {/* Glowing golden pedestal ring */}
              <span className="plaza-tier__halo" aria-hidden="true" />

              {/* Wonder Owl Hero standing next to current active landmark */}
              {isCurrentActive && (
                <span className="plaza-tier__mascot">
                  <img
                    src="./assets/world3d/hero_owl_wonder.webp"
                    alt="Wonder Owl Hero"
                    className="plaza-tier__mascot-img"
                  />
                </span>
              )}

              {/* HongEn-inspired dual-color 3D curved nameplate */}
              <span className="plaza-tier__plate">
                <span className="plaza-tier__ribbon">
                  {isTierAllDone ? '👑 ' : ''}
                  {tier.titleZh}
                </span>
                <span className="plaza-tier__range">
                  {tier.stageRangeLabel} 关 · 已点亮 {tierDone}/{tierStages.length}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Center Quick Launch Bar */}
      <div className="plaza-bottom-cta no-print">
        {nextStage && (
          <button
            type="button"
            className="btn-3d btn-3d--hero"
            onClick={() => {
              audioEngine.playTap();
              onStartQuest(nextStage.quest);
            }}
          >
            {seasonDone >= stages.length
              ? `👑 第 ${currentSeason.seasonNumber} 季全通关！重温第 1 关 →`
              : `🦉 继续第 ${nextStage.stageNumber} 关 · ${nextStage.quest.titleIt} →`}
          </button>
        )}
        <button
          type="button"
          className="btn-3d btn-3d--rose"
          onClick={() => {
            audioEngine.playTap();
            onOpenPavilion('scuola_media');
          }}
        >
          📚 初一学科复习馆
        </button>
        <button
          type="button"
          className="btn-3d btn-3d--sky"
          onClick={() => {
            audioEngine.playTap();
            onEnterTierOnRoadmap(nextStage?.stageNumber ?? 1);
          }}
        >
          🗺️ 全景路线图 →
        </button>
      </div>
    </div>
  );
};
