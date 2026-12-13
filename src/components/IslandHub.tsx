import React, { useMemo, useState } from 'react';
import { ADVENTURE_WORLDS, buildStageMap } from '../data/adventureMap';
import { audioEngine } from '../services/audioEngine';
import type { AttemptRecord, MoodOption, Quest, UserProfile } from '../types/curriculum';
import { WorldMapView } from './WorldMapView';

interface IslandHubProps {
  profile: UserProfile;
  allQuests: Quest[];
  attempts: AttemptRecord[];
  dailyGoal: number;
  todayCompletedCount: number;
  selectedWorldId: string;
  recentlyCompletedId?: string | null;
  onSelectWorld: (worldId: string) => void;
  onSelectMood: (mood: MoodOption) => void;
  onStartQuest: (quest: Quest) => void;
  onOpenStudio: () => void;
}

const MOODS: Array<{ id: MoodOption; icon: string; labelIt: string; labelZh: string }> = [
  { id: 'serena', icon: '☀️', labelIt: 'Serena', labelZh: '平静开心' },
  { id: 'curiosa', icon: '✨', labelIt: 'Curiosa', labelZh: '好奇想玩' },
  { id: 'stanca', icon: '☁️', labelIt: 'Un po’ stanca', labelZh: '有点累' },
];

export const IslandHub: React.FC<IslandHubProps> = ({
  profile,
  allQuests,
  attempts,
  dailyGoal,
  todayCompletedCount,
  selectedWorldId,
  recentlyCompletedId,
  onSelectWorld,
  onSelectMood,
  onStartQuest,
  onOpenStudio,
}) => {
  const [moodChosen, setMoodChosen] = useState<MoodOption | undefined>(profile.lastMood);

  const unlockedCrests = useMemo(() => {
    const completedSet = new Set(profile.completedQuestIds);
    const { worldStagesMap } = buildStageMap(allQuests);
    let count = 0;
    for (const w of ADVENTURE_WORLDS) {
      const ws = worldStagesMap.get(w.id) ?? [];
      if (ws.length > 0 && ws.every((s) => completedSet.has(s.quest.id))) {
        count += 1;
      }
    }
    return count;
  }, [allQuests, profile.completedQuestIds]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Compact Welcome & Mood Check-in Banner */}
      <section className="paper-card hero-banner hero-banner--compact">
        <div className="hero-banner__copy">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="hero-banner__title" style={{ fontSize: 'clamp(1.4rem, 2.3vw, 1.9rem)' }}>
              Bentornata sull’Isola di Carta, Yumo!
            </h1>
            <span className="today-goal-pill">
              🌿 今日已练 {todayCompletedCount} / {dailyGoal} 关（无计时 · 按自己节奏）
            </span>
          </div>
          <p className="hero-banner__subtitle" style={{ fontSize: '0.94rem' }}>
            Un mondo tranquillo di fumetti, origami e storie al tuo ritmo. Qui non ci sono voti né fretta.
          </p>

          <div className="mood-strip">
            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
              Come ti senti oggi?
            </span>
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`mood-chip ${moodChosen === m.id ? 'mood-chip--selected' : ''}`}
                onClick={() => {
                  audioEngine.playTap();
                  setMoodChosen(m.id);
                  onSelectMood(m.id);
                }}
              >
                <span>{m.icon}</span>
                <span>{m.labelIt}</span>
                <span style={{ fontFamily: 'var(--font-zh)', fontSize: '0.8rem', opacity: 0.78 }}>
                  {m.labelZh}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="hero-banner__art hero-banner__art--compact">
          <img
            src="./assets/hero_island.svg"
            alt="L'Isola di Carta floating sunlit Mediterranean origami island"
          />
        </div>
      </section>

      {/* 60-Stage Mario / Hongen Progressive Adventure Map */}
      <WorldMapView
        allQuests={allQuests}
        completedQuestIds={profile.completedQuestIds}
        attempts={attempts}
        recentlyCompletedId={recentlyCompletedId}
        selectedWorldId={selectedWorldId}
        onSelectWorld={onSelectWorld}
        onStartQuest={onStartQuest}
      />

      {/* Origami Studio Entry Banner */}
      <section className="paper-card studio-banner">
        <div>
          <h3 style={{ fontSize: '1.22rem' }}>
            🎨 Atelier Origami di Yumo · 折纸作品画室
          </h3>
          <p style={{ color: 'var(--ink-soft)', fontSize: '0.92rem', marginTop: '3px' }}>
            已收集 <strong>{profile.unlockedCharmIds.length}</strong> / 24 枚折纸作品 ·{' '}
            <strong>{unlockedCrests}</strong> / {ADVENTURE_WORLDS.length} 枚章节大勋章！随时来布置你的岛屿明信片。
          </p>
        </div>
        <button
          type="button"
          className="btn btn--coral"
          onClick={() => {
            audioEngine.playTap();
            onOpenStudio();
          }}
        >
          Apri l’Atelier Origami →
        </button>
      </section>
    </div>
  );
};
