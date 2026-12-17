import type {
  CloudSeasonTierDef,
  CloudSeasonWorldDef,
  CustomQuestPack,
  Quest,
} from '../types/curriculum';
import {
  ADVENTURE_WORLDS,
  THEME_TIERS,
  type StageEntry,
  type ThemeTier,
} from './adventureMap';
import { GENERATED_SEASON_PACKS } from './generatedSeasons';

export type AdventureWorldDef = (typeof ADVENTURE_WORLDS)[number];

export interface AdventureSeason {
  id: string;
  seasonNumber: number;
  titleIt: string;
  titleZh: string;
  subtitleZh: string;
  badgeIcon: string;
  themeAccentHex: string;
  worlds: AdventureWorldDef[];
  tiers: ThemeTier[];
  questIds: string[];
}

export const SEASON_2_WORLDS: AdventureWorldDef[] = [
  {
    id: 's2_world_1',
    index: 1,
    titleIt: 'Valle dei Petali',
    titleZh: '花瓣秘语谷',
    subtitleZh: 'L2 基础巩固：生活潜台词、因果排序与树洞开口',
    levelRange: 'L2 核心启航',
    themeColor: '#2A8C82',
    themeSoft: '#E3F4F1',
    themeBorder: 'rgba(42, 140, 130, 0.34)',
    icon: '🌸',
    crestNameIt: 'Sigillo della Valle dei Petali',
    crestNameZh: '花瓣秘语徽章',
    crestIcon: '🌸',
    questIds: [
      's2_fumetti_imp_1',
      's2_parole_nar_1',
      's2_faro_read_1',
      's2_fumetti_soc_1',
      's2_faro_math_1',
      's2_parole_lex_1',
      's2_fumetti_seq_1',
      's2_parole_syn_1',
      's2_fumetti_imp_2',
      's2_voce_1',
    ],
  },
  {
    id: 's2_world_2',
    index: 2,
    titleIt: 'Borgo delle Bolle',
    titleZh: '泡泡云朵镇',
    subtitleZh: 'L2 言外推理：微信号识别、等量乘法与比喻入门',
    levelRange: 'L2 言外突破',
    themeColor: '#E07A5F',
    themeSoft: '#FCEBE6',
    themeBorder: 'rgba(224, 122, 95, 0.34)',
    icon: '🫧',
    crestNameIt: 'Medaglione delle Bolle',
    crestNameZh: '泡泡奇幻徽章',
    crestIcon: '🫧',
    questIds: [
      's2_faro_read_2',
      's2_fumetti_imp_3',
      's2_parole_nar_2',
      's2_fumetti_met_1',
      's2_faro_math_2',
      's2_fumetti_soc_2',
      's2_parole_syn_2',
      's2_faro_read_3',
      's2_fumetti_imp_4',
      's2_voce_2',
    ],
  },
  {
    id: 's2_world_3',
    index: 3,
    titleIt: 'Cascata d’Origami',
    titleZh: '彩纸瀑布湾',
    subtitleZh: 'L2–L3 衔接：四步逻辑排序、平均除法与细节定位',
    levelRange: 'L2–L3 因果衔接',
    themeColor: '#D97706',
    themeSoft: '#FEF3D6',
    themeBorder: 'rgba(217, 119, 6, 0.34)',
    icon: '🪁',
    crestNameIt: 'Coroncina della Cascata',
    crestNameZh: '彩纸飞瀑徽章',
    crestIcon: '🪁',
    questIds: [
      's2_parole_nar_3',
      's2_faro_read_4',
      's2_fumetti_imp_5',
      's2_parole_lex_2',
      's2_fumetti_seq_2',
      's2_faro_math_3',
      's2_fumetti_met_2',
      's2_fumetti_soc_3',
      's2_faro_read_5',
      's2_voce_3',
    ],
  },
  {
    id: 's2_world_4',
    index: 4,
    titleIt: 'Bosco Lucciole',
    titleZh: '萤火蘑菇林',
    subtitleZh: 'L3 双线洞察：情绪区分、时间推演与多人物排查',
    levelRange: 'L3 双线洞察',
    themeColor: '#0F766E',
    themeSoft: '#E2F5F2',
    themeBorder: 'rgba(15, 118, 110, 0.34)',
    icon: '🍄',
    crestNameIt: 'Lanterna delle Lucciole',
    crestNameZh: '萤火森林徽章',
    crestIcon: '🍄',
    questIds: [
      's2_fumetti_imp_6',
      's2_parole_nar_4',
      's2_faro_read_6',
      's2_fumetti_soc_4',
      's2_parole_syn_3',
      's2_faro_math_4',
      's2_fumetti_imp_7',
      's2_parole_nar_5',
      's2_fumetti_seq_3',
      's2_voce_4',
    ],
  },
  {
    id: 's2_world_5',
    index: 5,
    titleIt: 'Torre del Vento',
    titleZh: '海风观测塔',
    subtitleZh: 'L3 精细思辨：问题解决链、信号读图与心算速解',
    levelRange: 'L3 精细思辨',
    themeColor: '#3B82F6',
    themeSoft: '#E7F1FF',
    themeBorder: 'rgba(59, 130, 246, 0.34)',
    icon: '🧭',
    crestNameIt: 'Bussola del Vento',
    crestNameZh: '海风指南针徽章',
    crestIcon: '🧭',
    questIds: [
      's2_faro_read_7',
      's2_fumetti_imp_8',
      's2_parole_lex_3',
      's2_fumetti_met_3',
      's2_parole_nar_6',
      's2_faro_math_5',
      's2_fumetti_soc_5',
      's2_faro_read_8',
      's2_fumetti_imp_9',
      's2_voce_5',
    ],
  },
  {
    id: 's2_world_6',
    index: 6,
    titleIt: 'Regno Meraviglia',
    titleZh: '奇迹星冠殿',
    subtitleZh: 'L3 综合飞跃：全篇线索整合、团体协作与下一季出发',
    levelRange: 'L3 巅峰冲刺',
    themeColor: '#8B5CF6',
    themeSoft: '#EFEAFF',
    themeBorder: 'rgba(139, 92, 246, 0.34)',
    icon: '👑',
    crestNameIt: 'Corona Meraviglia',
    crestNameZh: '奇迹星冠徽章',
    crestIcon: '👑',
    questIds: [
      's2_parole_nar_7',
      's2_fumetti_soc_6',
      's2_faro_read_9',
      's2_parole_syn_4',
      's2_fumetti_seq_4',
      's2_faro_math_6',
      's2_parole_lex_4',
      's2_fumetti_met_4',
      's2_fumetti_imp_10',
      's2_voce_6',
    ],
  },
];

export const SEASON_2_TIERS: ThemeTier[] = [
  {
    id: 'tier_1',
    index: 1,
    titleZh: '花瓣启程园',
    titleIt: 'Giardino dei Petali',
    subtitleZh: 'L2 核心巩固 · 花瓣秘语谷 & 泡泡云朵镇',
    stageRangeLabel: '1–20',
    startStage: 1,
    worldIds: ['s2_world_1', 's2_world_2'],
    accentColor: '#E11D48',
    badgeGradient: 'linear-gradient(180deg, #FF7AA2 0%, #E11D48 100%)',
    anchorXPercent: 19,
  },
  {
    id: 'tier_2',
    index: 2,
    titleZh: '流光探索谷',
    titleIt: 'Valle delle Lucciole',
    subtitleZh: 'L2–L3 因果与洞察 · 彩纸瀑布湾 & 萤火蘑菇林',
    stageRangeLabel: '21–40',
    startStage: 21,
    worldIds: ['s2_world_3', 's2_world_4'],
    accentColor: '#0F766E',
    badgeGradient: 'linear-gradient(180deg, #34D399 0%, #0F766E 100%)',
    anchorXPercent: 50,
  },
  {
    id: 'tier_3',
    index: 3,
    titleZh: '奇迹星冠殿',
    titleIt: 'Regno Meraviglia',
    subtitleZh: 'L3 高阶思辨 · 海风观测塔 & 奇迹星冠殿',
    stageRangeLabel: '41–60',
    startStage: 41,
    worldIds: ['s2_world_5', 's2_world_6'],
    accentColor: '#8B5CF6',
    badgeGradient: 'linear-gradient(180deg, #A97CF8 0%, #6D46C9 100%)',
    anchorXPercent: 81,
  },
];

export const SEASON_1: AdventureSeason = {
  id: 'season_1',
  seasonNumber: 1,
  titleIt: 'Isola dei Sogni',
  titleZh: '第 1 季 · 纸折启程岛',
  subtitleZh: 'L1–L3 首季冒险 60 关（基础构建与首次全图鉴闯关）',
  badgeIcon: '🏝️',
  themeAccentHex: '#F59E0B',
  worlds: ADVENTURE_WORLDS,
  tiers: THEME_TIERS,
  questIds: ADVENTURE_WORLDS.flatMap((w) => w.questIds),
};

export const SEASON_2: AdventureSeason = {
  id: 'season_2',
  seasonNumber: 2,
  titleIt: 'Valle delle Meraviglie',
  titleZh: '第 2 季 · 奇迹花瓣谷',
  subtitleZh: '基于第 1 季诊断定制：强化潜台词 · 叙事排序 · 图文精读 · 心算建模',
  badgeIcon: '🦉',
  themeAccentHex: '#E11D48',
  worlds: SEASON_2_WORLDS,
  tiers: SEASON_2_TIERS,
  questIds: SEASON_2_WORLDS.flatMap((w) => w.questIds),
};

// Completed Seasons 1 & 2 (120/120 confirmed done) are retired from the active
// online catalog so only unplayed Seasons 3+ remain live. Their ID lists are
// kept here strictly as a filter guard to purge stale local/cloud caches.
export const BUILTIN_SEASONS: AdventureSeason[] = [];

export const RETIRED_SEASON_NUMBERS: ReadonlySet<number> = new Set([1, 2]);
export const RETIRED_PACK_IDS: ReadonlySet<string> = new Set([
  'pack_v5_cognitive_boost_10',
  'pack_v6_season1_complete_12',
  'pack_v9_season2_wonder_60',
  'pack_milano_bonus_01',
]);
export const RETIRED_COMPLETED_QUEST_IDS: ReadonlySet<string> = new Set([
  ...SEASON_1.questIds,
  ...SEASON_2.questIds,
]);

export function isRetiredCustomPack(pack: CustomQuestPack): boolean {
  if (RETIRED_PACK_IDS.has(pack.packId)) return true;
  if (pack.seasonMeta && RETIRED_SEASON_NUMBERS.has(pack.seasonMeta.seasonNumber)) return true;
  return (
    pack.quests.length > 0 &&
    pack.quests.every((q) => RETIRED_COMPLETED_QUEST_IDS.has(q.id))
  );
}

const DEFAULT_TIER_COLORS = [
  { accent: '#F59E0B', grad: 'linear-gradient(180deg, #FFB732 0%, #E67E22 100%)', anchor: 19 },
  { accent: '#3B9AE1', grad: 'linear-gradient(180deg, #4CC3FF 0%, #2486D6 100%)', anchor: 50 },
  { accent: '#8B5CF6', grad: 'linear-gradient(180deg, #A97CF8 0%, #6D46C9 100%)', anchor: 81 },
];

const DEFAULT_WORLD_COLORS = [
  { color: '#2A8C82', soft: '#E3F4F1', border: 'rgba(42, 140, 130, 0.34)' },
  { color: '#E07A5F', soft: '#FCEBE6', border: 'rgba(224, 122, 95, 0.34)' },
  { color: '#D97706', soft: '#FEF3D6', border: 'rgba(217, 119, 6, 0.34)' },
  { color: '#0F766E', soft: '#E2F5F2', border: 'rgba(15, 118, 110, 0.34)' },
  { color: '#3B82F6', soft: '#E7F1FF', border: 'rgba(59, 130, 246, 0.34)' },
  { color: '#8B5CF6', soft: '#EFEAFF', border: 'rgba(139, 92, 246, 0.34)' },
];

function mapCloudWorld(
  w: CloudSeasonWorldDef,
  seasonNumber: number,
  idx: number
): AdventureWorldDef {
  const palette = DEFAULT_WORLD_COLORS[idx % DEFAULT_WORLD_COLORS.length];
  const color = w.tintHex || palette.color;
  return {
    id: w.id,
    index: w.worldNumber,
    titleIt: w.titleIt,
    titleZh: w.titleZh,
    subtitleZh: w.subtitleZh,
    levelRange: `第 ${seasonNumber} 季 · W${w.worldNumber}`,
    themeColor: color,
    themeSoft: palette.soft,
    themeBorder: palette.border,
    icon: w.icon || '🌟',
    crestNameIt: `Sigillo ${w.titleIt}`,
    crestNameZh: `${w.titleZh}徽章`,
    crestIcon: w.icon || '🏆',
    questIds: w.questIds,
  };
}

function buildCloudTiers(
  worlds: AdventureWorldDef[],
  cloudTiers?: CloudSeasonTierDef[]
): ThemeTier[] {
  const tierCount = 3;
  const perTier = Math.max(1, Math.ceil(worlds.length / tierCount));
  const result: ThemeTier[] = [];
  let runningStage = 1;

  for (let i = 0; i < tierCount; i++) {
    const slice = worlds.slice(i * perTier, (i + 1) * perTier);
    const tierQuestsCount = slice.reduce((sum, w) => sum + w.questIds.length, 0);
    const startStage = runningStage;
    const endStage = Math.max(startStage, startStage + tierQuestsCount - 1);
    runningStage += tierQuestsCount;

    const custom = cloudTiers?.[i];
    const theme = DEFAULT_TIER_COLORS[i % DEFAULT_TIER_COLORS.length];

    result.push({
      id: (`tier_${i + 1}`) as ThemeTier['id'],
      index: i + 1,
      titleZh: custom?.titleZh ?? slice[0]?.titleZh ?? `第 ${i + 1} 篇章`,
      titleIt: slice[0]?.titleIt ?? `Capitolo ${i + 1}`,
      subtitleZh: slice.map((w) => w.titleZh).join(' & ') || '综合探险篇章',
      stageRangeLabel: `${startStage}–${endStage}`,
      startStage,
      worldIds: slice.map((w) => w.id),
      accentColor: theme.accent,
      badgeGradient: theme.grad,
      anchorXPercent: custom?.anchorPercent ?? theme.anchor,
    });
  }

  return result;
}

export function buildAllSeasons(
  customPacks: CustomQuestPack[],
  allQuests: Quest[]
): AdventureSeason[] {
  const seasonsMap = new Map<string, AdventureSeason>();
  const numberSet = new Set<number>();

  for (const s of BUILTIN_SEASONS) {
    seasonsMap.set(s.id, {
      ...s,
      worlds: s.worlds.map((w) => ({ ...w, questIds: [...w.questIds] })),
      questIds: [...s.questIds],
    });
    numberSet.add(s.seasonNumber);
  }

  const questIdsPresent = new Set(allQuests.map((q) => q.id));

  const byNumberThenDate = (a: CustomQuestPack, b: CustomQuestPack) => {
    const numA = a.seasonMeta?.seasonNumber ?? 999;
    const numB = b.seasonMeta?.seasonNumber ?? 999;
    if (numA !== numB) return numA - numB;
    return a.createdAt.localeCompare(b.createdAt);
  };

  // Bundled auto-generated seasons (src/data/generatedSeasons/season_N.json) take
  // priority over any cloud/custom pack that claims the same season number.
  const sortedPacks = [
    ...[...GENERATED_SEASON_PACKS].sort(byNumberThenDate),
    ...[...customPacks].sort(byNumberThenDate),
  ];

  for (const pack of sortedPacks) {
    if (isRetiredCustomPack(pack)) continue;
    const meta = pack.seasonMeta;
    if (!meta) continue;

    // Retired Seasons 1 & 2 never re-enter active seasons
    if (meta.seasonId === 'season_1' || meta.seasonNumber === 1) continue;
    if (meta.seasonId === 'season_2' || meta.seasonNumber === 2) continue;
    if (seasonsMap.has(meta.seasonId) || numberSet.has(meta.seasonNumber)) continue;

    let worlds: AdventureWorldDef[];
    if (meta.worlds && meta.worlds.length > 0) {
      worlds = meta.worlds.map((w, idx) => mapCloudWorld(w, meta.seasonNumber, idx));
    } else {
      const icons = ['🌱', '🎈', '⛵', '🦊', '🔭', '👑'];
      worlds = [];
      for (let i = 0; i < pack.quests.length; i += 10) {
        const wNum = Math.floor(i / 10) + 1;
        const slice = pack.quests.slice(i, i + 10);
        const palette = DEFAULT_WORLD_COLORS[(wNum - 1) % DEFAULT_WORLD_COLORS.length];
        worlds.push({
          id: `${meta.seasonId}_world_${wNum}`,
          index: wNum,
          titleIt: `${meta.titleIt} ${wNum}`,
          titleZh: `${meta.titleZh}·第${wNum}章`,
          subtitleZh: `云端自动生成 · 第 ${i + 1}–${i + slice.length} 关`,
          levelRange: `S${meta.seasonNumber} · W${wNum}`,
          themeColor: palette.color,
          themeSoft: palette.soft,
          themeBorder: palette.border,
          icon: icons[(wNum - 1) % icons.length],
          crestNameIt: `Sigillo ${wNum}`,
          crestNameZh: `第 ${wNum} 章徽章`,
          crestIcon: icons[(wNum - 1) % icons.length],
          questIds: slice.map((q) => q.id),
        });
      }
    }

    const tiers = buildCloudTiers(worlds, meta.tiers);
    const questIds = worlds
      .flatMap((w) => w.questIds)
      .filter((id) => questIdsPresent.has(id));

    if (questIds.length === 0) continue;

    const season: AdventureSeason = {
      id: meta.seasonId,
      seasonNumber: meta.seasonNumber,
      titleIt: meta.titleIt,
      titleZh: meta.titleZh,
      subtitleZh: meta.subtitleZh,
      badgeIcon: meta.badgeIcon || '🦉',
      themeAccentHex: meta.themeAccentHex || '#F59E0B',
      worlds,
      tiers,
      questIds,
    };

    seasonsMap.set(season.id, season);
    numberSet.add(season.seasonNumber);
  }

  return Array.from(seasonsMap.values()).sort((a, b) => a.seasonNumber - b.seasonNumber);
}

export function getUnassignedBonusQuests(
  seasons: AdventureSeason[],
  allQuests: Quest[]
): Quest[] {
  const assigned = new Set<string>();
  for (const s of seasons) {
    for (const id of s.questIds) assigned.add(id);
  }
  return allQuests.filter((q) => !assigned.has(q.id));
}

export function buildSeasonStageMap(
  season: AdventureSeason,
  allQuests: Quest[],
  extraBonusQuests: Quest[] = []
): {
  stages: StageEntry[];
  bonusQuests: Quest[];
  stageByQuestId: Map<string, StageEntry>;
  worldStagesMap: Map<string, StageEntry[]>;
} {
  const questById = new Map(allQuests.map((q) => [q.id, q]));
  const stages: StageEntry[] = [];
  const stageByQuestId = new Map<string, StageEntry>();
  const worldStagesMap = new Map<string, StageEntry[]>();

  let stageNumber = 1;
  for (const world of season.worlds) {
    const worldEntries: StageEntry[] = [];
    world.questIds.forEach((qid, idx) => {
      const quest = questById.get(qid);
      if (!quest) return;
      const entry: StageEntry = {
        stageNumber,
        worldId: world.id,
        worldIndex: world.index,
        indexInWorld: idx,
        isMilestone: idx === world.questIds.length - 1,
        quest,
      };
      stages.push(entry);
      stageByQuestId.set(qid, entry);
      worldEntries.push(entry);
      stageNumber += 1;
    });
    worldStagesMap.set(world.id, worldEntries);
  }

  return {
    stages,
    bonusQuests: extraBonusQuests,
    stageByQuestId,
    worldStagesMap,
  };
}

export function getSeasonProgress(
  season: AdventureSeason,
  completedQuestIds: string[]
): { done: number; total: number; isAllDone: boolean; percent: number } {
  const completedSet = new Set(completedQuestIds);
  const total = season.questIds.length;
  const done = season.questIds.filter((id) => completedSet.has(id)).length;
  const isAllDone = total > 0 && done === total;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, isAllDone, percent };
}

export function pickDefaultSeason(
  seasons: AdventureSeason[],
  completedQuestIds: string[]
): AdventureSeason {
  if (seasons.length === 0) return SEASON_1;
  const completedSet = new Set(completedQuestIds);
  const firstUnfinished = seasons.find(
    (s) => s.questIds.length > 0 && !s.questIds.every((id) => completedSet.has(id))
  );
  return firstUnfinished ?? seasons[seasons.length - 1];
}
