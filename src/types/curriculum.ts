export type ModuleId = 'fumetti' | 'parole' | 'faro' | 'voce';
export type Level = 'L1' | 'L2' | 'L3';

export type SubSkill =
  | 'comic_sequence'
  | 'implicit_meaning'
  | 'metaphor'
  | 'social_situation'
  | 'lexical_naming'
  | 'synonyms'
  | 'narrative_order'
  | 'concept_match'
  | 'math_word_problem'
  | 'reading_comprehension'
  | 'oral_expression';

export type SchoolSubject = 'antologia' | 'epica' | 'storia' | 'scienze';

export interface TermGlossaryEntry {
  it: string;
  zh: string;
  simpleIt: string;
}

export interface MappaLampoNode {
  icon: string;
  labelIt: string;
  labelZh: string;
  detailIt: string;
}

export interface MappaLampo {
  titleIt: string;
  titleZh: string;
  subject: SchoolSubject;
  unitTagZh: string;
  nodes: MappaLampoNode[];
  takeawayIt: string;
  takeawayZh: string;
}

export interface AcademicQuestFields {
  schoolSubject?: SchoolSubject;
  unitTagZh?: string;
  mappaLampo?: MappaLampo;
  termGlossary?: TermGlossaryEntry[];
}

export type MoodOption = 'serena' | 'curiosa' | 'stanca';

export interface BilingualHint {
  zhSummary: string;
  keyWords: Array<{ it: string; zh: string; note?: string }>;
  clueIt: string;
}

export interface ComicPanelItem {
  id: string;
  speaker: string;
  textIt: string;
  poseCueIt: string;
  gazeCue: 'left' | 'right' | 'together' | 'thinking';
  emotion: 'happy' | 'curious' | 'surprised' | 'shy' | 'calm';
}

export interface FumettiSequenceQuest extends AcademicQuestFields {
  id: string;
  module: 'fumetti';
  kind: 'comic_sequence';
  subSkill: 'comic_sequence';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  instructionIt: string;
  panels: ComicPanelItem[];
  correctOrder: string[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface ChoiceOption {
  id: string;
  textIt: string;
  gentleNudgeIt: string;
  isCorrect: boolean;
}

export interface FumettiChoiceQuest extends AcademicQuestFields {
  id: string;
  module: 'fumetti';
  kind: 'implicit_meaning' | 'metaphor' | 'social_situation';
  subSkill: 'implicit_meaning' | 'metaphor' | 'social_situation';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  storySetupIt: string;
  dialogueOrPhraseIt: string;
  literalVisualLabelIt?: string;
  realMeaningLabelIt?: string;
  questionIt: string;
  options: ChoiceOption[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface ParoleChoiceQuest extends AcademicQuestFields {
  id: string;
  module: 'parole';
  kind: 'lexical_naming' | 'synonyms';
  subSkill: 'lexical_naming' | 'synonyms';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  promptIt: string;
  targetWordIt?: string;
  sentenceFrameIt: string;
  visualTagsIt: string[];
  options: ChoiceOption[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface NarrativeStep {
  id: string;
  connectorIt: string;
  textIt: string;
  visualTagIt: string;
}

export interface ParoleNarrativeQuest extends AcademicQuestFields {
  id: string;
  module: 'parole';
  kind: 'narrative_order';
  subSkill: 'narrative_order';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  instructionIt: string;
  steps: NarrativeStep[];
  correctOrder: string[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface ConceptMatchPair {
  id: string;
  leftIt: string;
  leftIcon: string;
  rightId: string;
  gentleNudgeIt: string;
}

export interface ConceptMatchTarget {
  id: string;
  labelIt: string;
  subLabelIt?: string;
  icon: string;
  color?: 'teal' | 'coral' | 'marigold' | 'sage' | 'indigo';
}

export interface ParoleConceptMatchQuest extends AcademicQuestFields {
  id: string;
  module: 'parole';
  kind: 'concept_match';
  subSkill: 'concept_match';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  instructionIt: string;
  mode: 'pair' | 'classify';
  items: ConceptMatchPair[];
  targets: ConceptMatchTarget[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface MathClause {
  id: string;
  textIt: string;
  isKeyClue: boolean;
  barLabelIt?: string;
  barValue?: number;
  barColor?: 'teal' | 'coral' | 'marigold' | 'sage';
}

export interface FaroMathQuest extends AcademicQuestFields {
  id: string;
  module: 'faro';
  kind: 'math_word_problem';
  subSkill: 'math_word_problem';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  fullProblemIt: string;
  clauses: MathClause[];
  questionIt: string;
  operationChoices: Array<{
    id: string;
    labelIt: string;
    symbol: '+' | '-' | '×' | '÷';
    isCorrect: boolean;
    gentleNudgeIt: string;
  }>;
  correctAnswer: number;
  unitIt: string;
  numberChoices: number[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface ReadingQuestion {
  id: string;
  questionIt: string;
  evidenceCardIndex: number;
  evidenceQuoteIt: string;
  options: ChoiceOption[];
}

export interface FaroReadingQuest extends AcademicQuestFields {
  id: string;
  module: 'faro';
  kind: 'reading_comprehension';
  subSkill: 'reading_comprehension';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  storyCardsIt: string[];
  inlineGloss: Record<string, string>;
  questions: ReadingQuestion[];
  celebrationIt: string;
  hint: BilingualHint;
}

export interface VoceQuest extends AcademicQuestFields {
  id: string;
  module: 'voce';
  kind: 'oral_expression';
  subSkill: 'oral_expression';
  level: Level;
  titleIt: string;
  titleZh: string;
  sceneId: string;
  ruleIt: string;
  ruleZh: string;
  exampleNoteIt: string;
  promptIt: string;
  starterChipsIt: string[];
  oralPrepKeywordsIt?: Array<{ termIt: string; cueZh: string }>;
  modelAnswerIt: string;
  stickerFallbackOptionsIt: string[];
  celebrationIt: string;
  hint: BilingualHint;
}

export type Quest =
  | FumettiSequenceQuest
  | FumettiChoiceQuest
  | ParoleChoiceQuest
  | ParoleNarrativeQuest
  | ParoleConceptMatchQuest
  | FaroMathQuest
  | FaroReadingQuest
  | VoceQuest;

export interface AttemptRecord {
  id: string;
  sessionId: string;
  timestamp: string;
  module: ModuleId;
  subSkill: SubSkill;
  questId: string;
  questTitleIt: string;
  level: Level;
  schoolSubject?: SchoolSubject;
  firstTrySuccess: boolean;
  attemptCount: number;
  usedChineseHint: boolean;
  owlHelpClicks?: number;
  ttsReplays: number;
  thinkingTimeMs: number;
  durationMs: number;
  completed: boolean;
  errorNotes?: string;
  isDemo?: boolean;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  endedAt: string;
  moodBefore?: MoodOption;
  questsCompleted: number;
  modulesVisited: ModuleId[];
  totalDurationMs: number;
  unlockedCharmId?: string;
  isDemo?: boolean;
}

export interface VoiceClipRecord {
  id: string;
  questId: string;
  questTitleIt: string;
  createdAt: string;
  durationSec: number;
  mode: 'audio' | 'sticker';
  selectedText?: string;
  mimeType?: string;
  audioBase64?: string;
  synced: boolean;
  isDemo?: boolean;
}

export type SyncQueueItem =
  | { id: string; kind: 'attempt'; createdAt: string; data: AttemptRecord }
  | { id: string; kind: 'session'; createdAt: string; data: SessionRecord }
  | { id: string; kind: 'voice'; createdAt: string; data: VoiceClipRecord };

export interface CloudSeasonWorldDef {
  id: string;
  worldNumber: number;
  titleIt: string;
  titleZh: string;
  subtitleZh: string;
  icon: string;
  tintHex: string;
  questIds: string[];
}

export interface CloudSeasonTierDef {
  tierNumber: number;
  titleZh: string;
  badge: string;
  anchorPercent: number;
}

export interface CustomQuestPack {
  packId: string;
  packName: string;
  createdAt: string;
  focusNotesZh?: string;
  seasonMeta?: {
    seasonId: string;
    seasonNumber: number;
    isCapstone?: boolean;
    titleIt: string;
    titleZh: string;
    subtitleZh: string;
    badgeIcon: string;
    themeAccentHex: string;
    worlds?: CloudSeasonWorldDef[];
    tiers?: CloudSeasonTierDef[];
  };
  quests: Quest[];
}

export interface StudioPlacement {
  uid: string;
  charmId: string;
  xPercent: number;
  yPercent: number;
  scale: number;
}

export interface StudioCanvasState {
  backgroundId: 'meadow' | 'atelier' | 'lagoon';
  placements: StudioPlacement[];
}

export interface UserProfile {
  childName: string;
  unlockedCharmIds: string[];
  completedQuestIds: string[];
  streakDays: number;
  lastActiveDate: string;
  lastMood?: MoodOption;
  totalQuestsCompleted: number;
}

export type BgmVolumePreset = 'soft' | 'medium';
export type VoiceEngineMode = 'neural_pack' | 'browser' | 'openai_compatible';
export type SpeakTone = 'warm' | 'cheerful' | 'gentle' | 'story';

export interface ParentSettings {
  pinCode: string;
  difficultyMode: 'auto' | Level;
  ttsRate: 0.78 | 0.88;
  dailyGoal: 2 | 3 | 4;
  bgmEnabled: boolean;
  bgmVolume?: BgmVolumePreset;
  voiceEngine?: VoiceEngineMode;
  preferredItVoiceName?: string;
  preferredZhVoiceName?: string;
  aiTtsApiUrl?: string;
  aiTtsApiKey?: string;
  aiTtsModel?: string;
  aiTtsVoice?: string;
  appsScriptUrl: string;
  syncToken: string;
  lastSyncAt?: string;
  lastSyncStatus?: string;
}

export interface DomainMetric {
  subSkill: SubSkill;
  labelZh: string;
  labelIt: string;
  welcomedBaseline: string;
  totalAttempts: number;
  firstTryRate: number;
  chineseHintRate: number;
  owlHelpRate: number;
  totalOwlClicks: number;
  avgThinkingTimeMs: number;
  avgTtsReplays: number;
  recommendedLevel: Level;
  masteryScore: number;
  trend: 'up' | 'steady' | 'needs_support';
}

export interface SchoolSubjectMetric {
  subject: SchoolSubject;
  labelIt: string;
  labelZh: string;
  icon: string;
  accentColor: string;
  totalQuests: number;
  completedQuests: number;
  totalAttempts: number;
  firstTryRate: number;
  chineseHintRate: number;
  avgThinkingTimeMs: number;
  masteryScore: number;
  focusUnitZh?: string;
}

export interface NextPlanRecommendation {
  generatedAt: string;
  strengthsZh: string[];
  priorityTargetsZh: Array<{
    subSkill: SubSkill;
    titleZh: string;
    reasonZh: string;
    actionPlanZh: string;
    suggestedLevel: Level;
  }>;
  weeklySummaryZh: string;
}

export interface QuestCatalogItem {
  id: string;
  module: ModuleId;
  subSkill: SubSkill;
  level: Level;
  schoolSubject?: SchoolSubject;
  titleIt: string;
  titleZh: string;
}

export type PlaySessionEventType =
  | 'session_started'
  | 'session_paused'
  | 'session_resumed'
  | 'session_idle'
  | 'session_ended';

export interface PlaySessionEventPayload {
  event: PlaySessionEventType;
  reason: string;
  sessionId: string;
  startedAt: string;
  lastActivityAt: string;
  endedAt?: string;
  questsInSession: number;
  triggerEmailNow?: boolean;
  catalog?: QuestCatalogItem[];
}

export interface PlayMonitorState {
  startedAt?: string;
  lastActivityAt?: string;
  questsInSession: number;
  lastSignalEvent?: PlaySessionEventType;
  lastSignalAt?: string;
}

export interface EmailReportResult {
  ok: boolean;
  message: string;
  completedToday?: number;
  totalCompleted?: number;
  totalQuests?: number;
  progressPct?: number;
  over80Pct?: boolean;
}

