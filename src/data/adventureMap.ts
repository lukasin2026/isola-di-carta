import type { Quest, SchoolSubject, SubSkill } from '../types/curriculum';

export interface AdventureWorld {
  id: string;
  index: number;
  titleIt: string;
  titleZh: string;
  subtitleZh: string;
  levelRange: string;
  themeColor: string;
  themeSoft: string;
  themeBorder: string;
  icon: string;
  crestNameIt: string;
  crestNameZh: string;
  crestIcon: string;
  questIds: string[];
}

export interface StageEntry {
  stageNumber: number;
  worldId: string;
  worldIndex: number;
  indexInWorld: number;
  isMilestone: boolean;
  quest: Quest;
}

export const SUBSKILL_ICON_MAP: Record<SubSkill, string> = {
  comic_sequence: '🎭',
  implicit_meaning: '🔎',
  metaphor: '🪞',
  social_situation: '💬',
  lexical_naming: '🏷️',
  synonyms: '✨',
  narrative_order: '📖',
  concept_match: '🧩',
  reading_comprehension: '🏮',
  math_word_problem: '🧮',
  oral_expression: '🌳',
};

export const ADVENTURE_WORLDS: AdventureWorld[] = [
  {
    id: 'world_1',
    index: 1,
    titleIt: 'Porto di Carta',
    titleZh: '晴空折纸港',
    subtitleZh: 'L1 启程：漫画对话、生活词汇与图形加减法',
    levelRange: 'L1 基础启程',
    themeColor: '#2A8C82',
    themeSoft: '#E3F3F0',
    themeBorder: 'rgba(42, 140, 130, 0.35)',
    icon: '⛵',
    crestNameIt: 'Barchetta del Porto',
    crestNameZh: '晴空折纸船徽章',
    crestIcon: '⛵',
    questIds: [
      'fumetti_l1_seq_1',
      'parole_l1_lex_1',
      'faro_l1_math_1',
      'fumetti_l1_imp_1',
      'voce_l1_1',
      'parole_l1_syn_1',
      'faro_l1_read_1',
      'fumetti_l1_met_1',
      'parole_l1_nar_1',
      'fumetti_l1_soc_1',
    ],
  },
  {
    id: 'world_2',
    index: 2,
    titleIt: 'Borgo dei Colori',
    titleZh: '彩笔故事镇',
    subtitleZh: 'L1→L2：概念归类、四格叙事与乘除建模',
    levelRange: 'L1 → L2 过渡',
    themeColor: '#DF7A5E',
    themeSoft: '#FCECE7',
    themeBorder: 'rgba(223, 122, 94, 0.38)',
    icon: '🎨',
    crestNameIt: 'Gru Arcobaleno',
    crestNameZh: '彩笔彩虹鹤徽章',
    crestIcon: '🦢',
    questIds: [
      'faro_l1_math_2',
      'parole_l2_lex_1',
      'fumetti_l2_seq_1',
      'faro_l2_math_1',
      'voce_l1_2',
      'parole_l2_syn_1',
      'fumetti_l2_imp_1',
      'faro_l2_math_2',
      'fumetti_l2_met_1',
      'fumetti_l2_soc_1',
    ],
  },
  {
    id: 'world_3',
    index: 3,
    titleIt: 'Baia del Parco',
    titleZh: '公园微风湾',
    subtitleZh: 'L2 核心：因果叙事、隐含请求与回溯阅读',
    levelRange: 'L2 核心进阶',
    themeColor: '#4E8A65',
    themeSoft: '#E6F4EB',
    themeBorder: 'rgba(78, 138, 101, 0.36)',
    icon: '🌿',
    crestNameIt: 'Girandola del Vento',
    crestNameZh: '微风风车徽章',
    crestIcon: '🎐',
    questIds: [
      'parole_l2_nar_1',
      'custom_milano_imp_1',
      'faro_l2_read_1',
      'custom_milano_met_1',
      'voce_l2_1',
      'parole_l2_syn_2',
      'fumetti_l2_imp_2',
      'parole_l2_nar_2',
      'faro_l2_read_2',
      'faro_l2_math_3',
    ],
  },
  {
    id: 'world_4',
    index: 4,
    titleIt: 'Isola degli Indizi',
    titleZh: '迷雾侦探岛',
    subtitleZh: 'L2 突破：善意玩笑、情绪比喻与代词精读',
    levelRange: 'L2 专项突破',
    themeColor: '#4A6FA5',
    themeSoft: '#EAF1FA',
    themeBorder: 'rgba(74, 111, 165, 0.36)',
    icon: '🔎',
    crestNameIt: 'Lente dei Segreti',
    crestNameZh: '侦探放大镜徽章',
    crestIcon: '🔎',
    questIds: [
      'fumetti_l2_imp_3',
      'parole_l2_lex_2',
      'fumetti_l2_met_2',
      'faro_l2_read_3',
      'voce_l2_2',
      'fumetti_l2_soc_2',
      'fumetti_l3_seq_2',
      'parole_l3_syn_2',
      'fumetti_l3_imp_2',
      'faro_l3_math_2',
    ],
  },
  {
    id: 'world_5',
    index: 5,
    titleIt: 'Scogliera del Faro',
    titleZh: '灯塔思辨崖',
    subtitleZh: 'L3 提升：五步转折叙事、长句精读与两步数学',
    levelRange: 'L3 综合提升',
    themeColor: '#C6881E',
    themeSoft: '#FDF5DF',
    themeBorder: 'rgba(198, 136, 30, 0.38)',
    icon: '🏮',
    crestNameIt: 'Lanterna d’Oro',
    crestNameZh: '金色灯塔徽章',
    crestIcon: '🏮',
    questIds: [
      'fumetti_l3_seq_1',
      'parole_l3_lex_1',
      'faro_l3_math_1',
      'fumetti_l3_imp_1',
      'voce_l3_1',
      'parole_l3_syn_1',
      'faro_l3_read_1',
      'fumetti_l3_met_1',
      'parole_l3_nar_1',
      'parole_l3_nar_2',
    ],
  },
  {
    id: 'world_6',
    index: 6,
    titleIt: 'Vetta delle Stelle',
    titleZh: '星语梦想峰',
    subtitleZh: 'L3 毕业：双重指令审题、社交自信与压轴精读',
    levelRange: 'L3 毕业挑战',
    themeColor: '#7D5BA6',
    themeSoft: '#F2ECFA',
    themeBorder: 'rgba(125, 91, 166, 0.36)',
    icon: '👑',
    crestNameIt: 'Corona delle Stelle',
    crestNameZh: '第一季星语王冠',
    crestIcon: '👑',
    questIds: [
      'faro_l3_read_2',
      'fumetti_l3_soc_1',
      'fumetti_l3_met_2',
      'fumetti_l3_soc_2',
      'voce_l3_2',
      'fumetti_l3_imp_3',
      'parole_l3_nar_3',
      'faro_l3_read_3',
      'fumetti_l3_soc_3',
      'faro_l3_read_4',
    ],
  },
];

export function stripZhNote(titleZh: string): string {
  return titleZh.replace(/（[^）]*）$/, '').trim();
}

export function buildStageMap(allQuests: Quest[]): {
  stages: StageEntry[];
  bonusQuests: Quest[];
  stageByQuestId: Map<string, StageEntry>;
  worldStagesMap: Map<string, StageEntry[]>;
} {
  const questById = new Map<string, Quest>();
  for (const q of allQuests) {
    questById.set(q.id, q);
  }

  const stages: StageEntry[] = [];
  const stageByQuestId = new Map<string, StageEntry>();
  const worldStagesMap = new Map<string, StageEntry[]>();
  const mappedIds = new Set<string>();

  let runningNumber = 1;
  for (const world of ADVENTURE_WORLDS) {
    const worldList: StageEntry[] = [];
    world.questIds.forEach((qid, idxInWorld) => {
      const quest = questById.get(qid);
      if (!quest) return;
      const entry: StageEntry = {
        stageNumber: runningNumber,
        worldId: world.id,
        worldIndex: world.index,
        indexInWorld: idxInWorld,
        isMilestone: idxInWorld === world.questIds.length - 1,
        quest,
      };
      runningNumber += 1;
      stages.push(entry);
      worldList.push(entry);
      stageByQuestId.set(quest.id, entry);
      mappedIds.add(quest.id);
    });
    worldStagesMap.set(world.id, worldList);
  }

  const bonusQuests = allQuests.filter((q) => !mappedIds.has(q.id));
  return { stages, bonusQuests, stageByQuestId, worldStagesMap };
}

export const SUBSKILL_LABEL_ZH: Record<SubSkill, string> = {
  comic_sequence: '四格漫画排序',
  implicit_meaning: '弦外之音推理',
  metaphor: '趣味双面比喻',
  social_situation: '校园社交应对',
  lexical_naming: '词汇语义归类',
  synonyms: '语境近义辨析',
  narrative_order: '故事因果排序',
  concept_match: '概念连线分类',
  reading_comprehension: '图文精读推理',
  math_word_problem: '情景数学建模',
  oral_expression: '双语心声表达',
};

export interface SchoolSubjectMeta {
  id: SchoolSubject;
  titleIt: string;
  titleZh: string;
  subtitleZh: string;
  icon: string;
  accentColor: string;
  gradient: string;
}

export const SCHOOL_SUBJECT_META: SchoolSubjectMeta[] = [
  {
    id: 'antologia',
    titleIt: 'Antologia',
    titleZh: '文学阅读与叙事',
    subtitleZh: 'Fabula / Intreccio · 寓言童话 · 描写与奇幻冒险',
    icon: '📖',
    accentColor: '#E11D48',
    gradient: 'linear-gradient(145deg, #FF7597 0%, #D92662 100%)',
  },
  {
    id: 'epica',
    titleIt: 'Epica',
    titleZh: '神话与荷马史诗',
    subtitleZh: '创世神话 · 《伊利亚特》特洛伊 · 《奥德赛》智者归乡',
    icon: '⚔️',
    accentColor: '#D97706',
    gradient: 'linear-gradient(145deg, #FFC947 0%, #D97706 100%)',
  },
  {
    id: 'storia',
    titleIt: 'Storia',
    titleZh: '中世纪与欧洲史',
    subtitleZh: '476 西罗马灭亡 · 拜占庭 · 伊斯兰 · 查理曼与封建金字塔',
    icon: '🏛️',
    accentColor: '#7C3AED',
    gradient: 'linear-gradient(145deg, #A97CF8 0%, #6D46C9 100%)',
  },
  {
    id: 'scienze',
    titleIt: 'Scienze',
    titleZh: '科学方法与生物物质',
    subtitleZh: '科学实验法 · 物态与热 · 水与大气 · 细胞与生物五界',
    icon: '🔬',
    accentColor: '#059669',
    gradient: 'linear-gradient(145deg, #34D399 0%, #059669 100%)',
  },
];

export interface ThemeTier {
  id: 'tier_1' | 'tier_2' | 'tier_3';
  index: number;
  titleZh: string;
  titleIt: string;
  subtitleZh: string;
  stageRangeLabel: string;
  startStage: number;
  worldIds: string[];
  accentColor: string;
  badgeGradient: string;
  anchorXPercent: number;
}

export const THEME_TIERS: ThemeTier[] = [
  {
    id: 'tier_1',
    index: 1,
    titleZh: '启程乐园',
    titleIt: 'Parco dell’Alba',
    subtitleZh: 'L1 基础启航 · 晴空折纸港 & 彩笔故事镇',
    stageRangeLabel: '1–20',
    startStage: 1,
    worldIds: ['world_1', 'world_2'],
    accentColor: '#F59E0B',
    badgeGradient: 'linear-gradient(180deg, #FFB732 0%, #E67E22 100%)',
    anchorXPercent: 19,
  },
  {
    id: 'tier_2',
    index: 2,
    titleZh: '探索海湾',
    titleIt: 'Baia dell’Avventura',
    subtitleZh: 'L2 逻辑进阶 · 公园微风湾 & 迷雾侦探岛',
    stageRangeLabel: '21–40',
    startStage: 21,
    worldIds: ['world_3', 'world_4'],
    accentColor: '#3B9AE1',
    badgeGradient: 'linear-gradient(180deg, #4CC3FF 0%, #2486D6 100%)',
    anchorXPercent: 50,
  },
  {
    id: 'tier_3',
    index: 3,
    titleZh: '星语巅峰',
    titleIt: 'Vetta delle Stelle',
    subtitleZh: 'L3 高阶飞跃 · 灯塔思辨崖 & 星语梦想峰',
    stageRangeLabel: '41–60',
    startStage: 41,
    worldIds: ['world_5', 'world_6'],
    accentColor: '#8B5CF6',
    badgeGradient: 'linear-gradient(180deg, #A97CF8 0%, #6D46C9 100%)',
    anchorXPercent: 81,
  },
];

export type ChallengePavilionId =
  | 'scuola_media'
  | 'fumetti'
  | 'parole'
  | 'faro_read'
  | 'faro_math'
  | 'voce'
  | 'studio';

export interface ChallengePavilion {
  id: ChallengePavilionId;
  titleZh: string;
  titleIt: string;
  subtitleZh: string;
  icon: string;
  accentColor: string;
  gradient: string;
  matchesQuest?: (quest: Quest) => boolean;
}

export const CHALLENGE_PAVILIONS: ChallengePavilion[] = [
  {
    id: 'scuola_media',
    titleZh: '初一学科',
    titleIt: 'Scuola 1ª Media',
    subtitleZh: 'Antologia · Epica · Storia · Scienze 课堂复习与闪电导图',
    icon: '📚',
    accentColor: '#E11D48',
    gradient: 'linear-gradient(145deg, #FF6B8B 0%, #D92662 100%)',
    matchesQuest: (q) => Boolean(q.schoolSubject),
  },
  {
    id: 'fumetti',
    titleZh: '语用剧场',
    titleIt: 'Piazza Fumetti',
    subtitleZh: '漫画排序 · 潜台词 · 比喻 · 社交',
    icon: '🎭',
    accentColor: '#E07A5F',
    gradient: 'linear-gradient(145deg, #FF9E7D 0%, #DF6A4B 100%)',
    matchesQuest: (q) => q.module === 'fumetti',
  },
  {
    id: 'parole',
    titleZh: '词库折纸',
    titleIt: 'Bosco Parole',
    subtitleZh: '语义归类 · 语境近义 · 故事排序 · 概念配对',
    icon: '🦢',
    accentColor: '#2A8C82',
    gradient: 'linear-gradient(145deg, #4FD1C5 0%, #23867C 100%)',
    matchesQuest: (q) => q.module === 'parole',
  },
  {
    id: 'faro_read',
    titleZh: '阅读灯塔',
    titleIt: 'Faro Lettura',
    subtitleZh: '图文推理 · 代词追踪 · 双条件审题',
    icon: '🏮',
    accentColor: '#E69F22',
    gradient: 'linear-gradient(145deg, #FFD166 0%, #D98A16 100%)',
    matchesQuest: (q) => q.module === 'faro' && q.subSkill === 'reading_comprehension',
  },
  {
    id: 'faro_math',
    titleZh: '数学工坊',
    titleIt: 'Faro Matematica',
    subtitleZh: '图形建模 · 两步应用题解题',
    icon: '🧮',
    accentColor: '#4A7BD0',
    gradient: 'linear-gradient(145deg, #74B0FF 0%, #3A67C2 100%)',
    matchesQuest: (q) => q.module === 'faro' && q.subSkill === 'math_word_problem',
  },
  {
    id: 'voce',
    titleZh: '心声树洞',
    titleIt: 'Albero Voce',
    subtitleZh: '自由双语口语 · 课堂口试轻演练',
    icon: '🌳',
    accentColor: '#4E9A51',
    gradient: 'linear-gradient(145deg, #7ED957 0%, #408C45 100%)',
    matchesQuest: (q) => q.module === 'voce',
  },
  {
    id: 'studio',
    titleZh: '折纸乐园',
    titleIt: 'Atelier Origami',
    subtitleZh: '自由摆放解锁的折纸贴纸与徽章',
    icon: '🎨',
    accentColor: '#9B6BCE',
    gradient: 'linear-gradient(145deg, #C792F5 0%, #8351BC 100%)',
  },
];

