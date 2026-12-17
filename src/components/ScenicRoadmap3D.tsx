import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHALLENGE_PAVILIONS,
  SUBSKILL_ICON_MAP,
  stripZhNote,
} from '../data/adventureMap';
import type { ChallengePavilionId, StageEntry } from '../data/adventureMap';
import {
  buildSeasonStageMap,
  type AdventureSeason,
} from '../data/seasons';
import { audioEngine } from '../services/audioEngine';
import type { AttemptRecord, MoodOption, Quest, UserProfile } from '../types/curriculum';
import { PieghettaAvatar } from './PieghettaAvatar';

interface ScenicRoadmap3DProps {
  allQuests: Quest[];
  currentSeason: AdventureSeason;
  bonusQuests: Quest[];
  archivedSeasons: AdventureSeason[];
  activeAutoSeason: AdventureSeason;
  isViewingArchived: boolean;
  onSelectArchivedSeason: (seasonId: string) => void;
  onReturnToActiveSeason: () => void;
  profile: UserProfile;
  attempts: AttemptRecord[];
  dailyGoal: number;
  todayCompletedCount: number;
  focusStageNumber?: number;
  navNonce?: number;
  recentlyCompletedId?: string | null;
  bgmPlaying: boolean;
  syncState: 'ok' | 'pending' | 'unconfigured';
  pendingCount: number;
  onOpenPlaza: () => void;
  onSelectMood: (mood: MoodOption) => void;
  onStartQuest: (quest: Quest) => void;
  onOpenPavilion: (id: ChallengePavilionId) => void;
  onOpenOverview: () => void;
  onToggleBgm: () => void;
  onOpenParent: () => void;
}

const STAGE_START_X = 190;
const STAGE_STEP_X = 104;

const MOOD_ITEMS: Array<{ id: MoodOption; icon: string; zh: string }> = [
  { id: 'serena', icon: '☀️', zh: '平静' },
  { id: 'curiosa', icon: '✨', zh: '好奇' },
  { id: 'stanca', icon: '☁️', zh: '有点累' },
];

const MEADOW_DECOR_X = [
  110, 420, 740, 1080, 1450, 1820, 2190, 2550, 2930, 3310, 3690, 4070, 4440, 4820, 5200, 5580,
  5950, 6340,
];

function getStageCoord(idx: number): { x: number; yNorm: number } {
  const x = STAGE_START_X + idx * STAGE_STEP_X;
  const wave = Math.sin(idx * 0.56) * 30 + Math.cos(idx * 0.24) * 14;
  const yNorm = 716 + wave; // 672..760 -> sits cleanly on sunlit lower meadow band
  return { x, yNorm };
}

export const ScenicRoadmap3D: React.FC<ScenicRoadmap3DProps> = ({
  allQuests,
  currentSeason,
  bonusQuests,
  archivedSeasons,
  activeAutoSeason,
  isViewingArchived,
  onSelectArchivedSeason,
  onReturnToActiveSeason,
  profile,
  attempts,
  dailyGoal,
  todayCompletedCount,
  focusStageNumber,
  navNonce,
  recentlyCompletedId,
  bgmPlaying,
  syncState,
  pendingCount,
  onOpenPlaza,
  onSelectMood,
  onStartQuest,
  onOpenPavilion,
  onOpenOverview,
  onToggleBgm,
  onOpenParent,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hasMountedScrollRef = useRef(false);
  const lastNavKeyRef = useRef<string>('');
  const userScrolledRef = useRef(false);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [selectedStageState, setSelectedStageState] = useState<{
    seasonId: string;
    stageNum: number;
  } | null>(null);
  const [worldMenuOpen, setWorldMenuOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);
  const [scrolledState, setScrolledState] = useState<{
    seasonId: string;
    worldIdx: number;
  } | null>(null);

  const selectedStageNum =
    selectedStageState?.seasonId === currentSeason.id ? selectedStageState.stageNum : null;
  const setSelectedStageNum = useCallback(
    (stageNum: number | null) => {
      setSelectedStageState(
        stageNum === null ? null : { seasonId: currentSeason.id, stageNum }
      );
    },
    [currentSeason.id]
  );

  const scrolledWorldIdx =
    scrolledState?.seasonId === currentSeason.id ? scrolledState.worldIdx : null;
  const setScrolledWorldIdx = useCallback(
    (worldIdx: number | null) => {
      setScrolledState(
        worldIdx === null ? null : { seasonId: currentSeason.id, worldIdx }
      );
    },
    [currentSeason.id]
  );

  const ADVENTURE_WORLDS = currentSeason.worlds;

  const completedSet = useMemo(() => new Set(profile.completedQuestIds), [profile.completedQuestIds]);

  const sparkleSet = useMemo(() => {
    const set = new Set<string>();
    for (const a of attempts) {
      if (a.firstTrySuccess && !a.usedChineseHint && a.module !== 'voce') {
        set.add(a.questId);
      }
    }
    return set;
  }, [attempts]);

  const { stages, worldStagesMap } = useMemo(
    () => buildSeasonStageMap(currentSeason, allQuests, bonusQuests),
    [currentSeason, allQuests, bonusQuests]
  );

  const seasonQuests = useMemo(
    () => [...stages.map((s) => s.quest), ...bonusQuests],
    [stages, bonusQuests]
  );

  const totalWidth = useMemo(
    () => Math.max(2160, STAGE_START_X * 2 + Math.max(0, stages.length - 1) * STAGE_STEP_X),
    [stages.length]
  );

  const seasonDone = useMemo(
    () => stages.filter((s) => completedSet.has(s.quest.id)).length,
    [stages, completedSet]
  );

  const unlockedWorlds = useMemo(() => {
    const set = new Set<string>();
    for (const w of ADVENTURE_WORLDS) {
      const ws = worldStagesMap.get(w.id) ?? [];
      if (ws.length > 0 && ws.every((s) => completedSet.has(s.quest.id))) {
        set.add(w.id);
      }
    }
    return set;
  }, [ADVENTURE_WORLDS, worldStagesMap, completedSet]);

  const nextStage: StageEntry | undefined = useMemo(
    () => stages.find((s) => !completedSet.has(s.quest.id)) ?? stages[0],
    [stages, completedSet]
  );

  const targetStageNumber = focusStageNumber ?? nextStage?.stageNumber ?? 1;

  const targetWorldIndex = useMemo(() => {
    const entry = stages.find((s) => s.stageNumber === targetStageNumber);
    return entry?.worldIndex ?? 1;
  }, [stages, targetStageNumber]);

  const activeWorld =
    ADVENTURE_WORLDS.find((w) => w.index === (scrolledWorldIdx ?? targetWorldIndex)) ??
    ADVENTURE_WORLDS[0];

  const scrollToStage = useCallback(
    (stageNum: number, behavior: ScrollBehavior = 'smooth') => {
      const el = scrollRef.current;
      if (!el) return;
      const idx = Math.max(0, stageNum - 1);
      const { x } = getStageCoord(idx);
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const left = Math.max(0, Math.min(maxScroll, x - el.clientWidth * 0.46));
      el.scrollTo({ left, behavior });
    },
    []
  );

  useEffect(() => {
    const navKey = `${currentSeason.id}:${focusStageNumber ?? 'auto'}:${navNonce ?? 0}`;
    const isExplicitNav = navKey !== lastNavKeyRef.current;
    if (isExplicitNav) {
      lastNavKeyRef.current = navKey;
      userScrolledRef.current = false;
    }

    if (!userScrolledRef.current || isExplicitNav) {
      const behavior: ScrollBehavior = hasMountedScrollRef.current ? 'smooth' : 'auto';
      hasMountedScrollRef.current = true;
      // Wait one frame on initial layout so scrollWidth is measured cleanly
      const id = window.requestAnimationFrame(() => {
        scrollToStage(targetStageNumber, behavior);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [currentSeason.id, focusStageNumber, navNonce, targetStageNumber, scrollToStage]);

  const handleTrackScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const centerX = el.scrollLeft + el.clientWidth * 0.48;
    const approxIdx = Math.max(
      0,
      Math.min(stages.length - 1, Math.round((centerX - STAGE_START_X) / STAGE_STEP_X))
    );
    const entry = stages[approxIdx];
    if (entry && entry.worldIndex !== scrolledWorldIdx) {
      setScrolledWorldIdx(entry.worldIndex);
    }
  };

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      userScrolledRef.current = true;
      el.scrollLeft += e.deltaY;
    } else if (Math.abs(e.deltaX) > 2) {
      userScrolledRef.current = true;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const el = scrollRef.current;
    if (!el || e.pointerType === 'touch') return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    const el = scrollRef.current;
    if (!st.active || !el) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 5) {
      st.moved = true;
      userScrolledRef.current = true;
    }
    el.scrollLeft = st.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    if (dragStateRef.current.moved) {
      window.setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 40);
    }
    dragStateRef.current.active = false;
  };

  const roadSvg = useMemo(() => {
    const baseSegments: string[] = [];
    const litSegments: string[] = [];

    for (let i = 0; i < stages.length - 1; i++) {
      const from = getStageCoord(i);
      const to = getStageCoord(i + 1);
      const mx = (from.x + to.x) / 2;
      const seg = `M ${from.x} ${from.yNorm} C ${mx} ${from.yNorm}, ${mx} ${to.yNorm}, ${to.x} ${to.yNorm}`;
      baseSegments.push(seg);
      if (completedSet.has(stages[i].quest.id)) {
        litSegments.push(seg);
      }
    }

    const fullPath = baseSegments.join(' ');
    const litPath = litSegments.join(' ');

    return (
      <svg
        className="roadmap-road-svg"
        viewBox={`0 0 ${totalWidth} 1000`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={fullPath} fill="none" stroke="rgba(20, 92, 34, 0.25)" strokeWidth={48} strokeLinecap="round" />
        <path d={fullPath} fill="none" stroke="#C9823C" strokeWidth={36} strokeLinecap="round" />
        <path d={fullPath} fill="none" stroke="#FFF0C2" strokeWidth={26} strokeLinecap="round" />
        <path
          d={fullPath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.65)"
          strokeWidth={3}
          strokeDasharray="12 14"
          strokeLinecap="round"
        />
        {litPath && (
          <>
            <path d={litPath} fill="none" stroke="#18D6A4" strokeWidth={18} strokeLinecap="round" opacity={0.95} />
            <path d={litPath} fill="none" stroke="#D4FFF2" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
          </>
        )}
      </svg>
    );
  }, [stages, completedSet, totalWidth]);

  const activeMood = MOOD_ITEMS.find((m) => m.id === profile.lastMood) ?? MOOD_ITEMS[0];

  const pavilionStats = useMemo(() => {
    const map = new Map<ChallengePavilionId, { done: number; total: number }>();
    for (const p of CHALLENGE_PAVILIONS) {
      if (!p.matchesQuest) {
        map.set(p.id, { done: profile.unlockedCharmIds.length, total: 24 });
      } else if (p.id === 'scuola_media') {
        const seasonMatched = seasonQuests.filter(p.matchesQuest);
        const matched = seasonMatched.length > 0 ? seasonMatched : allQuests.filter(p.matchesQuest);
        const done = matched.filter((q) => completedSet.has(q.id)).length;
        map.set(p.id, { done, total: matched.length });
      } else {
        const matched = seasonQuests.filter(p.matchesQuest);
        const done = matched.filter((q) => completedSet.has(q.id)).length;
        map.set(p.id, { done, total: matched.length });
      }
    }
    return map;
  }, [allQuests, seasonQuests, completedSet, profile.unlockedCharmIds.length]);

  const selectedEntry = useMemo(
    () =>
      selectedStageNum !== null
        ? stages.find((s) => s.stageNumber === selectedStageNum) ?? null
        : null,
    [selectedStageNum, stages]
  );

  return (
    <div className="roadmap-root" data-view="scenic-roadmap-3d">
      {/* Top Floating Sky HUD */}
      <header className="world3d-hud no-print">
        <div className="world3d-hud__left">
          <button
            type="button"
            className="btn-back-3d"
            aria-label="返回 3D 主题乐园大厅"
            title="返回 3D 主题乐园大厅"
            onClick={() => {
              audioEngine.playTap();
              onOpenPlaza();
            }}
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

          <div className="hud-profile-pill">
            <PieghettaAvatar
              mood={profile.lastMood === 'stanca' ? 'encouraging' : 'happy'}
              size={36}
            />
            <div className="hud-profile-pill__info">
              <div className="hud-profile-pill__name">
                <strong>Yumo</strong>
                <span
                  className={`hud-season-tag ${
                    isViewingArchived ? 'hud-season-tag--archived' : ''
                  }`}
                >
                  第 {currentSeason.seasonNumber} 季{isViewingArchived ? '·档案' : ''}
                </span>
                <span className="hud-stat-chip">
                  ⭐ {seasonDone}/{stages.length}
                </span>
                <span className="hud-stat-chip hud-stat-chip--gold">
                  🏅 {unlockedWorlds.size}/{ADVENTURE_WORLDS.length}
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

        {/* Center HongEn-style World Capsule Switcher */}
        <div className="world3d-hud__center">
          <div className="world-capsule-wrap">
            <button
              type="button"
              className="world-capsule-btn"
              onClick={() => {
                audioEngine.playTap();
                setWorldMenuOpen((v) => !v);
              }}
              aria-expanded={worldMenuOpen}
            >
              <img
                src="./assets/world3d/hero_owl_wonder.webp"
                alt="Wonder Owl"
                className="world-capsule-btn__fox"
              />
              <span className="world-capsule-btn__text">
                <strong>
                  {activeWorld.icon} S{currentSeason.seasonNumber} · W{activeWorld.index} · {activeWorld.titleZh}
                </strong>
                <small>
                  {(() => {
                    const ws = worldStagesMap.get(activeWorld.id) ?? [];
                    const firstNum = ws[0]?.stageNumber ?? (activeWorld.index - 1) * 10 + 1;
                    const lastNum = ws[ws.length - 1]?.stageNumber ?? activeWorld.index * 10;
                    return `${firstNum}–${lastNum} 关`;
                  })()}
                </small>
              </span>
              <span className="world-capsule-btn__caret">{worldMenuOpen ? '▴' : '▾'}</span>
            </button>

            {nextStage && (
              <button
                type="button"
                className="world-locate-next-btn"
                title={`定位当前下一关：第 ${nextStage.stageNumber} 关`}
                onClick={() => {
                  audioEngine.playTap();
                  setWorldMenuOpen(false);
                  userScrolledRef.current = false;
                  scrollToStage(nextStage.stageNumber, 'smooth');
                  setSelectedStageNum(nextStage.stageNumber);
                }}
              >
                🎯 第 {nextStage.stageNumber} 关
              </button>
            )}

            {worldMenuOpen && (
              <div className="world-capsule-menu" role="menu" aria-label="切换地图章节">
                <div className="world-capsule-season-head">
                  <span>
                    {currentSeason.badgeIcon} {currentSeason.titleZh}
                  </span>
                  <span>
                    {seasonDone}/{stages.length} 关
                  </span>
                </div>

                {ADVENTURE_WORLDS.map((w) => {
                  const ws = worldStagesMap.get(w.id) ?? [];
                  const wDone = ws.filter((s) => completedSet.has(s.quest.id)).length;
                  const firstNum = ws[0]?.stageNumber ?? (w.index - 1) * 10 + 1;
                  const lastNum = ws[ws.length - 1]?.stageNumber ?? w.index * 10;
                  const isAll = ws.length > 0 && wDone === ws.length;
                  const isActive = w.id === activeWorld.id;

                  return (
                    <button
                      key={w.id}
                      type="button"
                      className={`world-menu-item ${isActive ? 'world-menu-item--active' : ''}`}
                      onClick={() => {
                        audioEngine.playTap();
                        setWorldMenuOpen(false);
                        setScrolledWorldIdx(w.index);
                        const firstTodo = ws.find((s) => !completedSet.has(s.quest.id));
                        scrollToStage((firstTodo ?? ws[0])?.stageNumber ?? firstNum, 'smooth');
                      }}
                    >
                      <span className="world-menu-item__icon">
                        {isAll ? w.crestIcon : w.icon}
                      </span>
                      <span className="world-menu-item__info">
                        <strong>
                          W{w.index} · {w.titleZh}
                        </strong>
                        <small>
                          第 {firstNum}–{lastNum} 关 · {w.levelRange}
                        </small>
                      </span>
                      <span
                        className={`world-menu-item__count ${
                          isAll ? 'world-menu-item__count--done' : ''
                        }`}
                      >
                        {isAll ? '✓ 满分' : `${wDone}/${ws.length}`}
                      </span>
                    </button>
                  );
                })}

                {(archivedSeasons.length > 0 || isViewingArchived) && (
                  <div className="world-archive-section">
                    {isViewingArchived && (
                      <button
                        type="button"
                        className="world-archive-card world-archive-card--active"
                        onClick={() => {
                          audioEngine.playTap();
                          setWorldMenuOpen(false);
                          setArchiveOpen(false);
                          onReturnToActiveSeason();
                        }}
                      >
                        <span>
                          ✨ 返回第 {activeAutoSeason.seasonNumber} 季 · {activeAutoSeason.titleZh}
                        </span>
                        <span className="world-archive-card__badge">新课程</span>
                      </button>
                    )}

                    {archivedSeasons.length > 0 && (
                      <>
                        <button
                          type="button"
                          className="world-archive-toggle"
                          onClick={() => {
                            audioEngine.playTap();
                            setArchiveOpen((v) => !v);
                          }}
                        >
                          <span>🏆 已通关旧季档案（{archivedSeasons.length}）</span>
                          <span>{archiveOpen ? '▴ 收起' : '▾ 查看'}</span>
                        </button>

                        {archiveOpen && (
                          <div className="world-archive-list">
                            {archivedSeasons.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                className="world-archive-card"
                                onClick={() => {
                                  audioEngine.playTap();
                                  setWorldMenuOpen(false);
                                  setArchiveOpen(false);
                                  onSelectArchivedSeason(s.id);
                                }}
                              >
                                <span>
                                  {s.badgeIcon} 第 {s.seasonNumber} 季 · {s.titleZh}
                                </span>
                                <span className="world-archive-card__badge">
                                  {s.questIds.length}/{s.questIds.length} 👑
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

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
        </div>

        {/* Right Sky Action Icons */}
        <div className="world3d-hud__right">
          <button
            type="button"
            data-bgm-toggle="true"
            className={`sky-tool-btn ${bgmPlaying ? 'sky-tool-btn--on' : ''}`}
            onClick={onToggleBgm}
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

      {/* Left / Right Subtle Panoramic Edge Navigation Arrows */}
      <button
        type="button"
        className="roadmap-edge-arrow roadmap-edge-arrow--left no-print"
        aria-label="向左浏览前序关卡"
        onClick={() => {
          audioEngine.playTap();
          userScrolledRef.current = true;
          scrollRef.current?.scrollBy({ left: -560, behavior: 'smooth' });
        }}
      >
        ‹
      </button>
      <button
        type="button"
        className="roadmap-edge-arrow roadmap-edge-arrow--right no-print"
        aria-label="向右浏览后续关卡"
        onClick={() => {
          audioEngine.playTap();
          userScrolledRef.current = true;
          scrollRef.current?.scrollBy({ left: 560, behavior: 'smooth' });
        }}
      >
        ›
      </button>

      {/* Scrollable 3D Panoramic World */}
      <div
        ref={scrollRef}
        className="roadmap-scroll"
        onScroll={handleTrackScroll}
        onWheel={handleWheelScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('.stage-cube-wrap') === null) {
            setSelectedStageNum(null);
            setWorldMenuOpen(false);
            setMoodOpen(false);
          }
        }}
      >
        <div className="roadmap-world" style={{ width: `${totalWidth}px` }}>
          {/* 3 Seamless Wonder 3D Illustrated Backdrop Zones */}
          <div className="roadmap-zones" aria-hidden="true">
            <div className="roadmap-zone-slot" style={{ left: '1080px' }}>
              <img src="./assets/world3d/road_zone_1_wonder.webp" alt="" className="roadmap-zone-img" />
            </div>
            <div className="roadmap-zone-slot" style={{ left: '3240px' }}>
              <img src="./assets/world3d/road_zone_2_wonder.webp" alt="" className="roadmap-zone-img" />
            </div>
            <div className="roadmap-zone-slot" style={{ left: '5400px' }}>
              <img src="./assets/world3d/road_zone_3_wonder.webp" alt="" className="roadmap-zone-img" />
            </div>
          </div>

          {/* Vector Meadow Flowers & Shrubs to Enrich Transition Margins */}
          <div className="roadmap-meadow-flora" aria-hidden="true">
            {MEADOW_DECOR_X.filter((fx) => fx < totalWidth - 80).map((fx, i) => (
              <span
                key={fx}
                className="meadow-tuft"
                style={{
                  left: `${fx}px`,
                  top: i % 2 === 0 ? '83%' : '86%',
                }}
              >
                {i % 3 === 0 ? '🌼' : i % 3 === 1 ? '🌷' : '☘️'}
              </span>
            ))}
          </div>

          {/* World Boundary Signposts */}
          {ADVENTURE_WORLDS.map((w) => {
            const firstStage = worldStagesMap.get(w.id)?.[0];
            if (!firstStage) return null;
            const { x } = getStageCoord(firstStage.stageNumber - 1);
            return (
              <div
                key={`sign_${w.id}`}
                className="world-signpost"
                style={
                  {
                    left: `${x + 54}px`,
                    '--world-color': w.themeColor,
                  } as React.CSSProperties
                }
              >
                <span>
                  {w.icon} W{w.index} · {w.titleZh}
                </span>
              </div>
            );
          })}

          {/* Smooth 3D Winding Stone Path SVG */}
          {roadSvg}

          {/* 60 Tactile 3D Stage Cubes + Milestone Trophies */}
          {stages.map((entry, idx) => {
            const { x, yNorm } = getStageCoord(idx);
            const isDone = completedSet.has(entry.quest.id);
            const isNext = nextStage?.quest.id === entry.quest.id && !isDone;
            const isSparkle = sparkleSet.has(entry.quest.id);
            const isBloom = recentlyCompletedId === entry.quest.id;
            const isMidChallenge = entry.stageNumber % 10 === 5;
            const isWorldMilestone = entry.isMilestone;
            const isSelected = selectedStageNum === entry.stageNumber;
            const worldMeta =
              ADVENTURE_WORLDS.find((w) => w.id === entry.worldId) ?? ADVENTURE_WORLDS[0];
            const worldCleared = unlockedWorlds.has(entry.worldId);
            const subIcon = SUBSKILL_ICON_MAP[entry.quest.subSkill] ?? '⭐';

            return (
              <React.Fragment key={entry.quest.id}>
                <div
                  className="stage-cube-wrap"
                  style={{
                    left: `${x}px`,
                    top: `${(yNorm / 10).toFixed(2)}%`,
                    zIndex: isSelected ? 40 : isNext ? 26 : 18,
                  }}
                >
                  {/* Floating Pin for Every 5th / 10th Milestone */}
                  {(isMidChallenge || isWorldMilestone) && (
                    <span
                      className={`stage-pin ${
                        isWorldMilestone ? 'stage-pin--gold' : 'stage-pin--indigo'
                      } ${isDone ? 'stage-pin--lit' : ''}`}
                    >
                      {entry.stageNumber}
                    </span>
                  )}

                  {/* Wonder Owl Hero Standing on Active Next Cube */}
                  {isNext && (
                    <>
                      <span className="stage-wonder-aura" aria-hidden="true" />
                      <div className="stage-mascot-stand" aria-hidden="true">
                        <span className="stage-mascot-tag">下一关</span>
                        <img
                          src="./assets/world3d/hero_owl_wonder.webp"
                          alt="Wonder Owl Hero"
                          className="stage-mascot-img"
                        />
                      </div>
                    </>
                  )}

                  {/* Main 3D Stage Cube */}
                  <button
                    type="button"
                    data-stage-num={entry.stageNumber}
                    aria-label={`第 ${entry.stageNumber} 关 ${entry.quest.titleIt} (${
                      isDone ? '已完成' : '未完成'
                    })`}
                    className={[
                      'stage-cube',
                      isDone ? 'stage-cube--done' : 'stage-cube--todo',
                      isNext ? 'stage-cube--next' : '',
                      isMidChallenge ? 'stage-cube--mid' : '',
                      isWorldMilestone ? 'stage-cube--milestone' : '',
                      isSelected ? 'stage-cube--selected' : '',
                      isBloom ? 'stage-cube--bloom' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      {
                        '--world-color': worldMeta.themeColor,
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      if (dragStateRef.current.moved) return;
                      audioEngine.playTap();
                      if (isSelected) {
                        onStartQuest(entry.quest);
                      } else {
                        setSelectedStageNum(entry.stageNumber);
                      }
                    }}
                    onDoubleClick={() => {
                      audioEngine.playTap();
                      onStartQuest(entry.quest);
                    }}
                  >
                    <span className="stage-cube__gloss" aria-hidden="true" />
                    <span className="stage-cube__num">{entry.stageNumber}</span>
                    <span className="stage-cube__icon">{subIcon}</span>

                    {isDone && (
                      <span className="stage-cube__mark">
                        {isSparkle ? '✨' : '⭐'}
                      </span>
                    )}
                  </button>

                  {/* Ground contact shadow */}
                  <span className="stage-cube__shadow" aria-hidden="true" />

                  {/* Selected Stage Preview Popover */}
                  {isSelected && selectedEntry && (
                    <div
                      className="stage-popover"
                      role="dialog"
                      aria-label={`第 ${selectedEntry.stageNumber} 关详情`}
                    >
                      <div className="stage-popover__top">
                        <span className="stage-popover__num">
                          第 {selectedEntry.stageNumber} 关 · {selectedEntry.quest.level}
                        </span>
                        <span
                          className={`stage-popover__status ${
                            isDone ? 'stage-popover__status--done' : ''
                          }`}
                        >
                          {isDone ? (isSparkle ? '✨✅ 独立一次过' : '✅ 已点亮') : '⬜ 待探索'}
                        </span>
                      </div>
                      <div className="stage-popover__zh">
                        {stripZhNote(selectedEntry.quest.titleZh)}
                      </div>
                      <div className="stage-popover__it">{selectedEntry.quest.titleIt}</div>
                      <button
                        type="button"
                        className="btn-3d btn-3d--emerald stage-popover__cta"
                        onClick={() => {
                          audioEngine.playTap();
                          onStartQuest(selectedEntry.quest);
                        }}
                      >
                        {isDone ? '🔁 再玩一次' : '▶ 开始闯关'}
                      </button>
                    </div>
                  )}
                </div>

                {/* 3D Trophy Monument Next to Every 10th Stage */}
                {isWorldMilestone && (
                  <div
                    className={`stage-trophy ${
                      worldCleared ? 'stage-trophy--unlocked' : 'stage-trophy--locked'
                    }`}
                    style={{
                      left: `${x + 48}px`,
                      top: `${((yNorm - 46) / 10).toFixed(2)}%`,
                    }}
                    title={
                      worldCleared
                        ? `已解锁 ${worldMeta.crestNameZh}！`
                        : `全通 W${worldMeta.index} 解锁 ${worldMeta.crestNameZh}`
                    }
                  >
                    <span className="stage-trophy__cup">🏆</span>
                    <span className="stage-trophy__tag">{worldMeta.crestIcon}</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Bottom Floating 3D Challenge Pavilion Dock (with right safe gutter for 3D Gufo) */}
      <nav className="roadmap-dock no-print" aria-label="主题挑战馆快捷坞">
        <button
          type="button"
          className="dock-overview-btn"
          onClick={() => {
            audioEngine.playTap();
            onOpenOverview();
          }}
        >
          <span className="dock-overview-btn__book">📖</span>
          <span className="dock-overview-btn__label">{stages.length}关总表</span>
        </button>

        <div className="dock-pavilions">
          {CHALLENGE_PAVILIONS.map((p) => {
            const stat = pavilionStats.get(p.id) ?? { done: 0, total: 0 };
            return (
              <button
                key={p.id}
                type="button"
                data-pavilion-id={p.id}
                className="dock-pavilion-btn"
                onClick={() => {
                  audioEngine.playTap();
                  onOpenPavilion(p.id);
                }}
              >
                <span
                  className="dock-pavilion-btn__medallion"
                  style={{ background: p.gradient }}
                >
                  <span className="dock-pavilion-btn__icon">{p.icon}</span>
                  <span className="dock-pavilion-btn__badge">
                    {p.id === 'studio' ? `${stat.done}贴` : `${stat.done}/${stat.total}`}
                  </span>
                </span>
                <span className="dock-pavilion-btn__label">{p.titleZh}</span>
              </button>
            );
          })}
        </div>

        {/* Dedicated Safe Gutter for Bottom-Right 3D Gufo Owl */}
        <div className="roadmap-dock__gufo-space" aria-hidden="true" />
      </nav>
    </div>
  );
};
