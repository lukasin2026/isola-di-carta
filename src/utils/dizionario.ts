import { GENERATED_SEASON_QUESTS } from '../data/generatedSeasons';
import { DIZIONARIO_BASE } from '../data/dizionarioBase';
import type { DizionarioEntry } from '../data/dizionarioBase';
import type { Quest, SchoolSubject } from '../types/curriculum';

export type { DizionarioEntry } from '../data/dizionarioBase';

const LETTER_RE = /[a-zA-ZÀ-ÿ0-9]/;

export function normalizeLookup(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

let cachedGlobal: DizionarioEntry[] | null = null;
let cachedFormMap: Map<string, DizionarioEntry> | null = null;

function mergeForms(a?: string[], b?: string[]): string[] | undefined {
  const set = new Set<string>();
  for (const x of a ?? []) {
    const t = x.trim();
    if (t) set.add(t);
  }
  for (const x of b ?? []) {
    const t = x.trim();
    if (t) set.add(t);
  }
  return set.size > 0 ? Array.from(set) : undefined;
}

function defaultSimpleIt(zh: string, subject?: SchoolSubject): string {
  switch (subject) {
    case 'antologia':
      return `Parola chiave di Antologia (${zh}).`;
    case 'epica':
      return `Parola chiave dei poemi epici (${zh}).`;
    case 'storia':
      return `Parola utile per studiare Storia (${zh}).`;
    case 'scienze':
      return `Termine scientifico da ricordare (${zh}).`;
    default:
      return 'Espressione utile in questo racconto o esercizio.';
  }
}

export function getGlobalDizionario(): DizionarioEntry[] {
  if (cachedGlobal) return cachedGlobal;

  const byKey = new Map<string, DizionarioEntry>();

  const upsert = (entry: DizionarioEntry, overwriteSimpleIfShorter = false) => {
    const key = entry.it.trim().toLowerCase();
    if (!key) return;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, {
        ...entry,
        it: entry.it.trim(),
        zh: entry.zh.trim(),
        simpleIt: entry.simpleIt.trim(),
        forms: mergeForms(entry.forms),
      });
      return;
    }
    const useNewSimple =
      overwriteSimpleIfShorter &&
      entry.simpleIt.trim().length > prev.simpleIt.trim().length;
    byKey.set(key, {
      ...prev,
      zh: prev.zh || entry.zh.trim(),
      simpleIt: useNewSimple ? entry.simpleIt.trim() : prev.simpleIt,
      category: prev.category ?? entry.category,
      forms: mergeForms(prev.forms, entry.forms),
    });
  };

  // 1. Authoritative termGlossary entries across all 260 active quests
  for (const q of GENERATED_SEASON_QUESTS) {
    for (const tg of q.termGlossary ?? []) {
      upsert({
        it: tg.it,
        zh: tg.zh,
        simpleIt: tg.simpleIt,
        category: q.schoolSubject ?? 'generale',
      });
    }
  }

  // 2. Curated Prima Media hard-word dictionary with inflected forms
  for (const base of DIZIONARIO_BASE) {
    upsert(base, true);
  }

  // 3. Quest inlineGloss & hint.keyWords
  for (const q of GENERATED_SEASON_QUESTS) {
    if (q.kind === 'reading_comprehension') {
      for (const [k, zh] of Object.entries(q.inlineGloss ?? {})) {
        upsert({
          it: k,
          zh,
          simpleIt: defaultSimpleIt(zh, q.schoolSubject),
          category: q.schoolSubject ?? 'generale',
        });
      }
    }
    for (const kw of q.hint?.keyWords ?? []) {
      upsert({
        it: kw.it,
        zh: kw.zh,
        simpleIt: defaultSimpleIt(kw.zh, q.schoolSubject),
        category: q.schoolSubject ?? 'generale',
      });
    }
  }

  cachedGlobal = Array.from(byKey.values());
  return cachedGlobal;
}

function getScanMap(): Map<string, DizionarioEntry> {
  if (cachedFormMap) return cachedFormMap;
  const map = new Map<string, DizionarioEntry>();
  const global = getGlobalDizionario();

  // Prioritize base curated entries + termGlossary entries (skip very generic hint phrases)
  const addKey = (surface: string, entry: DizionarioEntry) => {
    const clean = surface.trim().toLowerCase();
    // Skip ultra-short tokens or long multi-word sentences (> 3 words)
    if (clean.length < 3 || clean.split(/\s+/).length > 3) return;
    if (!map.has(clean)) {
      map.set(clean, entry);
    }
  };

  for (const entry of DIZIONARIO_BASE) {
    const canonical =
      global.find((g) => g.it.toLowerCase() === entry.it.toLowerCase()) ?? entry;
    addKey(entry.it, canonical);
    for (const f of entry.forms ?? []) addKey(f, canonical);
  }

  for (const q of GENERATED_SEASON_QUESTS) {
    for (const tg of q.termGlossary ?? []) {
      const canonical =
        global.find((g) => g.it.toLowerCase() === tg.it.toLowerCase()) ?? {
          ...tg,
          category: q.schoolSubject ?? 'generale',
        };
      addKey(tg.it, canonical);
    }
  }

  cachedFormMap = map;
  return map;
}

export function extractQuestItalianText(quest: Quest): string {
  const parts: string[] = [quest.titleIt, quest.ruleIt, quest.exampleNoteIt];
  if (quest.mappaLampo) {
    parts.push(quest.mappaLampo.titleIt, quest.mappaLampo.takeawayIt);
    for (const n of quest.mappaLampo.nodes) {
      parts.push(n.labelIt, n.detailIt);
    }
  }
  switch (quest.kind) {
    case 'reading_comprehension':
      parts.push(...quest.storyCardsIt);
      for (const q of quest.questions) {
        parts.push(q.questionIt, ...q.options.map((o) => o.textIt));
      }
      break;
    case 'math_word_problem':
      parts.push(quest.fullProblemIt, quest.questionIt, ...quest.clauses.map((c) => c.textIt));
      break;
    case 'comic_sequence':
      parts.push(quest.instructionIt, ...quest.panels.map((p) => p.textIt));
      break;
    case 'implicit_meaning':
    case 'metaphor':
    case 'social_situation':
      parts.push(
        quest.storySetupIt,
        quest.dialogueOrPhraseIt,
        quest.questionIt,
        quest.literalVisualLabelIt ?? '',
        quest.realMeaningLabelIt ?? '',
        ...quest.options.map((o) => o.textIt)
      );
      break;
    case 'lexical_naming':
    case 'synonyms':
      parts.push(
        quest.promptIt,
        quest.sentenceFrameIt,
        ...quest.visualTagsIt,
        ...quest.options.map((o) => o.textIt)
      );
      break;
    case 'narrative_order':
      parts.push(
        quest.instructionIt,
        ...quest.steps.map((s) => `${s.connectorIt} ${s.textIt}`)
      );
      break;
    case 'concept_match':
      parts.push(
        quest.instructionIt,
        ...quest.items.map((it) => it.leftIt),
        ...quest.targets.map((t) => `${t.labelIt} ${t.subLabelIt ?? ''}`)
      );
      break;
    case 'oral_expression':
      parts.push(
        quest.promptIt,
        quest.modelAnswerIt,
        ...quest.starterChipsIt,
        ...quest.stickerFallbackOptionsIt,
        ...(quest.oralPrepKeywordsIt?.map((k) => k.termIt) ?? [])
      );
      break;
  }
  return parts.filter(Boolean).join(' ');
}

function hasWordBoundaryMatch(text: string, needle: string): boolean {
  const lowerText = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  let from = 0;
  while (from <= lowerText.length - lowerNeedle.length) {
    const idx = lowerText.indexOf(lowerNeedle, from);
    if (idx === -1) return false;
    const prev = idx > 0 ? lowerText[idx - 1] : '';
    const next =
      idx + lowerNeedle.length < lowerText.length
        ? lowerText[idx + lowerNeedle.length]
        : '';
    if ((!prev || !LETTER_RE.test(prev)) && (!next || !LETTER_RE.test(next))) {
      return true;
    }
    from = idx + 1;
  }
  return false;
}

export interface QuestDictionaryBundle {
  questEntries: DizionarioEntry[];
  inlineEntries: DizionarioEntry[];
  allEntries: DizionarioEntry[];
}

export function buildQuestDictionary(quest: Quest): QuestDictionaryBundle {
  const allEntries = getGlobalDizionario();
  const globalByKey = new Map<string, DizionarioEntry>();
  for (const e of allEntries) {
    globalByKey.set(e.it.trim().toLowerCase(), e);
  }

  const questMap = new Map<string, DizionarioEntry>();
  const coreKeys: string[] = [];

  const addCore = (entry: DizionarioEntry) => {
    const key = entry.it.trim().toLowerCase();
    if (!key) return;
    if (!questMap.has(key)) {
      const globalMatch = globalByKey.get(key);
      questMap.set(key, {
        ...entry,
        forms: mergeForms(globalMatch?.forms, entry.forms),
        category: entry.category ?? globalMatch?.category ?? quest.schoolSubject ?? 'generale',
        isCoreTerm: true,
      });
      coreKeys.push(key);
    }
  };

  // 1. Core terms from this quest
  for (const tg of quest.termGlossary ?? []) {
    addCore({
      it: tg.it,
      zh: tg.zh,
      simpleIt: tg.simpleIt,
      category: quest.schoolSubject ?? 'generale',
    });
  }
  if (quest.kind === 'reading_comprehension') {
    for (const [word, zh] of Object.entries(quest.inlineGloss ?? {})) {
      const gm = globalByKey.get(word.trim().toLowerCase());
      addCore({
        it: word,
        zh,
        simpleIt: gm?.simpleIt ?? defaultSimpleIt(zh, quest.schoolSubject),
        category: quest.schoolSubject ?? 'generale',
      });
    }
  }
  if (quest.kind === 'oral_expression') {
    for (const kw of quest.oralPrepKeywordsIt ?? []) {
      const gm = globalByKey.get(kw.termIt.trim().toLowerCase());
      addCore({
        it: kw.termIt,
        zh: kw.cueZh,
        simpleIt: gm?.simpleIt ?? defaultSimpleIt(kw.cueZh, quest.schoolSubject),
        category: quest.schoolSubject ?? 'generale',
      });
    }
  }
  for (const kw of quest.hint?.keyWords ?? []) {
    const gm = globalByKey.get(kw.it.trim().toLowerCase());
    addCore({
      it: kw.it,
      zh: kw.zh,
      simpleIt: gm?.simpleIt ?? defaultSimpleIt(kw.zh, quest.schoolSubject),
      category: quest.schoolSubject ?? 'generale',
    });
  }

  // 2. Auto-match additional hard words across all Italian quest text (including answer options)
  const fullText = extractQuestItalianText(quest);
  const scanMap = getScanMap();
  const extraMatches: DizionarioEntry[] = [];
  const seenExtras = new Set<string>();

  for (const [surface, entry] of scanMap.entries()) {
    const baseKey = entry.it.trim().toLowerCase();
    if (questMap.has(baseKey) || seenExtras.has(baseKey)) continue;
    if (hasWordBoundaryMatch(fullText, surface)) {
      seenExtras.add(baseKey);
      extraMatches.push({
        ...entry,
        isCoreTerm: false,
      });
    }
  }

  const questEntries = [
    ...coreKeys.map((k) => questMap.get(k)!),
    ...extraMatches,
  ];

  // Inline underlined entries prioritize quest termGlossary + inlineGloss + matched extras (capped at 12)
  const inlineMap = new Map<string, DizionarioEntry>();
  for (const tg of quest.termGlossary ?? []) {
    const k = tg.it.trim().toLowerCase();
    const gm = globalByKey.get(k);
    inlineMap.set(k, {
      ...tg,
      forms: gm?.forms,
      category: quest.schoolSubject ?? 'generale',
      isCoreTerm: true,
    });
  }
  if (quest.kind === 'reading_comprehension') {
    for (const [word, zh] of Object.entries(quest.inlineGloss ?? {})) {
      const k = word.trim().toLowerCase();
      if (!inlineMap.has(k)) {
        const gm = globalByKey.get(k);
        inlineMap.set(k, {
          it: word,
          zh,
          simpleIt: gm?.simpleIt ?? defaultSimpleIt(zh, quest.schoolSubject),
          forms: gm?.forms,
          category: quest.schoolSubject ?? 'generale',
          isCoreTerm: true,
        });
      }
    }
  }
  for (const ex of extraMatches) {
    if (inlineMap.size >= 12) break;
    const k = ex.it.trim().toLowerCase();
    if (!inlineMap.has(k)) {
      inlineMap.set(k, ex);
    }
  }

  return {
    questEntries,
    inlineEntries: Array.from(inlineMap.values()),
    allEntries,
  };
}

export function searchDizionario(
  entries: DizionarioEntry[],
  query: string
): DizionarioEntry[] {
  const q = normalizeLookup(query);
  if (!q) return entries;
  return entries.filter((e) => {
    if (normalizeLookup(e.it).includes(q)) return true;
    if (e.zh.toLowerCase().includes(query.trim().toLowerCase())) return true;
    if (normalizeLookup(e.simpleIt).includes(q)) return true;
    if ((e.forms ?? []).some((f) => normalizeLookup(f).includes(q))) return true;
    return false;
  });
}
