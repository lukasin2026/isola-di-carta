import React, { useMemo, useState } from 'react';
import {
  CHALLENGE_PAVILIONS,
  SCHOOL_SUBJECT_META,
  SUBSKILL_ICON_MAP,
  SUBSKILL_LABEL_ZH,
  stripZhNote,
} from '../data/adventureMap';
import type { ChallengePavilionId, StageEntry } from '../data/adventureMap';
import {
  buildSeasonStageMap,
  type AdventureSeason,
} from '../data/seasons';
import { audioEngine } from '../services/audioEngine';
import type {
  AttemptRecord,
  Quest,
  SchoolSubject,
  SubSkill,
  TermGlossaryEntry,
} from '../types/curriculum';
import { GlossaryPopover } from './GlossaryText';
import { MappaLampoCard } from './MappaLampoCard';

interface PavilionDrawerModalProps {
  mode: 'overview' | 'pavilion';
  pavilionId?: Exclude<ChallengePavilionId, 'studio'>;
  allQuests: Quest[];
  currentSeason: AdventureSeason;
  bonusQuests: Quest[];
  archivedSeasons: AdventureSeason[];
  activeAutoSeason: AdventureSeason;
  isViewingArchived: boolean;
  onSelectArchivedSeason: (seasonId: string) => void;
  onReturnToActiveSeason: () => void;
  completedQuestIds: string[];
  attempts: AttemptRecord[];
  onSelectQuest: (quest: Quest) => void;
  onLocateOnMap?: (stageNumber: number) => void;
  onClose: () => void;
}

export const PavilionDrawerModal: React.FC<PavilionDrawerModalProps> = ({
  mode,
  pavilionId,
  allQuests,
  currentSeason,
  bonusQuests: extraBonusQuests,
  archivedSeasons,
  activeAutoSeason,
  isViewingArchived,
  onSelectArchivedSeason,
  onReturnToActiveSeason,
  completedQuestIds,
  attempts,
  onSelectQuest,
  onLocateOnMap,
  onClose,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'todo'>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SchoolSubject>('all');
  const [scuolaViewMode, setScuolaViewMode] = useState<'quests' | 'mappa'>('quests');
  const [scuolaScope, setScuolaScope] = useState<'season' | 'all'>('season');
  const [galleryGlossary, setGalleryGlossary] = useState<TermGlossaryEntry | null>(null);

  const isScuolaMedia = mode === 'pavilion' && pavilionId === 'scuola_media';
  const ADVENTURE_WORLDS = currentSeason.worlds;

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

  const { stages, bonusQuests, stageByQuestId, worldStagesMap } = useMemo(
    () => buildSeasonStageMap(currentSeason, allQuests, extraBonusQuests),
    [currentSeason, allQuests, extraBonusQuests]
  );

  const seasonQuests = useMemo(
    () => [...stages.map((s) => s.quest), ...bonusQuests],
    [stages, bonusQuests]
  );

  const nextGlobalStage = useMemo(
    () => stages.find((s) => !completedSet.has(s.quest.id)) ?? stages[0],
    [stages, completedSet]
  );

  const pavilion = useMemo(
    () => CHALLENGE_PAVILIONS.find((p) => p.id === pavilionId),
    [pavilionId]
  );

  const seasonAcademicCount = useMemo(
    () => seasonQuests.filter((q) => Boolean(q.schoolSubject)).length,
    [seasonQuests]
  );
  const allAcademicCount = useMemo(
    () => allQuests.filter((q) => Boolean(q.schoolSubject)).length,
    [allQuests]
  );
  const hasSeasonAcademic = seasonAcademicCount > 0;
  const effectiveScuolaScope: 'season' | 'all' = hasSeasonAcademic ? scuolaScope : 'all';

  const pavilionEntries = useMemo(() => {
    if (mode !== 'pavilion' || !pavilion?.matchesQuest) return [];
    const matcher = pavilion.matchesQuest;
    const pool =
      isScuolaMedia && effectiveScuolaScope === 'all' ? allQuests : seasonQuests;
    const matched = pool.filter(matcher);
    return matched.map((q) => ({
      quest: q,
      stageEntry: stageByQuestId.get(q.id),
    }));
  }, [mode, pavilion, isScuolaMedia, effectiveScuolaScope, allQuests, seasonQuests, stageByQuestId]);

  const filteredScuolaEntries = useMemo(() => {
    if (!isScuolaMedia) return pavilionEntries;
    return pavilionEntries.filter(({ quest }) => {
      if (subjectFilter !== 'all' && quest.schoolSubject !== subjectFilter) return false;
      if (filterMode === 'todo' && completedSet.has(quest.id)) return false;
      return true;
    });
  }, [isScuolaMedia, pavilionEntries, subjectFilter, filterMode, completedSet]);

  const scuolaMappaEntries = useMemo(
    () => filteredScuolaEntries.filter(({ quest }) => Boolean(quest.mappaLampo)),
    [filteredScuolaEntries]
  );

  const groupedScuola = useMemo(() => {
    if (!isScuolaMedia) return [];
    return SCHOOL_SUBJECT_META.map((meta) => ({
      meta,
      items: filteredScuolaEntries.filter(({ quest }) => quest.schoolSubject === meta.id),
    })).filter((g) => g.items.length > 0);
  }, [isScuolaMedia, filteredScuolaEntries]);

  const scuolaSubjectCounts = useMemo(() => {
    const counts = new Map<SchoolSubject, { done: number; total: number }>();
    for (const meta of SCHOOL_SUBJECT_META) {
      const items = pavilionEntries.filter((e) => e.quest.schoolSubject === meta.id);
      const done = items.filter((e) => completedSet.has(e.quest.id)).length;
      counts.set(meta.id, { done, total: items.length });
    }
    return counts;
  }, [pavilionEntries, completedSet]);

  const pavilionDoneCount = useMemo(
    () => pavilionEntries.filter((item) => completedSet.has(item.quest.id)).length,
    [pavilionEntries, completedSet]
  );

  const nextPavilionItem = useMemo(
    () =>
      (isScuolaMedia ? filteredScuolaEntries : pavilionEntries).find(
        (item) => !completedSet.has(item.quest.id)
      ) ?? pavilionEntries[0],
    [isScuolaMedia, filteredScuolaEntries, pavilionEntries, completedSet]
  );

  const groupedPavilion = useMemo(() => {
    const groups = new Map<
      SubSkill,
      Array<{ quest: Quest; stageEntry?: StageEntry }>
    >();
    for (const item of pavilionEntries) {
      if (filterMode === 'todo' && completedSet.has(item.quest.id)) continue;
      const list = groups.get(item.quest.subSkill) ?? [];
      list.push(item);
      groups.set(item.quest.subSkill, list);
    }
    return Array.from(groups.entries());
  }, [pavilionEntries, filterMode, completedSet]);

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

  return (
    <div
      className="world3d-modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'pavilion' && pavilion
          ? `${pavilion.titleZh} · 挑战馆`
          : `第 ${currentSeason.seasonNumber} 季 ${stages.length} 关全景进度表`
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioEngine.playTap();
          onClose();
        }
      }}
    >
      <div className="world3d-drawer">
        {/* Header */}
        <div className="world3d-drawer__head">
          <div className="world3d-drawer__title-group">
            <span
              className="world3d-drawer__medallion"
              style={
                mode === 'pavilion' && pavilion
                  ? { background: pavilion.gradient }
                  : { background: 'linear-gradient(145deg, #4CC3FF 0%, #257FD6 100%)' }
              }
            >
              {mode === 'pavilion' && pavilion ? pavilion.icon : currentSeason.badgeIcon}
            </span>
            <div>
              <div className="world3d-drawer__eyebrow">
                {mode === 'pavilion' && pavilion
                  ? isScuolaMedia
                    ? `${pavilion.titleIt} · ${pavilion.subtitleZh}`
                    : `第 ${currentSeason.seasonNumber} 季 · ${pavilion.titleIt} · ${pavilion.subtitleZh}`
                  : `Stagione ${currentSeason.seasonNumber} · ${currentSeason.titleZh}（${stages.length} 关总图鉴）`}
              </div>
              <h2 className="world3d-drawer__title">
                {mode === 'pavilion' && pavilion
                  ? `${pavilion.titleZh}（已点亮 ${pavilionDoneCount} / ${pavilionEntries.length} 关）`
                  : `已点亮 ${seasonDone} / ${stages.length} 关 · 🏅 章节勋章 ${unlockedCrests} / ${ADVENTURE_WORLDS.length}`}
              </h2>
            </div>
          </div>

          <div className="world3d-drawer__actions">
            {mode === 'overview' && isViewingArchived && (
              <button
                type="button"
                className="drawer-season-pill drawer-season-pill--active"
                onClick={() => {
                  audioEngine.playTap();
                  onReturnToActiveSeason();
                }}
              >
                ✨ 返回第 {activeAutoSeason.seasonNumber} 季新课程
              </button>
            )}
            {mode === 'overview' &&
              !isViewingArchived &&
              archivedSeasons.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="drawer-season-pill"
                  onClick={() => {
                    audioEngine.playTap();
                    onSelectArchivedSeason(s.id);
                  }}
                >
                  🏆 第 {s.seasonNumber} 季档案（{s.questIds.length}/{s.questIds.length}）
                </button>
              ))}
            {mode === 'pavilion' && nextPavilionItem && (
              <button
                type="button"
                className="btn-3d btn-3d--emerald"
                onClick={() => {
                  audioEngine.playTap();
                  onClose();
                  onSelectQuest(nextPavilionItem.quest);
                }}
              >
                🦉 {pavilionDoneCount >= pavilionEntries.length ? '重温第 1 关' : '继续下一关 →'}
              </button>
            )}
            <button
              type="button"
              className="btn-3d btn-3d--close"
              aria-label="关闭弹窗"
              onClick={() => {
                audioEngine.playTap();
                onClose();
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Filter bar + progress strip */}
        <div className="world3d-drawer__subbar">
          <div className="world3d-drawer__progress-track">
            <div
              className="world3d-drawer__progress-fill"
              style={{
                width: `${
                  mode === 'pavilion'
                    ? pavilionEntries.length > 0
                      ? Math.round((pavilionDoneCount / pavilionEntries.length) * 100)
                      : 0
                    : stages.length > 0
                    ? Math.round((seasonDone / stages.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="world3d-drawer__pills">
            {isScuolaMedia && (
              <div className="drawer-mode-switch" role="tablist" aria-label="初一学科浏览模式">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scuolaViewMode === 'quests'}
                  className={`drawer-pill ${scuolaViewMode === 'quests' ? 'drawer-pill--active' : ''}`}
                  onClick={() => {
                    audioEngine.playTap();
                    setScuolaViewMode('quests');
                  }}
                >
                  🎮 学科闯关
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scuolaViewMode === 'mappa'}
                  className={`drawer-pill ${scuolaViewMode === 'mappa' ? 'drawer-pill--active' : ''}`}
                  onClick={() => {
                    audioEngine.playTap();
                    setScuolaViewMode('mappa');
                  }}
                >
                  🗺️ 考前导图速览
                </button>
              </div>
            )}
            {isScuolaMedia && hasSeasonAcademic && (
              <div className="drawer-mode-switch" role="group" aria-label="初一范围切换">
                <button
                  type="button"
                  data-scuola-scope="season"
                  className={`drawer-pill ${effectiveScuolaScope === 'season' ? 'drawer-pill--active' : ''}`}
                  onClick={() => {
                    audioEngine.playTap();
                    setScuolaScope('season');
                  }}
                >
                  📌 本季 ({seasonAcademicCount})
                </button>
                <button
                  type="button"
                  data-scuola-scope="all"
                  className={`drawer-pill ${effectiveScuolaScope === 'all' ? 'drawer-pill--active' : ''}`}
                  onClick={() => {
                    audioEngine.playTap();
                    setScuolaScope('all');
                  }}
                >
                  📚 全初一 ({allAcademicCount})
                </button>
              </div>
            )}
            <button
              type="button"
              className={`drawer-pill ${filterMode === 'all' ? 'drawer-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                setFilterMode('all');
              }}
            >
              全部关卡
            </button>
            <button
              type="button"
              className={`drawer-pill ${filterMode === 'todo' ? 'drawer-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                setFilterMode('todo');
              }}
            >
              ⬜ 仅看未完成
            </button>
          </div>
        </div>

        {/* Subject filter pills for Prima Media Pavilion */}
        {isScuolaMedia && (
          <div className="drawer-subject-bar">
            <button
              type="button"
              data-subject-filter="all"
              className={`drawer-subject-pill ${subjectFilter === 'all' ? 'drawer-subject-pill--active' : ''}`}
              onClick={() => {
                audioEngine.playTap();
                setSubjectFilter('all');
              }}
            >
              📚 全部四科 ({pavilionDoneCount}/{pavilionEntries.length})
            </button>
            {SCHOOL_SUBJECT_META.map((meta) => {
              const stat = scuolaSubjectCounts.get(meta.id) ?? { done: 0, total: 0 };
              const active = subjectFilter === meta.id;
              return (
                <button
                  key={meta.id}
                  type="button"
                  data-subject-filter={meta.id}
                  className={`drawer-subject-pill ${active ? 'drawer-subject-pill--active' : ''}`}
                  style={active ? { background: meta.gradient, color: '#fff', borderColor: '#fff' } : undefined}
                  onClick={() => {
                    audioEngine.playTap();
                    setSubjectFilter(meta.id);
                  }}
                >
                  {meta.icon} {meta.titleIt} ({stat.done}/{stat.total})
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable body */}
        <div className="world3d-drawer__body">
          {isScuolaMedia ? (
            scuolaViewMode === 'mappa' ? (
              <div className="mappa-gallery">
                {galleryGlossary && (
                  <GlossaryPopover
                    entry={galleryGlossary}
                    onClose={() => setGalleryGlossary(null)}
                  />
                )}
                {scuolaMappaEntries.length === 0 ? (
                  <div className="world3d-drawer__empty">
                    暂无匹配的考前导图卡片，请切换学科筛选或「全部关卡」。
                  </div>
                ) : (
                  scuolaMappaEntries.map(({ quest }, idx) =>
                    quest.mappaLampo ? (
                      <MappaLampoCard
                        key={quest.id}
                        mappa={quest.mappaLampo}
                        glossary={quest.termGlossary}
                        defaultExpanded={idx === 0}
                        onSelectTerm={(term) => {
                          audioEngine.playHint();
                          setGalleryGlossary(term);
                        }}
                        embeddedAction={
                          <button
                            type="button"
                            className="btn-3d btn-3d--emerald"
                            style={{ minHeight: '38px', padding: '6px 14px', fontSize: '0.84rem' }}
                            onClick={() => {
                              audioEngine.playTap();
                              onClose();
                              onSelectQuest(quest);
                            }}
                          >
                            ▶ 做这关练习 →
                          </button>
                        }
                      />
                    ) : null
                  )
                )}
              </div>
            ) : groupedScuola.length === 0 ? (
              <div className="world3d-drawer__empty">
                🎉 太棒了！所选学科的关卡都已经点亮完成了！可以切换「全部关卡」或看「🗺️ 考前导图速览」。
              </div>
            ) : (
              groupedScuola.map(({ meta, items }) => (
                <section key={meta.id} className="drawer-section">
                  <div className="drawer-section__head">
                    <span>
                      {meta.icon} {meta.titleIt} · {meta.titleZh}
                    </span>
                    <span className="drawer-section__count">
                      {items.length} 关 · {meta.subtitleZh}
                    </span>
                  </div>
                  <div className="drawer-quest-grid">
                    {items.map(({ quest, stageEntry }) => {
                      const isDone = completedSet.has(quest.id);
                      const isSparkle = sparkleSet.has(quest.id);
                      const isNext = nextPavilionItem?.quest.id === quest.id && !isDone;

                      return (
                        <div
                          key={quest.id}
                          className={`drawer-quest-card ${
                            isDone ? 'drawer-quest-card--done' : 'drawer-quest-card--todo'
                          } ${isNext ? 'drawer-quest-card--next' : ''}`}
                          style={
                            {
                              '--card-accent': meta.accentColor,
                            } as React.CSSProperties
                          }
                        >
                          <button
                            type="button"
                            className="drawer-quest-card__main"
                            onClick={() => {
                              audioEngine.playTap();
                              onClose();
                              onSelectQuest(quest);
                            }}
                          >
                            <div className="drawer-quest-card__top">
                              <span className="drawer-quest-card__num">
                                {SUBSKILL_ICON_MAP[quest.subSkill]}{' '}
                                {stageEntry ? `#${String(stageEntry.stageNumber).padStart(2, '0')}` : meta.titleIt}
                              </span>
                              <span className="drawer-quest-card__lvl">
                                {quest.unitTagZh ?? quest.level}
                              </span>
                              <span className="drawer-quest-card__badge">
                                {isDone ? (isSparkle ? '✨✅' : '✅') : isNext ? '🦉 下一关' : '⬜'}
                              </span>
                            </div>
                            <div className="drawer-quest-card__zh">{stripZhNote(quest.titleZh)}</div>
                            <div className="drawer-quest-card__it">{quest.titleIt}</div>
                          </button>

                          {stageEntry && onLocateOnMap && (
                            <button
                              type="button"
                              className="drawer-quest-card__locate"
                              title={`在 3D 地图上定位第 ${stageEntry.stageNumber} 关`}
                              onClick={() => {
                                audioEngine.playTap();
                                onLocateOnMap(stageEntry.stageNumber);
                                onClose();
                              }}
                            >
                              📍 看地图
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )
          ) : mode === 'pavilion' ? (
            groupedPavilion.length === 0 ? (
              <div className="world3d-drawer__empty">
                🎉 太棒了！本挑战馆的全部关卡都已经点亮完成了！可以切换到「全部关卡」随时回放重温。
              </div>
            ) : (
              groupedPavilion.map(([subSkill, items]) => (
                <section key={subSkill} className="drawer-section">
                  <div className="drawer-section__head">
                    <span>
                      {SUBSKILL_ICON_MAP[subSkill]} {SUBSKILL_LABEL_ZH[subSkill]}
                    </span>
                    <span className="drawer-section__count">{items.length} 关</span>
                  </div>
                  <div className="drawer-quest-grid">
                    {items.map(({ quest, stageEntry }) => {
                      const isDone = completedSet.has(quest.id);
                      const isSparkle = sparkleSet.has(quest.id);
                      const isNext = nextPavilionItem?.quest.id === quest.id && !isDone;

                      return (
                        <div
                          key={quest.id}
                          className={`drawer-quest-card ${
                            isDone ? 'drawer-quest-card--done' : 'drawer-quest-card--todo'
                          } ${isNext ? 'drawer-quest-card--next' : ''}`}
                          style={
                            {
                              '--card-accent': pavilion?.accentColor ?? '#2A8C82',
                            } as React.CSSProperties
                          }
                        >
                          <button
                            type="button"
                            className="drawer-quest-card__main"
                            onClick={() => {
                              audioEngine.playTap();
                              onClose();
                              onSelectQuest(quest);
                            }}
                          >
                            <div className="drawer-quest-card__top">
                              <span className="drawer-quest-card__num">
                                {stageEntry
                                  ? `#${String(stageEntry.stageNumber).padStart(2, '0')}`
                                  : '扩展'}
                              </span>
                              <span className="drawer-quest-card__lvl">{quest.level}</span>
                              <span className="drawer-quest-card__badge">
                                {isDone ? (isSparkle ? '✨✅' : '✅') : isNext ? '🦉 下一关' : '⬜'}
                              </span>
                            </div>
                            <div className="drawer-quest-card__zh">{stripZhNote(quest.titleZh)}</div>
                            <div className="drawer-quest-card__it">{quest.titleIt}</div>
                          </button>

                          {stageEntry && onLocateOnMap && (
                            <button
                              type="button"
                              className="drawer-quest-card__locate"
                              title={`在 3D 地图上定位第 ${stageEntry.stageNumber} 关`}
                              onClick={() => {
                                audioEngine.playTap();
                                onLocateOnMap(stageEntry.stageNumber);
                                onClose();
                              }}
                            >
                              📍 看地图
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )
          ) : (
            <div className="drawer-overview-worlds">
              {ADVENTURE_WORLDS.map((world) => {
                const wStages = worldStagesMap.get(world.id) ?? [];
                const wDone = wStages.filter((s) => completedSet.has(s.quest.id)).length;
                const isWorldDone = wStages.length > 0 && wDone === wStages.length;
                const visible =
                  filterMode === 'todo'
                    ? wStages.filter((s) => !completedSet.has(s.quest.id))
                    : wStages;

                return (
                  <section
                    key={world.id}
                    className="drawer-world-block"
                    style={
                      {
                        '--world-color': world.themeColor,
                        '--world-soft': world.themeSoft,
                      } as React.CSSProperties
                    }
                  >
                    <div className="drawer-world-block__head">
                      <div className="drawer-world-block__title">
                        <span style={{ fontSize: '1.25rem' }}>
                          {isWorldDone ? world.crestIcon : world.icon}
                        </span>
                        <strong>
                          W{world.index} · {world.titleZh}
                        </strong>
                        <span className="drawer-world-block__meta">
                          {world.titleIt} · {world.levelRange}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          className={`drawer-world-badge ${
                            isWorldDone ? 'drawer-world-badge--done' : ''
                          }`}
                        >
                          {isWorldDone ? `🏅 ${wDone}/${wStages.length}` : `${wDone}/${wStages.length}`}
                        </span>
                        {onLocateOnMap && wStages[0] && (
                          <button
                            type="button"
                            className="drawer-locate-btn"
                            onClick={() => {
                              audioEngine.playTap();
                              onLocateOnMap(wStages[0].stageNumber);
                              onClose();
                            }}
                          >
                            📍 定位本章
                          </button>
                        )}
                      </div>
                    </div>

                    {visible.length === 0 ? (
                      <p className="drawer-world-empty">✓ 本章 10 关已全部点亮！</p>
                    ) : (
                      <div className="drawer-overview-grid">
                        {visible.map((entry) => {
                          const isDone = completedSet.has(entry.quest.id);
                          const isNext = nextGlobalStage?.quest.id === entry.quest.id && !isDone;
                          const isSparkle = sparkleSet.has(entry.quest.id);

                          return (
                            <button
                              key={entry.quest.id}
                              type="button"
                              className={`overview-tile-3d ${
                                isDone ? 'overview-tile-3d--done' : 'overview-tile-3d--todo'
                              } ${isNext ? 'overview-tile-3d--next' : ''}`}
                              onClick={() => {
                                audioEngine.playTap();
                                onClose();
                                onSelectQuest(entry.quest);
                              }}
                            >
                              <div className="overview-tile-3d__top">
                                <span className="overview-tile-3d__num">
                                  {String(entry.stageNumber).padStart(2, '0')}
                                </span>
                                <span>
                                  {SUBSKILL_ICON_MAP[entry.quest.subSkill]} {entry.quest.level}
                                </span>
                                <span>
                                  {isDone ? (isSparkle ? '✨✓' : '✓') : isNext ? '🦉' : '○'}
                                </span>
                              </div>
                              <div className="overview-tile-3d__zh">
                                {stripZhNote(entry.quest.titleZh)}
                              </div>
                              <div className="overview-tile-3d__it">{entry.quest.titleIt}</div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}

              {bonusQuests.length > 0 && (
                <section
                  className="drawer-world-block"
                  style={
                    {
                      '--world-color': '#2A8C82',
                      '--world-soft': '#E3F3F0',
                    } as React.CSSProperties
                  }
                >
                  <div className="drawer-world-block__head">
                    <div className="drawer-world-block__title">
                      <span>✨</span>
                      <strong>云端扩展挑战包（{bonusQuests.length} 关）</strong>
                    </div>
                  </div>
                  <div className="drawer-overview-grid">
                    {bonusQuests.map((q, idx) => {
                      const isDone = completedSet.has(q.id);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          className={`overview-tile-3d ${
                            isDone ? 'overview-tile-3d--done' : 'overview-tile-3d--todo'
                          }`}
                          onClick={() => {
                            audioEngine.playTap();
                            onClose();
                            onSelectQuest(q);
                          }}
                        >
                          <div className="overview-tile-3d__top">
                            <span className="overview-tile-3d__num">+{idx + 1}</span>
                            <span>
                              {SUBSKILL_ICON_MAP[q.subSkill]} {q.level}
                            </span>
                            <span>{isDone ? '✓' : '○'}</span>
                          </div>
                          <div className="overview-tile-3d__zh">{stripZhNote(q.titleZh)}</div>
                          <div className="overview-tile-3d__it">{q.titleIt}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
