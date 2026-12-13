import type { Quest, SubSkill } from '../types/curriculum';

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
