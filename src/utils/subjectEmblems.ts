import type { SchoolSubject } from '../types/curriculum';

export type EmblemSubjectKey = 'antologia' | 'epica' | 'storia' | 'scienze' | 'isola';

export interface SubjectEmblemMeta {
  key: EmblemSubjectKey;
  src: string;
  labelIt: string;
  labelZh: string;
  icon: string;
  accent: string;
  pillBg: string;
}

const SUBJECT_EMBLEMS: Record<EmblemSubjectKey, SubjectEmblemMeta> = {
  antologia: {
    key: 'antologia',
    src: './assets/world3d/emblem_antologia.webp',
    labelIt: 'Antologia',
    labelZh: '文学阅读',
    icon: '📖',
    accent: '#7C4DFF',
    pillBg: 'linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%)',
  },
  epica: {
    key: 'epica',
    src: './assets/world3d/emblem_epica.webp',
    labelIt: 'Epica',
    labelZh: '史诗神话',
    icon: '⛵',
    accent: '#D97706',
    pillBg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)',
  },
  storia: {
    key: 'storia',
    src: './assets/world3d/emblem_storia.webp',
    labelIt: 'Storia',
    labelZh: '历史脉络',
    icon: '🏰',
    accent: '#7E22CE',
    pillBg: 'linear-gradient(135deg, #A855F7 0%, #7E22CE 100%)',
  },
  scienze: {
    key: 'scienze',
    src: './assets/world3d/emblem_scienze.webp',
    labelIt: 'Scienze',
    labelZh: '自然科学',
    icon: '🧪',
    accent: '#059669',
    pillBg: 'linear-gradient(135deg, #10B981 0%, #0D9488 100%)',
  },
  isola: {
    key: 'isola',
    src: './assets/world3d/emblem_isola.webp',
    labelIt: 'Isola di Carta',
    labelZh: '折纸小岛',
    icon: '🏮',
    accent: '#18A4E0',
    pillBg: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
  },
};

export function getSubjectMeta(
  schoolSubject?: SchoolSubject,
  sceneId?: string
): SubjectEmblemMeta {
  if (schoolSubject && SUBJECT_EMBLEMS[schoolSubject]) {
    return SUBJECT_EMBLEMS[schoolSubject];
  }
  switch (sceneId) {
    case 'scene_antologia_book':
      return SUBJECT_EMBLEMS.antologia;
    case 'scene_epica_ship':
      return SUBJECT_EMBLEMS.epica;
    case 'scene_storia_castle':
      return SUBJECT_EMBLEMS.storia;
    case 'scene_scienze_lab':
      return SUBJECT_EMBLEMS.scienze;
    default:
      return SUBJECT_EMBLEMS.isola;
  }
}
