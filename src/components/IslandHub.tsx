import React, { useState } from 'react';
import { ISLAND_MODULES } from '../data/questRegistry';
import type { Level, ModuleId, MoodOption, Quest, UserProfile } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';

interface IslandHubProps {
  profile: UserProfile;
  allQuests: Quest[];
  dailyQuests: Quest[];
  dailyGoal: number;
  selectedLevels: Record<ModuleId, Level>;
  onSelectLevel: (moduleId: ModuleId, level: Level) => void;
  onSelectMood: (mood: MoodOption) => void;
  onStartQuest: (quest: Quest, fromDaily: boolean) => void;
  onStartModule: (moduleId: ModuleId) => void;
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
  dailyQuests,
  dailyGoal,
  selectedLevels,
  onSelectLevel,
  onSelectMood,
  onStartQuest,
  onStartModule,
  onOpenStudio,
}) => {
  const [moodChosen, setMoodChosen] = useState<MoodOption | undefined>(profile.lastMood);
  const completedSet = new Set(profile.completedQuestIds);
  const dailyDoneCount = dailyQuests.filter((q) => completedSet.has(q.id)).length;
  const nextDailyQuest = dailyQuests.find((q) => !completedSet.has(q.id)) ?? dailyQuests[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Hero Banner */}
      <section className="paper-card hero-banner">
        <div className="hero-banner__copy">
          <h1 className="hero-banner__title">
            Bentornata sull’Isola di Carta, Yumo!
          </h1>
          <p className="hero-banner__subtitle">
            Un mondo tranquillo di fumetti, origami e storie al tuo ritmo. Qui non ci sono voti né fretta.
          </p>

          <div className="mood-strip">
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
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

        <div className="hero-banner__art">
          <img
            src="./assets/hero_island.svg"
            alt="L'Isola di Carta floating sunlit Mediterranean origami island"
          />
        </div>
      </section>

      {/* Today's Gentle Adventure (10-15 min) */}
      <section className="paper-card daily-card">
        <div className="daily-card__header">
          <div>
            <h2 style={{ fontSize: '1.32rem' }}>
              L’Avventura di Oggi · 今日轻冒险（10–15 分钟）
            </h2>
            <p style={{ color: 'var(--ink-soft)', fontSize: '0.92rem', marginTop: '3px' }}>
              Completate {dailyDoneCount} di {Math.min(dailyGoal, dailyQuests.length)} tappe · 每关都可听意语朗读与中文小帮手
            </p>
          </div>
          {nextDailyQuest && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                audioEngine.playTap();
                onStartQuest(nextDailyQuest, true);
              }}
            >
              {dailyDoneCount >= dailyQuests.length ? 'Rigioca una tappa →' : 'Inizia l’avventura di oggi →'}
            </button>
          )}
        </div>

        <div className="daily-steps">
          {dailyQuests.map((q, idx) => {
            const isDone = completedSet.has(q.id);
            return (
              <button
                key={q.id}
                type="button"
                className={`daily-step ${isDone ? 'daily-step--done' : ''}`}
                onClick={() => {
                  audioEngine.playTap();
                  onStartQuest(q, true);
                }}
              >
                <span className="daily-step__badge">{isDone ? '✓' : idx + 1}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{q.titleIt}</div>
                  <div
                    style={{
                      fontFamily: 'var(--font-zh)',
                      fontSize: '0.82rem',
                      color: 'var(--ink-soft)',
                    }}
                  >
                    {q.titleZh} · {q.level}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Island Zones */}
      <section aria-label="Zone dell'Isola">
        <div className="islands-grid">
          {ISLAND_MODULES.map((mod) => {
            const currentLvl = selectedLevels[mod.id];
            const modQuests = allQuests.filter((q) => q.module === mod.id);
            const modRemaining = modQuests.filter((q) => !completedSet.has(q.id)).length;
            return (
              <article key={mod.id} className="paper-card island-card">
                <div className="island-card__img">
                  <img src={mod.image} alt={mod.titleIt} />
                </div>
                <div className="island-card__body">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <h3 className="island-card__title">{mod.titleIt}</h3>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          fontFamily: 'var(--font-zh)',
                          background: modRemaining > 0 ? 'var(--coral-soft)' : 'var(--sage-soft)',
                          color: modRemaining > 0 ? 'var(--coral-dark)' : 'var(--sage)',
                          border: '1px solid var(--border-paper)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {modRemaining > 0 ? `✨ ${modRemaining} 新关` : '✓ 已全通'}
                      </span>
                    </div>
                    <div className="island-card__zh">{mod.titleZh}</div>
                    <p className="island-card__desc" style={{ marginTop: '6px' }}>
                      {mod.descIt}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <div className="level-pills" role="group" aria-label={`Livello ${mod.titleIt}`}>
                      {(['L1', 'L2', 'L3'] as Level[]).map((lvl) => {
                        const lvlRemaining = modQuests.filter(
                          (q) => q.level === lvl && !completedSet.has(q.id)
                        ).length;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            className={`level-pill ${currentLvl === lvl ? 'level-pill--active' : ''}`}
                            onClick={() => {
                              audioEngine.playTap();
                              onSelectLevel(mod.id, lvl);
                            }}
                          >
                            {lvl}
                            {lvlRemaining > 0 ? ` · ${lvlRemaining}新` : ' ✓'}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      className="btn btn--soft btn--sm"
                      onClick={() => {
                        audioEngine.playTap();
                        onStartModule(mod.id);
                      }}
                    >
                      Entra →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Origami Studio Entry Banner */}
      <section className="paper-card studio-banner">
        <div>
          <h3 style={{ fontSize: '1.26rem' }}>
            🎨 Atelier Origami di Yumo · 折纸作品画室
          </h3>
          <p style={{ color: 'var(--ink-soft)', fontSize: '0.94rem', marginTop: '3px' }}>
            Hai raccolto <strong>{profile.unlockedCharmIds.length}</strong> origami speciali su 24! Decora la tua isola e salva una cartolina.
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
