import type {
  AttemptRecord,
  DomainMetric,
  Level,
  ModuleId,
  NextPlanRecommendation,
  ParentSettings,
  Quest,
  SchoolSubject,
  SchoolSubjectMetric,
  SessionRecord,
  SubSkill,
  UserProfile,
} from '../types/curriculum';

interface DomainMeta {
  subSkill: SubSkill;
  module: ModuleId;
  labelZh: string;
  labelIt: string;
  welcomedBaseline: string;
}

export const DOMAIN_META_LIST: DomainMeta[] = [
  {
    subSkill: 'comic_sequence',
    module: 'fumetti',
    labelZh: '漫画对话排序',
    labelIt: 'Sequenza nei fumetti',
    welcomedBaseline: 'APL Medea Fumetti: 0 (<5° pct)',
  },
  {
    subSkill: 'implicit_meaning',
    module: 'fumetti',
    labelZh: '隐含意思推理',
    labelIt: 'Significati impliciti',
    welcomedBaseline: 'APL Medea Implicito: 2 (5° pct)',
  },
  {
    subSkill: 'metaphor',
    module: 'fumetti',
    labelZh: '比喻与非字面语义',
    labelIt: 'Metafore quotidiane',
    welcomedBaseline: 'APL Medea Metafore: 2 (<5° pct)',
  },
  {
    subSkill: 'social_situation',
    module: 'fumetti',
    labelZh: '校园社交语用',
    labelIt: 'Situazioni sociali',
    welcomedBaseline: 'APL Medea Situazioni: 1 (<5° pct) · MASC-2 Ansia sociale T73',
  },
  {
    subSkill: 'lexical_naming',
    module: 'parole',
    labelZh: '词汇理解与精准命名',
    labelIt: 'Lessico e denominazione',
    welcomedBaseline: 'BVL Denominazione -2.0 DS · Comprensione lessicale -2.0 DS',
  },
  {
    subSkill: 'synonyms',
    module: 'parole',
    labelZh: '近义词与概念关联',
    labelIt: 'Sinonimi e somiglianze',
    welcomedBaseline: 'WISC-IV Vocabolario 5 · Somiglianze 7',
  },
  {
    subSkill: 'narrative_order',
    module: 'parole',
    labelZh: '故事叙事连贯性',
    labelIt: 'Coerenza narrativa',
    welcomedBaseline: 'Narrazione spontanea non lineare e frammentata',
  },
  {
    subSkill: 'concept_match',
    module: 'parole',
    labelZh: '概念连线分类（初一实践）',
    labelIt: 'Collegamenti e classificazione',
    welcomedBaseline: 'PDP Strumento compensativo: collegamenti e mappe visive',
  },
  {
    subSkill: 'reading_comprehension',
    module: 'faro',
    labelZh: '独立阅读与审题理解',
    labelIt: 'Comprensione del testo',
    welcomedBaseline: 'MT-3 Comprensione 6/24 (-2.48 DS, <5° pct)',
  },
  {
    subSkill: 'math_word_problem',
    module: 'faro',
    labelZh: '数学应用题文字转化',
    labelIt: 'Problemi aritmetici narrati',
    welcomedBaseline: 'BDE-2 Calcolo 132 vs Problemi 5° pct',
  },
  {
    subSkill: 'oral_expression',
    module: 'voce',
    labelZh: '零压力口语表达',
    labelIt: 'Espressione orale protetta',
    welcomedBaseline: 'Eloquio ridotto e inibizione da ansia di giudizio',
  },
];

function computeNextLevel(attempts: AttemptRecord[]): Level {
  if (attempts.length < 3) return 'L1';
  const recent = attempts.slice(-4);
  const acc = recent.filter((a) => a.firstTrySuccess).length / recent.length;
  const avgHint = recent.filter((a) => a.usedChineseHint).length / recent.length;
  const lastLevel = recent[recent.length - 1].level;
  if (acc >= 0.85 && avgHint <= 0.25) {
    if (lastLevel === 'L1') return 'L2';
    if (lastLevel === 'L2') return 'L3';
    return 'L3';
  }
  if (acc < 0.45 && lastLevel === 'L3') return 'L2';
  if (acc < 0.4 && lastLevel === 'L2') return 'L1';
  return lastLevel;
}

export function computeDomainMetrics(attempts: AttemptRecord[]): DomainMetric[] {
  return DOMAIN_META_LIST.map((meta) => {
    const items = attempts
      .filter((a) => a.subSkill === meta.subSkill)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const total = items.length;
    if (total === 0) {
      return {
        subSkill: meta.subSkill,
        labelZh: meta.labelZh,
        labelIt: meta.labelIt,
        welcomedBaseline: meta.welcomedBaseline,
        totalAttempts: 0,
        firstTryRate: 0,
        chineseHintRate: 0,
        owlHelpRate: 0,
        totalOwlClicks: 0,
        avgThinkingTimeMs: 0,
        avgTtsReplays: 0,
        recommendedLevel: 'L1',
        masteryScore: 35,
        trend: 'steady',
      };
    }

    const firstTryRate = items.filter((a) => a.firstTrySuccess).length / total;
    const chineseHintRate = items.filter((a) => a.usedChineseHint).length / total;
    const totalOwlClicks = items.reduce((sum, a) => sum + (a.owlHelpClicks ?? 0), 0);
    const owlHelpRate = items.filter((a) => (a.owlHelpClicks ?? 0) > 0).length / total;
    const avgThinkingTimeMs =
      items.reduce((sum, a) => sum + a.thinkingTimeMs, 0) / total;
    const avgTtsReplays = items.reduce((sum, a) => sum + a.ttsReplays, 0) / total;
    const recommendedLevel = computeNextLevel(items);

    const masteryScore = Math.round(
      Math.min(
        100,
        Math.max(
          20,
          firstTryRate * 70 +
            (1 - chineseHintRate) * 15 +
            (1 - owlHelpRate) * 10 +
            Math.min(total, 5) * 1
        )
      )
    );

    let trend: 'up' | 'steady' | 'needs_support' = 'steady';
    if (total >= 4) {
      const half = Math.floor(total / 2);
      const earlyAcc =
        items.slice(0, half).filter((a) => a.firstTrySuccess).length / half;
      const lateAcc =
        items.slice(half).filter((a) => a.firstTrySuccess).length / (total - half);
      if (lateAcc - earlyAcc >= 0.15) trend = 'up';
      else if (lateAcc < 0.5) trend = 'needs_support';
    } else if (firstTryRate < 0.5) {
      trend = 'needs_support';
    }

    return {
      subSkill: meta.subSkill,
      labelZh: meta.labelZh,
      labelIt: meta.labelIt,
      welcomedBaseline: meta.welcomedBaseline,
      totalAttempts: total,
      firstTryRate,
      chineseHintRate,
      owlHelpRate,
      totalOwlClicks,
      avgThinkingTimeMs,
      avgTtsReplays,
      recommendedLevel,
      masteryScore,
      trend,
    };
  });
}

// Select 3 balanced daily quests:
// 1) Confidence opener (Atelier delle Parole or Faro Math leveraging visual/calculation strengths)
// 2) Core pragmatic target (Fumetti & Segreti)
// 3) Reading comprehension or Gentle Treehole expression
export function selectDailyAdventureQuests(
  allQuests: Quest[],
  attempts: AttemptRecord[],
  profile: UserProfile,
  settings: ParentSettings
): Quest[] {
  const metrics = computeDomainMetrics(attempts);
  const completedSet = new Set(profile.completedQuestIds);

  const levelForModule = (subSkill: SubSkill): Level => {
    if (settings.difficultyMode !== 'auto') return settings.difficultyMode;
    const found = metrics.find((m) => m.subSkill === subSkill);
    return found?.recommendedLevel ?? 'L1';
  };

  const pickBestFromPool = (pool: Quest[], usedIds: Set<string>): Quest | undefined => {
    const candidates = pool.filter((q) => !usedIds.has(q.id));
    if (candidates.length === 0) return undefined;
    const uncompleted = candidates.filter((q) => !completedSet.has(q.id));
    const activePool = uncompleted.length > 0 ? uncompleted : candidates;
    const levelMatched = activePool.filter(
      (q) => q.level === levelForModule(q.subSkill)
    );
    const chosenPool = levelMatched.length > 0 ? levelMatched : activePool;
    return chosenPool[0];
  };

  const selected: Quest[] = [];
  const usedIds = new Set<string>();

  const slot1 = pickBestFromPool(
    allQuests.filter((q) => q.module === 'parole' || q.kind === 'math_word_problem'),
    usedIds
  );
  if (slot1) {
    selected.push(slot1);
    usedIds.add(slot1.id);
  }

  // Prioritize Fumetti subskills with lowest mastery or fewest attempts
  const fumettiOrder = [...metrics]
    .filter((m) =>
      ['comic_sequence', 'implicit_meaning', 'metaphor', 'social_situation'].includes(m.subSkill)
    )
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .map((m) => m.subSkill);

  let slot2: Quest | undefined;
  for (const targetSub of fumettiOrder) {
    slot2 = pickBestFromPool(
      allQuests.filter((q) => q.module === 'fumetti' && q.subSkill === targetSub),
      usedIds
    );
    if (slot2) break;
  }
  if (!slot2) {
    slot2 = pickBestFromPool(
      allQuests.filter((q) => q.module === 'fumetti'),
      usedIds
    );
  }
  if (slot2) {
    selected.push(slot2);
    usedIds.add(slot2.id);
  }

  const slot3 = pickBestFromPool(
    allQuests.filter((q) => q.kind === 'reading_comprehension' || q.module === 'voce'),
    usedIds
  );
  if (slot3) {
    selected.push(slot3);
    usedIds.add(slot3.id);
  }

  if (settings.dailyGoal === 2) return selected.slice(0, 2);
  if (settings.dailyGoal === 4) {
    const slot4 = pickBestFromPool(allQuests, usedIds);
    if (slot4) selected.push(slot4);
  }
  return selected;
}

const SCHOOL_SUBJECT_DEFS: Array<{
  subject: SchoolSubject;
  labelIt: string;
  labelZh: string;
  icon: string;
  accentColor: string;
}> = [
  { subject: 'antologia', labelIt: 'Antologia', labelZh: '文学阅读与叙事', icon: '📖', accentColor: '#E11D48' },
  { subject: 'epica', labelIt: 'Epica', labelZh: '神话与荷马史诗', icon: '⚔️', accentColor: '#D97706' },
  { subject: 'storia', labelIt: 'Storia', labelZh: '中世纪与欧洲史', icon: '🏛️', accentColor: '#7C3AED' },
  { subject: 'scienze', labelIt: 'Scienze', labelZh: '科学方法与生物物质', icon: '🔬', accentColor: '#059669' },
];

export function computeSchoolSubjectMetrics(
  attempts: AttemptRecord[],
  allQuests: Quest[],
  completedQuestIds: string[] = []
): SchoolSubjectMetric[] {
  const questById = new Map(allQuests.map((q) => [q.id, q]));
  const completedSet = new Set(completedQuestIds);

  return SCHOOL_SUBJECT_DEFS.map((def) => {
    const subjectQuests = allQuests.filter((q) => q.schoolSubject === def.subject);
    const totalQuests = subjectQuests.length;
    const completedQuests = subjectQuests.filter((q) => completedSet.has(q.id)).length;

    const subjectAttempts = attempts.filter((a) => {
      const resolvedSubject = a.schoolSubject ?? questById.get(a.questId)?.schoolSubject;
      return resolvedSubject === def.subject;
    });

    const totalAttempts = subjectAttempts.length;
    const firstTryRate =
      totalAttempts > 0
        ? subjectAttempts.filter((a) => a.firstTrySuccess).length / totalAttempts
        : 0;
    const chineseHintRate =
      totalAttempts > 0
        ? subjectAttempts.filter((a) => a.usedChineseHint).length / totalAttempts
        : 0;
    const avgThinkingTimeMs =
      totalAttempts > 0
        ? subjectAttempts.reduce((sum, a) => sum + a.thinkingTimeMs, 0) / totalAttempts
        : 0;

    const masteryScore =
      totalAttempts === 0
        ? 35
        : Math.round(
            Math.min(
              100,
              Math.max(25, firstTryRate * 72 + (1 - chineseHintRate) * 18 + Math.min(totalAttempts, 5) * 2)
            )
          );

    const strugglingAttempt = [...subjectAttempts]
      .reverse()
      .find((a) => !a.firstTrySuccess || a.usedChineseHint);
    const nextUnfinished = subjectQuests.find((q) => !completedSet.has(q.id));
    const focusUnitZh =
      (strugglingAttempt && questById.get(strugglingAttempt.questId)?.unitTagZh) ||
      nextUnfinished?.unitTagZh ||
      subjectQuests[0]?.unitTagZh;

    return {
      subject: def.subject,
      labelIt: def.labelIt,
      labelZh: def.labelZh,
      icon: def.icon,
      accentColor: def.accentColor,
      totalQuests,
      completedQuests,
      totalAttempts,
      firstTryRate,
      chineseHintRate,
      avgThinkingTimeMs,
      masteryScore,
      focusUnitZh,
    };
  });
}

export function generateNextPlan(
  metrics: DomainMetric[],
  subjectMetrics: SchoolSubjectMetric[] = []
): NextPlanRecommendation {
  const active = metrics.filter((m) => m.totalAttempts > 0);
  const strengths = active
    .filter((m) => m.firstTryRate >= 0.75)
    .slice(0, 3)
    .map(
      (m) =>
        `${m.labelZh}（首试成功 ${Math.round(m.firstTryRate * 100)}%，中文脚手架依赖 ${Math.round(m.chineseHintRate * 100)}%）`
    );

  if (strengths.length === 0) {
    strengths.push('羽墨已拥有极佳的视觉推理（IRP=135）与计算力（132），通过图像脚手架能快速建立答题信心。');
  }

  const priorityList = [...metrics]
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .slice(0, 3)
    .map((m) => {
      let reasonZh = `当前综合掌握度 ${m.masteryScore}/100`;
      if (m.totalAttempts === 0) {
        reasonZh = `临床基线偏弱（${m.welcomedBaseline}），尚未进行系统练习。`;
      } else {
        reasonZh = `首试正确率 ${Math.round(m.firstTryRate * 100)}%，中文提示使用率 ${Math.round(m.chineseHintRate * 100)}%，平均思考 ${(m.avgThinkingTimeMs / 1000).toFixed(1)} 秒。`;
      }

      const actionMap: Record<SubSkill, string> = {
        comic_sequence: '每天安排 1 组 3–4 格校园/生活漫画排序，重点练习观察眼神指向与话轮衔接词（Prima / Allora / Infine）。',
        implicit_meaning: '用「放大镜找线索」引导她从表情和场景反推没说出口的意思，并逐步减少中文提示点击。',
        metaphor: '通过「字面画 vs 真实意思」双镜对比，每周巩固 3 个意大利课堂高频惯用比喻。',
        social_situation: '继续在零扣分的安全情境下练习请求帮助、拒绝与加入小组的话术卡片。',
        lexical_naming: '结合视觉分类与 WISC-IV 相似性联想，强化意语具体名词与抽象类别词的互连。',
        synonyms: '鼓励用更精准的意语近义词替代通用动词/形容词（如 guardare → osservare），配合音频跟读。',
        narrative_order: '用四格连环故事练习时间连接词（Prima / Poi / All’improvviso / Alla fine），提升叙事线性度。',
        concept_match: '善用「Mappa Lampo 闪电导图」+ 概念分类配对板，用视觉归类吃透历史朝代、生物五界与修辞分类。',
        reading_comprehension: '采用分段阅读 + 句内点击词意卡 + 证据句回溯，先读懂问题指令（consegne）再作答。',
        math_word_problem: '继续发挥心算强项，先让羽墨点击关键词生成图形条模型（Bar Model），再列式计算。',
        oral_expression: '保持“只鼓励、不打分”的树洞录音与「模拟口头回答」模式，用关键词卡片说出完整课堂要点。',
      };

      return {
        subSkill: m.subSkill,
        titleZh: m.labelZh,
        reasonZh,
        actionPlanZh: actionMap[m.subSkill],
        suggestedLevel: m.recommendedLevel,
      };
    });

  const totalAttempts = active.reduce((s, m) => s + m.totalAttempts, 0);
  const avgHint =
    active.length > 0
      ? Math.round(
          (active.reduce((s, m) => s + m.chineseHintRate, 0) / active.length) * 100
        )
      : 0;

  const activeSubjects = subjectMetrics.filter((s) => s.totalAttempts > 0);
  const lowestSubject = [...activeSubjects].sort((a, b) => a.masteryScore - b.masteryScore)[0];
  const subjectHint = lowestSubject
    ? ` 初一学科方面建议优先用「📚 初一学科复习馆 → 考前导图速览」巩固 ${lowestSubject.labelIt}（当前首试 ${Math.round(lowestSubject.firstTryRate * 100)}%）。`
    : '';

  return {
    generatedAt: new Date().toISOString(),
    strengthsZh: strengths,
    priorityTargetsZh: priorityList,
    weeklySummaryZh:
      totalAttempts === 0
        ? '目前尚无真实作答记录。可先开启“预览示例数据”查看分析效果，或让羽墨在平板上完成今天的 3 个轻冒险关卡。'
        : `累计记录 ${totalAttempts} 次闯关练习，整体中文提示依赖度为 ${avgHint}%。建议下周优先巩固「${priorityList[0]?.titleZh ?? '语用理解'}」与「${priorityList[1]?.titleZh ?? '阅读审题'}」，保持每次 10–15 分钟的轻松节奏。${subjectHint}`,
  };
}

export function buildAiAnalysisPromptBundle(
  attempts: AttemptRecord[],
  sessions: SessionRecord[],
  metrics: DomainMetric[],
  subjectMetrics: SchoolSubjectMetric[] = []
): string {
  const compactStats = metrics.map((m) => ({
    subSkill: m.subSkill,
    label: m.labelZh,
    attempts: m.totalAttempts,
    firstTryPct: Math.round(m.firstTryRate * 100),
    chineseHintPct: Math.round(m.chineseHintRate * 100),
    owlHelpPct: Math.round(m.owlHelpRate * 100),
    totalOwlClicks: m.totalOwlClicks,
    avgThinkingSec: Number((m.avgThinkingTimeMs / 1000).toFixed(1)),
    recommendedLevel: m.recommendedLevel,
  }));

  const recentErrors = attempts
    .filter((a) => !a.firstTrySuccess || a.usedChineseHint || (a.owlHelpClicks ?? 0) > 0)
    .slice(-12)
    .map((a) => ({
      questId: a.questId,
      subSkill: a.subSkill,
      level: a.level,
      schoolSubject: a.schoolSubject,
      attempts: a.attemptCount,
      usedZhHint: a.usedChineseHint,
      owlHelpClicks: a.owlHelpClicks ?? 0,
      errorNotes: a.errorNotes,
    }));

  const subjectSummary =
    subjectMetrics.length > 0
      ? `\n\n### 3. 意大利初一四科（1ª Media）掌握度\n${JSON.stringify(
          subjectMetrics.map((s) => ({
            subject: s.subject,
            completed: `${s.completedQuests}/${s.totalQuests}`,
            attempts: s.totalAttempts,
            firstTryPct: Math.round(s.firstTryRate * 100),
            zhHintPct: Math.round(s.chineseHintRate * 100),
            masteryScore: s.masteryScore,
            focusUnitZh: s.focusUnitZh,
          })),
          null,
          2
        )}`
      : '';

  return `你是一位精通意大利初一课程（1ª media：Antologia, Epica, Storia, Scienze）、儿童语言发育障碍（ICD-10 F80.2）与社交焦虑（F40.10）的双语语言治疗与教育设计师。
以下是羽墨（Yumo，初一年级，视觉空间IRP=135、加工速度IVE=132、计算132；弱项为语用APL Medea <5%、词汇命名 -2SD、阅读理解 <5%、应用题审题 5%）在《折纸星语岛》的最新练习数据：

### 1. 领域统计汇总
${JSON.stringify(compactStats, null, 2)}

### 2. 最近触发中文提示或需要二次思考的题目
${JSON.stringify(recentErrors, null, 2)}${subjectSummary}

### 4. 最近会话数：${sessions.length}

---
请你完成两件事：
1. **用中文给出分析与下周家庭陪伴建议**：指出哪些错误源于“意大利语词汇障碍”（如高频点击中文提示），哪些源于“语用/隐含推理障碍”，以及四门初一学科的复习优先级。
2. **输出一个可直接导入网站或放进 Google Drive \`03_Custom_Packs/\` 目录的 JSON 关卡包**（包含 4 个精准针对她当前薄弱项的意大利语关卡，严格遵守下述 JSON 结构，不要有任何破坏性/惩罚性反馈）：

\`\`\`json
{
  "packId": "pack_next_week_01",
  "packName": "下周定制巩固包",
  "createdAt": "2026-12-10",
  "focusNotesZh": "针对羽墨本周薄弱子技能的定制关卡",
  "quests": [
    {
      "id": "custom_fumetti_1",
      "module": "fumetti",
      "kind": "implicit_meaning",
      "subSkill": "implicit_meaning",
      "level": "L1",
      "titleIt": "Titolo breve",
      "titleZh": "中文标题",
      "sceneId": "scene_school_courtyard",
      "ruleIt": "Regola chiara con esempio.",
      "ruleZh": "清晰规则说明",
      "exampleNoteIt": "Esempio visivo breve.",
      "storySetupIt": "Contesto breve in italiano naturale.",
      "dialogueOrPhraseIt": "Frase detta dal personaggio.",
      "questionIt": "Domanda semplice e chiara?",
      "options": [
        { "id": "a", "textIt": "Opzione corretta", "gentleNudgeIt": "Bravo!", "isCorrect": true },
        { "id": "b", "textIt": "Opzione distrattore", "gentleNudgeIt": "Indizio gentile senza giudizio.", "isCorrect": false }
      ],
      "celebrationIt": "Frase incoraggiante per Yumo!",
      "hint": {
        "zhSummary": "中文情境助读提示",
        "keyWords": [{ "it": "parola", "zh": "词义" }],
        "clueIt": "Piccolo indizio in italiano."
      }
    }
  ]
}
\`\`\``;
}

export function generateItalianClinicianReportMarkdown(
  metrics: DomainMetric[],
  attempts: AttemptRecord[],
  sessions: SessionRecord[],
  subjectMetrics: SchoolSubjectMetric[] = []
): string {
  const today = new Date().toLocaleDateString('it-IT');
  const active = metrics.filter((m) => m.totalAttempts > 0);
  const totalMinutes = Math.round(
    sessions.reduce((sum, s) => sum + s.totalDurationMs, 0) / 60000
  );
  const avgPause =
    attempts.length > 0
      ? (
          attempts.reduce((sum, a) => sum + a.thinkingTimeMs, 0) /
          attempts.length /
          1000
        ).toFixed(1)
      : '0.0';

  const rows = active
    .map(
      (m) =>
        `| ${m.labelIt} | ${m.welcomedBaseline} | ${m.totalAttempts} | ${Math.round(
          m.firstTryRate * 100
        )}% | ${Math.round(m.chineseHintRate * 100)}% | ${(
          m.avgThinkingTimeMs / 1000
        ).toFixed(1)}s | ${m.recommendedLevel} |`
    )
    .join('\n');

  const activeSubjects = subjectMetrics.filter((s) => s.totalAttempts > 0);
  const subjectSection =
    activeSubjects.length > 0
      ? `\n## 3. Andamento Materie Scolastiche (1ª Media — con Mappe Visive)\n| Materia | Completate | Prove | Successo 1° tentativo | Uso supporto | Punteggio |\n| --- | --- | --- | --- | --- | --- |\n${activeSubjects
          .map(
            (s) =>
              `| ${s.labelIt} | ${s.completedQuests}/${s.totalQuests} | ${s.totalAttempts} | ${Math.round(
                s.firstTryRate * 100
              )}% | ${Math.round(s.chineseHintRate * 100)}% | ${s.masteryScore}/100 |`
          )
          .join('\n')}\n`
      : '';

  return `# Relazione Settimanale di Monitoraggio — L'Isola di Carta
**Bambina:** Yumo  
**Data esportazione:** ${today}  
**Riferimento:** Percorso personalizzato di potenziamento linguistico-pragmatico e supporto 1ª Media (F80.2 / F40.10)  

## 1. Riepilogo della Partecipazione (Ambiente a Bassa Ansia)
- **Sessioni registrate:** ${sessions.length} (durata complessiva: ~${totalMinutes} minuti)
- **Attività completate:** ${attempts.length}
- **Tempo medio di pausa riflessiva prima della risposta:** ${avgPause} secondi *(rispettato il profilo privo di timer o penalizzazioni)*
- **Supporto visivo & sintesi vocale:** Tutti i quesiti sono stati accompagnati da mappe concettuali visive (*Mappa Lampo*), esempio esplicito iniziale, lettore vocale \`it-IT\` e glossario bilingue facoltativo.

## 2. Profilo per Dominio Cognitivo-Linguistico
| Dominio | Baseline Clinica (2025) | Prove | Successo 1° tentativo | Uso supporto ZH | Pausa media | Livello attuale |
| --- | --- | --- | --- | --- | --- | --- |
${rows || '| Nessun dato registrato | — | 0 | — | — | — | L1 |'}
${subjectSection}
## 4. Osservazioni Qualitative e Indicazioni per l'Équipe (Logopedia / Psicoterapia)
- **Canale di forza (IRP 135 / Calcolo 132):** L'uso di modelli visivi a barre, mappe concettuali (*Mappa Lampo*) e collegamenti tattili favorisce la comprensione delle materie scolastiche senza attivare ansia da prestazione.
- **Dissociazione Lessico vs. Pragmatica:** Un elevato ricorso al glossario cinese indica difficoltà lessicale specifica; errori con basso uso del glossario segnalano difficoltà nell'inferenza pragmatica o nella sequenza dei turni comunicativi.
- **Prossimo passo consigliato:** Consolidare le aree con successo al 1° tentativo inferiore al 65% mantenendo sessioni brevi (10–15 minuti) e utilizzando l'allenamento protetto *Prova Orale Serena* prima delle interrogazioni in classe.
`;
}
