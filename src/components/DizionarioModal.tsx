import React, { useMemo, useState } from 'react';
import type { SchoolSubject } from '../types/curriculum';
import type { DizionarioEntry } from '../utils/dizionario';
import { searchDizionario } from '../utils/dizionario';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';

interface DizionarioModalProps {
  questEntries: DizionarioEntry[];
  allEntries: DizionarioEntry[];
  schoolSubject?: SchoolSubject;
  onSpeak?: (text: string) => void;
  onClose: () => void;
}

type SubjectFilter = 'all' | SchoolSubject | 'generale';

const FILTER_OPTIONS: Array<{ id: SubjectFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'antologia', label: '📖 Antologia' },
  { id: 'epica', label: '⛵ Epica' },
  { id: 'storia', label: '🏰 Storia' },
  { id: 'scienze', label: '🧪 Scienze' },
  { id: 'generale', label: '✨ 常用' },
];

const PAGE_SIZE = 40;
const CJK_RE = /[\u4e00-\u9fff]/;

export const DizionarioModal: React.FC<DizionarioModalProps> = ({
  questEntries,
  allEntries,
  schoolSubject,
  onSpeak,
  onClose,
}) => {
  const [tab, setTab] = useState<'quest' | 'all'>('quest');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SubjectFilter>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  const questKeySet = useMemo(
    () => new Set(questEntries.map((e) => e.it.trim().toLowerCase())),
    [questEntries]
  );

  const displayedEntries = useMemo(() => {
    if (isSearching) {
      const hits = searchDizionario(allEntries, trimmedQuery);
      // Float current-quest terms to the top of search results
      return [...hits].sort((a, b) => {
        const aIn = questKeySet.has(a.it.trim().toLowerCase()) ? 1 : 0;
        const bIn = questKeySet.has(b.it.trim().toLowerCase()) ? 1 : 0;
        return bIn - aIn;
      });
    }
    if (tab === 'quest') {
      return questEntries;
    }
    if (filter === 'all') return allEntries;
    return allEntries.filter((e) => (e.category ?? 'generale') === filter);
  }, [isSearching, trimmedQuery, allEntries, questEntries, questKeySet, tab, filter]);

  const visibleEntries = displayedEntries.slice(0, visibleLimit);
  const remaining = Math.max(0, displayedEntries.length - visibleEntries.length);

  const speakEntry = (entry: DizionarioEntry) => {
    audioEngine.unlock();
    audioEngine.playTap();
    const hasCleanSimple = Boolean(entry.simpleIt) && !CJK_RE.test(entry.simpleIt);
    if (hasCleanSimple && ttsService.hasAudioClip('it', entry.simpleIt)) {
      ttsService.speakItalianSequence([entry.it, entry.simpleIt], undefined, 'gentle');
      return;
    }
    if (ttsService.hasAudioClip('it', entry.it)) {
      ttsService.speakItalian(entry.it, undefined, 'gentle');
      return;
    }
    const fallbackText = hasCleanSimple ? `${entry.it}. ${entry.simpleIt}` : entry.it;
    if (onSpeak) {
      onSpeak(fallbackText);
    } else {
      ttsService.speakItalian(fallbackText, undefined, 'gentle');
    }
  };

  const speakEntryZh = (entry: DizionarioEntry) => {
    audioEngine.unlock();
    audioEngine.playTap();
    ttsService.speakChinese(entry.zh, undefined, 'gentle');
  };

  return (
    <div
      className="modal-backdrop no-print diz-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Dizionario · 小岛双语词典"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioEngine.playTap();
          onClose();
        }
      }}
    >
      <div className="modal-panel diz-modal">
        <div className="diz-head">
          <div className="diz-head__left">
            <span className="diz-head__icon" aria-hidden="true">📖</span>
            <div>
              <div className="diz-head__title-row">
                <h2 className="diz-head__title">Dizionario · 小岛双语词典</h2>
                <span className="diz-head__badge">本关 {questEntries.length} 词</span>
                {schoolSubject && (
                  <span className="diz-head__subj">{schoolSubject}</span>
                )}
              </div>
              <p className="diz-head__sub">
                意语简明释义 + 中文对照 + 点 🔊 朗读（离线可用）
              </p>
            </div>
          </div>
          <button
            type="button"
            className="mappa-flip-close"
            aria-label="关闭词典"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
          >
            ✕
          </button>
        </div>

        <div className="diz-search-row">
          <span className="diz-search-row__ico" aria-hidden="true">🔍</span>
          <input
            type="text"
            inputMode="search"
            className="diz-search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="搜意语单词或中文意思… (es. fotosintesi, 中世纪)"
            aria-label="搜索词典"
          />
          {isSearching && (
            <button
              type="button"
              className="diz-search-clear"
              aria-label="清空搜索"
              onClick={() => {
                setQuery('');
                setVisibleLimit(PAGE_SIZE);
              }}
            >
              ✕
            </button>
          )}
        </div>

        {!isSearching && (
          <div className="diz-tabs-row">
            <div className="diz-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'quest'}
                className={`diz-tab ${tab === 'quest' ? 'diz-tab--active' : ''}`}
                onClick={() => {
                  audioEngine.playTap();
                  setTab('quest');
                  setVisibleLimit(PAGE_SIZE);
                }}
              >
                📌 本关难词 ({questEntries.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'all'}
                className={`diz-tab ${tab === 'all' ? 'diz-tab--active' : ''}`}
                onClick={() => {
                  audioEngine.playTap();
                  setTab('all');
                  setVisibleLimit(PAGE_SIZE);
                }}
              >
                📚 全站词库 ({allEntries.length})
              </button>
            </div>

            {tab === 'all' && (
              <div className="diz-filters">
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`diz-filter-pill ${filter === opt.id ? 'diz-filter-pill--active' : ''}`}
                    onClick={() => {
                      audioEngine.playTap();
                      setFilter(opt.id);
                      setVisibleLimit(PAGE_SIZE);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="diz-scroll-body">
          {isSearching && (
            <div className="diz-search-meta">
              找到 <strong>{displayedEntries.length}</strong> 个匹配词条
            </div>
          )}

          {visibleEntries.length === 0 ? (
            <div className="diz-empty">
              <span aria-hidden="true">🦉</span>
              <p>没找到「{trimmedQuery}」相关词条，试试换一个词根或中文关键词吧！</p>
            </div>
          ) : (
            <div className="diz-grid">
              {visibleEntries.map((entry) => {
                const isQuestCore =
                  entry.isCoreTerm || questKeySet.has(entry.it.trim().toLowerCase());
                return (
                  <article
                    key={`${entry.it.toLowerCase()}-${entry.category ?? 'g'}`}
                    className={`diz-card ${isQuestCore && tab === 'quest' && entry.isCoreTerm ? 'diz-card--core' : ''}`}
                  >
                    <div className="diz-card__head">
                      <div className="diz-card__word-group">
                        <strong className="diz-card__it">{entry.it}</strong>
                        {entry.isCoreTerm && tab === 'quest' && !isSearching && (
                          <span className="diz-card__core-tag">★ 本关重点</span>
                        )}
                        <span className="diz-card__zh">{entry.zh}</span>
                      </div>
                      <div className="diz-card__audio-btns">
                        <button
                          type="button"
                          className="quest-mini-audio"
                          aria-label={`朗读 ${entry.it}`}
                          onClick={() => speakEntry(entry)}
                        >
                          🔊
                        </button>
                        <button
                          type="button"
                          className="quest-mini-audio quest-mini-audio--zh"
                          aria-label={`中文朗读 ${entry.zh}`}
                          title="中文女老师朗读"
                          onClick={() => speakEntryZh(entry)}
                        >
                          🔊 中
                        </button>
                      </div>
                    </div>
                    <p className="diz-card__simple">
                      💬 {entry.simpleIt}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {remaining > 0 && (
            <div className="diz-more-wrap">
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={() => {
                  audioEngine.playTap();
                  setVisibleLimit((n) => n + PAGE_SIZE);
                }}
              >
                显示更多（还有 {remaining} 词）
              </button>
            </div>
          )}
        </div>

        <div className="diz-footer">
          <span>💛 自主查词不计入提示，随时点 🔊 跟读！</span>
          <button
            type="button"
            className="duo-btn duo-btn--green diz-done-btn"
            onClick={() => {
              audioEngine.playTap();
              onClose();
            }}
          >
            回题目 →
          </button>
        </div>
      </div>
    </div>
  );
};
