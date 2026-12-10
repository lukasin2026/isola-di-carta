import React, { useMemo, useState } from 'react';
import {
  buildAiAnalysisPromptBundle,
  computeDomainMetrics,
  generateItalianClinicianReportMarkdown,
  generateNextPlan,
} from '../services/adaptiveEngine';
import { driveSyncService } from '../services/driveSyncService';
import { storageService } from '../services/storageService';
import type {
  AttemptRecord,
  CustomQuestPack,
  DomainMetric,
  Level,
  ParentSettings,
  PlayMonitorState,
  Quest,
  QuestCatalogItem,
  SessionRecord,
  VoiceClipRecord,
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
  reading_comprehension: '阅读审题',
};

// Clean SVG 8-axis cognitive radar chart mapped to clinical baselines
const CognitiveRadarChart: React.FC<{ metrics: DomainMetric[] }> = ({ metrics }) => {
  const axes = metrics.slice(0, 8);
  const cx = 180;
  const cy = 165;
  const radius = 104;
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
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [scriptUrlInput, setScriptUrlInput] = useState(settings.appsScriptUrl);
  const [tokenInput, setTokenInput] = useState(settings.syncToken);
  const [newPin, setNewPin] = useState(settings.pinCode);
  const [packJsonInput, setPackJsonInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  const metrics = useMemo(() => computeDomainMetrics(attempts), [attempts]);
  const nextPlan = useMemo(() => generateNextPlan(metrics), [metrics]);
  const clinicianMarkdown = useMemo(
    () => generateItalianClinicianReportMarkdown(metrics, attempts, sessions),
    [metrics, attempts, sessions]
  );

  const questCatalog: QuestCatalogItem[] = useMemo(
    () =>
      allQuests.map((q) => ({
        id: q.id,
        module: q.module,
        subSkill: q.subSkill,
        level: q.level,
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
        <div>
          <div className="game-stage__eyebrow">家长分析后台与 Google Drive 数据中心</div>
          <h1 style={{ fontSize: '1.48rem', marginTop: '2px' }}>
            羽墨认知训练追踪与下一步计划
          </h1>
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
                8 大认知与语用能力雷达（对齐评估基线）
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', flexWrap: 'wrap', gap: '6px' }}>
                <span>
                  总课程完成进度：<strong>{completedQuestsCount} / {totalQuestsCount} 关（{overallProgressPct}%）</strong>
                </span>
                {overallProgressPct >= 80 ? (
                  <span style={{ color: 'var(--coral-dark)', fontWeight: 700 }}>
                    🚨 已超 80%，建议生成下阶段新课
                  </span>
                ) : (
                  <span style={{ color: 'var(--ink-soft)', fontSize: '0.84rem' }}>
                    距 80% 新课触发线还差 {Math.max(0, Math.ceil(totalQuestsCount * 0.8) - completedQuestsCount)} 关
                  </span>
                )}
              </div>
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
                    width: `${Math.min(100, overallProgressPct)}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background:
                      overallProgressPct >= 80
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
              网页自动监测羽墨开始、暂停/锁屏离开与 5 分钟静置状态；游玩结束约 10–15 分钟后，由 Google 云端自动汇总当日学习内容、认知与语用分析、剩余课程与下阶段新课开发目标，并发送中文报告至已配置的家长邮箱（全程云端执行，无需电脑开机）。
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
                      buildAiAnalysisPromptBundle(attempts, sessions, metrics),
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
        <section className="paper-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px' }}>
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
            <span>意大利语朗读语速</span>
            <div className="level-pills">
              <button
                type="button"
                className={`level-pill ${settings.ttsRate === 0.78 ? 'level-pill--active' : ''}`}
                onClick={() => void onSaveSettings({ ...settings, ttsRate: 0.78 })}
              >
                0.78x 慢速清晰
              </button>
              <button
                type="button"
                className={`level-pill ${settings.ttsRate === 0.88 ? 'level-pill--active' : ''}`}
                onClick={() => void onSaveSettings({ ...settings, ttsRate: 0.88 })}
              >
                0.88x 自然从容（推荐）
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

          <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-paper)' }}>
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
          </div>
        </section>
      )}
    </div>
  );
};
