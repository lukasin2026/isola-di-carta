import React, { useMemo, useState } from 'react';
import {
  ADVENTURE_WORLDS,
  SUBSKILL_ICON_MAP,
  buildStageMap,
  stripZhNote,
} from '../data/adventureMap';
import type { StageEntry } from '../data/adventureMap';
import { audioEngine } from '../services/audioEngine';
import type { AttemptRecord, ModuleId, Quest } from '../types/curriculum';
import { PieghettaAvatar } from './PieghettaAvatar';

interface WorldMapViewProps {
  allQuests: Quest[];
  completedQuestIds: string[];
  attempts: AttemptRecord[];
  recentlyCompletedId?: string | null;
  selectedWorldId: string;
  onSelectWorld: (worldId: string) => void;
  onStartQuest: (quest: Quest) => void;
}

type ViewMode = 'map' | 'overview';
type FilterMode = 'all' | 'todo' | ModuleId;

const SNAKE_COORDS: Array<{ col: number; row: number; x: number; y: number }> = [
  { col: 1, row: 1, x: 104, y: 94 },
  { col: 2, row: 1, x: 294, y: 94 },
  { col: 3, row: 1, x: 484, y: 94 },
  { col: 4, row: 1, x: 674, y: 94 },
  { col: 5, row: 1, x: 864, y: 94 },
  { col: 5, row: 2, x: 864, y: 266 },
  { col: 4, row: 2, x: 674, y: 266 },
  { col: 3, row: 2, x: 484, y: 266 },
  { col: 2, row: 2, x: 294, y: 266 },
  { col: 1, row: 2, x: 104, y: 266 },
];

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  allQuests,
  completedQuestIds,
  attempts,
  recentlyCompletedId,
  selectedWorldId,
  onSelectWorld,
  onStartQuest,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [filter, setFilter] = useState<FilterMode>('all');

  const completedSet = useMemo(() => new Set(completedQuestIds), [completedQuestIds]);

  const sparkleSet = useMemo(() => {
    const set = new Set<string>();
    for (const a of attempts) {
      if (a.firstTrySuccess && !a.usedChineseHint && a.module !== 'voce') {
        set.add(a.questId);
      }
    }
    return set;
  }, [attempts]);

  const { stages, bonusQuests, worldStagesMap } = useMemo(
    () => buildStageMap(allQuests),
    [allQuests]
  );

  const totalStages = stages.length;
  const seasonDone = useMemo(
    () => stages.filter((s) => completedSet.has(s.quest.id)).length,
    [stages, completedSet]
  );
  const seasonPct = totalStages > 0 ? Math.round((seasonDone / totalStages) * 100) : 0;

  const unlockedWorlds = useMemo(() => {
    const set = new Set<string>();
    for (const w of ADVENTURE_WORLDS) {
      const ws = worldStagesMap.get(w.id) ?? [];
      if (ws.length > 0 && ws.every((s) => completedSet.has(s.quest.id))) {
        set.add(w.id);
      }
    }
    return set;
  }, [worldStagesMap, completedSet]);

  const nextStage: StageEntry | undefined = useMemo(
    () => stages.find((s) => !completedSet.has(s.quest.id)) ?? stages[0],
    [stages, completedSet]
  );

  const activeWorld =
    ADVENTURE_WORLDS.find((w) => w.id === selectedWorldId) ?? ADVENTURE_WORLDS[0];
  const activeWorldStages = worldStagesMap.get(activeWorld.id) ?? [];
  const activeWorldDone = activeWorldStages.filter((s) =>
    completedSet.has(s.quest.id)
  ).length;
  const activeWorldCompleted = unlockedWorlds.has(activeWorld.id);

  const matchesFilter = (q: Quest): boolean => {
    if (filter === 'all') return true;
    if (filter === 'todo') return !completedSet.has(q.id);
    return q.module === filter;
  };

  const renderPathSvg = (worldStages: StageEntry[], themeColor: string) => {
    const segments: React.ReactNode[] = [];
    for (let i = 0; i < worldStages.length - 1; i++) {
      const from = SNAKE_COORDS[i];
      const to = SNAKE_COORDS[i + 1];
      if (!from || !to) break;
      const isLit = completedSet.has(worldStages[i].quest.id);
      const d =
        i === 4
          ? `M ${from.x} ${from.y} C 958 ${from.y}, 958 ${to.y}, ${to.x} ${to.y}`
          : `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
      segments.push(
        <path
          key={`seg_${i}`}
          d={d}
          fill="none"
          stroke={isLit ? themeColor : '#CBC3B8'}
          strokeWidth={isLit ? 7 : 5}
          strokeLinecap="round"
          strokeDasharray={isLit ? undefined : '10 9'}
          opacity={isLit ? 0.85 : 0.9}
        />
      );
    }
    return (
      <svg
        className="map-svg-paths"
        viewBox="0 0 1000 360"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {segments}
      </svg>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Season Progress Cockpit */}
      <section className="paper-card season-header">
        <div className="season-header__top">
          <div>
            <div className="season-header__eyebrow">
              Stagione 1 · 第一季星语岛渐进冒险地图（共 {totalStages} 关）
            </div>
            <h2 className="season-header__title">
              已点亮 <strong>{seasonDone}</strong> / {totalStages} 关（{seasonPct}%）
              <span className="crest-counter">
                🏅 章节勋章 {unlockedWorlds.size} / {ADVENTURE_WORLDS.length}
              </span>
            </h2>
          </div>

          {nextStage && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                audioEngine.playTap();
                onStartQuest(nextStage.quest);
              }}
            >
              {seasonDone >= totalStages
                ? `👑 本季全通关！重温第 1 关 →`
                : `🦊 继续第 ${nextStage.stageNumber} 关 · ${nextStage.quest.titleIt} →`}
            </button>
          )}
        </div>

        {/* Season progress bar with world milestones + 80% marker */}
        <div className="season-bar-wrap">
          <div className="season-bar" aria-label={`总进度 ${seasonDone} / ${totalStages}`}>
            <div className="season-bar__fill" style={{ width: `${seasonPct}%` }} />
            <div
              className="season-bar__marker80"
              style={{ left: '80%' }}
              title={`80%（${Math.ceil(totalStages * 0.8)} 关）：达到后触发下一季新课自动更新`}
            />
          </div>
          <div className="season-bar__ticks">
            {ADVENTURE_WORLDS.map((w) => {
              const wStages = worldStagesMap.get(w.id) ?? [];
              const wDone = wStages.filter((s) => completedSet.has(s.quest.id)).length;
              const isAll = wStages.length > 0 && wDone === wStages.length;
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`season-tick ${isAll ? 'season-tick--done' : ''}`}
                  onClick={() => {
                    audioEngine.playTap();
                    onSelectWorld(w.id);
                    setViewMode('map');
                  }}
                >
                  <span>
                    W{w.index} {isAll ? '✓' : `${wDone}/${wStages.length}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {seasonDone >= Math.ceil(totalStages * 0.8) && seasonDone < totalStages && (
          <div className="season-ready-banner">
            ✨ 已完成超过 80%（{seasonDone}/{totalStages} 关）！通关全部 {totalStages} 关后，系统将根据学习数据自动开启下一季新岛屿。
          </div>
        )}
        {seasonDone >= totalStages && totalStages > 0 && (
          <div className="season-ready-banner season-ready-banner--gold">
            👑 太了不起了！羽墨已点亮本季全部 {totalStages} 关并集齐 {ADVENTURE_WORLDS.length} 枚章节大勋章！现在可以随时回放任意关卡，或进入下一季新课程。
          </div>
        )}
      </section>

      {/* World Selector Ribbon + View Mode & Filters */}
      <section className="paper-card map-controls-card">
        <div className="world-ribbon" role="tablist" aria-label="冒险章节切换">
          {ADVENTURE_WORLDS.map((w) => {
            const wStages = worldStagesMap.get(w.id) ?? [];
            const wDone = wStages.filter((s) => completedSet.has(s.quest.id)).length;
            const isComplete = wStages.length > 0 && wDone === wStages.length;
            const isActive = w.id === activeWorld.id && viewMode === 'map';
            return (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`world-tab ${isActive ? 'world-tab--active' : ''} ${
                  isComplete ? 'world-tab--done' : ''
                }`}
                style={
                  {
                    '--world-color': w.themeColor,
                    '--world-soft': w.themeSoft,
                  } as React.CSSProperties
                }
                onClick={() => {
                  audioEngine.playTap();
                  onSelectWorld(w.id);
                  setViewMode('map');
                }}
              >
                <div className="world-tab__top">
                  <span className="world-tab__icon">{isComplete ? w.crestIcon : w.icon}</span>
                  <span className="world-tab__num">W{w.index}</span>
                  <span className="world-tab__count">
                    {isComplete ? '✓ 满分' : `${wDone}/${wStages.length}`}
                  </span>
                </div>
                <div className="world-tab__name">{w.titleZh}</div>
              </button>
            );
          })}
        </div>

        <div className="map-toolbar">
          <div className="view-switch" role="group" aria-label="视图切换">
            <button
              type="button"
              className={`view-switch__btn ${
                viewMode === 'map' ? 'view-switch__btn--active' : ''
              }`}
              onClick={() => {
                audioEngine.playTap();
                setViewMode('map');
              }}
            >
              🗺️ 路径地图（本章 {activeWorldStages.length} 关）
            </button>
            <button
              type="button"
              className={`view-switch__btn ${
                viewMode === 'overview' ? 'view-switch__btn--active' : ''
              }`}
              onClick={() => {
                audioEngine.playTap();
                setViewMode('overview');
              }}
            >
              📋 {totalStages} 关全景进度表
            </button>
          </div>

          <div className="filter-pills" role="group" aria-label="筛选关卡">
            {(
              [
                ['all', '全部'],
                ['todo', '⬜ 仅未完成'],
                ['fumetti', '🎭 语用'],
                ['parole', '🦢 词库'],
                ['faro', '🏮 阅读数学'],
                ['voce', '🌳 树洞'],
              ] as Array<[FilterMode, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-pill ${filter === key ? 'filter-pill--active' : ''}`}
                onClick={() => {
                  audioEngine.playTap();
                  setFilter(key);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="map-legend">
          <span className="map-legend__item">
            <span className="legend-dot legend-dot--done" /> 彩色 = 已完成（可随时重玩）
          </span>
          <span className="map-legend__item">
            <span className="legend-dot legend-dot--todo" /> 灰稿 = 未完成（任意关卡可直跳）
          </span>
          <span className="map-legend__item">
            🦊 = 推荐下一关
          </span>
          <span className="map-legend__item">
            ✨ = 独立一次过（未看中文）
          </span>
        </div>
      </section>

      {/* Main Map or 60-Stage Overview */}
      {viewMode === 'map' ? (
        <section
          className="paper-card world-stage-canvas"
          style={
            {
              '--world-color': activeWorld.themeColor,
              '--world-soft': activeWorld.themeSoft,
              '--world-border': activeWorld.themeBorder,
            } as React.CSSProperties
          }
        >
          <div className="world-banner">
            <div>
              <div className="world-banner__eyebrow">
                World {activeWorld.index} · {activeWorld.titleIt} · {activeWorld.levelRange}
              </div>
              <h3 className="world-banner__title">
                {activeWorld.icon} {activeWorld.titleZh}
                <span className="world-banner__progress">
                  ({activeWorldDone} / {activeWorldStages.length} 关)
                </span>
              </h3>
              <p className="world-banner__sub">{activeWorld.subtitleZh}</p>
            </div>

            <div
              className={`world-crest-pill ${
                activeWorldCompleted ? 'world-crest-pill--unlocked' : ''
              }`}
            >
              <span style={{ fontSize: '1.45rem' }}>{activeWorld.crestIcon}</span>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, opacity: 0.8 }}>
                  {activeWorldCompleted ? '已解锁章节勋章' : '全通本章解锁勋章'}
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {activeWorld.crestNameZh}
                </div>
              </div>
            </div>
          </div>

          <div className="map-snake-wrap">
            {renderPathSvg(activeWorldStages, activeWorld.themeColor)}

            <div className="map-snake-grid">
              {activeWorldStages.map((entry, idx) => {
                const coord = SNAKE_COORDS[idx] ?? { col: 1, row: 1 };
                const isDone = completedSet.has(entry.quest.id);
                const isNext = nextStage?.quest.id === entry.quest.id && !isDone;
                const isSparkle = sparkleSet.has(entry.quest.id);
                const isBloom = recentlyCompletedId === entry.quest.id;
                const isDimmed = !matchesFilter(entry.quest);
                const subIcon = SUBSKILL_ICON_MAP[entry.quest.subSkill] ?? '⭐';

                return (
                  <button
                    key={entry.quest.id}
                    type="button"
                    data-stage-num={entry.stageNumber}
                    className={[
                      'map-node',
                      isDone ? 'map-node--done' : 'map-node--todo',
                      isNext ? 'map-node--next' : '',
                      entry.isMilestone ? 'map-node--milestone' : '',
                      isBloom ? 'map-node--bloom' : '',
                      isDimmed ? 'map-node--dimmed' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      {
                        '--col': coord.col,
                        '--row': coord.row,
                        '--world-color': activeWorld.themeColor,
                        '--world-soft': activeWorld.themeSoft,
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      audioEngine.playTap();
                      onStartQuest(entry.quest);
                    }}
                  >
                    {isNext && (
                      <span className="map-fox-beacon">
                        <PieghettaAvatar mood="encouraging" size={26} />
                        <span>下一关</span>
                      </span>
                    )}

                    <div className="map-node__top">
                      <span className="map-node__num">
                        {String(entry.stageNumber).padStart(2, '0')}
                      </span>
                      <span className="map-node__lvl">{entry.quest.level}</span>
                      <span className="map-node__status">
                        {isDone ? (isSparkle ? '✨✓' : '✓') : entry.isMilestone ? '🏰' : '○'}
                      </span>
                    </div>

                    <div className="map-node__icon">{subIcon}</div>
                    <div className="map-node__zh">{stripZhNote(entry.quest.titleZh)}</div>
                    <div className="map-node__it">{entry.quest.titleIt}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <section className="overview-worlds">
          {ADVENTURE_WORLDS.map((world) => {
            const wStages = worldStagesMap.get(world.id) ?? [];
            const wDone = wStages.filter((s) => completedSet.has(s.quest.id)).length;
            const visibleStages = wStages.filter((s) => matchesFilter(s.quest));
            const isWorldDone = wStages.length > 0 && wDone === wStages.length;

            return (
              <div
                key={world.id}
                className="paper-card overview-world-card"
                style={
                  {
                    '--world-color': world.themeColor,
                    '--world-soft': world.themeSoft,
                  } as React.CSSProperties
                }
              >
                <div className="overview-world-card__head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.3rem' }}>
                      {isWorldDone ? world.crestIcon : world.icon}
                    </span>
                    <div>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>
                        World {world.index} · {world.titleZh}
                      </strong>
                      <span style={{ marginLeft: '8px', fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                        {world.titleIt} · {world.levelRange}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`overview-world-badge ${
                      isWorldDone ? 'overview-world-badge--done' : ''
                    }`}
                  >
                    {isWorldDone ? `✓ ${wDone}/${wStages.length} 已全通` : `${wDone} / ${wStages.length}`}
                  </span>
                </div>

                {visibleStages.length === 0 ? (
                  <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', padding: '4px 0' }}>
                    {filter === 'todo'
                      ? '✓ 本章全部关卡都已点亮完成！'
                      : '当前筛选下本章暂无匹配关卡。'}
                  </p>
                ) : (
                  <div className="overview-grid">
                    {visibleStages.map((entry) => {
                      const isDone = completedSet.has(entry.quest.id);
                      const isNext = nextStage?.quest.id === entry.quest.id && !isDone;
                      const isSparkle = sparkleSet.has(entry.quest.id);
                      return (
                        <button
                          key={entry.quest.id}
                          type="button"
                          className={[
                            'overview-tile',
                            isDone ? 'overview-tile--done' : 'overview-tile--todo',
                            isNext ? 'overview-tile--next' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onClick={() => {
                            audioEngine.playTap();
                            onStartQuest(entry.quest);
                          }}
                        >
                          <div className="overview-tile__top">
                            <span className="overview-tile__num">
                              {String(entry.stageNumber).padStart(2, '0')}
                            </span>
                            <span>
                              {SUBSKILL_ICON_MAP[entry.quest.subSkill]} {entry.quest.level}
                            </span>
                            <span className="overview-tile__mark">
                              {isDone ? (isSparkle ? '✨✓' : '✓') : isNext ? '🦊' : '○'}
                            </span>
                          </div>
                          <div className="overview-tile__zh">
                            {stripZhNote(entry.quest.titleZh)}
                          </div>
                          <div className="overview-tile__it">{entry.quest.titleIt}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Optional extra Drive custom pack quests beyond Season 1 */}
      {bonusQuests.length > 0 && (
        <section className="paper-card overview-world-card">
          <div className="overview-world-card__head">
            <div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
                ✨ 云端额外定制关卡包（{bonusQuests.length} 关）
              </strong>
            </div>
          </div>
          <div className="overview-grid">
            {bonusQuests.map((q, idx) => {
              const isDone = completedSet.has(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`overview-tile ${
                    isDone ? 'overview-tile--done' : 'overview-tile--todo'
                  }`}
                  style={
                    {
                      '--world-color': '#2A8C82',
                      '--world-soft': '#E3F3F0',
                    } as React.CSSProperties
                  }
                  onClick={() => {
                    audioEngine.playTap();
                    onStartQuest(q);
                  }}
                >
                  <div className="overview-tile__top">
                    <span className="overview-tile__num">+{idx + 1}</span>
                    <span>
                      {SUBSKILL_ICON_MAP[q.subSkill]} {q.level}
                    </span>
                    <span>{isDone ? '✓' : '○'}</span>
                  </div>
                  <div className="overview-tile__zh">{stripZhNote(q.titleZh)}</div>
                  <div className="overview-tile__it">{q.titleIt}</div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
