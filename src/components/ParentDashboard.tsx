import React, { useEffect, useMemo, useState } from 'react';
import {
  buildAllSeasons,
  getSeasonProgress,
  pickDefaultSeason,
} from '../data/seasons';
import {
  buildAiAnalysisPromptBundle,
  computeDomainMetrics,
  computeSchoolSubjectMetrics,
  generateItalianClinicianReportMarkdown,
  generateNextPlan,
} from '../services/adaptiveEngine';
import { audioEngine } from '../services/audioEngine';
import { driveSyncService } from '../services/driveSyncService';
import { storageService } from '../services/storageService';
import { ttsService } from '../services/ttsService';
import type { AudioPackMeta, VoiceOptionInfo } from '../services/ttsService';
import type {
  AttemptRecord,
  BgmVolumePreset,
  CustomQuestPack,
  DomainMetric,
  Level,
  ParentSettings,
  PlayMonitorState,
  Quest,
  QuestCatalogItem,
  SessionRecord,
  VoiceClipRecord,
  VoiceEngineMode,
} from '../types/curriculum';

interface ParentDashboardProps {
  attempts: AttemptRecord[];
  sessions: SessionRecord[];
  voiceClips: VoiceClipRecord[];
  customPacks: CustomQuestPack[];
  allQuests: Quest[];
  completedQuestIds: string[];
  playMonitor: PlayMonitorState;
  settings: ParentSettings;
  pendingSyncCount: number;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onSaveSettings: (next: ParentSettings) => Promise<void>;
  onRefreshData: () => Promise<void>;
  onLockDevice?: () => void;
  onBack: () => void;
}

type TabId = 'overview' | 'plan' | 'sync' | 'settings';

const RADAR_SHORT_LABELS: Record<string, string> = {
  comic_sequence: '漫画排序',
  implicit_meaning: '隐含推理',
  metaphor: '比喻理解',
  social_situation: '社交语用',
  lexical_naming: '词汇命名',
  synonyms: '近义关联',
  narrative_order: '叙事连贯',
  concept_match: '概念分类',
  reading_comprehension: '阅读审题',
  math_word_problem: '数学建模',
};

// Clean SVG 10-axis cognitive radar chart mapped to clinical baselines
const CognitiveRadarChart: React.FC<{ metrics: DomainMetric[] }> = ({ metrics }) => {
  const axes = metrics.filter((m) => m.subSkill !== 'oral_expression');
  const cx = 180;
  const cy = 165;
  const radius = 100;
  const total = axes.length;

  const pointAt = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / total - Math.PI / 2;
    const r = (pct / 100) * radius;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  const polygonPoints = axes
    .map((m, i) => pointAt(i, m.masteryScore).join(','))
    .join(' ');

  return (
    <svg viewBox="-20 0 400 330" width="100%" style={{ maxWidth: '400px', margin: '0 auto', display: 'block' }}>
      {[25, 50, 75, 100].map((ring) => {
        const ringPts = axes.map((_, i) => pointAt(i, ring).join(',')).join(' ');
        return (
          <polygon
            key={ring}
            points={ringPts}
            fill="none"
            stroke="rgba(98,79,58,0.14)"
            strokeWidth="1"
          />
        );
      })}
      {axes.map((m, i) => {
        const [x2, y2] = pointAt(i, 100);
        const [lx, ly] = pointAt(i, 124);
        return (
          <g key={m.subSkill}>
            <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="rgba(98,79,58,0.16)" strokeWidth="1" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#4A433C"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="Noto Sans SC, sans-serif"
            >
              {RADAR_SHORT_LABELS[m.subSkill] ?? m.labelZh}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(42, 140, 130, 0.25)"
        stroke="#2A8C82"
        strokeWidth="2.5"
      />
      {axes.map((m, i) => {
        const [px, py] = pointAt(i, m.masteryScore);
        return <circle key={m.subSkill} cx={px} cy={py} r="4" fill="#DF7A5E" />;
      })}
    </svg>
  );
};

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  attempts,
  sessions,
  voiceClips,
  customPacks,
  allQuests,
  completedQuestIds,
  playMonitor,
  settings,
  pendingSyncCount,
  demoMode,
  onToggleDemoMode,
  onSaveSettings,
  onRefreshData,
  onLockDevice,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [scriptUrlInput, setScriptUrlInput] = useState(settings.appsScriptUrl);
  const [tokenInput, setTokenInput] = useState(settings.syncToken);
  const [newPin, setNewPin] = useState(settings.pinCode);
  const [packJsonInput, setPackJsonInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  const [itVoices, setItVoices] = useState<VoiceOptionInfo[]>([]);
  const [zhVoices, setZhVoices] = useState<VoiceOptionInfo[]>([]);
  const [activeItVoice, setActiveItVoice] = useState<VoiceOptionInfo | null>(null);
  const [activeZhVoice, setActiveZhVoice] = useState<VoiceOptionInfo | null>(null);
  const [cachedAudioCount, setCachedAudioCount] = useState(0);
  const [packCacheCount, setPackCacheCount] = useState(0);
  const [packMeta, setPackMeta] = useState<AudioPackMeta>(() => ttsService.getAudioPackMeta());

  const [aiApiUrlInput, setAiApiUrlInput] = useState(
    settings.aiTtsApiUrl ?? 'https://api.openai.com/v1/audio/speech'
  );
  const [aiApiKeyInput, setAiApiKeyInput] = useState(settings.aiTtsApiKey ?? '');
  const [aiModelInput, setAiModelInput] = useState(settings.aiTtsModel ?? 'gpt-4o-mini-tts');
  const [aiVoiceInput, setAiVoiceInput] = useState(settings.aiTtsVoice ?? 'coral');

  useEffect(() => {
    const syncVoiceInfo = () => {
      ttsService.configure(settings);
      setItVoices(ttsService.getAvailableVoices('it'));
      setZhVoices(ttsService.getAvailableVoices('zh'));
      setActiveItVoice(ttsService.getActiveVoiceInfo('it'));
      setActiveZhVoice(ttsService.getActiveVoiceInfo('zh'));
    };
    syncVoiceInfo();
    void storageService.getCachedTtsCount().then(setCachedAudioCount);
    void storageService.getAudioPackCacheCount().then(setPackCacheCount);
    void ttsService.preloadManifest().then(() => setPackMeta(ttsService.getAudioPackMeta()));

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoiceInfo);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', syncVoiceInfo);
    }
    return undefined;
  }, [settings]);

  const metrics = useMemo(() => computeDomainMetrics(attempts), [attempts]);
  const subjectMetrics = useMemo(
    () => computeSchoolSubjectMetrics(attempts, allQuests, completedQuestIds),
    [attempts, allQuests, completedQuestIds]
  );
  const activeSeasonInfo = useMemo(() => {
    const seasons = buildAllSeasons(customPacks, allQuests);
    const active = pickDefaultSeason(seasons, completedQuestIds);
    const progress = getSeasonProgress(active, completedQuestIds);
    const maxSeasonNumber =
      seasons.length > 0 ? seasons[seasons.length - 1].seasonNumber : active.seasonNumber;
    return { active, progress, maxSeasonNumber };
  }, [customPacks, allQuests, completedQuestIds]);

  const nextPlan = useMemo(
    () => generateNextPlan(metrics, subjectMetrics),
    [metrics, subjectMetrics]
  );
  const clinicianMarkdown = useMemo(
    () => generateItalianClinicianReportMarkdown(metrics, attempts, sessions, subjectMetrics),
    [metrics, attempts, sessions, subjectMetrics]
  );

  const questCatalog: QuestCatalogItem[] = useMemo(
    () =>
      allQuests.map((q) => ({
        id: q.id,
        module: q.module,
        subSkill: q.subSkill,
        level: q.level,
        schoolSubject: q.schoolSubject,
        titleIt: q.titleIt,
        titleZh: q.titleZh,
      })),
    [allQuests]
  );

  const totalQuestsCount = allQuests.length;
  const completedQuestsCount = useMemo(
    () => allQuests.filter((q) => completedQuestIds.includes(q.id)).length,
    [allQuests, completedQuestIds]
  );
  const overallProgressPct =
    totalQuestsCount > 0 ? Math.round((completedQuestsCount / totalQuestsCount) * 100) : 0;

  const pairingLink = useMemo(() => {
    if (!scriptUrlInput.trim() || !tokenInput.trim()) return '';
    return driveSyncService.buildPairingLink(scriptUrlInput, tokenInput);
  }, [scriptUrlInput, tokenInput]);

  const copyText = async (text: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg(successLabel);
    } catch {
      setStatusMsg('复制失败，请手动全选复制文本框内容');
    }
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  const handleExportCsv = () => {
    const header =
      'id,timestamp,module,subSkill,questId,level,firstTrySuccess,attemptCount,usedChineseHint,owlHelpClicks,ttsReplays,thinkingTimeMs,durationMs\n';
    const rows = attempts
      .map(
        (a) =>
          `${a.id},${a.timestamp},${a.module},${a.subSkill},${a.questId},${a.level},${a.firstTrySuccess},${a.attemptCount},${a.usedChineseHint},${a.owlHelpClicks ?? 0},${a.ttsReplays},${a.thinkingTimeMs},${a.durationMs}`
      )
      .join('\n');
    downloadFile(`yumo_attempts_${new Date().toISOString().slice(0, 10)}.csv`, header + rows, 'text/csv');
    setStatusMsg('已下载 CSV 数据表');
  };

  const handleImportPack = async () => {
    try {
      const parsed = JSON.parse(packJsonInput) as CustomQuestPack;
      if (!parsed.packId || !Array.isArray(parsed.quests) || parsed.quests.length === 0) {
        setStatusMsg('JSON 格式缺少 packId 或 quests 数组，请检查后重试');
        return;
      }
      await storageService.saveCustomPack(parsed);
      await onRefreshData();
      setPackJsonInput('');
      setStatusMsg(`已成功导入关卡包「${parsed.packName || parsed.packId}」（共 ${parsed.quests.length} 关）！`);
    } catch {
      setStatusMsg('JSON 解析失败，请确保复制的是合法 JSON 内容');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: 'var(--font-zh)' }}>
      {/* Parent Header */}
      <section className="paper-card parent-header no-print">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{ background: 'linear-gradient(145deg, #4CC3FF 0%, #257FD6 100%)' }}
            aria-hidden="true"
          >
            📊
          </span>
          <div>
            <div className="game-stage__eyebrow">家长分析后台与 Google Drive 数据中心</div>
            <h1 style={{ fontSize: '1.44rem', marginTop: '2px' }}>
              羽墨认知训练追踪与下一步计划
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn--sm ${demoMode ? 'btn--coral' : 'btn--soft'}`}
            onClick={onToggleDemoMode}
          >
            {demoMode ? '👁️ 正在预览示例数据（点击关闭）' : '👁️ 预览 10 天示例数据'}
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={onBack}>
            ← 返回羽墨岛屿
          </button>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="parent-tabs no-print" role="tablist">
        {(
          [
            ['overview', '📊 认知画像与趋势'],
            ['plan', '🧭 下一步计划 & 意语周报'],
            ['sync', '☁️ Google Drive 同步与关卡包'],
            ['settings', '⚙️ 难度与系统设置'],
          ] as Array<[TabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`parent-tab ${activeTab === id ? 'parent-tab--active' : ''}`}
            onClick={() => {
              setStatusMsg('');
              setActiveTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="success-banner no-print">
          <span>✅ {statusMsg}</span>
        </div>
      )}

      {/* TAB 1: Overview */}
      {activeTab === 'overview' && (
        <>
          <section className="parent-grid-2">
            <div className="paper-card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '1.16rem', marginBottom: '8px' }}>
                10 大认知与学科实践能力雷达（对齐评估基线）
              </h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', marginBottom: '10px' }}>
                综合首试成功率、中文提示脱敏程度与思考稳定度计算（0–100）
              </p>
              <CognitiveRadarChart metrics={metrics} />
            </div>

            <div className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ fontSize: '1.16rem' }}>关键指标速览</h2>
              <div className="metric-cards">
                <div className="metric-card">
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>累计闯关次数</span>
                  <strong style={{ fontSize: '1.5rem', color: 'var(--teal-dark)' }}>{attempts.length}</strong>
                </div>
                <div className="metric-card">
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>🦉 猫头鹰求助次数</span>
                  <strong style={{ fontSize: '1.5rem', color: 'var(--marigold)' }}>
                    {attempts.reduce((s, a) => s + (a.owlHelpClicks ?? 0), 0)} 次
                  </strong>
                </div>
                <div className="metric-card">
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>树洞语音 / 卡片记录</span>
                  <strong style={{ fontSize: '1.5rem', color: 'var(--coral-dark)' }}>{voiceClips.length}</strong>
                </div>
                <div className="metric-card">
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>平均思考停顿</span>
                  <strong style={{ fontSize: '1.5rem' }}>
                    {attempts.length > 0
                      ? `${(attempts.reduce((s, a) => s + a.thinkingTimeMs, 0) / attempts.length / 1000).toFixed(1)}s`
                      : '—'}
                  </strong>
                </div>
                <div className="metric-card">
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>待同步队列</span>
                  <strong style={{ fontSize: '1.5rem', color: pendingSyncCount > 0 ? 'var(--marigold)' : 'var(--sage)' }}>
                    {pendingSyncCount} 条
                  </strong>
                </div>
              </div>

              <div className="scaffold-box">
                <div className="scaffold-box__title">💡 临床诊断拆解观察法</div>
                <p style={{ fontSize: '0.88rem' }}>
                  <strong>高频点“中文提示”</strong> → 卡在意语词汇量；<strong>高频点“🦉猫头鹰”</strong> → 卡在题目指令/步骤理解；<strong>不点提示仍选错</strong> → 卡在语用或隐含推理。
                </p>
              </div>
            </div>
          </section>

          <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '1.16rem' }}>📚 意大利初一四科掌握度看板（Antologia · Epica · Storia · Scienze）</h2>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 700 }}>
                {activeSeasonInfo.active.titleZh}（{activeSeasonInfo.progress.done}/{activeSeasonInfo.progress.total} · {activeSeasonInfo.progress.percent}%）
              </span>
            </div>
            <div className="parent-subject-grid">
              {subjectMetrics.map((sm) => (
                <div key={sm.subject} className="parent-subject-card">
                  <div className="parent-subject-card__head">
                    <div className="parent-subject-card__title">
                      <span style={{ fontSize: '1.3rem' }}>{sm.icon}</span>
                      <div>
                        <div>{sm.labelIt}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-soft)', fontWeight: 600 }}>{sm.labelZh}</div>
                      </div>
                    </div>
                    <strong style={{ fontSize: '1rem', color: sm.accentColor }}>
                      {sm.totalAttempts > 0 ? `${Math.round(sm.firstTryRate * 100)}%` : '待开始'}
                    </strong>
                  </div>

                  <div className="parent-subject-card__bar">
                    <div
                      className="parent-subject-card__fill"
                      style={{
                        width: `${sm.totalQuests > 0 ? Math.max(4, Math.round((sm.completedQuests / sm.totalQuests) * 100)) : 4}%`,
                        background: sm.accentColor,
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                    <span>已完成 {sm.completedQuests}/{sm.totalQuests} 关</span>
                    <span>作答 {sm.totalAttempts} 次 · 掌握度 {sm.masteryScore}</span>
                  </div>
                  {sm.focusUnitZh && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--teal-dark)', fontWeight: 700 }}>
                      🎯 建议单元：{sm.focusUnitZh}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="paper-card" style={{ padding: '20px', overflowX: 'auto' }}>
            <h2 style={{ fontSize: '1.16rem', marginBottom: '12px' }}>分项子技能详情与临床基线对照</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>子技能</th>
                  <th>2025 报告基线</th>
                  <th>练习题数</th>
                  <th>首试成功率</th>
                  <th>中文提示率</th>
                  <th>🦉猫头鹰求助</th>
                  <th>平均思考</th>
                  <th>当前等级</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((m) => (
                  <tr key={m.subSkill}>
                    <td><strong>{m.labelZh}</strong></td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>{m.welcomedBaseline}</td>
                    <td>{m.totalAttempts}</td>
                    <td>{m.totalAttempts ? `${Math.round(m.firstTryRate * 100)}%` : '—'}</td>
                    <td>{m.totalAttempts ? `${Math.round(m.chineseHintRate * 100)}%` : '—'}</td>
                    <td>
                      {m.totalAttempts
                        ? `${Math.round(m.owlHelpRate * 100)}% (${m.totalOwlClicks}次)`
                        : '—'}
                    </td>
                    <td>{m.totalAttempts ? `${(m.avgThinkingTimeMs / 1000).toFixed(1)}s` : '—'}</td>
                    <td><strong>{m.recommendedLevel}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {/* TAB 2: Next Plan + Italian Clinician Report */}
      {activeTab === 'plan' && (
        <>
          <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h2 style={{ fontSize: '1.16rem' }}>📬 自动游玩检测与中文邮件汇报</h2>
              <button
                type="button"
                className="btn btn--coral btn--sm"
                disabled={sendingEmail}
                onClick={async () => {
                  setSendingEmail(true);
                  const res = await driveSyncService.triggerEmailReportNow(settings, questCatalog);
                  setSendingEmail(false);
                  await onRefreshData();
                  setStatusMsg(res.message);
                }}
              >
                {sendingEmail ? '正在生成并发送邮件...' : '📧 立即生成并发送今日中文邮件报告'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {(() => {
                const hasNextPreloaded =
                  activeSeasonInfo.active.seasonNumber < activeSeasonInfo.maxSeasonNumber;
                return (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', flexWrap: 'wrap', gap: '6px' }}>
                    <span>
                      当前活跃季（{activeSeasonInfo.active.titleZh}）：
                      <strong>{activeSeasonInfo.progress.done} / {activeSeasonInfo.progress.total} 关（{activeSeasonInfo.progress.percent}%）</strong>
                    </span>
                    {activeSeasonInfo.progress.percent >= 80 ? (
                      hasNextPreloaded ? (
                        <span style={{ color: 'var(--teal-dark)', fontWeight: 700 }}>
                          ✨ 已达 80%！第 {activeSeasonInfo.active.seasonNumber + 1} 季已预装就绪，通关本季后自动解锁
                        </span>
                      ) : (
                        <span style={{ color: 'var(--coral-dark)', fontWeight: 700 }}>
                          🚨 已达 80%！每日 21:30 巡检将自动研发并上线第 {activeSeasonInfo.active.seasonNumber + 1} 季
                        </span>
                      )
                    ) : hasNextPreloaded ? (
                      <span style={{ color: 'var(--ink-soft)', fontSize: '0.84rem' }}>
                        本季通关后自动解锁已预装的第 {activeSeasonInfo.active.seasonNumber + 1} 季（累计 {completedQuestsCount}/{totalQuestsCount} · {overallProgressPct}%）
                      </span>
                    ) : (
                      <span style={{ color: 'var(--ink-soft)', fontSize: '0.84rem' }}>
                        距 80% 自动更新线还差 {Math.max(0, Math.ceil(activeSeasonInfo.progress.total * 0.8) - activeSeasonInfo.progress.done)} 关（累计 {completedQuestsCount}/{totalQuestsCount} · {overallProgressPct}%）
                      </span>
                    )}
                  </div>
                );
              })()}
              <div
                style={{
                  width: '100%',
                  height: '12px',
                  borderRadius: '999px',
                  background: 'var(--bg-paper)',
                  border: '1px solid var(--border-paper)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, activeSeasonInfo.progress.percent)}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background:
                      activeSeasonInfo.progress.percent >= 80
                        ? 'linear-gradient(90deg, var(--marigold), var(--coral))'
                        : 'linear-gradient(90deg, var(--teal), var(--sage))',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>

            <div className="metric-cards">
              <div className="metric-card">
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>本次打开已完成</span>
                <strong style={{ fontSize: '1.25rem', color: 'var(--teal-dark)' }}>
                  {playMonitor.questsInSession} 关
                </strong>
              </div>
              <div className="metric-card">
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>最近活跃检测</span>
                <strong style={{ fontSize: '1rem' }}>
                  {playMonitor.lastActivityAt
                    ? new Date(playMonitor.lastActivityAt).toLocaleTimeString('zh-CN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '等待开始闯关'}
                </strong>
              </div>
              <div className="metric-card">
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>云端状态信号</span>
                <strong style={{ fontSize: '0.96rem', color: 'var(--ink)' }}>
                  {playMonitor.lastSignalEvent ?? '待命监听中'}
                </strong>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', lineHeight: 1.55 }}>
              网页自动监测羽墨开始、暂停/锁屏离开与 5 分钟静置状态；游玩结束约 10–15 分钟后，由 Google 云端自动汇总当日学习内容、认知与语用分析、剩余课程与下阶段新课开发目标，并发送中文报告至已配置的家长邮箱。每晚 21:30（意大利时间）自动检查进度，超过 80% 即生成新一季并自动上线。
            </p>
          </section>

          <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h2 style={{ fontSize: '1.2rem' }}>🧭 自动生成的「下一步学习计划」</h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() =>
                    void copyText(
                      buildAiAnalysisPromptBundle(attempts, sessions, metrics, subjectMetrics),
                      '已复制「AI 深度分析 + 生成下周 JSON 关卡包」完整指令！可直接粘贴给 AI 分析。'
                    )
                  }
                >
                  🤖 一键复制 AI 深度分析包
                </button>
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={async () => {
                    const json = await storageService.exportAllJson();
                    downloadFile(`yumo_backup_${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
                    setStatusMsg('已下载 JSON 全量备份');
                  }}
                >
                  ⬇️ 导出 JSON
                </button>
                <button type="button" className="btn btn--soft btn--sm" onClick={handleExportCsv}>
                  ⬇️ 导出 CSV
                </button>
              </div>
            </div>

            <p style={{ background: 'var(--bg-paper)', padding: '14px', borderRadius: '14px', fontWeight: 600 }}>
              {nextPlan.weeklySummaryZh}
            </p>

            <div className="metric-cards">
              {nextPlan.priorityTargetsZh.map((t) => (
                <div key={t.subSkill} className="metric-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>🎯 {t.titleZh}</strong>
                    <span className="level-pill level-pill--active" style={{ minHeight: '28px', padding: '2px 10px' }}>
                      建议 {t.suggestedLevel}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>{t.reasonZh}</p>
                  <p style={{ fontSize: '0.88rem', color: 'var(--teal-dark)', fontWeight: 600 }}>{t.actionPlanZh}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="paper-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h2 style={{ fontSize: '1.2rem' }}>
                🇮🇹 意大利语治疗师周报（Logopedista / Psicoterapeuta 专用）
              </h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--soft btn--sm" onClick={() => window.print()}>
                  🖨️ 打印 / 存为 PDF
                </button>
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={() =>
                    downloadFile(
                      `Relazione_Yumo_${new Date().toISOString().slice(0, 10)}.md`,
                      clinicianMarkdown,
                      'text/markdown'
                    )
                  }
                >
                  ⬇️ 下载 .md 报告
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={async () => {
                    const res = await driveSyncService.saveReportToDrive(
                      settings,
                      `Relazione_Yumo_${new Date().toISOString().slice(0, 10)}.md`,
                      clinicianMarkdown
                    );
                    setStatusMsg(res.message);
                  }}
                >
                  ☁️ 存入 Google Drive
                </button>
              </div>
            </div>

            <pre
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'var(--font-body)',
                background: 'var(--bg-paper)',
                padding: '16px',
                borderRadius: '14px',
                fontSize: '0.9rem',
                border: '1px solid var(--border-paper)',
              }}
            >
              {clinicianMarkdown}
            </pre>
          </section>
        </>
      )}

      {/* TAB 3: Google Drive Sync & Custom Packs */}
      {activeTab === 'sync' && (
        <section className="parent-grid-2">
          <div className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ fontSize: '1.16rem' }}>☁️ Google Drive 数据库连接配置</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
              按照部署指南粘贴 Google Apps Script 部署网址与同步密钥后，iPad 学习记录与录音将自动免登录写入您的 Drive（<code>Yumo_IsolaDiCarta_DB</code>）和 Sheets。
            </p>

            <label className="form-field">
              <span>Apps Script Web App URL</span>
              <input
                type="url"
                className="form-input"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={scriptUrlInput}
                onChange={(e) => setScriptUrlInput(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>同步密钥（SYNC_TOKEN）</span>
              <input
                type="text"
                className="form-input"
                placeholder="填写您在 Apps Script 中设置的 SYNC_TOKEN"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
            </label>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={async () => {
                  const next = { ...settings, appsScriptUrl: scriptUrlInput.trim(), syncToken: tokenInput.trim() };
                  await onSaveSettings(next);
                  const res = await driveSyncService.pingConnection(next);
                  setStatusMsg(res.message);
                }}
              >
                💾 保存并测试连通性
              </button>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={async () => {
                  const res = await driveSyncService.flushQueue(settings, questCatalog);
                  await onRefreshData();
                  setStatusMsg(res.message);
                }}
              >
                ⬆️ 立即补传队列 ({pendingSyncCount})
              </button>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={async () => {
                  const res = await driveSyncService.pullCustomPacks(settings);
                  await onRefreshData();
                  setStatusMsg(res.message);
                }}
              >
                ⬇️ 从 Drive 拉取最新关卡包
              </button>
              <button
                type="button"
                className="btn btn--coral btn--sm"
                disabled={sendingEmail}
                onClick={async () => {
                  setSendingEmail(true);
                  const res = await driveSyncService.triggerEmailReportNow(settings, questCatalog);
                  setSendingEmail(false);
                  await onRefreshData();
                  setStatusMsg(res.message);
                }}
              >
                {sendingEmail ? '正在发送邮件...' : '📧 发送中文汇报邮件'}
              </button>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', background: 'var(--bg-paper)', padding: '10px 12px', borderRadius: '10px' }}>
              自动监测状态：本次已追踪完成 <strong>{playMonitor.questsInSession}</strong> 关 · 总体进度 <strong>{completedQuestsCount}/{totalQuestsCount}（{overallProgressPct}%）</strong>
              {playMonitor.lastSignalEvent ? ` · 最近上报：${playMonitor.lastSignalEvent}` : ''}
            </div>

            {pairingLink && (
              <div className="scaffold-box">
                <div className="scaffold-box__title">🔗 一键免输 iPad 配对链接</div>
                <p style={{ fontSize: '0.82rem', marginBottom: '8px' }}>
                  在 iPad Safari 打开此链接即可自动完成同步配置并清除 URL 参数：
                </p>
                <button
                  type="button"
                  className="btn btn--scaffold btn--sm"
                  onClick={() => void copyText(pairingLink, '已复制 iPad 一键配对链接！')}
                >
                  📋 复制 iPad 配对链接
                </button>
              </div>
            )}
          </div>

          <div className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ fontSize: '1.16rem' }}>🧩 自定义关卡包热更新（已加载 {customPacks.length} 个）</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
              分析完数据后，可以把 AI 生成的新 JSON 关卡包直接上传到 Drive 的 <code>03_Custom_Packs</code> 目录，或在此直接粘贴导入：
            </p>

            {customPacks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {customPacks.map((p) => (
                  <div
                    key={p.packId}
                    style={{
                      background: 'var(--bg-paper)',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong>{p.packName}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                        {p.quests.length} 关 · {p.createdAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--soft btn--sm"
                      onClick={async () => {
                        await storageService.deleteCustomPack(p.packId);
                        await onRefreshData();
                      }}
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              className="form-input"
              rows={6}
              placeholder='粘贴 AI 生成的 CustomQuestPack JSON（包含 "packId" 和 "quests"）...'
              value={packJsonInput}
              onChange={(e) => setPackJsonInput(e.target.value)}
            />
            <button type="button" className="btn btn--coral btn--sm" onClick={() => void handleImportPack()}>
              ➕ 验证并导入新关卡包
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: Settings */}
      {activeTab === 'settings' && (
        <section className="parent-grid-2">
          <div className="paper-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 style={{ fontSize: '1.2rem' }}>⚙️ 训练节奏与辅助参数</h2>

            <div className="form-field">
              <span>难度梯度模式</span>
              <div className="level-pills">
                {(['auto', 'L1', 'L2', 'L3'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`level-pill ${settings.difficultyMode === mode ? 'level-pill--active' : ''}`}
                    onClick={() => void onSaveSettings({ ...settings, difficultyMode: mode as 'auto' | Level })}
                  >
                    {mode === 'auto' ? '自适应推荐 (Auto)' : mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span>朗读语速</span>
              <div className="level-pills">
                <button
                  type="button"
                  className={`level-pill ${settings.ttsRate === 0.78 ? 'level-pill--active' : ''}`}
                  onClick={() => void onSaveSettings({ ...settings, ttsRate: 0.78 })}
                >
                  🐢 慢速女老师（0.85x 无损不变调）
                </button>
                <button
                  type="button"
                  className={`level-pill ${settings.ttsRate === 0.88 ? 'level-pill--active' : ''}`}
                  onClick={() => void onSaveSettings({ ...settings, ttsRate: 0.88 })}
                >
                  🗣️ 正常课堂语速（1.0x 推荐）
                </button>
              </div>
            </div>

            <div className="form-field">
              <span>每日轻冒险目标关卡数（防疲劳控制）</span>
              <div className="level-pills">
                {([2, 3, 4] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`level-pill ${settings.dailyGoal === g ? 'level-pill--active' : ''}`}
                    onClick={() => void onSaveSettings({ ...settings, dailyGoal: g })}
                  >
                    每日 {g} 关
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span>修改家长密码（4–6 位数字）</span>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  className="form-input"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                />
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={async () => {
                    if (newPin.length < 4) {
                      setStatusMsg('密码至少 4 位数字');
                      return;
                    }
                    await onSaveSettings({ ...settings, pinCode: newPin });
                    setStatusMsg('家长密码已更新');
                  }}
                >
                  保存密码
                </button>
              </div>
            </div>

            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-paper)', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={async () => {
                  await storageService.resetAllData();
                  await onRefreshData();
                  setStatusMsg('已重置本地学习记录与折纸收集进度');
                }}
              >
                🗑️ 清空本地所有学习数据
              </button>
              {onLockDevice && (
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={onLockDevice}
                >
                  🔒 锁定本设备
                </button>
              )}
            </div>
          </div>

          <div className="paper-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h2 style={{ fontSize: '1.2rem' }}>🎵 背景音乐与拟人语音设置</h2>

            <div className="form-field">
              <span>动森风海岛音乐（开口读题自动压低、录音时自动静音）</span>
              <div className="level-pills">
                <button
                  type="button"
                  className={`level-pill ${settings.bgmEnabled ? 'level-pill--active' : ''}`}
                  onClick={() => {
                    audioEngine.unlock();
                    void onSaveSettings({ ...settings, bgmEnabled: true });
                    setStatusMsg('已开启轻松海岛循环音乐');
                  }}
                >
                  🎵 循环开启
                </button>
                <button
                  type="button"
                  className={`level-pill ${!settings.bgmEnabled ? 'level-pill--active' : ''}`}
                  onClick={() => {
                    void onSaveSettings({ ...settings, bgmEnabled: false });
                    setStatusMsg('已关闭背景音乐');
                  }}
                >
                  🔇 暂停静音
                </button>
                {(['soft', 'medium'] as BgmVolumePreset[]).map((vol) => (
                  <button
                    key={vol}
                    type="button"
                    className={`level-pill ${(settings.bgmVolume ?? 'soft') === vol ? 'level-pill--active' : ''}`}
                    onClick={() => {
                      audioEngine.unlock();
                      void onSaveSettings({ ...settings, bgmVolume: vol });
                      setStatusMsg(vol === 'soft' ? '音量已设为轻柔陪伴档' : '音量已设为明快氛围档');
                    }}
                  >
                    {vol === 'soft' ? '轻柔陪伴（默认）' : '明快氛围'}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span>语音拟人引擎</span>
              <div className="level-pills">
                {(
                  [
                    ['neural_pack', '✨ 女老师真人神经语音包（免费加速 + 离线缓存，推荐）'],
                    ['browser', '系统高清女声（免费纯离线）'],
                    ['openai_compatible', 'AI 真人语气语音（自定义 Key）'],
                  ] as Array<[VoiceEngineMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className={`level-pill ${(settings.voiceEngine ?? 'neural_pack') === mode ? 'level-pill--active' : ''}`}
                    onClick={() => void onSaveSettings({ ...settings, voiceEngine: mode })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {(settings.voiceEngine ?? 'neural_pack') === 'neural_pack' && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #ecfeff 0%, #f0fdf4 100%)',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1.5px solid #99f6e4',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f766e' }}>
                  👩‍🏫 女老师神经语音包已启用（Cloudflare 全球免费加速）
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink)', lineHeight: 1.55 }}>
                  <div>
                    意语女老师：<strong>Sara (Kokoro-82M)</strong> · 中文女老师：<strong>晓晓 (Kokoro v1.1-zh)</strong>
                  </div>
                  <div style={{ color: 'var(--ink-soft)', marginTop: '2px' }}>
                    云端语音包：
                    <strong>
                      {packMeta.ready
                        ? `意语 ${packMeta.itCount} 条 · 中文 ${packMeta.zhCount} 条`
                        : '连接中（离线自动切系统女声）'}
                    </strong>
                    {' · '}已离线缓存 <strong>{packCacheCount}</strong> 条
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn--tts btn--sm"
                    onClick={() => {
                      audioEngine.unlock();
                      ttsService.testVoice('it');
                    }}
                  >
                    🔊 试听意大利语女老师
                  </button>
                  <button
                    type="button"
                    className="btn btn--scaffold btn--sm"
                    onClick={() => {
                      audioEngine.unlock();
                      ttsService.testVoice('zh');
                    }}
                  >
                    🔊 试听中文女老师
                  </button>
                  <button
                    type="button"
                    className="btn btn--soft btn--sm"
                    onClick={async () => {
                      await storageService.clearAudioPackCache();
                      setPackCacheCount(0);
                      setStatusMsg('已清空女老师离线音频缓存');
                    }}
                  >
                    🧹 清空音频缓存
                  </button>
                </div>
              </div>
            )}

            <div style={{ background: 'var(--bg-paper)', padding: '12px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '0.86rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <span>
                  意语当前音色：<strong>{activeItVoice?.name ?? '默认系统音色'}</strong>
                </span>
                <span style={{ color: activeItVoice?.quality === 'standard' ? 'var(--coral-dark)' : 'var(--teal-dark)', fontWeight: 700 }}>
                  {activeItVoice?.quality === 'premium'
                    ? '✨ 超清拟人'
                    : activeItVoice?.quality === 'enhanced'
                    ? '✨ 高清增强'
                    : 'ℹ️ 当前为标准音色'}
                </span>
              </div>

              {itVoices.length > 0 && (
                <select
                  className="form-input"
                  value={settings.preferredItVoiceName ?? activeItVoice?.name ?? ''}
                  onChange={(e) =>
                    void onSaveSettings({ ...settings, preferredItVoiceName: e.target.value })
                  }
                  aria-label="选择意大利语音色"
                >
                  {itVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.labelZh}
                    </option>
                  ))}
                </select>
              )}

              <div style={{ fontSize: '0.86rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <span>
                  中文当前音色：<strong>{activeZhVoice?.name ?? '默认系统音色'}</strong>
                </span>
                <span style={{ color: activeZhVoice?.quality === 'standard' ? 'var(--ink-soft)' : 'var(--teal-dark)', fontWeight: 700 }}>
                  {activeZhVoice?.quality === 'premium'
                    ? '✨ 超清拟人'
                    : activeZhVoice?.quality === 'enhanced'
                    ? '✨ 高清增强'
                    : 'ℹ️ 标准音色'}
                </span>
              </div>

              {zhVoices.length > 0 && (
                <select
                  className="form-input"
                  value={settings.preferredZhVoiceName ?? activeZhVoice?.name ?? ''}
                  onChange={(e) =>
                    void onSaveSettings({ ...settings, preferredZhVoiceName: e.target.value })
                  }
                  aria-label="选择中文音色"
                >
                  {zhVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.labelZh}
                    </option>
                  ))}
                </select>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--tts btn--sm"
                  onClick={() => {
                    audioEngine.unlock();
                    ttsService.testVoice('it');
                  }}
                >
                  🔊 试听意大利语语气
                </button>
                <button
                  type="button"
                  className="btn btn--scaffold btn--sm"
                  onClick={() => {
                    audioEngine.unlock();
                    ttsService.testVoice('zh');
                  }}
                >
                  🔊 试听中文语气
                </button>
              </div>
            </div>

            {(!activeItVoice || activeItVoice.quality === 'standard') && (
              <div className="scaffold-box">
                <div className="scaffold-box__title">💡 免费解锁 iPad 苹果真人级音色（效果提升极大）</div>
                <p style={{ fontSize: '0.83rem', lineHeight: 1.55 }}>
                  在 iPad 上打开：<strong>设置 → 辅助功能 → 朗读内容 → 声音 → 意大利语（Italiano）</strong>，下载免费的 <strong>Federica（高级/增强）</strong> 或 <strong>Alice（增强）</strong>；同理在<strong>中文（普通话）</strong>下载 <strong>婷婷 / Siri 增强音色</strong>，网页会自动切换为最温暖自然的人声。
                </p>
              </div>
            )}

            {(settings.voiceEngine ?? 'neural_pack') === 'openai_compatible' && (
              <div style={{ background: 'var(--bg-paper)', padding: '14px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '10px', border: '1px solid var(--border-paper)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--teal-dark)' }}>
                  ✨ AI 超拟人语音配置（仅保存在本台 iPad 本地）
                </div>
                <label className="form-field">
                  <span>API Key（不会上传至任何公开仓库）</span>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="填入兼容 OpenAI /v1/audio/speech 的 TTS Key"
                    value={aiApiKeyInput}
                    onChange={(e) => setAiApiKeyInput(e.target.value)}
                  />
                </label>
                <label className="form-field">
                  <span>AI 拟人音色（推荐 coral / nova）</span>
                  <select
                    className="form-input"
                    value={aiVoiceInput}
                    onChange={(e) => setAiVoiceInput(e.target.value)}
                  >
                    <option value="coral">coral — 温暖活泼、类似豆包（强烈推荐）</option>
                    <option value="nova">nova — 温柔亲切大姐姐</option>
                    <option value="shimmer">shimmer — 轻盈清晰安抚</option>
                    <option value="sage">sage — 从容温和讲解</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>语音接口地址与模型（高级可选）</span>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="url"
                      className="form-input"
                      style={{ flex: 2, minWidth: '180px' }}
                      value={aiApiUrlInput}
                      onChange={(e) => setAiApiUrlInput(e.target.value)}
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: 1, minWidth: '120px' }}
                      value={aiModelInput}
                      onChange={(e) => setAiModelInput(e.target.value)}
                    />
                  </div>
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={async () => {
                      await onSaveSettings({
                        ...settings,
                        voiceEngine: 'openai_compatible',
                        aiTtsApiUrl: aiApiUrlInput.trim() || 'https://api.openai.com/v1/audio/speech',
                        aiTtsApiKey: aiApiKeyInput.trim(),
                        aiTtsModel: aiModelInput.trim() || 'gpt-4o-mini-tts',
                        aiTtsVoice: aiVoiceInput.trim() || 'coral',
                      });
                      setStatusMsg('已保存 AI 超拟人语音配置，可以点击右侧试听按钮体验效果！');
                    }}
                  >
                    💾 保存 AI 语音配置
                  </button>
                  <button
                    type="button"
                    className="btn btn--tts btn--sm"
                    onClick={() => {
                      audioEngine.unlock();
                      ttsService.testVoice('it');
                    }}
                  >
                    🔊 试听 AI 拟人语气
                  </button>
                  <button
                    type="button"
                    className="btn btn--soft btn--sm"
                    onClick={async () => {
                      await storageService.clearTtsCache();
                      setCachedAudioCount(0);
                      setStatusMsg('已清空本地 AI 语音缓存');
                    }}
                  >
                    🧹 清空缓存 ({cachedAudioCount} 条)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
