import type { CustomQuestPack, ModuleId, Quest } from '../types/curriculum';
import { GENERATED_SEASON_QUESTS } from './generatedSeasons';
import {
  RETIRED_COMPLETED_QUEST_IDS,
  isRetiredCustomPack,
} from './seasons';

// Only active unplayed seasons (Season 3+, 260 quests) are shipped in the online bundle;
// completed Seasons 1 & 2 (120 quests) have been retired.
export const BUILTIN_QUESTS: Quest[] = [...GENERATED_SEASON_QUESTS];

export function mergeQuests(customPacks: CustomQuestPack[]): Quest[] {
  const byId = new Map<string, Quest>();
  for (const q of BUILTIN_QUESTS) {
    if (!RETIRED_COMPLETED_QUEST_IDS.has(q.id)) {
      byId.set(q.id, q);
    }
  }
  for (const pack of customPacks) {
    if (isRetiredCustomPack(pack)) continue;
    for (const q of pack.quests) {
      if (
        q &&
        q.id &&
        q.module &&
        q.kind &&
        !RETIRED_COMPLETED_QUEST_IDS.has(q.id) &&
        !byId.has(q.id)
      ) {
        byId.set(q.id, q);
      }
    }
  }
  return Array.from(byId.values());
}

export interface IslandModuleMeta {
  id: ModuleId;
  titleIt: string;
  titleZh: string;
  descIt: string;
  image: string;
  accentColor: string;
}

export const ISLAND_MODULES: IslandModuleMeta[] = [
  {
    id: 'fumetti',
    titleIt: 'Piazza dei Fumetti & Segreti',
    titleZh: '动漫分镜与社交侦探（语用专项）',
    descIt: 'Ordina i fumetti, scopri i significati nascosti e le metafore divertenti.',
    image: './assets/island_comics.svg',
    accentColor: '#DF7A5E',
  },
  {
    id: 'parole',
    titleIt: 'Atelier delle Parole',
    titleZh: '折纸词库与连贯故事工坊',
    descIt: 'Trova parole ricche, categorie e metti in fila storie come origami.',
    image: './assets/island_origami.svg',
    accentColor: '#2A8C82',
  },
  {
    id: 'faro',
    titleIt: 'Faro delle Storie e dei Numeri',
    titleZh: '灯塔精读与图解数学应用题',
    descIt: 'Leggi storie con indizi cliccabili e trasforma i problemi in barre visive.',
    image: './assets/island_lighthouse.svg',
    accentColor: '#D89D2B',
  },
  {
    id: 'voce',
    titleIt: 'Albero dei Sussurri',
    titleZh: '晚风树洞轻表达（零评分）',
    descIt: 'Un angolo sereno per raccontare un’idea a voce o con le carte.',
    image: './assets/island_treehole.svg',
    accentColor: '#5B9A74',
  },
];
