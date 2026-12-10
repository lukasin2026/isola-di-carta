import type { AttemptRecord, SessionRecord } from '../types/curriculum';

function daysAgoIso(days: number, hour = 17): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export const DEMO_SESSIONS: SessionRecord[] = [
  { id: 'demo_s1', startedAt: daysAgoIso(9), endedAt: daysAgoIso(9), moodBefore: 'curiosa', questsCompleted: 3, modulesVisited: ['parole', 'fumetti', 'faro'], totalDurationMs: 720000, unlockedCharmId: 'charm_boat', isDemo: true },
  { id: 'demo_s2', startedAt: daysAgoIso(7), endedAt: daysAgoIso(7), moodBefore: 'serena', questsCompleted: 3, modulesVisited: ['fumetti', 'faro', 'voce'], totalDurationMs: 680000, unlockedCharmId: 'charm_star', isDemo: true },
  { id: 'demo_s3', startedAt: daysAgoIso(5), endedAt: daysAgoIso(5), moodBefore: 'stanca', questsCompleted: 2, modulesVisited: ['parole', 'fumetti'], totalDurationMs: 540000, unlockedCharmId: 'charm_lotus', isDemo: true },
  { id: 'demo_s4', startedAt: daysAgoIso(3), endedAt: daysAgoIso(3), moodBefore: 'serena', questsCompleted: 3, modulesVisited: ['parole', 'fumetti', 'faro'], totalDurationMs: 760000, unlockedCharmId: 'charm_butterfly', isDemo: true },
  { id: 'demo_s5', startedAt: daysAgoIso(1), endedAt: daysAgoIso(1), moodBefore: 'curiosa', questsCompleted: 3, modulesVisited: ['fumetti', 'faro', 'voce'], totalDurationMs: 700000, unlockedCharmId: 'charm_lantern', isDemo: true },
];

export const DEMO_ATTEMPTS: AttemptRecord[] = [
  { id: 'demo_a1', sessionId: 'demo_s1', timestamp: daysAgoIso(9), module: 'parole', subSkill: 'lexical_naming', questId: 'parole_l1_lex_1', questTitleIt: 'Oggetti dell’artista', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 4800, durationMs: 28000, completed: true, isDemo: true },
  { id: 'demo_a2', sessionId: 'demo_s1', timestamp: daysAgoIso(9), module: 'fumetti', subSkill: 'comic_sequence', questId: 'fumetti_l1_seq_1', questTitleIt: 'La matita smarrita', level: 'L1', firstTrySuccess: false, attemptCount: 2, usedChineseHint: true, ttsReplays: 2, thinkingTimeMs: 9200, durationMs: 49000, completed: true, errorNotes: 'Swapped panel 2 & 3 initially', isDemo: true },
  { id: 'demo_a3', sessionId: 'demo_s1', timestamp: daysAgoIso(9), module: 'faro', subSkill: 'math_word_problem', questId: 'faro_l1_math_1', questTitleIt: 'Le gru di carta per le amiche', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 4100, durationMs: 32000, completed: true, isDemo: true },

  { id: 'demo_a4', sessionId: 'demo_s2', timestamp: daysAgoIso(7), module: 'fumetti', subSkill: 'implicit_meaning', questId: 'fumetti_l1_imp_1', questTitleIt: 'L’ombrello sul tavolo', level: 'L1', firstTrySuccess: false, attemptCount: 2, usedChineseHint: true, ttsReplays: 2, thinkingTimeMs: 8500, durationMs: 44000, completed: true, errorNotes: 'Literal sky answer on try 1', isDemo: true },
  { id: 'demo_a5', sessionId: 'demo_s2', timestamp: daysAgoIso(7), module: 'faro', subSkill: 'reading_comprehension', questId: 'faro_l1_read_1', questTitleIt: 'Il laboratorio del sabato', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: true, ttsReplays: 2, thinkingTimeMs: 7400, durationMs: 56000, completed: true, isDemo: true },
  { id: 'demo_a6', sessionId: 'demo_s2', timestamp: daysAgoIso(7), module: 'voce', subSkill: 'oral_expression', questId: 'voce_l1_1', questTitleIt: 'Il mio colore preferito', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 6200, durationMs: 38000, completed: true, isDemo: true },

  { id: 'demo_a7', sessionId: 'demo_s3', timestamp: daysAgoIso(5), module: 'parole', subSkill: 'synonyms', questId: 'parole_l1_syn_1', questTitleIt: 'Parole più ricche: Felice', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 5100, durationMs: 29000, completed: true, isDemo: true },
  { id: 'demo_a8', sessionId: 'demo_s3', timestamp: daysAgoIso(5), module: 'fumetti', subSkill: 'metaphor', questId: 'fumetti_l1_met_1', questTitleIt: 'Una lumaca al mattino', level: 'L1', firstTrySuccess: false, attemptCount: 2, usedChineseHint: true, ttsReplays: 1, thinkingTimeMs: 7900, durationMs: 42000, completed: true, errorNotes: 'Literal shell distraction', isDemo: true },

  { id: 'demo_a9', sessionId: 'demo_s4', timestamp: daysAgoIso(3), module: 'parole', subSkill: 'narrative_order', questId: 'parole_l1_nar_1', questTitleIt: 'Nasce una gru di carta', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 4600, durationMs: 31000, completed: true, isDemo: true },
  { id: 'demo_a10', sessionId: 'demo_s4', timestamp: daysAgoIso(3), module: 'fumetti', subSkill: 'comic_sequence', questId: 'fumetti_l2_seq_1', questTitleIt: 'Il biglietto per il museo', level: 'L2', firstTrySuccess: true, attemptCount: 1, usedChineseHint: true, ttsReplays: 1, thinkingTimeMs: 6800, durationMs: 46000, completed: true, isDemo: true },
  { id: 'demo_a11', sessionId: 'demo_s4', timestamp: daysAgoIso(3), module: 'fumetti', subSkill: 'social_situation', questId: 'fumetti_l1_soc_1', questTitleIt: 'Entrare al tavolo di origami', level: 'L1', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 5300, durationMs: 33000, completed: true, isDemo: true },

  { id: 'demo_a12', sessionId: 'demo_s5', timestamp: daysAgoIso(1), module: 'fumetti', subSkill: 'metaphor', questId: 'fumetti_l2_met_1', questTitleIt: 'La testa fra le nuvole', level: 'L2', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 5900, durationMs: 37000, completed: true, isDemo: true },
  { id: 'demo_a13', sessionId: 'demo_s5', timestamp: daysAgoIso(1), module: 'faro', subSkill: 'math_word_problem', questId: 'faro_l2_math_1', questTitleIt: 'Le corsie della piscina', level: 'L2', firstTrySuccess: true, attemptCount: 1, usedChineseHint: false, ttsReplays: 1, thinkingTimeMs: 3800, durationMs: 26000, completed: true, isDemo: true },
  { id: 'demo_a14', sessionId: 'demo_s5', timestamp: daysAgoIso(1), module: 'faro', subSkill: 'reading_comprehension', questId: 'faro_l2_read_1', questTitleIt: 'La gara delle barchette', level: 'L2', firstTrySuccess: false, attemptCount: 2, usedChineseHint: true, ttsReplays: 2, thinkingTimeMs: 8800, durationMs: 52000, completed: true, errorNotes: 'Inferential character question', isDemo: true },
];
