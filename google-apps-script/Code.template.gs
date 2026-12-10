/**
 * L'Isola di Carta · 羽墨折纸星语岛 — Google Apps Script 云端同步与自动邮件汇报中心
 *
 * 【升级部署步骤（重要：请保留原有 /exec 网址，iPad 无需重新配对！）】
 * 1. 打开 https://script.google.com/ 找到您原有的项目，将本文件全部内容覆盖粘贴并保存（Ctrl+S / Cmd+S）。
 * 2. 更新现有 Web 应用（保持网址不变）：
 *    - 点击右上角「Distribuisci / 部署」→「Gestisci deployment / 管理部署」
 *    - 点击现有 Web 应用右上角的「✏️ Modifica / 编辑」图标
 *    - 在「Versione / 版本」下拉框选择「Nuova versione / 新版本」，再点击「Distribuisci / 部署」
 *    - 这样您原有的 /exec 网址完全不变，iPad 无需任何重新配对！
 * 3. 开启全天候云端自动监控（无需电脑开机）：
 *    - 在顶部函数下拉框选择 installAutomationTrigger，点击「Esegui / 运行」并按提示授权发送邮件与定时触发器权限（包括 MailApp）。
 *    - 运行完成后，系统会自动开启：
 *        (a) 羽墨每次玩完结束约 12–15 分钟后，自动生成中文总结+分析+剩余课程+下期目标报告邮件发送给家长；
 *        (b) 每晚 21:00（意大利时间）自动检查课程总进度，超过 80% 立即发邮件提醒开发下阶段新课！
 *    - 若尚有未汇报的最新练习数据，首次运行 installAutomationTrigger 也会顺便把今天这份最新报告直接发到您的两个邮箱作为验证！
 */

const ROOT_FOLDER_ID = 'YOUR_ROOT_FOLDER_ID';
const SESSIONS_FOLDER_ID = 'YOUR_SESSIONS_FOLDER_ID';
const VOICE_FOLDER_ID = 'YOUR_VOICE_FOLDER_ID';
const PACKS_FOLDER_ID = 'YOUR_PACKS_FOLDER_ID';
const REPORTS_FOLDER_ID = 'YOUR_REPORTS_FOLDER_ID';

// 可自行修改为任意复杂密钥（修改后请同步填入家长后台）
const SYNC_TOKEN = 'YOUR_SECRET_SYNC_TOKEN';

// 接收每次游玩总结与进度提醒的家长邮箱（逗号分隔）
const REPORT_RECIPIENTS = 'parent1@example.com,parent2@example.com';

const TIMEZONE = 'Europe/Rome';
const QUIET_MINUTES_BEFORE_EMAIL = 12;
const PROGRESS_ALERT_THRESHOLD = 80;

const PROP_SHEET_ID = 'YUMO_ANALYTICS_SHEET_ID';
const PROP_QUEST_CATALOG = 'YUMO_QUEST_CATALOG_JSON';
const PROP_LAST_ACTIVITY_AT = 'YUMO_LAST_ACTIVITY_AT';
const PROP_PENDING_REPORT = 'YUMO_PENDING_POST_PLAY_REPORT';
const PROP_LAST_REPORTED_SIG = 'YUMO_LAST_REPORTED_SIGNATURE';
const PROP_LAST_80_ALERT_TOTAL = 'YUMO_LAST_80_ALERT_TOTAL';

const BUILTIN_QUEST_CATALOG = [
  {
    "id": "fumetti_l1_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L1",
    "titleIt": "La matita smarrita",
    "titleZh": "找不到的小彩笔（漫画对话顺序）"
  },
  {
    "id": "fumetti_l1_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L1",
    "titleIt": "L’ombrello sul tavolo",
    "titleZh": "桌上的雨伞（隐含意思推理）"
  },
  {
    "id": "fumetti_l1_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L1",
    "titleIt": "Una lumaca al mattino",
    "titleZh": "早上的小蜗牛（日常比喻）"
  },
  {
    "id": "fumetti_l1_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L1",
    "titleIt": "Entrare al tavolo di origami",
    "titleZh": "加入折纸小组（校园社交）"
  },
  {
    "id": "fumetti_l2_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L2",
    "titleIt": "Il biglietto per il museo",
    "titleZh": "博物馆门票去哪了（四格对话排序）"
  },
  {
    "id": "fumetti_l2_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Lo zaino troppo pesante",
    "titleZh": "沉甸甸的书包（隐含请求）"
  },
  {
    "id": "fumetti_l2_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "La testa fra le nuvole",
    "titleZh": "脑袋飘在云端里（走神比喻）"
  },
  {
    "id": "fumetti_l2_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Non ho capito la consegna",
    "titleZh": "没听清题目要求怎么办（向老师求助）"
  },
  {
    "id": "fumetti_l3_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L3",
    "titleIt": "Il progetto di scienze",
    "titleZh": "科学小组分工对话（四格进阶排序）"
  },
  {
    "id": "fumetti_l3_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Il commento al saggio di danza",
    "titleZh": "舞蹈演出前的对话（双层含义推理）"
  },
  {
    "id": "fumetti_l3_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Rompere il ghiaccio",
    "titleZh": "打破冰块（破冰社交比喻）"
  },
  {
    "id": "fumetti_l3_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Difendere un’idea con calma",
    "titleZh": "温和地坚持自己的好主意（社交沟通）"
  },
  {
    "id": "parole_l1_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L1",
    "titleIt": "Oggetti dell’artista",
    "titleZh": "小画家的工具箱（精准命名）"
  },
  {
    "id": "parole_l1_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L1",
    "titleIt": "Parole più ricche: Felice",
    "titleZh": "让词汇更生动：开心的小翅膀（近义词）"
  },
  {
    "id": "parole_l1_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L1",
    "titleIt": "Nasce una gru di carta",
    "titleZh": "一只千纸鹤的诞生（三步叙事）"
  },
  {
    "id": "parole_l2_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "titleIt": "Che cosa hanno in comune?",
    "titleZh": "它们属于同一家吗？（概念分类联想）"
  },
  {
    "id": "parole_l2_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "titleIt": "Sostituire «guardare»",
    "titleZh": "比“看”更仔细的词（动词升级）"
  },
  {
    "id": "parole_l2_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Pomeriggio al Parco Sempione",
    "titleZh": "公园野餐小故事（四步因果叙事）"
  },
  {
    "id": "parole_l3_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "titleIt": "Nomi precisi: Paesaggio",
    "titleZh": "风景细节命名（高阶词汇）"
  },
  {
    "id": "parole_l3_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "titleIt": "Esprimere calma e sicurezza",
    "titleZh": "描述内心的平静（精准形容词）"
  },
  {
    "id": "parole_l3_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "Il concorso di disegno",
    "titleZh": "校园绘画小展（因果连贯四步）"
  },
  {
    "id": "faro_l1_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L1",
    "titleIt": "Le gru di carta per le amiche",
    "titleZh": "折纸千纸鹤赠朋友（图文建模应用题）"
  },
  {
    "id": "faro_l1_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L1",
    "titleIt": "Il laboratorio del sabato",
    "titleZh": "星期六的折纸工坊（分级导读）"
  },
  {
    "id": "faro_l1_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L1",
    "titleIt": "I pastelli rimasti",
    "titleZh": "还剩几支彩笔（减法图文建模）"
  },
  {
    "id": "faro_l2_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Le corsie della piscina",
    "titleZh": "游泳馆的往返距离（乘法建模）"
  },
  {
    "id": "faro_l2_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "La gara delle barchette",
    "titleZh": "纸船小比赛（推理阅读）"
  },
  {
    "id": "faro_l2_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Fiori di carta per i banchi",
    "titleZh": "把纸花平分到每个桌子（除法建模）"
  },
  {
    "id": "faro_l3_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Le pagine del fumetto",
    "titleZh": "还差几页画完漫画书（两步差异建模）"
  },
  {
    "id": "faro_l3_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Il segreto della bussola",
    "titleZh": "折纸罗盘的秘密（长句精读与推理）"
  },
  {
    "id": "faro_l3_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Le istruzioni della verifica",
    "titleZh": "读懂课堂题目指令（consegne 专项训练）"
  },
  {
    "id": "voce_l1_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L1",
    "titleIt": "Il mio colore preferito",
    "titleZh": "向小折分享喜欢的颜色（零压力树洞）"
  },
  {
    "id": "voce_l1_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L1",
    "titleIt": "Un momento bello di oggi",
    "titleZh": "今天的小确幸（轻松口语）"
  },
  {
    "id": "voce_l2_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Se potessi creare un’isola",
    "titleZh": "如果我设计一座纸艺岛（想象表达）"
  },
  {
    "id": "voce_l2_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Consiglio a un’amica timida",
    "titleZh": "安慰害羞的小伙伴（温和社交表达）"
  },
  {
    "id": "voce_l3_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Presentare un mio disegno",
    "titleZh": "介绍一件我的作品（连贯短述）"
  },
  {
    "id": "voce_l3_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Chiedere una piccola pausa",
    "titleZh": "表达需要休息或帮忙（自我主张）"
  }
];

const SUBSKILL_META = [
  { subSkill: 'comic_sequence', module: 'fumetti', labelZh: '漫画对话排序', baseline: 'APL Medea Fumetti: 0 (<5° pct)' },
  { subSkill: 'implicit_meaning', module: 'fumetti', labelZh: '隐含意思推理', baseline: 'APL Medea Implicito: 2 (5° pct)' },
  { subSkill: 'metaphor', module: 'fumetti', labelZh: '比喻与非字面语义', baseline: 'APL Medea Metafore: 2 (<5° pct)' },
  { subSkill: 'social_situation', module: 'fumetti', labelZh: '校园社交语用', baseline: 'APL Medea Situazioni: 1 (<5° pct) · MASC-2 T73' },
  { subSkill: 'lexical_naming', module: 'parole', labelZh: '词汇理解与精准命名', baseline: 'BVL Denominazione -2.0 DS' },
  { subSkill: 'synonyms', module: 'parole', labelZh: '近义词与概念关联', baseline: 'WISC-IV Vocabolario 5 · Somiglianze 7' },
  { subSkill: 'narrative_order', module: 'parole', labelZh: '故事叙事连贯性', baseline: '自发叙事非线性、碎片化' },
  { subSkill: 'reading_comprehension', module: 'faro', labelZh: '独立阅读与审题理解', baseline: 'MT-3 Comprensione 6/24 (<5° pct)' },
  { subSkill: 'math_word_problem', module: 'faro', labelZh: '数学应用题文字转化', baseline: 'BDE-2 计算 132 vs 应用题 5° pct' },
  { subSkill: 'oral_expression', module: 'voce', labelZh: '零压力口语表达', baseline: '社交评价焦虑致口语偏简短' }
];

const MODULE_LABELS_ZH = {
  fumetti: '🎭 动漫分镜与社交侦探（Piazza dei Fumetti）',
  parole: '🦢 折纸词库与故事工坊（Atelier delle Parole）',
  faro: '🏮 灯塔精读与数学应用题（Faro delle Storie）',
  voce: '🌳 晚风树洞轻表达（Albero dei Sussurri）'
};

function setupDatabase() {
  const ss = ensureSheet_();
  ensureSchemaUpgraded_(ss);
  Logger.log('Database ready! Sheet URL: ' + ss.getUrl());
  return ss.getUrl();
}

/**
 * 一键安装 Google 云端全自动触发器（全程在 Google 服务器运行，无需电脑开机）：
 * 1. 每 15 分钟检查一次羽墨是否刚刚完成一轮游玩（超过 12 分钟无新操作即视为本轮结束，自动发中文邮件总结）；
 * 2. 每晚 21:00（意大利时间）自动核查课程进度，若总完成度超过 80%，立即发邮件提醒开发下一阶段新课程；
 * 3. 若当前已有尚未汇报的练习记录，立刻补发一份中文报告到双方邮箱。
 */
function installAutomationTrigger() {
  const ss = ensureSheet_();
  ensureSchemaUpgraded_(ss);

  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (t) {
    const fn = t.getHandlerFunction();
    if (fn === 'checkAndSendPostPlayReport' || fn === 'dailyProgressCheck') {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('checkAndSendPostPlayReport')
    .timeBased()
    .everyMinutes(15)
    .create();

  ScriptApp.newTrigger('dailyProgressCheck')
    .timeBased()
    .atHour(21)
    .everyDays(1)
    .inTimezone(TIMEZONE)
    .create();

  const props = PropertiesService.getScriptProperties();
  const attempts = readAllAttempts_(ss);
  if (attempts.length > 0 && !props.getProperty(PROP_LAST_REPORTED_SIG)) {
    const res = generateAndSendChineseReport_({
      force: true,
      triggerReason: '首次启用云端自动报告（同步发送最近一次学习总结）',
    });
    Logger.log('Initial report sent: ' + JSON.stringify(res));
  }

  Logger.log('Cloud triggers installed for checkAndSendPostPlayReport (15m) and dailyProgressCheck (21:00 ' + TIMEZONE + ')');
  return { ok: true, sheetUrl: ss.getUrl() };
}

/**
 * 手动立即生成并发送当前最新的中文分析报告邮件（可在脚本编辑器点击「运行」测试）
 */
function sendPostPlayReportNow() {
  return generateAndSendChineseReport_({
    force: true,
    triggerReason: 'Apps Script 手动触发发送',
  });
}

/**
 * 云端每 15 分钟自动检查：羽墨是否在玩完一轮后静置超过 QUIET_MINUTES_BEFORE_EMAIL 分钟
 */
function checkAndSendPostPlayReport() {
  const props = PropertiesService.getScriptProperties();
  const pending = props.getProperty(PROP_PENDING_REPORT);
  if (pending !== 'true') return;

  const lastAtStr = props.getProperty(PROP_LAST_ACTIVITY_AT);
  if (!lastAtStr) return;

  const lastMs = Date.parse(lastAtStr);
  if (isNaN(lastMs)) return;

  const quietMinutes = (Date.now() - lastMs) / 60000;
  if (quietMinutes >= QUIET_MINUTES_BEFORE_EMAIL) {
    maybeSendPostPlayReport_(false, '游玩结束静置超过 ' + Math.round(quietMinutes) + ' 分钟自动总结');
  }
}

/**
 * 每晚 21:00（意大利时间）云端巡检：补发未总结的当天学习，并在完成度 >80% 时发送新课研发提醒
 */
function dailyProgressCheck() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(PROP_PENDING_REPORT) === 'true') {
    maybeSendPostPlayReport_(false, '每日定时总结汇报');
  }

  const ss = ensureSheet_();
  ensureSchemaUpgraded_(ss);
  const attempts = readAllAttempts_(ss);
  if (attempts.length === 0) return;

  const catalogMap = buildCatalogMap_(props, null);
  const progress = computeProgress_(catalogMap, attempts);
  const lastAlertTotal = props.getProperty(PROP_LAST_80_ALERT_TOTAL);

  if (progress.progressPct >= PROGRESS_ALERT_THRESHOLD && String(progress.totalQuests) !== lastAlertTotal) {
    generateAndSendChineseReport_({
      force: true,
      is80Alert: true,
      triggerReason: '每日进度巡检（已完成 ' + progress.progressPct + '%，触发 >80% 新课提示）',
    });
    props.setProperty(PROP_LAST_80_ALERT_TOTAL, String(progress.totalQuests));
  }
}

function maybeSendPostPlayReport_(fromClientEnd, reasonLabel, alreadyLocked) {
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock && !lock.tryLock(10000)) return false;
  try {
    const props = PropertiesService.getScriptProperties();
    const ss = ensureSheet_();
    ensureSchemaUpgraded_(ss);
    const attempts = readAllAttempts_(ss);
    if (attempts.length === 0) {
      props.setProperty(PROP_PENDING_REPORT, 'false');
      return false;
    }

    const latestTs = attempts[attempts.length - 1].timestamp || '';
    const sig = attempts.length + ':' + latestTs;
    const lastSig = props.getProperty(PROP_LAST_REPORTED_SIG);

    if (sig === lastSig) {
      props.setProperty(PROP_PENDING_REPORT, 'false');
      return false;
    }

    generateAndSendChineseReport_({
      force: true,
      triggerReason: reasonLabel || (fromClientEnd ? '检测到羽墨结束游玩（离开/静置）' : '云端自动汇总'),
    });
    return true;
  } finally {
    if (lock) lock.releaseLock();
  }
}

function ensureSheet_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(PROP_SHEET_ID);
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (err) {
      // recreate if deleted
    }
  }

  const ss = SpreadsheetApp.create('Yumo_Learning_Analytics');
  const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
  DriveApp.getFileById(ss.getId()).moveTo(rootFolder);

  const sessionsSheet = ss.getSheets()[0];
  sessionsSheet.setName('Sessions');
  styleHeader_(sessionsSheet, [
    'sessionId',
    'startedAt',
    'endedAt',
    'moodBefore',
    'questsCompleted',
    'modulesVisited',
    'totalDurationMs',
    'unlockedCharmId',
  ]);

  const attemptsSheet = ss.insertSheet('Attempts');
  styleHeader_(attemptsSheet, [
    'id',
    'sessionId',
    'timestamp',
    'module',
    'subSkill',
    'questId',
    'questTitleIt',
    'level',
    'firstTrySuccess',
    'attemptCount',
    'usedChineseHint',
    'ttsReplays',
    'thinkingTimeMs',
    'durationMs',
    'errorNotes',
    'owlHelpClicks',
  ]);

  const voiceSheet = ss.insertSheet('Voice_Clips');
  styleHeader_(voiceSheet, [
    'id',
    'questId',
    'questTitleIt',
    'createdAt',
    'durationSec',
    'mode',
    'selectedText',
    'driveFileUrl',
  ]);

  const summarySheet = ss.insertSheet('Domain_Summary');
  styleHeader_(summarySheet, [
    'SubSkill',
    'Label_ZH',
    'Total_Attempts',
    'FirstTry_Rate',
    'ChineseHint_Rate',
    'Avg_Thinking_Sec',
    'OwlHelp_Rate',
    'OwlHelp_Clicks',
  ]);

  SUBSKILL_META.forEach(function (meta, idx) {
    const row = idx + 2;
    summarySheet.getRange(row, 1).setValue(meta.subSkill);
    summarySheet.getRange(row, 2).setValue(meta.labelZh);
    summarySheet.getRange(row, 3).setFormula('=COUNTIF(Attempts!E:E, A' + row + ')');
    summarySheet
      .getRange(row, 4)
      .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!I:I, TRUE)/C' + row + ')');
    summarySheet
      .getRange(row, 5)
      .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!K:K, TRUE)/C' + row + ')');
    summarySheet
      .getRange(row, 6)
      .setFormula('=IF(C' + row + '=0, 0, AVERAGEIF(Attempts!E:E, A' + row + ', Attempts!M:M)/1000)');
    summarySheet
      .getRange(row, 7)
      .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!P:P, ">0")/C' + row + ')');
    summarySheet
      .getRange(row, 8)
      .setFormula('=SUMIF(Attempts!E:E, A' + row + ', Attempts!P:P)');
  });
  summarySheet.getRange('D2:E11').setNumberFormat('0.0%');
  summarySheet.getRange('F2:F11').setNumberFormat('0.0"s"');
  summarySheet.getRange('G2:G11').setNumberFormat('0.0%');

  const activitySheet = ss.insertSheet('Play_Activity');
  styleHeader_(activitySheet, [
    'timestamp',
    'event',
    'sessionId',
    'startedAt',
    'endedAt',
    'questsInSession',
    'reason',
    'emailReportSent',
  ]);

  props.setProperty(PROP_SHEET_ID, ss.getId());
  return ss;
}

function ensureSchemaUpgraded_(ss) {
  const attemptsSheet = ss.getSheetByName('Attempts');
  if (attemptsSheet && !attemptsSheet.getRange(1, 16).getValue()) {
    const cell = attemptsSheet.getRange(1, 16);
    cell.setValue('owlHelpClicks');
    cell.setBackground('#2A8C82').setFontColor('#FFFFFF').setFontWeight('bold');
  }

  const summarySheet = ss.getSheetByName('Domain_Summary');
  if (summarySheet && !summarySheet.getRange(1, 7).getValue()) {
    const hdr = summarySheet.getRange(1, 7, 1, 2);
    hdr.setValues([['OwlHelp_Rate', 'OwlHelp_Clicks']]);
    hdr.setBackground('#2A8C82').setFontColor('#FFFFFF').setFontWeight('bold');
    for (let idx = 0; idx < SUBSKILL_META.length; idx++) {
      const row = idx + 2;
      summarySheet
        .getRange(row, 7)
        .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!P:P, ">0")/C' + row + ')');
      summarySheet
        .getRange(row, 8)
        .setFormula('=SUMIF(Attempts!E:E, A' + row + ', Attempts!P:P)');
    }
    summarySheet.getRange('G2:G11').setNumberFormat('0.0%');
  }

  if (!ss.getSheetByName('Play_Activity')) {
    const activitySheet = ss.insertSheet('Play_Activity');
    styleHeader_(activitySheet, [
      'timestamp',
      'event',
      'sessionId',
      'startedAt',
      'endedAt',
      'questsInSession',
      'reason',
      'emailReportSent',
    ]);
  }
}

function styleHeader_(sheet, headers) {
  const range = sheet.getRange(1, 1, 1, headers.length);
  range.setValues([headers]);
  range.setBackground('#2A8C82');
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    const params = e && e.parameter ? e.parameter : {};
    if (params.token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: 'Unauthorized: SYNC_TOKEN mismatch' });
    }

    const action = params.action || 'ping';

    if (action === 'ping') {
      const ss = ensureSheet_();
      ensureSchemaUpgraded_(ss);
      return jsonOut_({
        ok: true,
        automationReady: true,
        rootFolderId: ROOT_FOLDER_ID,
        sheetUrl: ss.getUrl(),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'get_packs') {
      return jsonOut_({ ok: true, packs: loadDriveCustomPacks_() });
    }

    if (action === 'get_summary') {
      const ss = ensureSheet_();
      const attemptsSheet = ss.getSheetByName('Attempts');
      return jsonOut_({
        ok: true,
        attemptRows: Math.max(0, attemptsSheet.getLastRow() - 1),
        sheetUrl: ss.getUrl(),
      });
    }

    return jsonOut_({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);

    if (body.token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: 'Unauthorized: SYNC_TOKEN mismatch' });
    }

    const action = body.action || '';
    const payload = body.payload || {};
    const props = PropertiesService.getScriptProperties();

    if (Array.isArray(payload.catalog) && payload.catalog.length > 0) {
      props.setProperty(PROP_QUEST_CATALOG, JSON.stringify(payload.catalog));
    }

    if (action === 'sync_batch') {
      const ss = ensureSheet_();
      ensureSchemaUpgraded_(ss);
      let written = 0;

      // 1. Attempts (deduplicated by attempt id)
      const incomingAttempts = (Array.isArray(payload.attempts) ? payload.attempts : []).filter(
        function (a) {
          return a && !a.isDemo;
        }
      );
      if (incomingAttempts.length > 0) {
        const sheet = ss.getSheetByName('Attempts');
        const existingIds = {};
        if (sheet.getLastRow() > 1) {
          const idVals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
          idVals.forEach(function (r) {
            if (r[0]) existingIds[String(r[0])] = true;
          });
        }

        const freshAttempts = incomingAttempts.filter(function (a) {
          return !a.id || !existingIds[String(a.id)];
        });

        if (freshAttempts.length > 0) {
          const rows = freshAttempts.map(function (a) {
            return [
              a.id || '',
              a.sessionId || '',
              a.timestamp || '',
              a.module || '',
              a.subSkill || '',
              a.questId || '',
              a.questTitleIt || '',
              a.level || '',
              Boolean(a.firstTrySuccess),
              Number(a.attemptCount || 1),
              Boolean(a.usedChineseHint),
              Number(a.ttsReplays || 0),
              Number(a.thinkingTimeMs || 0),
              Number(a.durationMs || 0),
              a.errorNotes || '',
              Number(a.owlHelpClicks || 0),
            ];
          });
          sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
          written += rows.length;

          const nowIso = new Date().toISOString();
          props.setProperty(PROP_LAST_ACTIVITY_AT, nowIso);
          props.setProperty(PROP_PENDING_REPORT, 'true');
          logPlayActivity_(ss, nowIso, 'quest_synced', freshAttempts[0].sessionId || '', '', '', freshAttempts.length, 'sync_batch', false);
        }
      }

      // 2. Sessions (upsert in place by sessionId)
      const incomingSessions = (Array.isArray(payload.sessions) ? payload.sessions : []).filter(
        function (s) {
          return s && !s.isDemo;
        }
      );
      if (incomingSessions.length > 0) {
        const sSheet = ss.getSheetByName('Sessions');
        const rowBySessionId = {};
        if (sSheet.getLastRow() > 1) {
          const sIds = sSheet.getRange(2, 1, sSheet.getLastRow() - 1, 1).getValues();
          sIds.forEach(function (r, idx) {
            if (r[0]) rowBySessionId[String(r[0])] = idx + 2;
          });
        }
        const appendRows = [];
        incomingSessions.forEach(function (s) {
          const rowArr = [
            s.id || '',
            s.startedAt || '',
            s.endedAt || '',
            s.moodBefore || '',
            Number(s.questsCompleted || 0),
            Array.isArray(s.modulesVisited) ? s.modulesVisited.join(', ') : '',
            Number(s.totalDurationMs || 0),
            s.unlockedCharmId || '',
          ];
          const existingRowNum = s.id ? rowBySessionId[String(s.id)] : undefined;
          if (existingRowNum) {
            sSheet.getRange(existingRowNum, 1, 1, rowArr.length).setValues([rowArr]);
          } else {
            appendRows.push(rowArr);
            if (s.id) rowBySessionId[String(s.id)] = sSheet.getLastRow() + appendRows.length;
          }
          written += 1;
        });
        if (appendRows.length > 0) {
          sSheet.getRange(sSheet.getLastRow() + 1, 1, appendRows.length, appendRows[0].length).setValues(appendRows);
        }
      }

      // 3. Save raw JSON snapshot in 01_Sessions_JSON
      if (incomingAttempts.length > 0 || incomingSessions.length > 0) {
        const sessFolder = DriveApp.getFolderById(SESSIONS_FOLDER_ID);
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        sessFolder.createFile(
          'sync_batch_' + stamp + '.json',
          JSON.stringify({ syncedAt: new Date().toISOString(), sessions: incomingSessions, attempts: incomingAttempts }, null, 2),
          MimeType.PLAIN_TEXT
        );
      }

      // 4. Voice clips / stickers
      const voices = Array.isArray(payload.voices) ? payload.voices : [];
      if (voices.length > 0) {
        const vSheet = ss.getSheetByName('Voice_Clips');
        const vFolder = DriveApp.getFolderById(VOICE_FOLDER_ID);
        voices.forEach(function (v) {
          let fileUrl = '';
          if (v.audioBase64 && v.mode === 'audio') {
            const mime = v.mimeType || 'audio/webm';
            const ext = mime.indexOf('mp4') >= 0 ? '.m4a' : mime.indexOf('ogg') >= 0 ? '.ogg' : '.webm';
            const bytes = Utilities.base64Decode(v.audioBase64);
            const blob = Utilities.newBlob(bytes, mime, (v.id || 'voice') + ext);
            const file = vFolder.createFile(blob);
            fileUrl = file.getUrl();
          }
          vSheet.appendRow([
            v.id || '',
            v.questId || '',
            v.questTitleIt || '',
            v.createdAt || '',
            Number(v.durationSec || 0),
            v.mode || 'sticker',
            v.selectedText || '',
            fileUrl,
          ]);
          written += 1;
        });
      }

      return jsonOut_({ ok: true, written: written });
    }

    if (action === 'play_session_event') {
      const ss = ensureSheet_();
      ensureSchemaUpgraded_(ss);
      const nowIso = new Date().toISOString();
      const eventName = payload.event || 'activity';
      const questsInSession = Number(payload.questsInSession || 0);

      props.setProperty(PROP_LAST_ACTIVITY_AT, nowIso);
      if (
        (eventName === 'session_ended' || eventName === 'session_idle' || eventName === 'session_paused') &&
        questsInSession > 0
      ) {
        props.setProperty(PROP_PENDING_REPORT, 'true');
      }

      let emailSent = false;
      if (payload.triggerEmailNow === true && eventName === 'session_ended' && questsInSession > 0) {
        try {
          emailSent = maybeSendPostPlayReport_(true, '检测到羽墨游玩结束（静置自动汇总）', true);
        } catch (mailErr) {
          Logger.log('Email error on session_ended: ' + mailErr);
        }
      }

      logPlayActivity_(
        ss,
        nowIso,
        eventName,
        payload.sessionId || '',
        payload.startedAt || '',
        payload.endedAt || '',
        questsInSession,
        payload.reason || '',
        emailSent
      );

      return jsonOut_({ ok: true, event: eventName, emailSent: emailSent });
    }

    if (action === 'send_report_now') {
      const reportRes = generateAndSendChineseReport_({
        force: true,
        triggerReason: '家长后台点击「立即发送」',
      });
      return jsonOut_({
        ok: true,
        emailedTo: REPORT_RECIPIENTS,
        completedToday: reportRes.completedToday,
        totalCompleted: reportRes.totalCompleted,
        totalQuests: reportRes.totalQuests,
        progressPct: reportRes.progressPct,
        over80Pct: reportRes.over80Pct,
        reportUrl: reportRes.reportUrl,
      });
    }

    if (action === 'save_report') {
      const rFolder = DriveApp.getFolderById(REPORTS_FOLDER_ID);
      const fname = payload.filename || 'Relazione_Yumo.md';
      const content = payload.content || '';
      const file = rFolder.createFile(fname, content, MimeType.PLAIN_TEXT);
      return jsonOut_({ ok: true, fileUrl: file.getUrl() });
    }

    return jsonOut_({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function logPlayActivity_(ss, timestamp, event, sessionId, startedAt, endedAt, questsInSession, reason, emailSent) {
  const sheet = ss.getSheetByName('Play_Activity');
  if (!sheet) return;
  sheet.appendRow([
    timestamp || '',
    event || '',
    sessionId || '',
    startedAt || '',
    endedAt || '',
    Number(questsInSession || 0),
    reason || '',
    Boolean(emailSent),
  ]);
}

function loadDriveCustomPacks_() {
  const folder = DriveApp.getFolderById(PACKS_FOLDER_ID);
  const files = folder.getFiles();
  const packs = [];
  while (files.hasNext()) {
    const file = files.next();
    if (file.getName().toLowerCase().endsWith('.json')) {
      try {
        const parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
        if (parsed && parsed.packId && Array.isArray(parsed.quests)) {
          packs.push(parsed);
        }
      } catch (parseErr) {
        // ignore invalid JSON file
      }
    }
  }
  return packs;
}

function buildCatalogMap_(props, extraCatalog) {
  const map = {};
  BUILTIN_QUEST_CATALOG.forEach(function (q) {
    map[q.id] = {
      id: q.id,
      module: q.module,
      subSkill: q.subSkill,
      level: q.level,
      titleIt: q.titleIt,
      titleZh: q.titleZh,
      source: 'builtin',
    };
  });

  try {
    const cachedRaw = props.getProperty(PROP_QUEST_CATALOG);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Array.isArray(cached)) {
        cached.forEach(function (q) {
          if (q && q.id && !map[q.id]) {
            map[q.id] = {
              id: q.id,
              module: q.module,
              subSkill: q.subSkill,
              level: q.level,
              titleIt: q.titleIt || q.id,
              titleZh: q.titleZh || '',
              source: 'custom',
            };
          }
        });
      }
    }
  } catch (err) {
    // ignore malformed property
  }

  try {
    const drivePacks = loadDriveCustomPacks_();
    drivePacks.forEach(function (pack) {
      pack.quests.forEach(function (q) {
        if (q && q.id) {
          map[q.id] = {
            id: q.id,
            module: q.module,
            subSkill: q.subSkill,
            level: q.level,
            titleIt: q.titleIt || q.id,
            titleZh: q.titleZh || '',
            source: pack.packId || 'custom',
          };
        }
      });
    });
  } catch (err) {
    // ignore Drive read failure
  }

  if (Array.isArray(extraCatalog)) {
    extraCatalog.forEach(function (q) {
      if (q && q.id) {
        map[q.id] = {
          id: q.id,
          module: q.module,
          subSkill: q.subSkill,
          level: q.level,
          titleIt: q.titleIt || q.id,
          titleZh: q.titleZh || '',
          source: map[q.id] ? map[q.id].source : 'synced',
        };
      }
    });
  }

  return map;
}

function readAllAttempts_(ss) {
  const sheet = ss.getSheetByName('Attempts');
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const values = sheet.getDataRange().getValues();
  const byId = {};
  const list = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[5]) continue;
    const id = String(r[0] || 'row_' + i);
    if (byId[id]) continue;
    byId[id] = true;
    list.push({
      id: id,
      sessionId: String(r[1] || ''),
      timestamp: r[2] instanceof Date ? r[2].toISOString() : String(r[2] || ''),
      module: String(r[3] || ''),
      subSkill: String(r[4] || ''),
      questId: String(r[5] || ''),
      questTitleIt: String(r[6] || ''),
      level: String(r[7] || 'L1'),
      firstTrySuccess: r[8] === true || String(r[8]).toUpperCase() === 'TRUE',
      attemptCount: Number(r[9] || 1),
      usedChineseHint: r[10] === true || String(r[10]).toUpperCase() === 'TRUE',
      ttsReplays: Number(r[11] || 0),
      thinkingTimeMs: Number(r[12] || 0),
      durationMs: Number(r[13] || 0),
      errorNotes: String(r[14] || ''),
      owlHelpClicks: Number(r[15] || 0),
    });
  }
  list.sort(function (a, b) {
    return a.timestamp.localeCompare(b.timestamp);
  });
  return list;
}

function readAllSessions_(ss) {
  const sheet = ss.getSheetByName('Sessions');
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const values = sheet.getDataRange().getValues();
  const byId = {};
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const sid = String(r[0] || '');
    if (!sid) continue;
    const item = {
      id: sid,
      startedAt: r[1] instanceof Date ? r[1].toISOString() : String(r[1] || ''),
      endedAt: r[2] instanceof Date ? r[2].toISOString() : String(r[2] || ''),
      moodBefore: String(r[3] || ''),
      questsCompleted: Number(r[4] || 0),
      modulesVisited: String(r[5] || ''),
      totalDurationMs: Number(r[6] || 0),
      unlockedCharmId: String(r[7] || ''),
    };
    if (!byId[sid] || item.questsCompleted >= byId[sid].questsCompleted) {
      byId[sid] = item;
    }
  }
  return Object.keys(byId).map(function (k) {
    return byId[k];
  });
}

function computeProgress_(catalogMap, attempts) {
  const allIds = Object.keys(catalogMap);
  const completedSet = {};
  attempts.forEach(function (a) {
    if (a.questId) completedSet[a.questId] = true;
  });

  const remaining = [];
  let completedCount = 0;
  allIds.forEach(function (id) {
    if (completedSet[id]) {
      completedCount += 1;
    } else {
      remaining.push(catalogMap[id]);
    }
  });

  const totalQuests = allIds.length;
  const progressPct = totalQuests > 0 ? Math.round((completedCount / totalQuests) * 1000) / 10 : 0;
  return {
    totalQuests: totalQuests,
    completedCount: completedCount,
    remaining: remaining,
    progressPct: progressPct,
    over80Pct: progressPct >= PROGRESS_ALERT_THRESHOLD,
    completedSet: completedSet,
  };
}

function computeSubSkillStats_(attempts) {
  return SUBSKILL_META.map(function (meta) {
    const items = attempts.filter(function (a) {
      return a.subSkill === meta.subSkill;
    });
    const total = items.length;
    if (total === 0) {
      return {
        subSkill: meta.subSkill,
        module: meta.module,
        labelZh: meta.labelZh,
        baseline: meta.baseline,
        total: 0,
        firstTryRate: 0,
        zhHintRate: 0,
        owlHelpRate: 0,
        totalOwlClicks: 0,
        avgThinkSec: 0,
        priorityScore: 55,
      };
    }

    let firstTry = 0;
    let zhHints = 0;
    let owlUsed = 0;
    let totalOwlClicks = 0;
    let sumThink = 0;

    items.forEach(function (a) {
      if (a.firstTrySuccess) firstTry += 1;
      if (a.usedChineseHint) zhHints += 1;
      if (a.owlHelpClicks > 0) owlUsed += 1;
      totalOwlClicks += a.owlHelpClicks;
      sumThink += a.thinkingTimeMs;
    });

    const firstTryRate = firstTry / total;
    const zhHintRate = zhHints / total;
    const owlHelpRate = owlUsed / total;
    const avgThinkSec = sumThink / total / 1000;

    const priorityScore = Math.round(
      (1 - firstTryRate) * 60 + zhHintRate * 25 + owlHelpRate * 20 + (avgThinkSec > 35 ? 10 : 0)
    );

    return {
      subSkill: meta.subSkill,
      module: meta.module,
      labelZh: meta.labelZh,
      baseline: meta.baseline,
      total: total,
      firstTryRate: firstTryRate,
      zhHintRate: zhHintRate,
      owlHelpRate: owlHelpRate,
      totalOwlClicks: totalOwlClicks,
      avgThinkSec: avgThinkSec,
      priorityScore: priorityScore,
    };
  });
}

function buildNextCourseTargets_(statsAll) {
  const blueprint = {
    math_word_problem: {
      focus: '数学应用题「去中文提示」脱敏过渡（L2–L3 双步题与多余条件辨析）',
      target: '保留条形图心算强项的同时，将中文提示依赖降至 <=30%，独立识别意语关键词（in piu / rimangono / ciascuno）。',
    },
    implicit_meaning: {
      focus: '高阶社交隐含推理与委婉拒绝/反讽（L2–L3，对齐 APL Medea Implicito 5° pct 短板）',
      target: '无中文提示下首试正确率 >=85%，平均思考时长收敛至 <=25 秒。',
    },
    reading_comprehension: {
      focus: '长文本分段阅读与证据句回溯（L2–L3，对齐 MT-3 6/24 阅读短板）',
      target: '养成先在文章划出证据句再作答的习惯，首试正确率 >=88%，消除无提示直接试错。',
    },
    narrative_order: {
      focus: '4–5 步因果叙事连贯性（L2–L3，时间连接词 Prima / Poi / All improvviso / Percio / Alla fine）',
      target: '克服顺序颠倒，叙事排序题首试正确率提升至 >=85%。',
    },
    metaphor: {
      focus: '意大利课堂与日常惯用比喻（L2–L3，对齐 APL Medea Metafore <5° pct）',
      target: '通过字面与真实双镜对比新增 6 个高频校园比喻，准确度达到 >=85%。',
    },
    social_situation: {
      focus: '米兰校园高频社交应对（求助老师、坚持想法、小组沟通，对齐 MASC-2 社交焦虑 T73）',
      target: '零焦虑完成 L2–L3 沟通选择，并将🦉猫头鹰求助率控制在 <=15%。',
    },
    comic_sequence: {
      focus: '4 格漫画多人物对话与眼神推理（L2–L3，对齐 APL Medea Fumetti <5° pct）',
      target: '巩固话轮衔接与意图理解，首试正确率保持 >=85%。',
    },
    synonyms: {
      focus: '精确动词与情绪形容词近义词替换（WISC-IV Vocabolario / Somiglianze）',
      target: '减少通用词依赖与中文词卡点击，中文提示率降至 <=25%。',
    },
    lexical_naming: {
      focus: '跨学科抽象名词归类与特征关联（BVL 命名 -2.0 DS）',
      target: '保持 >=90% 首试正确率，向科学/地理课词汇延伸。',
    },
    oral_expression: {
      focus: '零评分结构化树洞连贯短述（2–3 句独立表达，配合起手句砖块）',
      target: '降低语音回放焦虑（TTS 回放 <=2 次），稳定完成 2–3 句温暖分享。',
    },
  };

  const sorted = statsAll.slice().sort(function (a, b) {
    return b.priorityScore - a.priorityScore;
  });

  return sorted.slice(0, 4).map(function (s) {
    const bp = blueprint[s.subSkill] || {
      focus: s.labelZh + '进阶巩固',
      target: '首试正确率 >=85%，中文与猫头鹰提示逐步脱敏。',
    };
    const diag =
      s.total === 0
        ? '尚未开始练习，临床基线：' + s.baseline
        : '已练 ' +
          s.total +
          ' 题｜首试率 ' +
          Math.round(s.firstTryRate * 100) +
          '%｜中文提示 ' +
          Math.round(s.zhHintRate * 100) +
          '%｜🦉猫头鹰 ' +
          Math.round(s.owlHelpRate * 100) +
          '%｜平均思考 ' +
          s.avgThinkSec.toFixed(1) +
          's';
    return {
      subSkill: s.subSkill,
      labelZh: s.labelZh,
      diag: diag,
      focus: bp.focus,
      target: bp.target,
    };
  });
}

function formatRomeDate_(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  return Utilities.formatDate(d, TIMEZONE, 'yyyy-MM-dd');
}

function formatRomeTime_(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  return Utilities.formatDate(d, TIMEZONE, 'HH:mm');
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateAndSendChineseReport_(opts) {
  opts = opts || {};
  const props = PropertiesService.getScriptProperties();
  const ss = ensureSheet_();
  ensureSchemaUpgraded_(ss);

  const allAttempts = readAllAttempts_(ss);
  const allSessions = readAllSessions_(ss);
  const catalogMap = buildCatalogMap_(props, null);
  const progress = computeProgress_(catalogMap, allAttempts);

  const todayRome = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  let targetDate = todayRome;
  let todayAttempts = allAttempts.filter(function (a) {
    return formatRomeDate_(a.timestamp) === todayRome;
  });

  if (todayAttempts.length === 0 && allAttempts.length > 0) {
    targetDate = formatRomeDate_(allAttempts[allAttempts.length - 1].timestamp) || todayRome;
    todayAttempts = allAttempts.filter(function (a) {
      return formatRomeDate_(a.timestamp) === targetDate;
    });
  }

  const todaySessions = allSessions.filter(function (s) {
    return formatRomeDate_(s.startedAt) === targetDate || formatRomeDate_(s.endedAt) === targetDate;
  });

  const startTimeStr =
    todayAttempts.length > 0 ? formatRomeTime_(todayAttempts[0].timestamp) : '—';
  const endTimeStr =
    todayAttempts.length > 0
      ? formatRomeTime_(todayAttempts[todayAttempts.length - 1].timestamp)
      : '—';

  let durationMin = 0;
  if (todaySessions.length > 0) {
    const totalMs = todaySessions.reduce(function (sum, s) {
      return sum + Number(s.totalDurationMs || 0);
    }, 0);
    durationMin = Math.round((totalMs / 60000) * 10) / 10;
  } else if (todayAttempts.length > 1) {
    const spanMs = Date.parse(todayAttempts[todayAttempts.length - 1].timestamp) - Date.parse(todayAttempts[0].timestamp);
    durationMin = Math.round((spanMs / 60000) * 10) / 10;
  }

  const moods = todaySessions
    .map(function (s) {
      return s.moodBefore;
    })
    .filter(Boolean);
  const moodStr = moods.length > 0 ? moods.join('、') : '未单独选择';

  const todayTotal = todayAttempts.length;
  const todayFirstTry = todayAttempts.filter(function (a) {
    return a.firstTrySuccess;
  }).length;
  const todayZhHint = todayAttempts.filter(function (a) {
    return a.usedChineseHint;
  }).length;
  const todayOwlClicks = todayAttempts.reduce(function (s, a) {
    return s + a.owlHelpClicks;
  }, 0);
  const todayOwlQuests = todayAttempts.filter(function (a) {
    return a.owlHelpClicks > 0;
  }).length;
  const todayAvgThinkSec =
    todayTotal > 0
      ? (
          todayAttempts.reduce(function (s, a) {
            return s + a.thinkingTimeMs;
          }, 0) /
          todayTotal /
          1000
        ).toFixed(1)
      : '0.0';

  const allStats = computeSubSkillStats_(allAttempts);
  const nextTargets = buildNextCourseTargets_(allStats);

  const attentionQuests = todayAttempts.filter(function (a) {
    return !a.firstTrySuccess || a.usedChineseHint || a.owlHelpClicks > 0 || a.thinkingTimeMs >= 45000;
  });

  const remainingByModule = { fumetti: [], parole: [], faro: [], voce: [] };
  progress.remaining.forEach(function (q) {
    if (!remainingByModule[q.module]) remainingByModule[q.module] = [];
    remainingByModule[q.module].push(q);
  });

  const mdLines = [];
  mdLines.push('# 《折纸星语岛》羽墨学习日报与课程规划（' + targetDate + '）');
  mdLines.push('');
  mdLines.push('- **触发原因**：' + (opts.triggerReason || '游玩结束自动汇报'));
  mdLines.push('- **总课程进度**：**' + progress.completedCount + ' / ' + progress.totalQuests + ' 关（' + progress.progressPct + '%）**' + (progress.over80Pct ? ' 🚨 已超 80%，建议立即生成下阶段新课！' : ''));
  mdLines.push('');
  mdLines.push('## 一、当天学了什么（' + targetDate + ' 意大利时间）');
  mdLines.push('- **游玩时段**：' + startTimeStr + ' – ' + endTimeStr + '（累计投入约 **' + durationMin + ' 分钟**）');
  mdLines.push('- **课前心情**：' + moodStr);
  mdLines.push('- **当天完成关卡数**：' + todayTotal + ' 次练习');
  mdLines.push('');
  todayAttempts.forEach(function (a, i) {
    const meta = catalogMap[a.questId] || {};
    const titleZh = meta.titleZh ? '（' + meta.titleZh + '）' : '';
    mdLines.push(
      (i + 1) +
        '. **[' +
        a.level +
        '] ' +
        a.questTitleIt +
        titleZh +
        '** — 尝试 ' +
        a.attemptCount +
        ' 次 · ' +
        (a.firstTrySuccess ? '一次过' : '多次尝试') +
        (a.usedChineseHint ? ' · 用了中文提示' : '') +
        (a.owlHelpClicks > 0 ? ' · 点🦉猫头鹰 ' + a.owlHelpClicks + ' 次' : '') +
        ' · 思考 ' +
        (a.thinkingTimeMs / 1000).toFixed(1) +
        's'
    );
  });

  mdLines.push('');
  mdLines.push('## 二、认知与语用数据分析报告');
  mdLines.push('- **当日表现**：首试正确率 **' + (todayTotal ? Math.round((todayFirstTry / todayTotal) * 100) : 0) + '%**（' + todayFirstTry + '/' + todayTotal + '），中文提示率 **' + (todayTotal ? Math.round((todayZhHint / todayTotal) * 100) : 0) + '%**，🦉猫头鹰求助 **' + todayOwlQuests + ' 题 / ' + todayOwlClicks + ' 次**，平均思考停顿 **' + todayAvgThinkSec + 's**。');
  mdLines.push('- **临床三路诊断观察**：高频中文提示＝意语词汇缺口；高频点🦉猫头鹰＝指令（consegne）理解需求；不点提示仍错＝语用/隐含推理或审题跳转。');
  mdLines.push('');
  mdLines.push('| 子技能 | 练习数 | 首试率 | 中文提示率 | 🦉猫头鹰率 | 平均思考 | 2025 临床基线 |');
  mdLines.push('| --- | --- | --- | --- | --- | --- | --- |');
  allStats.forEach(function (s) {
    mdLines.push(
      '| ' +
        s.labelZh +
        ' | ' +
        s.total +
        ' | ' +
        (s.total ? Math.round(s.firstTryRate * 100) + '%' : '—') +
        ' | ' +
        (s.total ? Math.round(s.zhHintRate * 100) + '%' : '—') +
        ' | ' +
        (s.total ? Math.round(s.owlHelpRate * 100) + '% (' + s.totalOwlClicks + '次)' : '—') +
        ' | ' +
        (s.total ? s.avgThinkSec.toFixed(1) + 's' : '—') +
        ' | ' +
        s.baseline +
        ' |'
    );
  });

  mdLines.push('');
  mdLines.push('## 三、剩下的课程是什么（还剩 ' + progress.remaining.length + ' 关）');
  if (progress.remaining.length === 0) {
    mdLines.push('当前全部内置与扩展课程已 100% 完成！');
  } else {
    ['fumetti', 'parole', 'faro', 'voce'].forEach(function (modId) {
      const list = remainingByModule[modId] || [];
      if (list.length > 0) {
        mdLines.push('### ' + (MODULE_LABELS_ZH[modId] || modId) + '（剩 ' + list.length + ' 关）');
        list.forEach(function (q) {
          mdLines.push('- [' + q.level + '] ' + q.titleIt + (q.titleZh ? ' — ' + q.titleZh : '') + ' (' + q.id + ')');
        });
      }
    });
  }

  mdLines.push('');
  mdLines.push('## 四、后续新课程开发方向与具体目标');
  nextTargets.forEach(function (t, idx) {
    mdLines.push((idx + 1) + '. **' + t.labelZh + '**');
    mdLines.push('   - 现状与成因：' + t.diag);
    mdLines.push('   - 新课设计方向：' + t.focus);
    mdLines.push('   - 阶段目标：' + t.target);
  });

  const mdContent = mdLines.join('\n');
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd_HHmm');
  const rFolder = DriveApp.getFolderById(REPORTS_FOLDER_ID);
  const reportFile = rFolder.createFile('Report_' + stamp + '_ZH.md', mdContent, MimeType.PLAIN_TEXT);
  const reportUrl = reportFile.getUrl();

  const questRowsHtml = todayAttempts
    .map(function (a) {
      const meta = catalogMap[a.questId] || {};
      const titleZh = meta.titleZh ? '<div style="color:#6d6459;font-size:12px;">' + escapeHtml_(meta.titleZh) + '</div>' : '';
      const resultBadge = a.firstTrySuccess
        ? '<span style="background:#e6f4ea;color:#1e7e34;padding:2px 8px;border-radius:10px;font-weight:bold;">一次过</span>'
        : '<span style="background:#fce8e6;color:#c5221f;padding:2px 8px;border-radius:10px;font-weight:bold;">尝试 ' + a.attemptCount + ' 次</span>';
      return (
        '<tr>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;"><strong>' + escapeHtml_(a.level) + '</strong></td>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;"><strong>' + escapeHtml_(a.questTitleIt) + '</strong>' + titleZh + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;">' + resultBadge + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;">' + (a.usedChineseHint ? '✅ 有' : '—') + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;">' + (a.owlHelpClicks > 0 ? '🦉 ' + a.owlHelpClicks + '次' : '—') + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #ece3d3;">' + (a.thinkingTimeMs / 1000).toFixed(1) + 's</td>' +
        '</tr>'
      );
    })
    .join('');

  const domainRowsHtml = allStats
    .map(function (s) {
      return (
        '<tr>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;"><strong>' + escapeHtml_(s.labelZh) + '</strong></td>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;">' + s.total + '</td>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;">' + (s.total ? Math.round(s.firstTryRate * 100) + '%' : '—') + '</td>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;">' + (s.total ? Math.round(s.zhHintRate * 100) + '%' : '—') + '</td>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;">' + (s.total ? Math.round(s.owlHelpRate * 100) + '% (' + s.totalOwlClicks + ')' : '—') + '</td>' +
        '<td style="padding:7px;border-bottom:1px solid #ece3d3;">' + (s.total ? s.avgThinkSec.toFixed(1) + 's' : '—') + '</td>' +
        '</tr>'
      );
    })
    .join('');

  const remainingHtmlParts = [];
  ['fumetti', 'parole', 'faro', 'voce'].forEach(function (modId) {
    const list = remainingByModule[modId] || [];
    if (list.length > 0) {
      const itemsHtml = list
        .map(function (q) {
          return '<li style="margin:3px 0;">[' + escapeHtml_(q.level) + '] <strong>' + escapeHtml_(q.titleIt) + '</strong>' + (q.titleZh ? ' — ' + escapeHtml_(q.titleZh) : '') + '</li>';
        })
        .join('');
      remainingHtmlParts.push('<p style="margin:10px 0 4px;font-weight:bold;color:#2A8C82;">' + escapeHtml_(MODULE_LABELS_ZH[modId] || modId) + '（剩 ' + list.length + ' 关）</p><ul style="margin:0 0 8px 18px;padding:0;">' + itemsHtml + '</ul>');
    }
  });
  const remainingHtml = remainingHtmlParts.length > 0 ? remainingHtmlParts.join('') : '<p>🎉 当前题库 100% 全部通关，建议导入下一阶段新关卡包！</p>';

  const targetsHtml = nextTargets
    .map(function (t, i) {
      return (
        '<div style="background:#FFFDF8;border:1px solid #E8DEC9;border-radius:10px;padding:12px;margin-bottom:10px;">' +
        '<div style="font-weight:bold;color:#2A8C82;margin-bottom:4px;">' + (i + 1) + '. ' + escapeHtml_(t.labelZh) + '</div>' +
        '<div style="font-size:13px;color:#6d6459;margin-bottom:4px;">当前数据：' + escapeHtml_(t.diag) + '</div>' +
        '<div style="font-size:14px;margin-bottom:4px;"><strong>开发方向：</strong>' + escapeHtml_(t.focus) + '</div>' +
        '<div style="font-size:14px;color:#B85437;"><strong>阶段目标：</strong>' + escapeHtml_(t.target) + '</div>' +
        '</div>'
      );
    })
    .join('');

  const alertBannerHtml = progress.over80Pct
    ? '<div style="background:#FDF0EC;border:2px solid #DF7A5E;border-radius:12px;padding:12px 16px;margin:14px 0;color:#9B3D24;font-weight:bold;">🚨 课程总进度已达 ' + progress.progressPct + '%（超过 80% 阈值）！请开发下一阶段定制关卡包并放入 Google Drive「03_Custom_Packs」。</div>'
    : '<div style="background:#EEF7F5;border:1px solid #BFE0D9;border-radius:12px;padding:10px 14px;margin:14px 0;color:#1E6B63;">📈 当前总进度：<strong>' + progress.completedCount + ' / ' + progress.totalQuests + ' 关（' + progress.progressPct + '%）</strong>，距 80% 自动新课触发线还差 <strong>' + Math.max(0, Math.ceil(progress.totalQuests * 0.8) - progress.completedCount) + '</strong> 关。</div>';

  const htmlBody =
    '<div style="font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;max-width:760px;margin:0 auto;background:#FAF5EA;padding:20px;color:#3D362E;">' +
    '<div style="background:#FFFFFF;border:1px solid #E8DEC9;border-radius:16px;padding:22px;">' +
    '<div style="font-size:12px;color:#2A8C82;font-weight:bold;">《折纸星语岛 · L\'Isola di Carta》云端自动学习报告</div>' +
    '<h1 style="margin:6px 0 8px;font-size:21px;">羽墨学习日报与下阶段计划（' + escapeHtml_(targetDate) + '）</h1>' +
    '<div style="font-size:13px;color:#6d6459;">触发方式：' + escapeHtml_(opts.triggerReason || '自动汇报') + '</div>' +
    alertBannerHtml +

    '<h2 style="font-size:17px;border-left:4px solid #2A8C82;padding-left:10px;margin:20px 0 10px;">一、当天羽墨学了什么</h2>' +
    '<p style="font-size:14px;line-height:1.6;">' +
    '• 游玩时段（意大利时间）：<strong>' + escapeHtml_(startTimeStr) + ' – ' + escapeHtml_(endTimeStr) + '</strong>（约 <strong>' + durationMin + '</strong> 分钟）<br>' +
    '• 课前心情状态：<strong>' + escapeHtml_(moodStr) + '</strong><br>' +
    '• 当天完成练习：<strong>' + todayTotal + ' 关</strong>｜一次通过：<strong>' + todayFirstTry + '/' + todayTotal + '</strong>｜使用中文提示：<strong>' + todayZhHint + ' 关</strong>｜🦉猫头鹰求助：<strong>' + todayOwlQuests + ' 关（共 ' + todayOwlClicks + ' 次）</strong>｜平均停顿：<strong>' + todayAvgThinkSec + 's</strong>' +
    '</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;">' +
    '<thead><tr style="background:#F3EBDC;text-align:left;"><th style="padding:8px;">等级</th><th style="padding:8px;">关卡内容</th><th style="padding:8px;">作答</th><th style="padding:8px;">中文提示</th><th style="padding:8px;">🦉猫头鹰</th><th style="padding:8px;">思考</th></tr></thead>' +
    '<tbody>' + (questRowsHtml || '<tr><td colspan="6" style="padding:10px;">当天暂无新题目记录</td></tr>') + '</tbody>' +
    '</table>' +

    '<h2 style="font-size:17px;border-left:4px solid #DF7A5E;padding-left:10px;margin:22px 0 10px;">二、认知与语用深度分析报告</h2>' +
    '<p style="font-size:13px;color:#5A5147;background:#FAF5EA;padding:10px 12px;border-radius:10px;"><strong>临床三路拆解法：</strong>高频点中文提示＝意语词汇短板；高频点🦉猫头鹰＝题目指令（consegne）理解困难；无提示却试错＝语用推断或审题跳步。</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
    '<thead><tr style="background:#F3EBDC;text-align:left;"><th style="padding:7px;">子技能</th><th style="padding:7px;">总题数</th><th style="padding:7px;">首试率</th><th style="padding:7px;">中文提示</th><th style="padding:7px;">🦉猫头鹰</th><th style="padding:7px;">思考时长</th></tr></thead>' +
    '<tbody>' + domainRowsHtml + '</tbody>' +
    '</table>' +
    (attentionQuests.length > 0
      ? '<p style="font-size:13px;margin-top:10px;"><strong>重点关注题目（当天多次尝试 / 使用提示 / 深度思考）：</strong>' +
        attentionQuests
          .map(function (a) {
            return escapeHtml_(a.questTitleIt) + '（' + a.attemptCount + '次' + (a.usedChineseHint ? '+中文' : '') + (a.owlHelpClicks > 0 ? '+🦉' + a.owlHelpClicks : '') + '）';
          })
          .join('；') +
        '</p>'
      : '') +

    '<h2 style="font-size:17px;border-left:4px solid #D89D2B;padding-left:10px;margin:22px 0 10px;">三、剩下的课程是什么（余 ' + progress.remaining.length + ' 关）</h2>' +
    remainingHtml +

    '<h2 style="font-size:17px;border-left:4px solid #5B9A74;padding-left:10px;margin:22px 0 10px;">四、后续将针对哪些方面开发新课程 & 具体目标</h2>' +
    targetsHtml +

    '<div style="margin-top:18px;padding-top:14px;border-top:1px solid #E8DEC9;font-size:13px;">' +
    '📊 <a href="' + ss.getUrl() + '">打开 Google Sheets 实时数据表</a> ｜ ' +
    '📂 <a href="https://drive.google.com/drive/folders/' + ROOT_FOLDER_ID + '">打开 Drive 数据库目录</a> ｜ ' +
    '📝 <a href="' + reportUrl + '">查看归档完整 Markdown 报告</a>' +
    '</div>' +
    '</div></div>';

  const subjectPrefix = progress.over80Pct || opts.is80Alert ? '🚨【进度达 ' + progress.progressPct + '%】' : '🦉';
  const subject = subjectPrefix + ' 羽墨《折纸星语岛》学习报告（' + targetDate + '｜今日 ' + todayTotal + ' 关｜总进度 ' + progress.completedCount + '/' + progress.totalQuests + '）';

  MailApp.sendEmail({
    to: REPORT_RECIPIENTS,
    subject: subject,
    body: mdContent,
    htmlBody: htmlBody,
  });

  if (allAttempts.length > 0) {
    const latestSig = allAttempts.length + ':' + (allAttempts[allAttempts.length - 1].timestamp || '');
    props.setProperty(PROP_LAST_REPORTED_SIG, latestSig);
  }
  props.setProperty(PROP_PENDING_REPORT, 'false');
  if (progress.over80Pct) {
    props.setProperty(PROP_LAST_80_ALERT_TOTAL, String(progress.totalQuests));
  }

  return {
    ok: true,
    completedToday: todayTotal,
    totalCompleted: progress.completedCount,
    totalQuests: progress.totalQuests,
    progressPct: progress.progressPct,
    over80Pct: progress.over80Pct,
    reportUrl: reportUrl,
  };
}
