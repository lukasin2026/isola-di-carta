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
 *        (a) 羽墨每次玩完结束约 8–10 分钟后，自动生成中文总结+分析+剩余课程+下期目标报告邮件发送给家长；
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
const QUIET_MINUTES_BEFORE_EMAIL = 8;
const PROGRESS_ALERT_THRESHOLD = 80;

const PROP_SHEET_ID = 'YUMO_ANALYTICS_SHEET_ID';
const PROP_QUEST_CATALOG = 'YUMO_QUEST_CATALOG_JSON';
const PROP_LAST_ACTIVITY_AT = 'YUMO_LAST_ACTIVITY_AT';
const PROP_PENDING_REPORT = 'YUMO_PENDING_POST_PLAY_REPORT';
const PROP_LAST_REPORTED_SIG = 'YUMO_LAST_REPORTED_SIGNATURE';
const PROP_LAST_80_ALERT_TOTAL = 'YUMO_LAST_80_ALERT_TOTAL';
const PROP_LAST_80_ALERT_SIG = 'YUMO_LAST_80_ALERT_SIG';
const PROP_LAST_80_ALERT_DATE = 'YUMO_LAST_80_ALERT_DATE';

const BUILTIN_QUEST_CATALOG = [
  {
    "seasonNumber": 1,
    "stageNumber": 1,
    "worldId": "world_1",
    "id": "fumetti_l1_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L1",
    "titleIt": "La matita smarrita",
    "titleZh": "找不到的小彩笔（漫画对话顺序）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 2,
    "worldId": "world_1",
    "id": "parole_l1_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L1",
    "titleIt": "Oggetti dell’artista",
    "titleZh": "小画家的工具箱（精准命名）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 3,
    "worldId": "world_1",
    "id": "faro_l1_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L1",
    "titleIt": "Le gru di carta per le amiche",
    "titleZh": "折纸千纸鹤赠朋友（图文建模应用题）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 4,
    "worldId": "world_1",
    "id": "fumetti_l1_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L1",
    "titleIt": "L’ombrello sul tavolo",
    "titleZh": "桌上的雨伞（隐含意思推理）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 5,
    "worldId": "world_1",
    "id": "voce_l1_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L1",
    "titleIt": "Il mio colore preferito",
    "titleZh": "向小折分享喜欢的颜色（零压力树洞）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 6,
    "worldId": "world_1",
    "id": "parole_l1_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L1",
    "titleIt": "Parole più ricche: Felice",
    "titleZh": "让词汇更生动：开心的小翅膀（近义词）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 7,
    "worldId": "world_1",
    "id": "faro_l1_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L1",
    "titleIt": "Il laboratorio del sabato",
    "titleZh": "星期六的折纸工坊（分级导读）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 8,
    "worldId": "world_1",
    "id": "fumetti_l1_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L1",
    "titleIt": "Una lumaca al mattino",
    "titleZh": "早上的小蜗牛（日常比喻）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 9,
    "worldId": "world_1",
    "id": "parole_l1_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L1",
    "titleIt": "Nasce una gru di carta",
    "titleZh": "一只千纸鹤的诞生（三步叙事）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 10,
    "worldId": "world_1",
    "id": "fumetti_l1_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L1",
    "titleIt": "Entrare al tavolo di origami",
    "titleZh": "加入折纸小组（校园社交）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 11,
    "worldId": "world_2",
    "id": "faro_l1_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L1",
    "titleIt": "I pastelli rimasti",
    "titleZh": "还剩几支彩笔（减法图文建模）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 12,
    "worldId": "world_2",
    "id": "parole_l2_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "titleIt": "Che cosa hanno in comune?",
    "titleZh": "它们属于同一家吗？（概念分类联想）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 13,
    "worldId": "world_2",
    "id": "fumetti_l2_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L2",
    "titleIt": "Il biglietto per il museo",
    "titleZh": "博物馆门票去哪了（四格对话排序）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 14,
    "worldId": "world_2",
    "id": "faro_l2_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Le corsie della piscina",
    "titleZh": "游泳馆的往返距离（乘法建模）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 15,
    "worldId": "world_2",
    "id": "voce_l1_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L1",
    "titleIt": "Un momento bello di oggi",
    "titleZh": "今天的小确幸（轻松口语）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 16,
    "worldId": "world_2",
    "id": "parole_l2_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "titleIt": "Sostituire «guardare»",
    "titleZh": "比“看”更仔细的词（动词升级）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 17,
    "worldId": "world_2",
    "id": "fumetti_l2_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Lo zaino troppo pesante",
    "titleZh": "沉甸甸的书包（隐含请求）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 18,
    "worldId": "world_2",
    "id": "faro_l2_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Fiori di carta per i banchi",
    "titleZh": "把纸花平分到每个桌子（除法建模）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 19,
    "worldId": "world_2",
    "id": "fumetti_l2_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "La testa fra le nuvole",
    "titleZh": "脑袋飘在云端里（走神比喻）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 20,
    "worldId": "world_2",
    "id": "fumetti_l2_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Non ho capito la consegna",
    "titleZh": "没听清题目要求怎么办（向老师求助）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 21,
    "worldId": "world_3",
    "id": "parole_l2_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Pomeriggio al Parco Sempione",
    "titleZh": "公园野餐小故事（四步因果叙事）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 22,
    "worldId": "world_3",
    "id": "custom_milano_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "La fermata della metro",
    "titleZh": "米兰地铁报站（扩展包）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 23,
    "worldId": "world_3",
    "id": "faro_l2_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "La gara delle barchette",
    "titleZh": "纸船小比赛（推理阅读）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 24,
    "worldId": "world_3",
    "id": "custom_milano_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "Avere un cuore d’oro",
    "titleZh": "有一颗金子般的心（比喻扩展）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 25,
    "worldId": "world_3",
    "id": "voce_l2_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Se potessi creare un’isola",
    "titleZh": "如果我设计一座纸艺岛（想象表达）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 26,
    "worldId": "world_3",
    "id": "parole_l2_syn_2",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "titleIt": "Sostituire «dire bene»",
    "titleZh": "比“说”更准确的词：清晰讲解（近义词升级）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 27,
    "worldId": "world_3",
    "id": "fumetti_l2_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Che spiffero dalla finestra!",
    "titleZh": "窗边吹来的冷风（隐含请求进阶）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 28,
    "worldId": "world_3",
    "id": "parole_l2_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Gli occhialini da nuoto",
    "titleZh": "忘带泳镜的小插曲（四步因果叙事）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 29,
    "worldId": "world_3",
    "id": "faro_l2_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "La biblioteca silenziosa",
    "titleZh": "安静的社区图书馆（推理与回溯证据句）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 30,
    "worldId": "world_3",
    "id": "faro_l2_math_3",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "I fogli per il laboratorio",
    "titleZh": "折纸工坊还剩几张彩纸（两步去中文关键词训练）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 31,
    "worldId": "world_4",
    "id": "fumetti_l2_imp_3",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "«Che caldo oggi!» al parco",
    "titleZh": "冷风里的善意玩笑（识别反话线索）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 32,
    "worldId": "world_4",
    "id": "parole_l2_lex_2",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "titleIt": "Classificare la natura",
    "titleZh": "天空的奇妙现象（概念分类与相似性）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 33,
    "worldId": "world_4",
    "id": "fumetti_l2_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "Essere un libro aperto",
    "titleZh": "一本翻开的书（情绪比喻镜）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 34,
    "worldId": "world_4",
    "id": "faro_l2_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "Il quaderno di Lucia",
    "titleZh": "露西亚的草图本（代词指代与细节回溯）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 35,
    "worldId": "world_4",
    "id": "voce_l2_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Consiglio a un’amica timida",
    "titleZh": "安慰害羞的小伙伴（温和社交表达）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 36,
    "worldId": "world_4",
    "id": "fumetti_l2_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Dire di no con gentilezza",
    "titleZh": "礼貌婉拒与分享替代（设立温和边界）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 37,
    "worldId": "world_4",
    "id": "fumetti_l3_seq_2",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L3",
    "titleIt": "La bussola della gita",
    "titleZh": "海湾徒步找对路（四格转折对话）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 38,
    "worldId": "world_4",
    "id": "parole_l3_syn_2",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "titleIt": "Sfumature di emozione",
    "titleZh": "精准表达情绪状态：专注投入（高级形容词）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 39,
    "worldId": "world_4",
    "id": "fumetti_l3_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Il disegno ancora segreto",
    "titleZh": "还没涂色的画本（识别委婉与害羞）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 40,
    "worldId": "world_4",
    "id": "faro_l3_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Le stelle per la festa",
    "titleZh": "两姐妹的折纸星（la metà 一半 + 求和两步建模）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 41,
    "worldId": "world_5",
    "id": "fumetti_l3_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L3",
    "titleIt": "Il progetto di scienze",
    "titleZh": "科学小组分工对话（四格进阶排序）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 42,
    "worldId": "world_5",
    "id": "parole_l3_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "titleIt": "Nomi precisi: Paesaggio",
    "titleZh": "风景细节命名（高阶词汇）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 43,
    "worldId": "world_5",
    "id": "faro_l3_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Le pagine del fumetto",
    "titleZh": "还差几页画完漫画书（两步差异建模）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 44,
    "worldId": "world_5",
    "id": "fumetti_l3_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Il commento al saggio di danza",
    "titleZh": "舞蹈演出前的对话（双层含义推理）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 45,
    "worldId": "world_5",
    "id": "voce_l3_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Presentare un mio disegno",
    "titleZh": "介绍一件我的作品（连贯短述）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 46,
    "worldId": "world_5",
    "id": "parole_l3_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "titleIt": "Esprimere calma e sicurezza",
    "titleZh": "描述内心的平静（精准形容词）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 47,
    "worldId": "world_5",
    "id": "faro_l3_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Il segreto della bussola",
    "titleZh": "折纸罗盘的秘密（长句精读与推理）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 48,
    "worldId": "world_5",
    "id": "fumetti_l3_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Rompere il ghiaccio",
    "titleZh": "打破冰块（破冰社交比喻）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 49,
    "worldId": "world_5",
    "id": "parole_l3_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "Il concorso di disegno",
    "titleZh": "校园绘画小展（因果连贯四步）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 50,
    "worldId": "world_5",
    "id": "parole_l3_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "La goccia che diventa farfalla",
    "titleZh": "水彩滴落变蝴蝶（五步因果转折叙事）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 51,
    "worldId": "world_6",
    "id": "faro_l3_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Le istruzioni della verifica",
    "titleZh": "读懂课堂题目指令（consegne 专项训练）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 52,
    "worldId": "world_6",
    "id": "fumetti_l3_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Difendere un’idea con calma",
    "titleZh": "温和地坚持自己的好主意（社交沟通）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 53,
    "worldId": "world_6",
    "id": "fumetti_l3_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Avere le farfalle nello stomaco",
    "titleZh": "肚子里飞着小蝴蝶（紧张激动比喻）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 54,
    "worldId": "world_6",
    "id": "fumetti_l3_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Prendere parola nel gruppo",
    "titleZh": "小组讨论时平静插话（校园社交进阶）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 55,
    "worldId": "world_6",
    "id": "voce_l3_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Chiedere una piccola pausa",
    "titleZh": "表达需要休息或帮忙（自我主张）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 56,
    "worldId": "world_6",
    "id": "fumetti_l3_imp_3",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "L’orologio della maestra",
    "titleZh": "老师的时钟提醒（课堂隐含信号）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 57,
    "worldId": "world_6",
    "id": "parole_l3_nar_3",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "Gita all’orto botanico",
    "titleZh": "植物园探索游记（五步转折与对比叙事）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 58,
    "worldId": "world_6",
    "id": "faro_l3_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Le due regole del laboratorio",
    "titleZh": "双重条件与排除审题（consegne 进阶）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 59,
    "worldId": "world_6",
    "id": "fumetti_l3_soc_3",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Chiarire un piccolo malinteso",
    "titleZh": "冷静化解同伴小误会（社交信心进阶）"
  },
  {
    "seasonNumber": 1,
    "stageNumber": 60,
    "worldId": "world_6",
    "id": "faro_l3_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "La festa dell’Isola di Carta",
    "titleZh": "折纸星语岛毕业庆典（第一季压轴综合精读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 1,
    "worldId": "s2_world_1",
    "id": "s2_fumetti_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "La finestra ancora spalancata",
    "titleZh": "被吹飞的草稿纸（隐含请求推理）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 2,
    "worldId": "s2_world_1",
    "id": "s2_parole_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Il biglietto nella busta",
    "titleZh": "放进信封的心意卡（时间顺序推理）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 3,
    "worldId": "s2_world_1",
    "id": "s2_faro_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "Il ponte dei petali lucenti",
    "titleZh": "荧光花瓣桥的秘密（文本定位导读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 4,
    "worldId": "s2_world_1",
    "id": "s2_fumetti_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Quando due amiche vogliono lo stesso colore",
    "titleZh": "都想要最后一张金卡纸（轮流协商）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 5,
    "worldId": "s2_world_1",
    "id": "s2_faro_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "I semi delle Meraviglie",
    "titleZh": "神奇种子分给好朋友（减法线索拆解）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 6,
    "worldId": "s2_world_1",
    "id": "s2_parole_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "titleIt": "Oggetti del giardino segreto",
    "titleZh": "花园里的好帮手（功能联想命名）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 7,
    "worldId": "s2_world_1",
    "id": "s2_fumetti_seq_1",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L2",
    "titleIt": "L’annaffiatoio misterioso",
    "titleZh": "被浇活的小蓝花（对话因果排序）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 8,
    "worldId": "s2_world_1",
    "id": "s2_parole_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "titleIt": "Parole più ricche: Silenzioso",
    "titleZh": "比“安静”更有画面感的词（近义词辨析）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 9,
    "worldId": "s2_world_1",
    "id": "s2_fumetti_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "L’astuccio che pesa una tonnellata",
    "titleZh": "被拉链卡住的满满笔袋（言外之意）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 10,
    "worldId": "s2_world_1",
    "id": "s2_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Il fiore che parla di me",
    "titleZh": "第二季树洞：会说话的奇迹花（轻松开口）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 11,
    "worldId": "s2_world_2",
    "id": "s2_faro_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "Le scarpe da ballo nello zaino",
    "titleZh": "演出前的舞鞋小插曲（原因推理导读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 12,
    "worldId": "s2_world_2",
    "id": "s2_fumetti_imp_3",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Sbirciando l’orologio prima di cena",
    "titleZh": "爸爸指着手表慢慢说（委婉提醒）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 13,
    "worldId": "s2_world_2",
    "id": "s2_parole_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Preparare i colori per l’acquerello",
    "titleZh": "水彩画前的三步准备（因果逻辑）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 14,
    "worldId": "s2_world_2",
    "id": "s2_fumetti_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "Avere mille molle sotto i piedi",
    "titleZh": "脚底下像装了弹簧（活力比喻破译）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 15,
    "worldId": "s2_world_2",
    "id": "s2_faro_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Le corsie della gara di nuoto",
    "titleZh": "游泳接力分组心算（乘法等量组）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 16,
    "worldId": "s2_world_2",
    "id": "s2_fumetti_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Spiegare gentilmente senza ridere",
    "titleZh": "同学读错了新词怎么帮（尊重反馈）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 17,
    "worldId": "s2_world_2",
    "id": "s2_parole_syn_2",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "titleIt": "Sostituire «capire»",
    "titleZh": "“一下子想明白了”怎么说更地道"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 18,
    "worldId": "s2_world_2",
    "id": "s2_faro_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "Il segreto dell’origami impermeabile",
    "titleZh": "为什么蜡纸折的小船不沉？（科学小阅读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 19,
    "worldId": "s2_world_2",
    "id": "s2_fumetti_imp_4",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Il banco davanti alla lavagna",
    "titleZh": "站在背后伸长脖子（察觉别人需求）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 20,
    "worldId": "s2_world_2",
    "id": "s2_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Un consiglio da vero amico",
    "titleZh": "假如朋友有点紧张（温柔安慰口语）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 21,
    "worldId": "s2_world_3",
    "id": "s2_parole_nar_3",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Lo spettacolo delle ombre cinesi",
    "titleZh": "手影小剧场开演啦（四步完整叙事）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 22,
    "worldId": "s2_world_3",
    "id": "s2_faro_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "L’orologio della piscina",
    "titleZh": "游泳馆里的四色秒表（细节对比阅读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 23,
    "worldId": "s2_world_3",
    "id": "s2_fumetti_imp_5",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Una merenda divisa in silenzio",
    "titleZh": "她一直盯着自己空空的盒子（未说出口的心意）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 24,
    "worldId": "s2_world_3",
    "id": "s2_parole_lex_2",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "titleIt": "La famiglia dei suoni e colori",
    "titleZh": "它俩是一家人吗？（概念归纳命名）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 25,
    "worldId": "s2_world_3",
    "id": "s2_fumetti_seq_2",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L2",
    "titleIt": "Il cambio di corsia",
    "titleZh": "泳池礼貌借过（视线与轮流排序）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 26,
    "worldId": "s2_world_3",
    "id": "s2_faro_math_3",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "titleIt": "Le lanterne divise nei padiglioni",
    "titleZh": "平均挂进主题馆的花灯（除法平分）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 27,
    "worldId": "s2_world_3",
    "id": "s2_fumetti_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "titleIt": "Avere una memoria da elefante",
    "titleZh": "像大象一样的记忆力（动物特征喻意）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 28,
    "worldId": "s2_world_3",
    "id": "s2_fumetti_soc_3",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "In piscina quando si cambia gioco",
    "titleZh": "泳池边安全又礼貌的提醒（规则边界）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 29,
    "worldId": "s2_world_3",
    "id": "s2_faro_read_5",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "titleIt": "La posta dei gufi notturni",
    "titleZh": "猫头鹰邮局的暗夜信封（推断阅读）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 30,
    "worldId": "s2_world_3",
    "id": "s2_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "La mia merenda perfetta",
    "titleZh": "泳池训练后的能量点心（连词串联）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 31,
    "worldId": "s2_world_4",
    "id": "s2_fumetti_imp_6",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Il tono serio di chi cerca concentrazione",
    "titleZh": "不是生你的气，是需要安静五分钟（区分情绪对象）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 32,
    "worldId": "s2_world_4",
    "id": "s2_parole_nar_4",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "titleIt": "Il tuffo dal bordo piscina",
    "titleZh": "泳池起跳四连拍（动作因果链）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 33,
    "worldId": "s2_world_4",
    "id": "s2_faro_read_6",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Il mistero dei due pennelli scomparsi",
    "titleZh": "画室失踪的两支画笔（线索排查）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 34,
    "worldId": "s2_world_4",
    "id": "s2_fumetti_soc_4",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Ho rovesciato l’acqua sul foglio dell’amico",
    "titleZh": "不小心打翻朋友水彩杯（责任修复力）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 35,
    "worldId": "s2_world_4",
    "id": "s2_parole_syn_3",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "titleIt": "Parole più ricche: Coraggioso",
    "titleZh": "比“勇敢”更精准的形容词"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 36,
    "worldId": "s2_world_4",
    "id": "s2_faro_math_4",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Quante pagine mancano al traguardo?",
    "titleZh": "还差几页读完故事书？（比大小差值）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 37,
    "worldId": "s2_world_4",
    "id": "s2_fumetti_imp_7",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Sotto la pioggia con un solo ombrello",
    "titleZh": "把伞悄悄往这边歪（无声行动表达）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 38,
    "worldId": "s2_world_4",
    "id": "s2_parole_nar_5",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "La piantina sul davanzale",
    "titleZh": "窗台小芽长大了（时间跨度推演）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 39,
    "worldId": "s2_world_4",
    "id": "s2_fumetti_seq_3",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L3",
    "titleIt": "Una parola nuova sul palco",
    "titleZh": "排练室里的惊喜鼓掌（情绪变化顺序）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 40,
    "worldId": "s2_world_4",
    "id": "s2_voce_4",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Quando una cosa riesce dopo tre prove",
    "titleZh": "试了三次才成功的瞬间（成长叙事）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 41,
    "worldId": "s2_world_5",
    "id": "s2_faro_read_7",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "La regola del prestito in biblioteca",
    "titleZh": "校园图书角借阅新规（条件推理）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 42,
    "worldId": "s2_world_5",
    "id": "s2_fumetti_imp_8",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Il complimento con un consiglio dentro",
    "titleZh": "夸奖之后的小转折（听懂委婉建议）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 43,
    "worldId": "s2_world_5",
    "id": "s2_parole_lex_3",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "titleIt": "Nomi precisi nel laboratorio",
    "titleZh": "谁负责固定，谁负责丈量？（易混工具区分）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 44,
    "worldId": "s2_world_5",
    "id": "s2_fumetti_met_3",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Rompere il ghiaccio",
    "titleZh": "敲破坚冰，温暖开聊（抽象动作喻意）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 45,
    "worldId": "s2_world_5",
    "id": "s2_parole_nar_6",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "Un imprevisto nel bosco di carta",
    "titleZh": "被风吹散的乐谱（问题与解决链）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 46,
    "worldId": "s2_world_5",
    "id": "s2_faro_math_5",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Biglietti di due colori insieme",
    "titleZh": "两种花瓣折纸大集合（两段累加推理）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 47,
    "worldId": "s2_world_5",
    "id": "s2_fumetti_soc_5",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Includere chi sta guardando da fuori",
    "titleZh": "发现角落里独坐的新同学（主动破冰）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 48,
    "worldId": "s2_world_5",
    "id": "s2_faro_read_8",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "Il faro cambia segnale",
    "titleZh": "海上雾夜的三色灯语（多信息整合）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 49,
    "worldId": "s2_world_5",
    "id": "s2_fumetti_imp_9",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Quando «Va tutto bene» non basta",
    "titleZh": "嘴上说“没事”，眼睛却盯着掉在地上的星星（情绪识别）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 50,
    "worldId": "s2_world_5",
    "id": "s2_voce_5",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "La mia guida all’Isola di Carta",
    "titleZh": "给新朋友当纸岛小导游（视角转换）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 51,
    "worldId": "s2_world_6",
    "id": "s2_parole_nar_7",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "titleIt": "La mappa della caccia al tesoro",
    "titleZh": "藏宝图解密步步高（逻辑倒推检验）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 52,
    "worldId": "s2_world_6",
    "id": "s2_fumetti_soc_6",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Difendere un’idea diversa in gruppo",
    "titleZh": "小组讨论意见不合怎么办（建设性表达）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 53,
    "worldId": "s2_world_6",
    "id": "s2_faro_read_9",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "titleIt": "L’ultima nota prima dell’alba",
    "titleZh": "给灯塔师的留信（全篇综合推理）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 54,
    "worldId": "s2_world_6",
    "id": "s2_parole_syn_4",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "titleIt": "Sostituire «velocemente»",
    "titleZh": "同样表示“很快”，哪个词最搭（语境辨析）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 55,
    "worldId": "s2_world_6",
    "id": "s2_fumetti_seq_4",
    "module": "fumetti",
    "subSkill": "comic_sequence",
    "level": "L3",
    "titleIt": "Il segreto della lanterna di vetro",
    "titleZh": "树洞点灯之谜（推理解密对话）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 56,
    "worldId": "s2_world_6",
    "id": "s2_faro_math_6",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "titleIt": "Le borracce della squadra di danza",
    "titleZh": "舞团发水壶够不够？（乘法逆向比较）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 57,
    "worldId": "s2_world_6",
    "id": "s2_parole_lex_4",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "titleIt": "Parole della bussola e del mare",
    "titleZh": "灯塔港航海词典（精确命名）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 58,
    "worldId": "s2_world_6",
    "id": "s2_fumetti_met_4",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Avere la testa fra le nuvole",
    "titleZh": "脑袋飘到云朵里去了（成语真意与语境）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 59,
    "worldId": "s2_world_6",
    "id": "s2_fumetti_imp_10",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "L’invito senza dirlo esplicitamente",
    "titleZh": "桌上多放的一把剪刀（暗含邀请信号）"
  },
  {
    "seasonNumber": 2,
    "stageNumber": 60,
    "worldId": "s2_world_6",
    "id": "s2_voce_6",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Un desiderio per il prossimo viaggio",
    "titleZh": "第二季终章：给下一段冒险写张明信片"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 1,
    "worldId": "s3_world_1",
    "id": "s3_ant_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Fabula e Intreccio nel diario",
    "titleZh": "日记里的顺叙与倒叙（Antologia 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 2,
    "worldId": "s3_world_1",
    "id": "s3_storia_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "476 d.C.: la fine di un grande impero",
    "titleZh": "476年：西罗马帝国是怎么走向落幕的？（Storia 排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 3,
    "worldId": "s3_world_1",
    "id": "s3_sci_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "I tre stati della materia in laboratorio",
    "titleZh": "物质三态实验分类（Scienze 实践配对）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 4,
    "worldId": "s3_world_1",
    "id": "s3_epica_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Perché gli antichi inventarono il mito?",
    "titleZh": "古希腊人为什么要讲“神话”？（Epica 隐含目的）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 5,
    "worldId": "s3_world_1",
    "id": "s3_ant_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Chi racconta la storia?",
    "titleZh": "叙述者与人物分工配对（Antologia 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 6,
    "worldId": "s3_world_1",
    "id": "s3_sci_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Il metodo di Galileo con il lievito",
    "titleZh": "用科学方法揭开面团膨胀的秘密（Scienze 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 7,
    "worldId": "s3_world_1",
    "id": "s3_storia_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Secoli, decenni e millenni",
    "titleZh": "十年、世纪与千年（Storia 核心时间词汇）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 8,
    "worldId": "s3_world_1",
    "id": "s3_school_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Una parola nuova alla lavagna",
    "titleZh": "课堂黑板出现陌生术语时，如何礼貌开口？（校园实战）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 9,
    "worldId": "s3_world_1",
    "id": "s3_sci_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Misurare i liquidi in millilitri",
    "titleZh": "量筒液体体积实验（Scienze 图解数学）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 10,
    "worldId": "s3_world_1",
    "id": "s3_ant_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "La morale della favola",
    "titleZh": "【模拟口试】用三句话讲出寓言（Favola）的道理"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 11,
    "worldId": "s3_world_2",
    "id": "s3_epica_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Achille, Patroclo ed Ettore sotto Troia",
    "titleZh": "特洛伊城下的阿喀琉斯与赫克托耳（Epica 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 12,
    "worldId": "s3_world_2",
    "id": "s3_ant_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "La struttura di un racconto: le 4 fasi",
    "titleZh": "故事结构的四个阶段排序（Antologia 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 13,
    "worldId": "s3_world_2",
    "id": "s3_storia_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "I regni romano-barbarici in Europa",
    "titleZh": "罗马-日耳曼蛮族王国地图配对（Storia 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 14,
    "worldId": "s3_world_2",
    "id": "s3_sci_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Le goccioline fuori dalla bottiglia fredda",
    "titleZh": "冰水瓶外壁“冒汗”的科学推理（Scienze 隐含机制）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 15,
    "worldId": "s3_world_2",
    "id": "s3_ant_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Similitudine o Metafora? Lo specchio poetico",
    "titleZh": "不用“像（come）”的比喻——暗喻（Antologia 双面镜）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 16,
    "worldId": "s3_world_2",
    "id": "s3_storia_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Dalle grandi città alle campagne medievali",
    "titleZh": "战乱后的变化：从大城市退回乡村（Storia 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 17,
    "worldId": "s3_world_2",
    "id": "s3_epica_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "La cassetta degli attrezzi di Omero",
    "titleZh": "荷马史诗开篇三大关键词（Epica 词汇命名）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 18,
    "worldId": "s3_world_2",
    "id": "s3_sci_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "I passi dell’esperimento sul ghiaccio",
    "titleZh": "科学实验步骤实操排序：冰为什么融化得快？（Scienze 排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 19,
    "worldId": "s3_world_2",
    "id": "s3_school_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "La mappa con la freccia storta",
    "titleZh": "同桌看着错位箭头叹气（校园学习协作）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 20,
    "worldId": "s3_world_2",
    "id": "s3_epica_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Ettore o l’inganno del Cavallo?",
    "titleZh": "【模拟口试】聊聊赫克托耳或特洛伊木马计"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 21,
    "worldId": "s3_world_3",
    "id": "s3_epica_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Come un leone tra le onde",
    "titleZh": "荷马比喻的双面镜：像雄狮一样奔向战场（Epica）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 22,
    "worldId": "s3_world_3",
    "id": "s3_storia_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Costantinopoli e le leggi di Giustiniano",
    "titleZh": "东罗马拜占庭与查士丁尼法典（Storia 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 23,
    "worldId": "s3_world_3",
    "id": "s3_ant_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Favola o Fiaba? Riconosci gli ingredienti",
    "titleZh": "一字之差别弄混：Favola（寓言）vs Fiaba（童话）分类"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 24,
    "worldId": "s3_world_3",
    "id": "s3_sci_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Dal frigorifero al bollore a 100 °C",
    "titleZh": "加热实验：水还需升高多少摄氏度才沸腾？（Scienze 图解数学）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 25,
    "worldId": "s3_world_3",
    "id": "s3_epica_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "La notte del Cavallo di Troia",
    "titleZh": "特洛伊木马计行动步骤排序（Epica 因果排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 26,
    "worldId": "s3_world_3",
    "id": "s3_ant_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Parole precise per descrivere un eroe",
    "titleZh": "写人作文升级：用“审慎（prudente）”还是“鲁莽（avventato）”？（Antologia 近义辨析）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 27,
    "worldId": "s3_world_3",
    "id": "s3_sci_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "I passaggi di stato: abbina ogni trasformazione",
    "titleZh": "物态变化术语四连配（Fusione / Evaporazione… Scienze 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 28,
    "worldId": "s3_world_3",
    "id": "s3_school_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Prima dell’esperimento in coppia",
    "titleZh": "实验开始前组员在找两样东西（默契配合）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 29,
    "worldId": "s3_world_3",
    "id": "s3_epica_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Ulisse nella grotta di Polifemo",
    "titleZh": "奥德修斯智斗独眼巨人：“我叫无人（Nessuno）！”（Epica 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 30,
    "worldId": "s3_world_3",
    "id": "s3_sci_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Perché acqua e aria proteggono la Terra",
    "titleZh": "【模拟口试】说说水和大气层为什么保护地球生命"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 31,
    "worldId": "s3_world_4",
    "id": "s3_storia_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Oriente medievale: Bisanzio e la cultura araba",
    "titleZh": "地中海双星：拜占庭与阿拉伯伊斯兰文明分类（Storia）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 32,
    "worldId": "s3_world_4",
    "id": "s3_ant_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Due modi di descrivere lo stesso castello",
    "titleZh": "写景技巧：客观描写 vs 主观描写（Antologia 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 33,
    "worldId": "s3_world_4",
    "id": "s3_epica_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Legato all’albero della nave per ascoltare le Sirene",
    "titleZh": "为什么奥德修斯让水手把自己绑在桅杆上？（Epica 推理）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 34,
    "worldId": "s3_world_4",
    "id": "s3_sci_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "I gas invisibili che compongono l’aria",
    "titleZh": "空气里不止有氧气：氮气、氧气与二氧化碳（Scienze 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 35,
    "worldId": "s3_world_4",
    "id": "s3_storia_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Dal 476 d.C. alla notte di Natale dell’800",
    "titleZh": "编年跨度计算：从西罗马灭亡到查理曼加冕隔了多少年？（Storia 数学）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 36,
    "worldId": "s3_world_4",
    "id": "s3_epica_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "L’epiteto giusto per Ulisse",
    "titleZh": "精准形容奥德修斯：ingegnoso（足智多谋）与 pigro 的区别（Epica）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 37,
    "worldId": "s3_world_4",
    "id": "s3_school_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Piccola pausa durante l’interrogazione",
    "titleZh": "课堂口头回答卡住一秒时，怎么优雅定神不慌？（校园护航）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 38,
    "worldId": "s3_world_4",
    "id": "s3_sci_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Come viaggia il calore?",
    "titleZh": "热是怎么传过来的？传导、对流与辐射（Scienze 术语命名）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 39,
    "worldId": "s3_world_4",
    "id": "s3_ant_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Quando il vento sussurra tra gli alberi",
    "titleZh": "当风也会“轻声叹气”——拟人手法（Antologia 双面镜）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 40,
    "worldId": "s3_world_4",
    "id": "s3_storia_voce_4",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Carlo Magno e la nascita delle scuole",
    "titleZh": "【模拟口试】讲讲查理曼大帝为什么爱办学校（Scuola Palatina）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 41,
    "worldId": "s3_world_5",
    "id": "s3_storia_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Carlo Magno, l’Impero e la Scuola Palatina",
    "titleZh": "800年圣诞夜加冕与帝国建校：查理曼四步曲线（Storia 排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 42,
    "worldId": "s3_world_5",
    "id": "s3_sci_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Dentro la cellula: ogni organello al suo lavoro",
    "titleZh": "细胞内部小工厂：细胞核、细胞膜、叶绿体连连看（Scienze 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 43,
    "worldId": "s3_world_5",
    "id": "s3_ant_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Tracce nel passaggio segreto",
    "titleZh": "暗道脚步声：冒险小说如何制造“悬疑感 Suspense”（Antologia 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 44,
    "worldId": "s3_world_5",
    "id": "s3_epica_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "La mente tesseva piani come una ragnatela",
    "titleZh": "比喻双面镜：佩内洛普和尤利西斯如何用智慧织网？（Epica）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 45,
    "worldId": "s3_world_5",
    "id": "s3_storia_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "I tre ordini del Medioevo: Oratores, Bellatores, Laboratores",
    "titleZh": "中世纪三大阶层分类：祈祷者、战斗者与劳动者（Storia 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 46,
    "worldId": "s3_world_5",
    "id": "s3_school_imp_3",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Cinque minuti prima della consegna",
    "titleZh": "交卷前五分钟，老师那句温柔提醒的真正意思（校园实践）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 47,
    "worldId": "s3_world_5",
    "id": "s3_epica_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Il ritorno a Itaca: Argo e la sfida dell’arco",
    "titleZh": "二十年后的重逢：忠犬阿尔戈与拉弓挑战（Epica 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 48,
    "worldId": "s3_world_5",
    "id": "s3_storia_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "La candela nello scriptorium",
    "titleZh": "修道院抄书室里的鹅毛笔：它们为什么救下了古书？（Storia 深度推理）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 49,
    "worldId": "s3_world_5",
    "id": "s3_ant_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "La parola della tensione: la «suspense»",
    "titleZh": "怎么称呼那个“让人屏住呼吸猜下文”的关键时刻？（Antologia 词汇）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 50,
    "worldId": "s3_world_5",
    "id": "s3_school_voce_5",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "titleIt": "Spiegare il mio metodo con la mappa!",
    "titleZh": "【模拟口试】自信告诉老师：我如何用导图与关键词准备课堂汇报"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 51,
    "worldId": "s3_world_6",
    "id": "s3_sci_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Cellula animale e cellula vegetale a confronto",
    "titleZh": "显微镜下的双胞胎：动物细胞与植物细胞的“两个特别装备”（Scienze 精读）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 52,
    "worldId": "s3_world_6",
    "id": "s3_sci_match_4",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "I cinque regni dei viventi!",
    "titleZh": "地球生命大家庭：把 5 位选手分进“生物五界”（Scienze 分类）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 53,
    "worldId": "s3_world_6",
    "id": "s3_storia_nar_3",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "L’investitura feudale e la vita nella curtis",
    "titleZh": "封建领地的诞生：从忠臣宣誓到庄园耕作的四部曲（Storia 排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 54,
    "worldId": "s3_world_6",
    "id": "s3_ant_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "La fiaba secondo le funzioni di Propp",
    "titleZh": "破解所有魔法童话的通用公式：普罗普四部曲（Antologia 排序）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 55,
    "worldId": "s3_world_6",
    "id": "s3_epica_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Iliade e Odissea: eroi, virtù e viaggi a confronto",
    "titleZh": "两部荷马史诗巅峰配对：四位灵魂人物特质一眼分清（Epica 实操）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 56,
    "worldId": "s3_world_6",
    "id": "s3_school_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Una lanterna dentro lo zaino",
    "titleZh": "书包里的那盏明灯：如何把“学习导图”变成考试超能力？（校园比喻）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 57,
    "worldId": "s3_world_6",
    "id": "s3_ant_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Gulliver nell’isola minuscola di Lilliput",
    "titleZh": "格列佛在小人国醒来：《格列佛游记》奇幻冒险精读（Antologia）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 58,
    "worldId": "s3_world_6",
    "id": "s3_storia_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "I sacchi di grano della curtis medievale",
    "titleZh": "庄园谷仓清点：领主自留地与农户地块一共收了多少袋？（Storia 图解数学）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 59,
    "worldId": "s3_world_6",
    "id": "s3_epica_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "La presentazione di gruppo su Iliade e Odissea",
    "titleZh": "史诗主题小组汇报：和同学意见不同时怎么大方配合？（校园护航）"
  },
  {
    "seasonNumber": 3,
    "stageNumber": 60,
    "worldId": "s3_world_6",
    "id": "s3_school_voce_6",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Il mio grande saluto della Prima Media!",
    "titleZh": "【终极模拟口试】用四句话串起本学年最得意的四科收获！"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 1,
    "worldId": "s4_world_1",
    "id": "s4_epica_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Enea fugge da Troia in fiamme",
    "titleZh": "火光中的孝心与责任：埃涅阿斯告别特洛伊（Epica 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 2,
    "worldId": "s4_world_1",
    "id": "s4_ant_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Diario o lettera personale? Segui gli indizi",
    "titleZh": "是日记还是个人书信？一眼认出格式线索（Antologia 分类）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 3,
    "worldId": "s4_world_1",
    "id": "s4_storia_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Anno Mille: aratro pesante e rinascita",
    "titleZh": "公元 1000 年后的欧洲：重犁、三田制如何让城市复活？（Storia 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 4,
    "worldId": "s4_world_1",
    "id": "s4_sci_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "La pianta al lavoro: organi e funzioni",
    "titleZh": "植物工厂分工图：根、茎、叶、花各自做什么？（Scienze 配对）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 5,
    "worldId": "s4_world_1",
    "id": "s4_school_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Il quaderno chiuso nello zaino di Marco",
    "titleZh": "同学来问上节课笔记时，怎么听出弦外之音？（校园沟通）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 6,
    "worldId": "s4_world_1",
    "id": "s4_ant_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Autobiografia o biografia? Chi racconta?",
    "titleZh": "自己写自己还是别人写我？自传与传记辨析（Antologia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 7,
    "worldId": "s4_world_1",
    "id": "s4_storia_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Il campo che riposa: il maggese",
    "titleZh": "农田也要“轮流睡大觉”：什么是休耕地（Maggese）？（Storia 术语）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 8,
    "worldId": "s4_world_1",
    "id": "s4_epica_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Come una quercia tra i venti in tempesta",
    "titleZh": "狂风中的橡树：维吉尔怎么比喻坚强的埃涅阿斯？（Epica 双面镜）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 9,
    "worldId": "s4_world_1",
    "id": "s4_sci_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Le due piantine di fagiolo al sole",
    "titleZh": "科学观察日记：向阳花盆比背阴花盆高了多少毫米？（Scienze 图解数学）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 10,
    "worldId": "s4_world_1",
    "id": "s4_ant_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Raccontare una pagina di diario o lettera",
    "titleZh": "【模拟口试】用三句话说说如何区分日记和个人书信"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 11,
    "worldId": "s4_world_2",
    "id": "s4_storia_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Comuni liberi e città sul mare",
    "titleZh": "自治市与航海共和国：意大利城市如何当家作主？（Storia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 12,
    "worldId": "s4_world_2",
    "id": "s4_sci_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Gli invertebrati senza colonna vertebrale",
    "titleZh": "没有脊柱的小生命：把无脊椎动物分进四个组（Scienze 分类）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 13,
    "worldId": "s4_world_2",
    "id": "s4_epica_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Didone accoglie Enea a Cartagine",
    "titleZh": "迪多涅女王的欢迎词里藏着什么情意与使命冲突？（Epica 推理）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 14,
    "worldId": "s4_world_2",
    "id": "s4_ant_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "La gita buffa dello zaino scambiato",
    "titleZh": "搞笑乌龙事件：从书包拿错到全场大笑的四步顺序（Antologia 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 15,
    "worldId": "s4_world_2",
    "id": "s4_school_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Chiedere un chiarimento nel gruppo di Scienze",
    "titleZh": "科学小组分工没听清一步时，怎么大方开口确认？（校园沟通）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 16,
    "worldId": "s4_world_2",
    "id": "s4_epica_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "I protagonisti dell’Eneide: chi è chi?",
    "titleZh": "《埃涅阿斯纪》人物档案配对：埃涅阿斯、安喀塞斯、迪多涅、图尔努斯（Epica）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 17,
    "worldId": "s4_world_2",
    "id": "s4_sci_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Il viaggio della linfa grezza ed elaborata",
    "titleZh": "植物体内的“双向快递”：粗树液、精树液与气孔呼吸（Scienze 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 18,
    "worldId": "s4_world_2",
    "id": "s4_ant_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "«Questo zaino pesa come un pianeta!»",
    "titleZh": "夸张（Iperbole）的笑点：书包真的重得像一颗星球吗？（Antologia 双面镜）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 19,
    "worldId": "s4_world_2",
    "id": "s4_storia_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Le galee e le spezie di Venezia",
    "titleZh": "威尼斯商船算账：5 艘大帆船一共运回多少箱香料？（Storia 图解数学）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 20,
    "worldId": "s4_world_2",
    "id": "s4_epica_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Presentare Enea, eroe della pietas",
    "titleZh": "【模拟口试】用三句话介绍《埃涅阿斯纪》的主角埃涅阿斯"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 21,
    "worldId": "s4_world_3",
    "id": "s4_ant_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Il testo comico e i giochi di parole",
    "titleZh": "文字也会“逗你笑”：双关语与幽默节奏（Antologia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 22,
    "worldId": "s4_world_3",
    "id": "s4_sci_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Le cinque classi dei Vertebrati",
    "titleZh": "有脊梁的动物家族：鱼、两栖、爬行、鸟、哺乳五大类（Scienze 分类）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 23,
    "worldId": "s4_world_3",
    "id": "s4_storia_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Venezia, Genova, Pisa e Amalfi sul mare",
    "titleZh": "四大航海共和国标志对对碰：谁写了海商法？谁控东地中海？（Storia 配对）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 24,
    "worldId": "s4_world_3",
    "id": "s4_epica_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Enea nell’Oltretomba con la Sibilla",
    "titleZh": "金枝引路入冥府：埃涅阿斯、女预言家西比拉与父亲的灵魂重逢（Epica 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 25,
    "worldId": "s4_world_3",
    "id": "s4_school_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "La parola sottolineata due volte alla lavagna",
    "titleZh": "老师反复用粉笔重重画下划线时，是在提醒什么？（校园信号）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 26,
    "worldId": "s4_world_3",
    "id": "s4_ant_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Aggettivi vivi: arguto, sincero, spassoso",
    "titleZh": "告别平淡词汇：用 arguto / spassoso 让作文发光（Antologia 近义词）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 27,
    "worldId": "s4_world_3",
    "id": "s4_sci_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Perché il camaleonte cerca il sole del mattino?",
    "titleZh": "变色龙为什么要早早爬到石头上晒太阳？（Scienze 生态推理）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 28,
    "worldId": "s4_world_3",
    "id": "s4_storia_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Le Crociate e gli scambi nel Mediterraneo",
    "titleZh": "战火之外的海上货轮：十字军时期与地中海文化贸易交汇（Storia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 29,
    "worldId": "s4_world_3",
    "id": "s4_epica_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "I remi della flotta di Enea",
    "titleZh": "船队起航数学题：192 支木桨平均分给 8 艘船，每船有几支？（Epica 图解数学）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 30,
    "worldId": "s4_world_3",
    "id": "s4_storia_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Spiegare la rinascita dopo l’Anno Mille",
    "titleZh": "【模拟口试】用三步因果讲清楚：公元一千年后城市为什么又热闹起来？"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 31,
    "worldId": "s4_world_4",
    "id": "s4_epica_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Enea nel Lazio: re Latino e il duello con Turno",
    "titleZh": "登陆拉齐奥：拉丁王的友谊与和图尔努斯的决斗（Epica 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 32,
    "worldId": "s4_world_4",
    "id": "s4_ant_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Discorso diretto e indiretto nei dialoghi",
    "titleZh": "直接引语 vs 间接转述：对话改写分类（Antologia 实操）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 33,
    "worldId": "s4_world_4",
    "id": "s4_storia_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "La corte di Federico II tra lingue e saperi",
    "titleZh": "西西里岛上的多语言宫廷：为什么费德里科二世被称为“世界奇观”？（Storia 推理）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 34,
    "worldId": "s4_world_4",
    "id": "s4_sci_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "L’energia nella catena alimentare",
    "titleZh": "食物链的能量传递：从阳光植物到分解者的四步循环（Scienze 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 35,
    "worldId": "s4_world_4",
    "id": "s4_school_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "La curiosità è una chiave",
    "titleZh": "好奇心是一把万能钥匙：把疑问变成探索的开关（校园比喻）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 36,
    "worldId": "s4_world_4",
    "id": "s4_ant_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Battuta, didascalia e narratore nel copione",
    "titleZh": "剧本与对话词汇：台词（battuta）和舞台提示（didascalia）怎么分？（Antologia 词汇）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 37,
    "worldId": "s4_world_4",
    "id": "s4_storia_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Arti e Corporazioni nei Comuni medievali",
    "titleZh": "中世纪城市行会配对：作坊、学徒、行会与行规（Storia 实操）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 38,
    "worldId": "s4_world_4",
    "id": "s4_sci_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Il bosco in equilibrio: un ecosistema vivo",
    "titleZh": "森林里的精密合作：生物群落与非生物环境（Scienze 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 39,
    "worldId": "s4_world_4",
    "id": "s4_epica_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "La «pietas» e il «fato» di Enea",
    "titleZh": "罗马英雄的灵魂词：什么是「pietas（虔敬担当）」与「fato（天命）」？（Epica 词汇）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 40,
    "worldId": "s4_world_4",
    "id": "s4_sci_voce_4",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Spiegare la catena alimentare a voce",
    "titleZh": "【模拟口试】用清晰三步讲出森林食物链与脊椎动物角色"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 41,
    "worldId": "s4_world_5",
    "id": "s4_ant_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Il portale del Fantasy e le regole del regno",
    "titleZh": "奇幻世界的三把钥匙：传送门、魔法规则与团队冒险（Antologia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 42,
    "worldId": "s4_world_5",
    "id": "s4_storia_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Marco Polo e le meraviglie de Il Milione",
    "titleZh": "丝绸之路上的威尼斯少年：马可波罗与《马可波罗游记》（Storia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 43,
    "worldId": "s4_world_5",
    "id": "s4_sci_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Il pesce pagliaccio e l’anemone di mare",
    "titleZh": "海底互助搭档：小丑鱼为什么能住在有毒的海葵里？（Scienze 推理）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 44,
    "worldId": "s4_world_5",
    "id": "s4_epica_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "I tre grandi poemi classici a confronto",
    "titleZh": "荷马与维吉尔三部曲大串联：《伊利亚特》《奥德赛》《埃涅阿斯纪》（Epica 配对）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 45,
    "worldId": "s4_world_5",
    "id": "s4_ant_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Costruire un erbario passo dopo passo",
    "titleZh": "规范说明文实战：制作植物标本册（Erbario）四步骤（Antologia 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 46,
    "worldId": "s4_world_5",
    "id": "s4_school_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Ripassare insieme con le mappe lampo",
    "titleZh": "考前邀约好搭档：怎么友好邀请同学一起用导图互考？（校园沟通）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 47,
    "worldId": "s4_world_5",
    "id": "s4_sci_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Api e fiori nella riserva naturale",
    "titleZh": "保护区春季传粉普查：两片草地花朵数量算术建模（Scienze 图解数学）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 48,
    "worldId": "s4_world_5",
    "id": "s4_epica_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Anchise svela il futuro nei Campi Elisi",
    "titleZh": "极乐净土的叮嘱：父子相见背后的人生方向（Epica 推理）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 49,
    "worldId": "s4_world_5",
    "id": "s4_storia_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Il viaggio di Marco Polo fino a Cambaluc",
    "titleZh": "跨越欧亚的四年壮游：从威尼斯到大都汗八里（Storia 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 50,
    "worldId": "s4_world_5",
    "id": "s4_school_voce_5",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Esporre in classe con la scaletta",
    "titleZh": "【模拟口试】上台发言不慌张：用三段式提纲（Scaletta）稳稳开口"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 51,
    "worldId": "s4_world_6",
    "id": "s4_sci_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Biodiversità: la rete che protegge la Terra",
    "titleZh": "地球的彩色织网：为什么保护生物多样性如此重要？（Scienze 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 52,
    "worldId": "s4_world_6",
    "id": "s4_ant_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Testo informativo o regolativo? Leggere lo scopo",
    "titleZh": "信息说明文 vs 操作规则文：一眼看懂作者的目的和动词线索（Antologia 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 53,
    "worldId": "s4_world_6",
    "id": "s4_storia_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Quattro pilastri del Basso Medioevo",
    "titleZh": "中世纪盛期四大主题分类：自治市、行会、费德里科与十字军（Storia 实操）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 54,
    "worldId": "s4_world_6",
    "id": "s4_epica_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Il messaggio finale di Virgilio nell’Eneide",
    "titleZh": "《埃涅阿斯纪》的精神遗产：古人的美德与新家园的融合（Epica 精读）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 55,
    "worldId": "s4_world_6",
    "id": "s4_school_imp_3",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "I consigli verdi a margine del quaderno",
    "titleZh": "作文本页边的绿笔小批注：读懂老师的鼓励与微调建议（校园实战）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 56,
    "worldId": "s4_world_6",
    "id": "s4_ant_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Porte e ponti come metafore di crescita",
    "titleZh": "奇幻故事里的隐喻：一扇门和一座桥怎么象征成长？（Antologia 双面镜）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 57,
    "worldId": "s4_world_6",
    "id": "s4_sci_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Ecosistema, habitat o biodiversità?",
    "titleZh": "科学三词精确辨析：Ecosistema、Habitat 还是 Biodiversità？（Scienze 词汇）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 58,
    "worldId": "s4_world_6",
    "id": "s4_storia_nar_3",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "La nascita dell’Università a Bologna",
    "titleZh": "从乡村复苏到世界最古大学：博洛尼亚大学（1088年）诞生记（Storia 排序）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 59,
    "worldId": "s4_world_6",
    "id": "s4_epica_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Una stella che guida le vele nella notte",
    "titleZh": "暗夜领航的星辰：英雄如何靠信念指引人生航向？（Epica 双面镜）"
  },
  {
    "seasonNumber": 4,
    "stageNumber": 60,
    "worldId": "s4_world_6",
    "id": "s4_school_voce_6",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Il mio diario delle scoperte della Stagione 4",
    "titleZh": "【终极模拟口试】第 4 季高光大汇演：把埃涅阿斯、丝路行会与生态串起来！"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 1,
    "worldId": "s5_world_1",
    "id": "s5_ant_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "L’enigma della biblioteca e l’alibi perfetto",
    "titleZh": "图书馆失窃案：如何找出不在场证明与真凶？（Antologia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 2,
    "worldId": "s5_world_1",
    "id": "s5_epica_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "I paladini della Chanson de Roland",
    "titleZh": "《罗兰之歌》四大人物配对：罗兰、查理曼、奥利维耶与加努隆（Epica）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 3,
    "worldId": "s5_world_1",
    "id": "s5_sci_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Il grande viaggio di una goccia d’acqua",
    "titleZh": "一滴水的环游记：海面蒸发、成云、降水与入河（Scienze 排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 4,
    "worldId": "s5_world_1",
    "id": "s5_storia_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "La crisi del Trecento tra carestie e Peste Nera",
    "titleZh": "艰难的十四世纪：饥荒与黑死病如何改变欧洲？（Storia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 5,
    "worldId": "s5_world_1",
    "id": "s5_school_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Un indizio difficile nel lavoro di squadra",
    "titleZh": "小组解谜卡壳时，怎样提议分工合作？（校园协作）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 6,
    "worldId": "s5_world_1",
    "id": "s5_sci_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Rocce ignee, sedimentarie, metamorfiche e fossili",
    "titleZh": "地壳的石头密码：岩浆岩、沉积岩、变质岩与化石分类（Scienze）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 7,
    "worldId": "s5_world_1",
    "id": "s5_ant_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Le parole del detective: indizio, alibi, movente",
    "titleZh": "侦探词汇精准填空：区分线索、不在场证明与“作案动机”（Antologia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 8,
    "worldId": "s5_world_1",
    "id": "s5_epica_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Perché Orlando suona l’Olifante troppo tardi?",
    "titleZh": "罗兰为什么一开始拒绝吹响象牙号角？（Epica 人物心理推理）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 9,
    "worldId": "s5_world_1",
    "id": "s5_sci_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "L’acqua raccolta nel pluviometro",
    "titleZh": "气象小实验：两场春雨一共收集了多少升雨水？（Scienze 图解数学）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 10,
    "worldId": "s5_world_1",
    "id": "s5_ant_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Presentare un caso giallo con chiarezza",
    "titleZh": "【模拟口试】用三句话清晰汇报一个侦探谜案（Antologia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 11,
    "worldId": "s5_world_2",
    "id": "s5_epica_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Artù, la spada nella roccia e la Tavola Rotonda",
    "titleZh": "石中剑与圆桌：亚瑟王传奇里的平等精神（Epica 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 12,
    "worldId": "s5_world_2",
    "id": "s5_sci_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "L’idrosfera: quanta acqua dolce c’è davvero?",
    "titleZh": "地球水圈的惊人比例：海洋咸水 vs 冰川河流淡水（Scienze 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 13,
    "worldId": "s5_world_2",
    "id": "s5_storia_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Dai Comuni alle Signorie e al mecenatismo",
    "titleZh": "意大利城市变迁：自治市（Comune）与领主制（Signoria）分类（Storia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 14,
    "worldId": "s5_world_2",
    "id": "s5_ant_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Le quattro sequenze di un racconto poliziesco",
    "titleZh": "侦探推理小说的标准剧本顺序（Antologia 排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 15,
    "worldId": "s5_world_2",
    "id": "s5_school_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "Un consiglio d’oro prima della verifica di Storia",
    "titleZh": "历史测验前同桌的贴心提醒，其实是在教你什么？（校园社交推理）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 16,
    "worldId": "s5_world_2",
    "id": "s5_ant_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Seguire il filo rosso della verità",
    "titleZh": "比喻双面镜：为什么说侦探追寻“真相的红线”？（Antologia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 17,
    "worldId": "s5_world_2",
    "id": "s5_epica_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "I protagonisti di Camelot",
    "titleZh": "卡美洛英雄配对：亚瑟、梅林、兰斯洛特与格温妮薇儿（Epica）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 18,
    "worldId": "s5_world_2",
    "id": "s5_storia_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Perché i Signori amavano gli artisti?",
    "titleZh": "为什么豪门领主愿意花重金养画家和建筑师？（Storia 深度解读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 19,
    "worldId": "s5_world_2",
    "id": "s5_storia_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Le pagine stampate nell’officina di Gutenberg",
    "titleZh": "古腾堡的活字印刷车间：一天印出多少页？（Storia 图解数学）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 20,
    "worldId": "s5_world_2",
    "id": "s5_epica_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Raccontare la Tavola Rotonda e il codice cavalleresco",
    "titleZh": "【模拟口试】说说圆桌与骑士准则的意义（Epica）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 21,
    "worldId": "s5_world_3",
    "id": "s5_ant_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Fantascienza: astronavi, futuro e domande vere",
    "titleZh": "科幻小说不只是太空船：未来科技背后的“人类问题”（Antologia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 22,
    "worldId": "s5_world_3",
    "id": "s5_storia_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "1453 e 1455: due svolte che cambiano l’Europa",
    "titleZh": "1453 君士坦丁堡与 1455 古腾堡印刷：迈向近代的四部曲（Storia 排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 23,
    "worldId": "s5_world_3",
    "id": "s5_sci_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Fonti di energia rinnovabili e non rinnovabili",
    "titleZh": "能源图谱配对：可再生清洁能源 vs 不可再生化石能源（Scienze）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 24,
    "worldId": "s5_world_3",
    "id": "s5_epica_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Saldo come una torre d’acciaio",
    "titleZh": "比喻双面镜：“坚如钢铁高塔”形容骑士怎样的品质？（Epica）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 25,
    "worldId": "s5_world_3",
    "id": "s5_school_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Quando la prof chiede un esempio reale",
    "titleZh": "老师听完定义后说“举个生活中的例子吧”，其实在暗示什么？（校园口试审题）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 26,
    "worldId": "s5_world_3",
    "id": "s5_storia_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Umanesimo: la riscoperta dei libri e dell’uomo",
    "titleZh": "人文主义（Umanesimo）：重读古籍与赞美人的智慧（Storia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 27,
    "worldId": "s5_world_3",
    "id": "s5_sci_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Fossili, strati e crosta terrestre",
    "titleZh": "地质学家的词典：什么是“地壳（Crosta terrestre）”？（Scienze 词汇命名）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 28,
    "worldId": "s5_world_3",
    "id": "s5_ant_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Costruire il riassunto con le macro-sequenze",
    "titleZh": "把长文章变薄：按“宏观段落（Macro-sequenze）”排好故事总结（Antologia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 29,
    "worldId": "s5_world_3",
    "id": "s5_sci_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "L’energia dei pannelli solari della scuola",
    "titleZh": "绿色校园太阳能：6 天能产生多少千瓦时（kWh）清洁电？（Scienze 数学）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 30,
    "worldId": "s5_world_3",
    "id": "s5_sci_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Spiegare il ciclo dell’acqua e le energie pulite",
    "titleZh": "【模拟口试】用清楚连贯的话讲出“水循环与可再生能源”（Scienze）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 31,
    "worldId": "s5_world_4",
    "id": "s5_sci_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Otto pianeti intorno al Sole",
    "titleZh": "太阳系八大行星：岩石行星与气态巨行星（Scienze 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 32,
    "worldId": "s5_world_4",
    "id": "s5_ant_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Ritratto fisico, psicologico e caratteriale",
    "titleZh": "人物描写三维度：外貌、心理与性格分类（Antologia 实操）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 33,
    "worldId": "s5_world_4",
    "id": "s5_storia_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "1492: la rotta di Colombo verso ovest",
    "titleZh": "1492 年大航海转折点：哥伦布横渡大西洋四部曲（Storia 排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 34,
    "worldId": "s5_world_4",
    "id": "s5_epica_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Beowulf nella sala di Heorot",
    "titleZh": "北欧古英语史诗《贝奥武甫》：勇气、忠诚与英雄（Epica 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 35,
    "worldId": "s5_world_4",
    "id": "s5_school_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Il cartellone sui pianeti e sull’energia",
    "titleZh": "科学主题小组海报：如何公平分工合作？（校园沟通）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 36,
    "worldId": "s5_world_4",
    "id": "s5_ant_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Leale, tenace o timido? Scegli l’aggettivo esatto",
    "titleZh": "人物性格词辨析：忠诚（leale）、坚韧（tenace）还是害羞（timido）？"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 37,
    "worldId": "s5_world_4",
    "id": "s5_sci_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Il segreto delle lunghe giornate d’estate",
    "titleZh": "为什么夏天的白天比冬天长很多？（Scienze 因果推理）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 38,
    "worldId": "s5_world_4",
    "id": "s5_epica_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "L’investitura e il giuramento del cavaliere",
    "titleZh": "中世纪骑士精神：授封礼（investitura）与骑士准则（Epica 词汇）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 39,
    "worldId": "s5_world_4",
    "id": "s5_storia_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Dalla stampa di Gutenberg al 1492",
    "titleZh": "从 1455 年古腾堡印刷术到 1492 年大航海相隔多少年？（Storia 图解数学）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 40,
    "worldId": "s5_world_4",
    "id": "s5_storia_voce_4",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Raccontare il passaggio all’Età moderna",
    "titleZh": "【模拟口试】三句话串联：人文主义、印刷术与大航海"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 41,
    "worldId": "s5_world_5",
    "id": "s5_epica_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Prometeo e Icaro tra fuoco e cielo",
    "titleZh": "希腊经典双神话：普罗米修斯的火种与伊卡洛斯之翼（Epica 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 42,
    "worldId": "s5_world_5",
    "id": "s5_storia_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Maya, Aztechi e Inca a confronto",
    "titleZh": "前哥伦布美洲三强：玛雅、阿兹特克、印加分类赛（Storia 实操）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 43,
    "worldId": "s5_world_5",
    "id": "s5_sci_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "I movimenti della Terra nello spazio",
    "titleZh": "地球的太空运动：自转、公转、地轴倾角与四季配对（Scienze 实操）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 44,
    "worldId": "s5_world_5",
    "id": "s5_ant_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Un problema vero nel racconto realistico",
    "titleZh": "初一语文写实小说：贴近真实校园生活的烦恼与解决（Antologia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 45,
    "worldId": "s5_world_5",
    "id": "s5_school_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Il faro che illumina tutto l’anno",
    "titleZh": "校园比喻双面镜：为什么坚持学习像海湾的灯塔？（隐喻理解）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 46,
    "worldId": "s5_world_5",
    "id": "s5_sci_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Il viaggio della luce e l’arcobaleno",
    "titleZh": "一束白光如何变成七色彩虹？（Scienze 因果排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 47,
    "worldId": "s5_world_5",
    "id": "s5_ant_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Parole leggere come aquiloni",
    "titleZh": "文字像风筝一样轻盈飞翔：诗意比喻双面镜（Antologia）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 48,
    "worldId": "s5_world_5",
    "id": "s5_storia_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Lo scambio tra Vecchio e Nuovo Mondo",
    "titleZh": "一盘番茄意大利面背后的历史：哥伦布大交换（Storia 推理）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 49,
    "worldId": "s5_world_5",
    "id": "s5_epica_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "La fuga da Creta di Dedalo e Icaro",
    "titleZh": "代达罗斯与伊卡洛斯的克里特岛逃亡四部曲（Epica 排序）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 50,
    "worldId": "s5_world_5",
    "id": "s5_school_voce_5",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Spiegare cause ed effetti con calma",
    "titleZh": "【模拟口试】用逻辑词“因为（perché）”和“所以（quindi）”顺畅讲清因果"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 51,
    "worldId": "s5_world_6",
    "id": "s5_sci_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Le fasi della Luna e le eclissi",
    "titleZh": "月圆月缺与日食奇观：太阳、地球与月亮的排队游戏（Scienze 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 52,
    "worldId": "s5_world_6",
    "id": "s5_ant_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Spazio aperto, spazio chiuso e durata",
    "titleZh": "故事的时空魔方：开放/封闭空间与叙事时长（Antologia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 53,
    "worldId": "s5_world_6",
    "id": "s5_storia_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Le strade degli Inca e le città Maya",
    "titleZh": "安第斯高原石路网与玛雅丛林古城：两大美洲奇迹（Storia 精读）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 54,
    "worldId": "s5_world_6",
    "id": "s5_ant_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Giallo, Fantascienza o Realistico?",
    "titleZh": "小说体裁终极分类：推理（Giallo）、科幻（Fantascienza）、写实（Realistico）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 55,
    "worldId": "s5_world_6",
    "id": "s5_school_soc_3",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Chiedere un consiglio dopo la presentazione",
    "titleZh": "口头汇报结束之后，如何礼貌请老师或同学给改进建议？（社交提升）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 56,
    "worldId": "s5_world_6",
    "id": "s5_epica_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "La lezione nascosta nel volo di Icaro",
    "titleZh": "为什么飞得太高会融蜡，飞得太低会沾水？伊卡洛斯的平衡智慧（Epica 推理）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 57,
    "worldId": "s5_world_6",
    "id": "s5_epica_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Eroi e miti tra Grecia e Nord Europa",
    "titleZh": "四大神话与史诗英雄配对：普罗米修斯、伊卡洛斯、贝奥武甫、亚瑟王"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 58,
    "worldId": "s5_world_6",
    "id": "s5_epica_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Excalibur come un raggio d’aurora",
    "titleZh": "像黎明曙光一样闪耀的王者之剑：诗意比喻双面镜（Epica）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 59,
    "worldId": "s5_world_6",
    "id": "s5_storia_math_3",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Le provviste delle tre caravelle",
    "titleZh": "三艘帆船的大西洋水桶配给：海上乘法应用题（Storia 图解数学）"
  },
  {
    "seasonNumber": 5,
    "stageNumber": 60,
    "worldId": "s5_world_6",
    "id": "s5_school_voce_6",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Il mio viaggio tra detective, cavalieri e pianeti",
    "titleZh": "【第 5 季毕业口试】我的百科城堡探索之旅：侦探、骑士与星空"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 1,
    "worldId": "s6_world_1",
    "id": "s6_ant_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Versi, strofe e musica della rima",
    "titleZh": "诗歌的音乐秘密：诗行（Verso）、诗节（Strofa）与韵脚（Rima）（Antologia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 2,
    "worldId": "s6_world_1",
    "id": "s6_epica_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "I protagonisti dell’Orlando Furioso di Ariosto",
    "titleZh": "《疯狂的奥兰多》人物图鉴：奥兰多、安洁莉卡、阿斯托尔福与骏鹰（Epica 配对）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 3,
    "worldId": "s6_world_1",
    "id": "s6_storia_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Leonardo e Michelangelo nel Rinascimento italiano",
    "titleZh": "文艺复兴黄金双星：全能奇才达·芬奇与雕塑巨匠米开朗基罗（Storia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 4,
    "worldId": "s6_world_1",
    "id": "s6_sci_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Massa e peso: cosa cambia sulla Luna?",
    "titleZh": "飞向月球我变轻了吗？分清质量（Massa）与重力（Peso）（Scienze 分类）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 5,
    "worldId": "s6_world_1",
    "id": "s6_school_soc_1",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L2",
    "titleIt": "Chiedere una rilettura della poesia in classe",
    "titleZh": "语文课老师念诗太快没听清时，怎样礼貌请老师放慢并再读一遍？（校园社交）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 6,
    "worldId": "s6_world_1",
    "id": "s6_ant_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Rima baciata, alternata e incrociata",
    "titleZh": "破译诗歌押韵密码：AA 抱吻韵、ABAB 交替韵与 ABBA 交错韵（Antologia 分类）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 7,
    "worldId": "s6_world_1",
    "id": "s6_sci_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Calcolare la velocità media in bicicletta",
    "titleZh": "物理速度小实验：已知路程和时间，算出平均速度（Scienze 图解数学）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 8,
    "worldId": "s6_world_1",
    "id": "s6_epica_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Astolfo sulla Luna nell’Orlando Furioso",
    "titleZh": "阿斯托尔福为什么要飞上月球寻找奥兰多的“理智瓶”？（Epica 隐喻）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 9,
    "worldId": "s6_world_1",
    "id": "s6_storia_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Magellano e il primo giro del mondo",
    "titleZh": "跨越两大洋的航线：麦哲伦首次环球航行四步曲（Storia 排序）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 10,
    "worldId": "s6_world_1",
    "id": "s6_ant_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Leggere una poesia spiegando versi e rime",
    "titleZh": "【模拟口试】朗读四行小诗并讲清诗行、诗节和押韵（Antologia）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 11,
    "worldId": "s6_world_2",
    "id": "s6_ant_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Suoni e contrasti: onomatopea, allitterazione e ossimoro",
    "titleZh": "诗歌的声音魔法：拟声词、头韵叠音与矛盾修辞（Antologia 双面镜）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 12,
    "worldId": "s6_world_2",
    "id": "s6_storia_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "I giorni di Magellano nell’Oceano Pacifico",
    "titleZh": "跨越辽阔太平洋：计算麦哲伦船队航行的总天数（Storia 图解数学）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 13,
    "worldId": "s6_world_2",
    "id": "s6_sci_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Le tre leve: primo, secondo e terzo genere",
    "titleZh": "物理简单机械：一二三类杠杆与支点（Fulcro）配对（Scienze）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 14,
    "worldId": "s6_world_2",
    "id": "s6_epica_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Apollo e Dafne nelle Metamorfosi di Ovidio",
    "titleZh": "奥维德《变形记》：月桂树下的阿波罗与达芙妮（Epica 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 15,
    "worldId": "s6_world_2",
    "id": "s6_school_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L2",
    "titleIt": "La cartoleria sull’astuccio in ricreazione",
    "titleZh": "课间休息听懂朋友的善意小玩笑（校园社交隐含意义）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 16,
    "worldId": "s6_world_2",
    "id": "s6_sci_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L2",
    "schoolSubject": "scienze",
    "titleIt": "Moto, velocità e leve intorno a noi",
    "titleZh": "书包与教室里的物理学：参照物、轨迹与日常杠杆（Scienze 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 17,
    "worldId": "s6_world_2",
    "id": "s6_ant_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L2",
    "schoolSubject": "antologia",
    "titleIt": "Trasformare i versi in prosa chiara",
    "titleZh": "把古典诗行变成清晰散文：什么是诗歌释义（Parafrasi）？（Antologia 词汇）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 18,
    "worldId": "s6_world_2",
    "id": "s6_storia_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L2",
    "schoolSubject": "storia",
    "titleIt": "Monarchie nazionali e impero di Carlo V",
    "titleZh": "16 世纪欧洲格局：英法民族君主国 vs 查理五世跨洲帝国（Storia 分类）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 19,
    "worldId": "s6_world_2",
    "id": "s6_epica_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "L’ippogrifo come una freccia alata",
    "titleZh": "双面镜赏析：“骏鹰如长翼之箭劈开云层”（Epica）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 20,
    "worldId": "s6_world_2",
    "id": "s6_epica_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L2",
    "schoolSubject": "epica",
    "titleIt": "Epica antica e poema cavalleresco a confronto",
    "titleZh": "【模拟口试】对比荷马维吉尔古代史诗与阿里奥斯托骑士长诗（Epica）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 21,
    "worldId": "s6_world_3",
    "id": "s6_storia_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Galileo Galilei e il cannocchiale verso le stelle",
    "titleZh": "伽利略与望远镜：开启近代科学革命的那一夜（Storia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 22,
    "worldId": "s6_world_3",
    "id": "s6_ant_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "L’articolo di cronaca e la regola delle 5W",
    "titleZh": "小记者必备指南：新闻报道（Cronaca）与 5W 黄金法则（Antologia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 23,
    "worldId": "s6_world_3",
    "id": "s6_sci_match_3",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Separare i miscugli in laboratorio",
    "titleZh": "实验室魔法分离术：过滤、沉降、蒸馏与磁铁分离（Scienze 配对）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 24,
    "worldId": "s6_world_3",
    "id": "s6_epica_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Teseo, Arianna e il filo nel Labirinto",
    "titleZh": "克里特迷宫大冒险：忒修斯与阿里阿德涅线团四部曲（Epica 排序）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 25,
    "worldId": "s6_world_3",
    "id": "s6_school_soc_2",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Scrivere insieme il giornalino della classe",
    "titleZh": "和搭档用 5W 法则合写班级小报时，怎样友好补全遗漏信息？（校园合作）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 26,
    "worldId": "s6_world_3",
    "id": "s6_sci_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Perché una grande nave d’acciaio galleggia?",
    "titleZh": "一颗铁钉沉底，万吨钢船却能浮起来？阿基米德原理深度解读（Scienze）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 27,
    "worldId": "s6_world_3",
    "id": "s6_ant_syn_1",
    "module": "parole",
    "subSkill": "synonyms",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Registro formale e registro informale",
    "titleZh": "写信给校长用“传递”还是“甩过去”？辨析正式与口语语体（Antologia）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 28,
    "worldId": "s6_world_3",
    "id": "s6_storia_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Riforma protestante e nascita della tolleranza",
    "titleZh": "宗教改革冲突之后：欧洲思想家为何呼唤“宽容（Tolleranza）”？（Storia）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 29,
    "worldId": "s6_world_3",
    "id": "s6_sci_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Concentrazione di sale in una soluzione",
    "titleZh": "化学溶液浓度小实验：配制 4 升盐水需要多少克盐？（Scienze 图解数学）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 30,
    "worldId": "s6_world_3",
    "id": "s6_sci_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Spiegare miscugli, soluzioni e galleggiamento",
    "titleZh": "【模拟口试】用生活实例讲清混合物、溶液和浮力原理（Scienze）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 31,
    "worldId": "s6_world_4",
    "id": "s6_epica_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Giasone, gli Argonauti e il Vello d’Oro",
    "titleZh": "伊阿宋、阿尔戈英雄与金羊毛历险（Epica 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 32,
    "worldId": "s6_world_4",
    "id": "s6_ant_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Cronaca 5W o testo argomentativo?",
    "titleZh": "新闻报道（5W）还是议论文（论点与论据）？三类句子精准识别"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 33,
    "worldId": "s6_world_4",
    "id": "s6_sci_read_2",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Pressione, densità e spinta nell’acqua",
    "titleZh": "雪鞋、软木与泳池浮力：读懂压强、密度和阿基米德推力（Scienze 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 34,
    "worldId": "s6_world_4",
    "id": "s6_storia_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Dalla bottega d’arte al metodo sperimentale",
    "titleZh": "从文艺复兴作坊到十七世纪科学革命：四步演进排序（Storia）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 35,
    "worldId": "s6_world_4",
    "id": "s6_school_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "titleIt": "Un ponte costruito con le prove",
    "titleZh": "「论证是用论据搭起来的坚固桥梁」：双面镜破解课堂比喻"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 36,
    "worldId": "s6_world_4",
    "id": "s6_storia_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Leonardo, Copernico, Vesalio e Galileo",
    "titleZh": "文艺复兴与科学革命四大先驱配对：达·芬奇、哥白尼、维萨里、伽利略"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 37,
    "worldId": "s6_world_4",
    "id": "s6_epica_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "L’ottava rima nel poema cavalleresco",
    "titleZh": "文艺复兴骑士史诗的音乐节拍：什么是「八行体（ottava rima）」？（Epica 词汇）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 38,
    "worldId": "s6_world_4",
    "id": "s6_ant_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Il punto di vista dietro un commento",
    "titleZh": "读懂弦外之音：作者看似夸奖，其实想提什么建议？（Antologia 推理）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 39,
    "worldId": "s6_world_4",
    "id": "s6_storia_math_2",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Da Colombo (1492) al cannocchiale del 1609",
    "titleZh": "从 1492 年发现美洲到 1609 年伽利略举起望远镜：相隔多少年？（Storia 图解数学）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 40,
    "worldId": "s6_world_4",
    "id": "s6_storia_voce_4",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Presentare Galileo e il Rinascimento con la mappa",
    "titleZh": "【模拟口试】看着思维导图三句话串联：文艺复兴与伽利略"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 41,
    "worldId": "s6_world_5",
    "id": "s6_sci_match_4",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Trasformazioni fisiche e chimiche a confronto",
    "titleZh": "能变回原样吗？物理变化（可逆）与化学变化分类（Scienze）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 42,
    "worldId": "s6_world_5",
    "id": "s6_epica_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Tasso e la Gerusalemme Liberata",
    "titleZh": "荣耀职责与魔法森林：塔索《被解放的耶路撒冷》（Epica 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 43,
    "worldId": "s6_world_5",
    "id": "s6_ant_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Tesi, argomenti e antitesi nell’orto di scuola",
    "titleZh": "校园小菜园提案：拆解议论文的论点、论据与反方观点（Antologia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 44,
    "worldId": "s6_world_5",
    "id": "s6_storia_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Osservare con i propri occhi prima di credere",
    "titleZh": "不再盲从古书：实验方法如何彻底改变医学与天文学？（Storia 推理）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 45,
    "worldId": "s6_world_5",
    "id": "s6_ant_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Quattro passi per una parafrasi chiara",
    "titleZh": "把诗歌稳稳改写成大白话：Parafrasi 四步流程排序（Antologia）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 46,
    "worldId": "s6_world_5",
    "id": "s6_school_soc_3",
    "module": "fumetti",
    "subSkill": "social_situation",
    "level": "L3",
    "titleIt": "Dire un’opinione diversa con gentilezza",
    "titleZh": "课堂讨论想法不同时，如何礼貌且清晰地表达反对？（校园社交）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 47,
    "worldId": "s6_world_5",
    "id": "s6_epica_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Il canto di Orfeo che scioglie la pietra",
    "titleZh": "「奥菲斯的歌声连冰冷的石头也能融化」：双面镜解诗意比喻（Epica）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 48,
    "worldId": "s6_world_5",
    "id": "s6_sci_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Alveoli e villi: gli organi dello scambio",
    "titleZh": "人体微观交换站：肺泡（alveoli）与肠绒毛（villi）精准命名（Scienze 词汇）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 49,
    "worldId": "s6_world_5",
    "id": "s6_ant_met_2",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "«Ghiaccio bollente»: il segreto dell’ossimoro",
    "titleZh": "又冰又烫、步步重复：诗歌里的矛盾修辞（Ossimoro）与叠句（Anafora）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 50,
    "worldId": "s6_world_5",
    "id": "s6_school_voce_5",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Difendere una piccola tesi con due argomenti",
    "titleZh": "【模拟口试】用「主张 + 两个冷静理由」发表观点"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 51,
    "worldId": "s6_world_6",
    "id": "s6_sci_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Cuore, sangue e neuroni in squadra",
    "titleZh": "身体里的超级管弦乐队：血液循环与神经元协作（Scienze 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 52,
    "worldId": "s6_world_6",
    "id": "s6_ant_read_4",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Leggere una poesia tra suoni e immagini",
    "titleZh": "声律与意象合奏：完整赏析一首海湾灯塔小诗（Antologia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 53,
    "worldId": "s6_world_6",
    "id": "s6_storia_read_3",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "I patti di tolleranza nell’Europa del Cinquecento",
    "titleZh": "从冲突走向共存：16 世纪《南特敕令》与宗教宽容契约（Storia 精读）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 54,
    "worldId": "s6_world_6",
    "id": "s6_epica_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Teseo, Giasone, Orfeo ed Eracle nei miti",
    "titleZh": "希腊神话四大英雄与标志配对：忒修斯、伊阿宋、奥菲斯、赫拉克勒斯（Epica）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 55,
    "worldId": "s6_world_6",
    "id": "s6_school_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Le parole della prof prima degli scrutini",
    "titleZh": "期末评定（Scrutini）前，老师暖心鼓励背后的真正含义（校园语用）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 56,
    "worldId": "s6_world_6",
    "id": "s6_sci_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Il viaggio dell’ossigeno fino alle cellule",
    "titleZh": "一口新鲜空气去哪儿了？氧气从肺泡到全身细胞的四步旅程（Scienze 排序）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 57,
    "worldId": "s6_world_6",
    "id": "s6_epica_nar_2",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Quattro tappe nei grandi viaggi mitologici",
    "titleZh": "英雄旅程总览：赫拉克勒斯、奥菲斯与经典神话的四步结构（Epica 排序）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 58,
    "worldId": "s6_world_6",
    "id": "s6_storia_math_3",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "I volumi illustrati di due biblioteche rinascimentali",
    "titleZh": "两座文艺复兴图书馆共收藏了多少本插图科学书？（Storia 图解数学）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 59,
    "worldId": "s6_world_6",
    "id": "s6_epica_met_3",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Il mito come una bussola d’oro",
    "titleZh": "「每一个神话都是古人留下的黄金指南针」：双面镜总览（Epica）"
  },
  {
    "seasonNumber": 6,
    "stageNumber": 60,
    "worldId": "s6_world_6",
    "id": "s6_school_voce_6",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Il mio discorso da piccola scienziata e lettrice",
    "titleZh": "【第 6 季毕业致辞】我的小小科学家与小读者演讲"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 1,
    "worldId": "s7_world_1",
    "id": "s7_ant_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "L’enigma della lanterna: narratore, intreccio e suspense",
    "titleZh": "古灯塔的秘密手稿：叙事视角、情节倒叙与悬念全维解析（Antologia 终极精读）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 2,
    "worldId": "s7_world_1",
    "id": "s7_sci_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Dal nucleo alla biosfera: i motori della vita",
    "titleZh": "从细胞核到生物圈：初一生命科学四大核心机制总配对（Scienze）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 3,
    "worldId": "s7_world_1",
    "id": "s7_storia_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Mille anni di storia: dal 476 d.C. al Rinascimento",
    "titleZh": "初一历史千年大坐标：从西罗马落幕到文艺复兴（476–1500 排序）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 4,
    "worldId": "s7_world_1",
    "id": "s7_epica_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Iliade, Odissea ed Eneide: tre grandi voci classiche",
    "titleZh": "《伊利亚特》《奥德赛》《埃涅阿斯纪》：三大古典史诗核心特质分类（Epica）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 5,
    "worldId": "s7_world_1",
    "id": "s7_sci_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "La cellula come una città ben organizzata",
    "titleZh": "细胞是一座分工明确的小城市：科学比喻双面镜（Scienze）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 6,
    "worldId": "s7_world_1",
    "id": "s7_ant_lex_1",
    "module": "parole",
    "subSkill": "lexical_naming",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Allegoria, metafora, parafrasi o narratore?",
    "titleZh": "语文四大高频术语秒辨：寓意（allegoria）、暗喻、改写还是叙事者？（Antologia）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 7,
    "worldId": "s7_world_1",
    "id": "s7_school_voce_1",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Il mio riassunto brillante in tre passi",
    "titleZh": "【终极口试第 1 关】用三句话精彩复述一篇课文重点"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 8,
    "worldId": "s7_world_2",
    "id": "s7_storia_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Tre svolte d’Europa: Carlo Magno, Comuni e Umanesimo",
    "titleZh": "推动欧洲前行的三次大转弯：查理曼、自治城市与人文主义（Storia 精读）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 9,
    "worldId": "s7_world_2",
    "id": "s7_sci_match_2",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Materia, passaggi di stato ed energia in azione",
    "titleZh": "物理化学总复习：物质相变、能量形式与力分类（Scienze）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 10,
    "worldId": "s7_world_2",
    "id": "s7_epica_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Dalla forza al pensiero: come cambia l’eroe epico",
    "titleZh": "为什么英雄变了？从武力冲锋到智慧与责任（Epica 深度推论）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 11,
    "worldId": "s7_world_2",
    "id": "s7_ant_nar_1",
    "module": "parole",
    "subSkill": "narrative_order",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Le quattro mosse per analizzare qualsiasi brano",
    "titleZh": "考场万用阅读流水线：四步拆解任何意大利语文本（Antologia 排序）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 12,
    "worldId": "s7_world_2",
    "id": "s7_storia_math_1",
    "module": "faro",
    "subSkill": "math_word_problem",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Dal 476 d.C. al 1492: quanti anni dura il Medioevo?",
    "titleZh": "476 到 1492：中世纪究竟跨越了多少年？（Storia 图解心算）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 13,
    "worldId": "s7_world_2",
    "id": "s7_school_imp_1",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Leggere la richiesta nascosta nella consegna",
    "titleZh": "考卷题目里的“隐藏动作指令”：一看就懂老师想让你怎么答（校园审题）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 14,
    "worldId": "s7_world_2",
    "id": "s7_epica_voce_2",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "L’eroe classico che porto nel cuore",
    "titleZh": "【终极口试第 2 关】我最欣赏的史诗英雄：勇气、智慧还是责任？（Epica）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 15,
    "worldId": "s7_world_3",
    "id": "s7_sci_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "scienze",
    "titleIt": "Un unico metodo dalla cellula alle stelle",
    "titleZh": "同一把科学钥匙：从观察细胞到仰望太阳系的实验方法（Scienze 终极精读）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 16,
    "worldId": "s7_world_3",
    "id": "s7_storia_match_1",
    "module": "parole",
    "subSkill": "concept_match",
    "level": "L3",
    "schoolSubject": "storia",
    "titleIt": "Le quattro date d’oro: 476, 800, 1000, 1492",
    "titleZh": "初一历史四大黄金年份一秒锁定：476、800、1000、1492（Storia 总配对）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 17,
    "worldId": "s7_world_3",
    "id": "s7_ant_met_1",
    "module": "fumetti",
    "subSkill": "metaphor",
    "level": "L3",
    "schoolSubject": "antologia",
    "titleIt": "Un libro come finestra su cento mondi",
    "titleZh": "阅读是一扇通往百个遥远世界的窗：终极修辞双面镜（Antologia）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 18,
    "worldId": "s7_world_3",
    "id": "s7_epica_read_1",
    "module": "faro",
    "subSkill": "reading_comprehension",
    "level": "L3",
    "schoolSubject": "epica",
    "titleIt": "Dal cavallo di Troia a Itaca e al Lazio",
    "titleZh": "一气呵成的史诗大航线：特洛伊木马、重返伊塔卡与建立新家园（Epica 终极精读）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 19,
    "worldId": "s7_world_3",
    "id": "s7_school_imp_2",
    "module": "fumetti",
    "subSkill": "implicit_meaning",
    "level": "L3",
    "titleIt": "Respiro calmo e mappa pronta prima dell’orale",
    "titleZh": "最后一场口试前夜：为什么老师鼓励“放下厚书，只看小卡片”？（心理调适）"
  },
  {
    "seasonNumber": 7,
    "stageNumber": 20,
    "worldId": "s7_world_3",
    "id": "s7_school_voce_3",
    "module": "voce",
    "subSkill": "oral_expression",
    "level": "L3",
    "titleIt": "Gran Finale 1ª Media: il mio discorso d’onore",
    "titleZh": "【全岛第 20 关荣耀大结局】初一毕业加冕演讲：我是纸折星语岛的毕业探险家！"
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
  { subSkill: 'concept_match', module: 'parole', labelZh: '概念连线分类（初一实践）', baseline: 'PDP 视觉导图与概念配对' },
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
  refreshDomainSummary_(ss);
  Logger.log('Database ready! Sheet URL: ' + ss.getUrl());
  return ss.getUrl();
}

/**
 * 一键安装 Google 云端全自动触发器（全程在 Google 服务器运行，无需电脑开机）：
 * 1. 每 10 分钟检查一次羽墨是否刚刚完成一轮游玩（超过 8 分钟无新操作即视为本轮结束，自动发中文邮件总结）；
 * 2. 每晚 21:00（意大利时间）自动核查课程进度，若总完成度超过 80%，立即发邮件提醒开发下一阶段新课程；
 * 3. 若当前已有尚未汇报的练习记录，立刻补发一份中文报告到双方邮箱。
 */
function installAutomationTrigger() {
  const ss = ensureSheet_();
  ensureSchemaUpgraded_(ss);
  refreshDomainSummary_(ss);

  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (t) {
    const fn = t.getHandlerFunction();
    if (fn === 'checkAndSendPostPlayReport' || fn === 'dailyProgressCheck') {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('checkAndSendPostPlayReport')
    .timeBased()
    .everyMinutes(10)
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

  Logger.log('Cloud triggers installed for checkAndSendPostPlayReport (10m) and dailyProgressCheck (21:00 ' + TIMEZONE + ')');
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
 * 云端每 10 分钟自动检查：羽墨是否在玩完一轮后静置超过 QUIET_MINUTES_BEFORE_EMAIL 分钟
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
  const alertSig = progress.completedCount + '/' + progress.totalQuests;
  const lastAlertSig = props.getProperty(PROP_LAST_80_ALERT_SIG);
  const lastAlertDate = props.getProperty(PROP_LAST_80_ALERT_DATE);
  let daysSinceAlert = 999;
  if (lastAlertDate) {
    const parsedAlertMs = Date.parse(lastAlertDate + 'T00:00:00Z');
    if (!isNaN(parsedAlertMs)) {
      daysSinceAlert = Math.floor((Date.now() - parsedAlertMs) / 86400000);
    }
  }

  if (progress.progressPct >= PROGRESS_ALERT_THRESHOLD && (alertSig !== lastAlertSig || daysSinceAlert >= 3)) {
    generateAndSendChineseReport_({
      force: true,
      is80Alert: true,
      triggerReason: '每日进度巡检（已完成 ' + progress.progressPct + '%，触发 >80% 新课提示）',
    });
    props.setProperty(PROP_LAST_80_ALERT_TOTAL, String(progress.totalQuests));
    props.setProperty(PROP_LAST_80_ALERT_SIG, alertSig);
    props.setProperty(PROP_LAST_80_ALERT_DATE, Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd'));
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
  refreshDomainSummary_(ss);
  return ss;
}

function refreshDomainSummary_(ss) {
  const summarySheet = ss.getSheetByName('Domain_Summary');
  if (!summarySheet) return;
  const attempts = readAllAttempts_(ss);
  const stats = computeSubSkillStats_(attempts);
  if (stats.length === 0) return;

  const rows = stats.map(function (s) {
    return [
      s.subSkill,
      s.labelZh,
      s.total,
      s.firstTryRate,
      s.zhHintRate,
      s.avgThinkSec,
      s.owlHelpRate,
      s.totalOwlClicks,
    ];
  });
  summarySheet.getRange(2, 1, rows.length, 8).setValues(rows);
  summarySheet.getRange(2, 3, rows.length, 1).setNumberFormat('0');
  summarySheet.getRange(2, 4, rows.length, 2).setNumberFormat('0.0%');
  summarySheet.getRange(2, 6, rows.length, 1).setNumberFormat('0.0"s"');
  summarySheet.getRange(2, 7, rows.length, 1).setNumberFormat('0.0%');
  summarySheet.getRange(2, 8, rows.length, 1).setNumberFormat('0');
}

function ensureSchemaUpgraded_(ss) {
  const attemptsSheet = ss.getSheetByName('Attempts');
  if (attemptsSheet && !attemptsSheet.getRange(1, 16).getValue()) {
    const cell = attemptsSheet.getRange(1, 16);
    cell.setValue('owlHelpClicks');
    cell.setBackground('#2A8C82').setFontColor('#FFFFFF').setFontWeight('bold');
  }

  const summarySheet = ss.getSheetByName('Domain_Summary');
  if (summarySheet) {
    let needsSummaryRefresh = false;
    if (!summarySheet.getRange(1, 7).getValue()) {
      const hdr = summarySheet.getRange(1, 7, 1, 2);
      hdr.setValues([['OwlHelp_Rate', 'OwlHelp_Clicks']]);
      hdr.setBackground('#2A8C82').setFontColor('#FFFFFF').setFontWeight('bold');
      needsSummaryRefresh = true;
    }
    const c2Formula = summarySheet.getRange(2, 3).getFormula();
    const c2Display = String(summarySheet.getRange(2, 3).getDisplayValue() || '');
    if (c2Formula || c2Display.indexOf('#ERROR') >= 0 || summarySheet.getLastRow() < SUBSKILL_META.length + 1) {
      needsSummaryRefresh = true;
    }
    if (needsSummaryRefresh) {
      refreshDomainSummary_(ss);
    }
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

    if (action === 'get_progress') {
      const ss = ensureSheet_();
      const attempts = readAllAttempts_(ss);
      const seen = {};
      const completedQuestIds = [];
      for (let i = 0; i < attempts.length; i++) {
        const qid = String((attempts[i] && attempts[i].questId) || '').trim();
        if (qid && !seen[qid]) {
          seen[qid] = true;
          completedQuestIds.push(qid);
        }
      }
      return jsonOut_({
        ok: true,
        completedQuestIds: completedQuestIds,
        totalAttempts: attempts.length,
        sheetUrl: ss.getUrl(),
      });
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
      saveCatalogCache_(payload.catalog);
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
          refreshDomainSummary_(ss);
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

      if (questsInSession > 0) {
        props.setProperty(PROP_LAST_ACTIVITY_AT, nowIso);
      }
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

function loadCatalogCacheFromDrive_() {
  try {
    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const files = rootFolder.getFilesByName('quest_catalog_cache.json');
    if (!files.hasNext()) return [];
    const parsed = JSON.parse(files.next().getBlob().getDataAsString('UTF-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function saveCatalogCache_(catalog) {
  if (!Array.isArray(catalog) || catalog.length === 0) return;
  try {
    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const existingMap = {};
    const files = rootFolder.getFilesByName('quest_catalog_cache.json');
    const existingFile = files.hasNext() ? files.next() : null;
    if (existingFile) {
      try {
        const parsed = JSON.parse(existingFile.getBlob().getDataAsString('UTF-8'));
        if (Array.isArray(parsed)) {
          parsed.forEach(function (q) {
            if (q && q.id) existingMap[q.id] = q;
          });
        }
      } catch (e) {
        // ignore corrupt cache
      }
    }
    catalog.forEach(function (q) {
      if (q && q.id) existingMap[q.id] = q;
    });
    const merged = Object.keys(existingMap).map(function (id) {
      return existingMap[id];
    });
    const jsonStr = JSON.stringify(merged);
    if (existingFile) {
      existingFile.setContent(jsonStr);
    } else {
      rootFolder.createFile('quest_catalog_cache.json', jsonStr, MimeType.PLAIN_TEXT);
    }
  } catch (err) {
    // ignore Drive cache failure
  }
}

function buildCatalogMap_(props, extraCatalog) {
  const map = {};
  BUILTIN_QUEST_CATALOG.forEach(function (q) {
    map[q.id] = {
      id: q.id,
      module: q.module,
      subSkill: q.subSkill,
      level: q.level,
      schoolSubject: q.schoolSubject || '',
      titleIt: q.titleIt,
      titleZh: q.titleZh,
      source: 'builtin',
    };
  });

  try {
    const legacyRaw = props ? props.getProperty(PROP_QUEST_CATALOG) : '';
    const legacyList = legacyRaw ? JSON.parse(legacyRaw) : [];
    const driveCacheList = loadCatalogCacheFromDrive_();
    const cachedLists = [legacyList, driveCacheList];
    cachedLists.forEach(function (cached) {
      if (Array.isArray(cached)) {
        cached.forEach(function (q) {
          if (q && q.id) {
            if (!map[q.id]) {
              map[q.id] = {
                id: q.id,
                module: q.module,
                subSkill: q.subSkill,
                level: q.level,
                schoolSubject: q.schoolSubject || '',
                titleIt: q.titleIt || q.id,
                titleZh: q.titleZh || '',
                source: 'custom',
              };
            } else if (q.schoolSubject && !map[q.id].schoolSubject) {
              map[q.id].schoolSubject = q.schoolSubject;
            }
          }
        });
      }
    });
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
            schoolSubject: q.schoolSubject || '',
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
          schoolSubject: q.schoolSubject || (map[q.id] ? map[q.id].schoolSubject : ''),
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
      focus: '数学应用题「慢慢脱离中文提示」小练习',
      target: '保留她心算很快、一看就懂条形图的强项，重点认识几个常考意大利语关键词（如“一共、还剩、每人”），尽量自己独立读懂题意。',
    },
    implicit_meaning: {
      focus: '听懂“话外之音”的校园小剧场',
      target: '通过观察人物表情和前后情境，学会听懂同学和老师没直接说出口的意思（比如委婉拒绝、善意玩笑或小提醒）。',
    },
    reading_comprehension: {
      focus: '短文阅读“回头找依据”小训练',
      target: '养成做题前先在短文里找出答案句子的好习惯，不再凭第一印象急着猜选项。',
    },
    narrative_order: {
      focus: '4–5 步生活小故事梳理顺序',
      target: '理清“先发生什么、接着怎样、最后结果如何”的时间和因果顺序，把事情讲清楚不绕晕。',
    },
    metaphor: {
      focus: '意大利日常比喻趣味对比卡',
      target: '通过对比“字面意思”和“真正想表达的意思”，帮她记住同学和课本里常出现的比喻说法。',
    },
    social_situation: {
      focus: '校园轻松社交与向老师求助小情景',
      target: '在没有压力的动画情景里，自然学会怎么向老师提问、怎么温和表达不同意见或加入同学小组。',
    },
    comic_sequence: {
      focus: '多人物对话与眼神接话推理',
      target: '通过看懂人物的眼神和动作，自然接上大家你一言我一语的对话顺序。',
    },
    synonyms: {
      focus: '更生动丰富的意大利语替换词',
      target: '学会用更准确的动作词和心情词，不看中文提示也能选出更贴切的表达。',
    },
    lexical_naming: {
      focus: '生活与校园常用词精准搭配',
      target: '巩固她较强的词汇辨认优势，慢慢往科学、自然和日常分类词延伸。',
    },
    oral_expression: {
      focus: '晚风树洞轻松说几句（零评分）',
      target: '在不打分的树洞里减少紧张和反复核对，自在地说出 2–3 句完整的小想法。',
    },
  };

  const sorted = statsAll.slice().sort(function (a, b) {
    return b.priorityScore - a.priorityScore;
  });

  return sorted.slice(0, 3).map(function (s) {
    const bp = blueprint[s.subSkill] || {
      focus: s.labelZh + '巩固小课程',
      target: '稳步提升独立做题的信心，慢慢减少提示依赖。',
    };
    let statusNote = '';
    if (s.total === 0) {
      statusNote = '这部分暂时还没集中练到，正好可以在接下来的新课里重点安排。';
    } else if (s.firstTryRate < 0.75) {
      statusNote = '她做这部分时容易在个别步骤上卡住，多试几次才能选对。';
    } else if (s.zhHintRate >= 0.6) {
      statusNote = '她其实能做对，但很依赖先看中文翻译才能明白意大利语题目意思。';
    } else if (s.owlHelpRate >= 0.3) {
      statusNote = '遇到这组题时经常需要点小猫头鹰确认题目要求，把要求读顺后会更好。';
    } else {
      statusNote = '基础不错，再往高一阶稍微练一练会更扎实。';
    }

    return {
      subSkill: s.subSkill,
      labelZh: s.labelZh,
      diag: statusNote,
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

function questLabel_(a, catalogMap) {
  const meta = catalogMap[a.questId] || {};
  const zh = meta.titleZh ? meta.titleZh.replace(/（[^）]*）$/, '') : '';
  return zh ? '《' + zh + '》' : '《' + (a.questTitleIt || '关卡') + '》';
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

  const priorAttempts = allAttempts.filter(function (a) {
    const d = formatRomeDate_(a.timestamp);
    return d && d < targetDate;
  });

  const todaySessions = allSessions.filter(function (s) {
    return formatRomeDate_(s.startedAt) === targetDate || formatRomeDate_(s.endedAt) === targetDate;
  });

  const startTimeStr = todayAttempts.length > 0 ? formatRomeTime_(todayAttempts[0].timestamp) : '—';
  const endTimeStr = todayAttempts.length > 0 ? formatRomeTime_(todayAttempts[todayAttempts.length - 1].timestamp) : '—';

  let durationMin = 0;
  if (todaySessions.length > 0) {
    const totalMs = todaySessions.reduce(function (sum, s) {
      return sum + Number(s.totalDurationMs || 0);
    }, 0);
    durationMin = Math.round(totalMs / 60000);
  } else if (todayAttempts.length > 1) {
    const spanMs = Date.parse(todayAttempts[todayAttempts.length - 1].timestamp) - Date.parse(todayAttempts[0].timestamp);
    durationMin = Math.round(spanMs / 60000);
  }

  const moodLabels = {
    serena: '平静放松',
    curiosa: '好奇有兴致',
    stanca: '稍微有点累',
  };
  const moods = todaySessions
    .map(function (s) {
      return moodLabels[s.moodBefore] || s.moodBefore;
    })
    .filter(Boolean);
  const moodStr = moods.length > 0 ? moods[moods.length - 1] : '自然开始';

  const todayTotal = todayAttempts.length;
  const todayFirstTry = todayAttempts.filter(function (a) {
    return a.firstTrySuccess;
  }).length;
  const todayFirstPct = todayTotal > 0 ? Math.round((todayFirstTry / todayTotal) * 100) : 0;

  // Summarize which modules she played today in plain Chinese
  const modSimpleName = {
    fumetti: '动漫分镜与社交情境',
    parole: '折纸词库与故事工坊',
    faro: '灯塔阅读与数学应用题',
    voce: '晚风树洞轻表达',
  };
  const todayModCounts = {};
  todayAttempts.forEach(function (a) {
    todayModCounts[a.module] = (todayModCounts[a.module] || 0) + 1;
  });
  const playedModText = ['parole', 'faro', 'fumetti', 'voce']
    .filter(function (m) {
      return todayModCounts[m] > 0;
    })
    .map(function (m) {
      return modSimpleName[m] + '（' + todayModCounts[m] + ' 关）';
    })
    .join('、');

  // 1. Strengths & Highlights
  const strengths = [];
  if (todayTotal > 0 && todayFirstPct >= 80) {
    strengths.push(
      '整体状态非常稳，今天玩的 ' +
        todayTotal +
        ' 个小关卡里，有 ' +
        todayFirstTry +
        ' 关都是一次就答对，专注度和投入感很让人惊喜。'
    );
  } else if (todayTotal > 0) {
    strengths.push('今天认真坚持完成了 ' + todayTotal + ' 个关卡，面对拿不准的题也没有放弃，会自己试着调整思路。');
  }

  const mathToday = todayAttempts.filter(function (a) {
    return a.subSkill === 'math_word_problem';
  });
  if (mathToday.length > 0 && mathToday.filter(function (a) { return a.firstTrySuccess; }).length === mathToday.length) {
    strengths.push('数学思路清晰、心算很快，只要看懂题干意思，基本几秒就能把题解出来，视觉条形图对她特别管用。');
  }

  const l3Independent = todayAttempts.filter(function (a) {
    return a.level === 'L3' && a.firstTrySuccess && !a.usedChineseHint && a.module !== 'voce';
  });
  if (l3Independent.length > 0) {
    strengths.push('高难度关卡表现超出预期，像' + questLabel_(l3Independent[0], catalogMap) + '这类进阶题，没看中文提示也一次就做对了。');
  }

  const fumettiOk = todayAttempts.filter(function (a) {
    return a.module === 'fumetti' && a.firstTrySuccess && !a.usedChineseHint;
  });
  if (fumettiOk.length >= 2) {
    strengths.push('结合漫画表情和画面线索时，她的理解明显更顺畅，好几道基础对话和比喻题都能独立过关。');
  }

  if (strengths.length === 0) {
    strengths.push('能够在轻松、没有倒计时的氛围里按自己的节奏完成练习，这是建立学习信心最重要的一步。');
  }

  // 2. Observed Progress (vs prior days OR within today's session early vs late)
  const improvements = [];
  if (priorAttempts.length > 0) {
    const prevFirstPct = Math.round(
      (priorAttempts.filter(function (a) { return a.firstTrySuccess; }).length / priorAttempts.length) * 100
    );
    const prevZhPct = Math.round(
      (priorAttempts.filter(function (a) { return a.usedChineseHint; }).length / priorAttempts.length) * 100
    );
    const todayZhPct = todayTotal > 0 ? Math.round((todayAttempts.filter(function (a) { return a.usedChineseHint; }).length / todayTotal) * 100) : 0;

    if (todayFirstPct >= prevFirstPct + 5) {
      improvements.push('一次做对的比例比之前更稳了（从之前的 ' + prevFirstPct + '% 提高到这次的 ' + todayFirstPct + '%），做题越来越有把握。');
    }
    if (todayZhPct <= prevZhPct - 10) {
      improvements.push('不再像以前那样频繁点中文翻译，开始尝试自己直接看懂意大利语题干，这是特别好的独立信号。');
    }
    const prevAvgThink = priorAttempts.reduce(function (s, a) { return s + a.thinkingTimeMs; }, 0) / priorAttempts.length / 1000;
    const todayAvgThink = todayTotal > 0 ? todayAttempts.reduce(function (s, a) { return s + a.thinkingTimeMs; }, 0) / todayTotal / 1000 : 0;
    if (todayAvgThink > 0 && todayAvgThink <= prevAvgThink - 5) {
      improvements.push('读题进入状态更快了，平均犹豫停顿的时间明显缩短。');
    }
  } else if (todayAttempts.length >= 6) {
    const half = Math.floor(todayAttempts.length / 2);
    const early = todayAttempts.slice(0, half);
    const late = todayAttempts.slice(half);
    const earlyThink = early.reduce(function (s, a) { return s + a.thinkingTimeMs; }, 0) / early.length / 1000;
    const lateThink = late.reduce(function (s, a) { return s + a.thinkingTimeMs; }, 0) / late.length / 1000;
    if (earlyThink - lateThink >= 8) {
      improvements.push('在这次游玩过程中能明显看出“越玩越顺手”：刚开始每道题大概要琢磨 ' + Math.round(earlyThink) + ' 秒，到了后半段熟悉规则后，很多题 10 来秒就能定下来。');
    }
    const earlyZh = early.filter(function (a) { return a.usedChineseHint; }).length / early.length;
    const lateZh = late.filter(function (a) { return a.usedChineseHint; }).length / late.length;
    if (earlyZh - lateZh >= 0.15) {
      improvements.push('越往后做越敢脱手自己猜意语意思，对中文提示的依赖从前半段到后半段明显变少。');
    }
  }

  if (mathToday.length >= 3) {
    const firstMath = mathToday[0].thinkingTimeMs / 1000;
    const lastMath = mathToday[mathToday.length - 1].thinkingTimeMs / 1000;
    if (firstMath - lastMath >= 20) {
      improvements.push('数学题的变化最亮眼：第一道题花了一分多钟摸清题目意思，适应节奏之后，最后一道直接降到几秒钟秒解。');
    }
  }

  const voceToday = todayAttempts.filter(function (a) { return a.module === 'voce'; });
  if (voceToday.length >= 2 && voceToday[0].ttsReplays >= 4 && voceToday[voceToday.length - 1].ttsReplays <= 1) {
    improvements.push('在树洞说话表达区，刚开始因为谨慎反复听了好几遍范例读音才敢选，到后面两关一下子放松很多，果断很多。');
  }

  if (improvements.length === 0) {
    improvements.push('今天保持住了平稳的答题节奏，在零压力的动画环境里顺利适应了意大利语互动方式。');
  }

  // 3. Difficulties & Improvement Areas
  const areasToImprove = [];
  const multiTryQuests = todayAttempts.filter(function (a) { return !a.firstTrySuccess; });
  if (multiTryQuests.length > 0) {
    const hasNarIssue = multiTryQuests.some(function (a) { return a.subSkill === 'narrative_order'; });
    const hasReadIssue = multiTryQuests.some(function (a) { return a.subSkill === 'reading_comprehension'; });
    const hasImpIssue = multiTryQuests.some(function (a) { return a.subSkill === 'implicit_meaning'; });
    const exNames = multiTryQuests.slice(0, 3).map(function (a) { return questLabel_(a, catalogMap); }).join('、');

    let reasonParts = [];
    if (hasNarIssue) reasonParts.push('把四五步小故事按先后顺序排齐时还容易绕晕');
    if (hasReadIssue) reasonParts.push('读小短文时有时没先回头找句子就直接选');
    if (hasImpIssue) reasonParts.push('遇到没直接说破的“话外之音”还容易按字面意思猜');
    if (reasonParts.length === 0) reasonParts.push('个别题目需要多试一两次才能摸到准确意思');

    areasToImprove.push(
      '今天有几关稍微多琢磨了一会儿（比如' + exNames + '）：主要反映出她' + reasonParts.join('；') + '，这正是后面最值得带她慢慢练的地方。'
    );
  }

  if (mathToday.length >= 2 && mathToday.filter(function (a) { return a.usedChineseHint; }).length / mathToday.length >= 0.7) {
    areasToImprove.push('数学虽然全对，但几乎每题都需要先看中文提示才敢下手——说明“卡住她的不是数学，而是意大利语应用题里的常见词”，下一步重点带她记熟几个固定解题关键词。');
  }

  const owlQuests = todayAttempts.filter(function (a) { return a.owlHelpClicks > 0; });
  if (owlQuests.length >= 2) {
    areasToImprove.push('今天有 ' + owlQuests.length + ' 个关卡她点了🦉小猫头鹰求助，说明有时候她不是不会做，而是对题目的要求还不太确定，可以先让系统多读一遍意大利语要求再作答。');
  }

  if (areasToImprove.length === 0) {
    areasToImprove.push('今天整体做得很顺，接下来主要是把目前还没碰到的高阶社交沟通和故事推理关卡慢慢补齐，进一步减少对中文的依赖。');
  }

  // 4. Remaining Quests summary in natural language
  const remainingByModule = { fumetti: 0, parole: 0, faro: 0, voce: 0 };
  progress.remaining.forEach(function (q) {
    remainingByModule[q.module] = (remainingByModule[q.module] || 0) + 1;
  });
  const remSummaryParts = [];
  if (remainingByModule.fumetti > 0) remSummaryParts.push('动漫分镜与社交情境（还剩 ' + remainingByModule.fumetti + ' 关，主要是高阶校园沟通、隐含意思和比喻）');
  if (remainingByModule.voce > 0) remSummaryParts.push('晚风树洞表达（还剩 ' + remainingByModule.voce + ' 关，主要是安慰朋友、介绍作品和请求帮助）');
  if (remainingByModule.parole > 0) remSummaryParts.push('折纸词库与故事工坊（还剩 ' + remainingByModule.parole + ' 关）');
  if (remainingByModule.faro > 0) remSummaryParts.push('灯塔阅读与数学（还剩 ' + remainingByModule.faro + ' 关）');

  const remainingNaturalText =
    progress.remaining.length === 0
      ? '现有的全部课程已经 100% 玩完啦！非常建议现在就为她放入下一阶段的新关卡包。'
      : '目前整个课程包一共完成了 ' +
        progress.completedCount +
        ' / ' +
        progress.totalQuests +
        ' 关（进度 ' +
        progress.progressPct +
        '%），还剩下 ' +
        progress.remaining.length +
        ' 关未玩，主要集中在：' +
        remSummaryParts.join('、') +
        '。' +
        (progress.over80Pct
          ? '总体进度已经超过 80%，很快就可以启动下一阶段新课研发了！'
          : '再玩 ' + Math.max(1, Math.ceil(progress.totalQuests * 0.8) - progress.completedCount) + ' 关就会达到 80% 新课研发提醒线。');

  const allStats = computeSubSkillStats_(allAttempts);
  const nextTargets = buildNextCourseTargets_(allStats);

  // Prima Media 4-subject summary (when attempts include schoolSubject quests)
  const subjectDefs = [
    { id: 'antologia', label: '📖 Antologia（文学阅读）' },
    { id: 'epica', label: '⚔️ Epica（史诗神话）' },
    { id: 'storia', label: '🏛️ Storia（历史脉络）' },
    { id: 'scienze', label: '🔬 Scienze（科学自然）' },
  ];
  const subjectRows = [];
  subjectDefs.forEach(function (sd) {
    const subjAttempts = allAttempts.filter(function (a) {
      const cat = catalogMap[a.questId];
      return cat && cat.schoolSubject === sd.id;
    });
    if (subjAttempts.length > 0) {
      const firstOk = subjAttempts.filter(function (a) { return a.firstTrySuccess; }).length;
      const pct = Math.round((firstOk / subjAttempts.length) * 100);
      subjectRows.push({
        label: sd.label,
        attempts: subjAttempts.length,
        firstTryPct: pct,
      });
    }
  });

  // Markdown Archive Content
  const mdLines = [
    '# 羽墨学习小报（' + targetDate + '）',
    '',
    '今天羽墨在意大利时间 **' + startTimeStr + ' – ' + endTimeStr + '** 打开了《折纸星语岛》，大约玩了 **' + (durationMin || 1) + ' 分钟**（课前状态：' + moodStr + '），一共完成 **' + todayTotal + ' 关**。' + (playedModText ? '主要练习了：' + playedModText + '。' : ''),
    '',
    '## 一、优点与亮点',
  ];
  strengths.forEach(function (s) { mdLines.push('- ' + s); });
  mdLines.push('');
  mdLines.push('## 二、这次能看到的进步');
  improvements.forEach(function (s) { mdLines.push('- ' + s); });
  mdLines.push('');
  mdLines.push('## 三、遇到的小困难与改进方向');
  areasToImprove.forEach(function (s) { mdLines.push('- ' + s); });
  if (subjectRows.length > 0) {
    mdLines.push('');
    mdLines.push('## 初一四科（1ª Media）掌握度');
    subjectRows.forEach(function (sr) {
      mdLines.push('- ' + sr.label + '：作答 ' + sr.attempts + ' 次，首试正确率 **' + sr.firstTryPct + '%**');
    });
  }
  mdLines.push('');
  mdLines.push('## 四、剩下的课程 & 后续新课目标');
  mdLines.push(remainingNaturalText);
  mdLines.push('');
  nextTargets.forEach(function (t, i) {
    mdLines.push((i + 1) + '. **' + t.focus + '**');
    mdLines.push('   - 为什么练：' + t.diag);
    mdLines.push('   - 小目标：' + t.target);
  });

  const mdContent = mdLines.join('\n');
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd_HHmm');
  const rFolder = DriveApp.getFolderById(REPORTS_FOLDER_ID);
  const reportFile = rFolder.createFile('Report_' + stamp + '_ZH.md', mdContent, MimeType.PLAIN_TEXT);
  const reportUrl = reportFile.getUrl();

  const listToHtml = function (arr) {
    return '<ul style="margin:6px 0 0 18px;padding:0;line-height:1.75;font-size:15px;">' +
      arr.map(function (item) {
        return '<li style="margin-bottom:6px;">' + escapeHtml_(item) + '</li>';
      }).join('') +
      '</ul>';
  };

  const subjectTableHtml = subjectRows.length > 0
    ? '<h2 style="font-size:17px;color:#E11D48;margin:20px 0 8px;">📚 意大利初一四科（1ª Media）掌握度</h2>' +
      '<table style="width:100%;border-collapse:collapse;font-size:14px;background:#FFFDF8;border:1px solid #E8DEC9;border-radius:10px;overflow:hidden;">' +
      '<thead><tr style="background:#F7EFE0;text-align:left;"><th style="padding:8px 10px;">学科</th><th style="padding:8px 10px;">作答次数</th><th style="padding:8px 10px;">首试正确率</th></tr></thead>' +
      '<tbody>' +
      subjectRows.map(function (sr) {
        return '<tr style="border-top:1px solid #E8DEC9;"><td style="padding:8px 10px;">' + escapeHtml_(sr.label) + '</td><td style="padding:8px 10px;">' + sr.attempts + '</td><td style="padding:8px 10px;font-weight:bold;">' + sr.firstTryPct + '%</td></tr>';
      }).join('') +
      '</tbody></table>'
    : '';

  const targetsHtml = nextTargets
    .map(function (t, i) {
      return (
        '<div style="background:#FFFDF8;border:1px solid #E8DEC9;border-radius:12px;padding:12px 14px;margin-bottom:10px;">' +
        '<div style="font-weight:bold;color:#2A8C82;font-size:15px;margin-bottom:4px;">' + (i + 1) + '. ' + escapeHtml_(t.focus) + '</div>' +
        '<div style="font-size:14px;color:#5A5147;margin-bottom:4px;line-height:1.6;">' + escapeHtml_(t.diag) + '</div>' +
        '<div style="font-size:14px;color:#B85437;line-height:1.6;"><strong>目标：</strong>' + escapeHtml_(t.target) + '</div>' +
        '</div>'
      );
    })
    .join('');

  const progressBannerHtml = progress.over80Pct
    ? '<div style="background:#FDF0EC;border:2px solid #DF7A5E;border-radius:12px;padding:12px 15px;margin:14px 0;color:#9B3D24;font-size:14px;line-height:1.6;"><strong>🚨 课程进度已达 ' + progress.progressPct + '%（超过 80%）：</strong>这批基础关卡快学完了，可以准备开启下一阶段定制新课程啦！</div>'
    : '<div style="background:#EEF7F5;border:1px solid #BFE0D9;border-radius:12px;padding:10px 14px;margin:14px 0;color:#1E6B63;font-size:14px;">📈 总课程已完成 <strong>' + progress.completedCount + ' / ' + progress.totalQuests + ' 关（' + progress.progressPct + '%）</strong>，还稳步向前中。</div>';

  const htmlBody =
    '<div style="font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;max-width:680px;margin:0 auto;background:#FAF5EA;padding:18px;color:#3D362E;">' +
    '<div style="background:#FFFFFF;border:1px solid #E8DEC9;border-radius:16px;padding:24px;">' +
    '<div style="font-size:12px;color:#2A8C82;font-weight:bold;">《折纸星语岛》家长学习周/日报</div>' +
    '<h1 style="margin:6px 0 10px;font-size:21px;line-height:1.4;">羽墨今天学得怎么样？（' + escapeHtml_(targetDate) + '）</h1>' +
    '<p style="font-size:15px;line-height:1.75;background:#FAF5EA;padding:12px 14px;border-radius:12px;margin:0 0 10px;">' +
    '今天羽墨在意大利时间 <strong>' + escapeHtml_(startTimeStr) + ' – ' + escapeHtml_(endTimeStr) + '</strong> 玩了大约 <strong>' + (durationMin || 1) + ' 分钟</strong>（状态：' + escapeHtml_(moodStr) + '），一共完成了 <strong>' + todayTotal + ' 关</strong>' +
    (playedModText ? '，主要玩了' + escapeHtml_(playedModText) : '') +
    '。整体一次就答对的比例有 <strong>' + todayFirstPct + '%</strong>。' +
    '</p>' +
    progressBannerHtml +

    '<h2 style="font-size:17px;color:#2A8C82;margin:20px 0 6px;">🌟 一、这次的优点与亮点</h2>' +
    listToHtml(strengths) +

    '<h2 style="font-size:17px;color:#5B9A74;margin:20px 0 6px;">🌱 二、能明显看到的进步</h2>' +
    listToHtml(improvements) +

    '<h2 style="font-size:17px;color:#D89D2B;margin:20px 0 6px;">💡 三、遇到的困难与改进方向</h2>' +
    listToHtml(areasToImprove) +
    subjectTableHtml +

    '<h2 style="font-size:17px;color:#DF7A5E;margin:20px 0 8px;">🗺️ 四、还剩哪些课 & 下阶段新课目标</h2>' +
    '<p style="font-size:15px;line-height:1.75;margin:0 0 12px;">' + escapeHtml_(remainingNaturalText) + '</p>' +
    targetsHtml +

    '<div style="margin-top:18px;padding-top:14px;border-top:1px solid #E8DEC9;font-size:13px;color:#6d6459;">' +
    '如需查看每道题的详细数据，可点开：' +
    '<a href="' + ss.getUrl() + '" style="color:#2A8C82;">Google Sheets 数据表</a> ｜ ' +
    '<a href="' + reportUrl + '" style="color:#2A8C82;">云端存档报告</a>' +
    '</div>' +
    '</div></div>';

  const subjectPrefix = progress.over80Pct || opts.is80Alert ? '🚨【进度已超 80%】' : '🦉';
  const subject = subjectPrefix + ' 羽墨今日学习小结（' + targetDate + '｜完成 ' + todayTotal + ' 关｜总进度 ' + progress.progressPct + '%）';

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
    props.setProperty(PROP_LAST_80_ALERT_SIG, progress.completedCount + '/' + progress.totalQuests);
    props.setProperty(PROP_LAST_80_ALERT_DATE, Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd'));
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
