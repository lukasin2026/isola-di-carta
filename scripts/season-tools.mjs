#!/usr/bin/env node
/**
 * Season tooling for the auto-curriculum pipeline (see AUTOMATION.md).
 *
 *   node scripts/season-tools.mjs manifest                 # JSON of every season (built-in + generated)
 *   node scripts/season-tools.mjs validate <pack.json>     # strict schema + pedagogy checks, exit 1 on error
 *   node scripts/season-tools.mjs validate-all             # validate all generated seasons + cross-season checks
 *   node scripts/season-tools.mjs sync-gas                 # update BUILTIN_QUEST_CATALOG in Code.template.gs
 *   node scripts/season-tools.mjs merge <out.json> <meta.json> <parts...>
 *                                                         # merge quest arrays + seasonMeta into one pack
 *
 * The manifest loads the real TypeScript data modules through Vite's SSR loader,
 * so it always reflects exactly what the app bundles.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function loadAppData() {
  const { createServer } = await import('vite');
  const server = await createServer({
    root: ROOT,
    logLevel: 'error',
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const registry = await server.ssrLoadModule('/src/data/questRegistry.ts');
    const seasonsMod = await server.ssrLoadModule('/src/data/seasons.ts');
    const allQuests = registry.mergeQuests([]);
    const seasons = seasonsMod.buildAllSeasons([], allQuests);
    return { allQuests, seasons };
  } finally {
    await server.close();
  }
}

async function cmdManifest() {
  const { allQuests, seasons } = await loadAppData();
  const byId = new Map(allQuests.map((q) => [q.id, q]));
  const out = {
    generatedAt: new Date().toISOString(),
    totalQuests: allQuests.length,
    seasons: seasons.map((s) => ({
      id: s.id,
      seasonNumber: s.seasonNumber,
      titleIt: s.titleIt,
      titleZh: s.titleZh,
      subtitleZh: s.subtitleZh,
      questIds: s.questIds,
      quests: s.questIds.map((id) => {
        const q = byId.get(id);
        return q
          ? {
              id,
              module: q.module,
              subSkill: q.subSkill,
              level: q.level,
              schoolSubject: q.schoolSubject ?? null,
              unitTagZh: q.unitTagZh ?? null,
              titleIt: q.titleIt,
              titleZh: q.titleZh,
            }
          : { id, missing: true };
      }),
    })),
  };
  process.stdout.write(JSON.stringify(out, null, 2) + '\n');
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
const SCENES = new Set([
  'scene_rainy_door', 'scene_metaphor_snail', 'scene_metaphor_clouds', 'scene_metaphor_ice',
  'scene_school_stairs', 'scene_swim_pool', 'scene_park_picnic', 'scene_origami_crane',
  'scene_origami_table', 'scene_artist_tools', 'scene_lighthouse_bay', 'scene_treehole_lantern',
  'scene_dance_stage', 'scene_museum_gate', 'scene_classroom_desk',
  'scene_antologia_book', 'scene_epica_ship', 'scene_storia_castle', 'scene_scienze_lab',
]);
const LEVELS = new Set(['L1', 'L2', 'L3']);
const SUBJECTS = new Set(['antologia', 'epica', 'storia', 'scienze']);
const KIND_MODULE = {
  comic_sequence: 'fumetti', implicit_meaning: 'fumetti', metaphor: 'fumetti', social_situation: 'fumetti',
  lexical_naming: 'parole', synonyms: 'parole', narrative_order: 'parole', concept_match: 'parole',
  math_word_problem: 'faro', reading_comprehension: 'faro', oral_expression: 'voce',
};
const BASE_FIELDS = ['id', 'module', 'kind', 'subSkill', 'level', 'titleIt', 'titleZh', 'sceneId', 'ruleIt', 'ruleZh', 'exampleNoteIt', 'celebrationIt'];
const HEX = /^#[0-9a-fA-F]{6}$/;

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function validateChoiceOptions(errs, where, options, { min = 3, max = 4 } = {}) {
  if (!Array.isArray(options) || options.length < min || options.length > max) {
    errs.push(`${where}: options must have ${min}-${max} items`);
    return;
  }
  const ids = new Set();
  let correct = 0;
  for (const o of options) {
    if (!isNonEmptyString(o.id) || ids.has(o.id)) errs.push(`${where}: option id missing/duplicate (${o.id})`);
    ids.add(o.id);
    if (!isNonEmptyString(o.textIt)) errs.push(`${where}: option ${o.id} textIt empty`);
    if (typeof o.isCorrect !== 'boolean') errs.push(`${where}: option ${o.id} isCorrect must be boolean`);
    if (typeof o.gentleNudgeIt !== 'string') errs.push(`${where}: option ${o.id} gentleNudgeIt must be a string`);
    if (o.isCorrect) correct += 1;
    else if (!isNonEmptyString(o.gentleNudgeIt)) errs.push(`${where}: wrong option ${o.id} needs a gentleNudgeIt`);
  }
  if (correct !== 1) errs.push(`${where}: exactly 1 correct option required (found ${correct})`);
  // Answer-position bias check is done at pack level.
  return options.findIndex((o) => o.isCorrect);
}

function validateHint(errs, where, hint) {
  if (!hint || typeof hint !== 'object') return errs.push(`${where}: hint missing`);
  if (!isNonEmptyString(hint.zhSummary)) errs.push(`${where}: hint.zhSummary empty`);
  if (!isNonEmptyString(hint.clueIt)) errs.push(`${where}: hint.clueIt empty`);
  if (!Array.isArray(hint.keyWords) || hint.keyWords.length < 1) errs.push(`${where}: hint.keyWords needs >=1 item`);
  else for (const k of hint.keyWords) if (!isNonEmptyString(k.it) || !isNonEmptyString(k.zh)) errs.push(`${where}: hint.keyWords item needs it+zh`);
}

function validateOrdering(errs, where, items, correctOrder, fields, { min = 3, max = 5 } = {}) {
  if (!Array.isArray(items) || items.length < min || items.length > max) {
    errs.push(`${where}: needs ${min}-${max} items`);
    return;
  }
  const ids = items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) errs.push(`${where}: duplicate item ids`);
  for (const it of items) for (const f of fields) if (!isNonEmptyString(it[f])) errs.push(`${where}: item ${it.id} field ${f} empty`);
  if (!Array.isArray(correctOrder) || correctOrder.length !== ids.length || [...correctOrder].sort().join() !== [...ids].sort().join()) {
    errs.push(`${where}: correctOrder must be a permutation of item ids`);
  } else if (correctOrder.join() === ids.join()) {
    errs.push(`${where}: items are listed already in the correct order — shuffle them`);
  }
}

function validateAcademicFields(q, errs, warns) {
  const where = `quest ${q?.id ?? '?'}`;
  if (q.schoolSubject !== undefined) {
    if (!SUBJECTS.has(q.schoolSubject)) {
      errs.push(`${where}: invalid schoolSubject ${q.schoolSubject}`);
    }
    if (!isNonEmptyString(q.unitTagZh)) {
      warns.push(`${where}: schoolSubject set without unitTagZh`);
    }
  }
  if (q.mappaLampo !== undefined) {
    const ml = q.mappaLampo;
    if (!ml || typeof ml !== 'object') {
      errs.push(`${where}: mappaLampo must be an object`);
    } else {
      for (const f of ['titleIt', 'titleZh', 'unitTagZh', 'takeawayIt', 'takeawayZh']) {
        if (!isNonEmptyString(ml[f])) errs.push(`${where}: mappaLampo.${f} empty`);
      }
      if (!SUBJECTS.has(ml.subject)) errs.push(`${where}: mappaLampo.subject invalid`);
      if (q.schoolSubject && ml.subject !== q.schoolSubject) {
        errs.push(`${where}: mappaLampo.subject (${ml.subject}) must match schoolSubject (${q.schoolSubject})`);
      }
      const nodes = ml.nodes ?? [];
      if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > 5) {
        errs.push(`${where}: mappaLampo.nodes must have 2-5 items`);
      } else {
        for (const n of nodes) {
          for (const f of ['icon', 'labelIt', 'labelZh', 'detailIt']) {
            if (!isNonEmptyString(n?.[f])) errs.push(`${where}: mappaLampo.node.${f} empty`);
          }
        }
      }
    }
  }
  if (q.termGlossary !== undefined) {
    if (!Array.isArray(q.termGlossary)) {
      errs.push(`${where}: termGlossary must be an array`);
    } else {
      const corpus = [
        q.storySetupIt, q.dialogueOrPhraseIt, q.questionIt,
        q.promptIt, q.sentenceFrameIt, q.instructionIt, q.fullProblemIt,
        ...(q.storyCardsIt ?? []),
        ...(q.mappaLampo?.nodes ?? []).map((n) => `${n.labelIt} ${n.detailIt}`),
        q.mappaLampo?.takeawayIt,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      for (const t of q.termGlossary) {
        for (const f of ['it', 'zh', 'simpleIt']) {
          if (!isNonEmptyString(t?.[f])) errs.push(`${where}: termGlossary entry field ${f} empty`);
        }
        if (isNonEmptyString(t?.it) && !corpus.includes(t.it.toLowerCase())) {
          warns.push(`${where}: termGlossary term «${t.it}» not found in quest or mappaLampo text`);
        }
      }
    }
  }
  if (q.oralPrepKeywordsIt !== undefined) {
    if (!Array.isArray(q.oralPrepKeywordsIt)) {
      errs.push(`${where}: oralPrepKeywordsIt must be an array`);
    } else {
      for (const k of q.oralPrepKeywordsIt) {
        if (!isNonEmptyString(k?.termIt) || !isNonEmptyString(k?.cueZh)) {
          errs.push(`${where}: oralPrepKeywordsIt item needs termIt + cueZh`);
        }
      }
    }
  }
}

function validateQuest(q, errs, warns, positions) {
  const where = `quest ${q?.id ?? '?'}`;
  for (const f of BASE_FIELDS) if (!isNonEmptyString(q[f])) errs.push(`${where}: field ${f} empty`);
  if (!KIND_MODULE[q.kind]) return errs.push(`${where}: unknown kind ${q.kind}`);
  if (q.module !== KIND_MODULE[q.kind]) errs.push(`${where}: module must be ${KIND_MODULE[q.kind]}`);
  if (q.subSkill !== q.kind) errs.push(`${where}: subSkill must equal kind`);
  if (!LEVELS.has(q.level)) errs.push(`${where}: bad level ${q.level}`);
  if (!SCENES.has(q.sceneId)) errs.push(`${where}: unknown sceneId ${q.sceneId}`);
  validateHint(errs, where, q.hint);
  validateAcademicFields(q, errs, warns);

  switch (q.kind) {
    case 'comic_sequence':
      if (!isNonEmptyString(q.instructionIt)) errs.push(`${where}: instructionIt empty`);
      validateOrdering(errs, where + ' panels', q.panels, q.correctOrder, ['speaker', 'textIt', 'poseCueIt'], { min: 3, max: 5 });
      for (const p of q.panels ?? []) {
        if (!['left', 'right', 'together', 'thinking'].includes(p.gazeCue)) errs.push(`${where}: panel ${p.id} bad gazeCue`);
        if (!['happy', 'curious', 'surprised', 'shy', 'calm'].includes(p.emotion)) errs.push(`${where}: panel ${p.id} bad emotion`);
      }
      break;
    case 'implicit_meaning':
    case 'metaphor':
    case 'social_situation':
      for (const f of ['storySetupIt', 'dialogueOrPhraseIt', 'questionIt']) if (!isNonEmptyString(q[f])) errs.push(`${where}: ${f} empty`);
      positions.push(validateChoiceOptions(errs, where, q.options));
      break;
    case 'lexical_naming':
    case 'synonyms':
      for (const f of ['promptIt', 'sentenceFrameIt']) if (!isNonEmptyString(q[f])) errs.push(`${where}: ${f} empty`);
      if (!Array.isArray(q.visualTagsIt) || q.visualTagsIt.length < 1) errs.push(`${where}: visualTagsIt needs >=1`);
      positions.push(validateChoiceOptions(errs, where, q.options));
      break;
    case 'narrative_order':
      if (!isNonEmptyString(q.instructionIt)) errs.push(`${where}: instructionIt empty`);
      validateOrdering(errs, where + ' steps', q.steps, q.correctOrder, ['connectorIt', 'textIt', 'visualTagIt'], { min: 3, max: 5 });
      break;
    case 'concept_match': {
      if (!isNonEmptyString(q.instructionIt)) errs.push(`${where}: instructionIt empty`);
      if (!['pair', 'classify'].includes(q.mode)) errs.push(`${where}: mode must be pair or classify`);
      const items = q.items ?? [];
      const targets = q.targets ?? [];
      if (!Array.isArray(items) || items.length < 3 || items.length > 5) errs.push(`${where}: items must have 3-5 entries`);
      if (!Array.isArray(targets) || targets.length < 2 || targets.length > 5) errs.push(`${where}: targets must have 2-5 entries`);
      const itemIds = new Set();
      const targetIds = new Set();
      for (const t of targets) {
        if (!isNonEmptyString(t?.id) || targetIds.has(t.id)) errs.push(`${where}: target id missing/duplicate`);
        targetIds.add(t.id);
        for (const f of ['labelIt', 'icon']) if (!isNonEmptyString(t?.[f])) errs.push(`${where}: target ${t?.id} ${f} empty`);
        if (t?.color && !['teal', 'coral', 'marigold', 'sage', 'indigo'].includes(t.color)) {
          errs.push(`${where}: target ${t.id} bad color ${t.color}`);
        }
      }
      for (const it of items) {
        if (!isNonEmptyString(it?.id) || itemIds.has(it.id)) errs.push(`${where}: item id missing/duplicate`);
        itemIds.add(it.id);
        for (const f of ['leftIt', 'leftIcon', 'rightId', 'gentleNudgeIt']) {
          if (!isNonEmptyString(it?.[f])) errs.push(`${where}: item ${it?.id} ${f} empty`);
        }
        if (isNonEmptyString(it?.rightId) && !targetIds.has(it.rightId)) {
          errs.push(`${where}: item ${it.id} rightId «${it.rightId}» not in targets`);
        }
      }
      if (q.mode === 'pair') {
        if (items.length !== targets.length) {
          errs.push(`${where}: pair mode needs items.length === targets.length`);
        } else {
          const usedTargets = new Set(items.map((it) => it.rightId));
          if (usedTargets.size !== targets.length) errs.push(`${where}: pair mode needs 1-to-1 bijection between items and targets`);
          if (items.every((it, idx) => it.rightId === targets[idx]?.id)) {
            errs.push(`${where}: pair mode items are listed in exact target order — shuffle them`);
          }
        }
      } else if (q.mode === 'classify') {
        const usedTargets = new Set(items.map((it) => it.rightId));
        if (usedTargets.size < 2) errs.push(`${where}: classify mode must use at least 2 distinct target buckets`);
      }
      break;
    }
    case 'math_word_problem': {
      for (const f of ['fullProblemIt', 'questionIt', 'unitIt']) if (!isNonEmptyString(q[f])) errs.push(`${where}: ${f} empty`);
      const clauses = q.clauses ?? [];
      if (clauses.length < 3 || clauses.length > 6) errs.push(`${where}: clauses must be 3-6`);
      const keys = clauses.filter((c) => c.isKeyClue);
      if (keys.length < 2) errs.push(`${where}: needs >=2 key clauses`);
      for (const c of keys) {
        if (typeof c.barValue !== 'number' || !isNonEmptyString(c.barLabelIt)) errs.push(`${where}: key clause ${c.id} needs barValue+barLabelIt`);
        if (c.barColor && !['teal', 'coral', 'marigold', 'sage'].includes(c.barColor)) errs.push(`${where}: clause ${c.id} bad barColor`);
      }
      if (!clauses.some((c) => !c.isKeyClue)) errs.push(`${where}: include >=1 distractor (non-key) clause`);
      const ops = q.operationChoices ?? [];
      if (ops.length < 2 || ops.length > 4) errs.push(`${where}: operationChoices must be 2-4`);
      const correctOps = ops.filter((o) => o.isCorrect);
      if (correctOps.length !== 1) errs.push(`${where}: exactly 1 correct operation`);
      for (const o of ops) {
        if (!['+', '-', '×', '÷'].includes(o.symbol)) errs.push(`${where}: op ${o.id} bad symbol ${o.symbol}`);
        if (!o.isCorrect && !isNonEmptyString(o.gentleNudgeIt)) errs.push(`${where}: wrong op ${o.id} needs gentleNudgeIt`);
      }
      if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0) errs.push(`${where}: correctAnswer must be a non-negative integer`);
      const nc = q.numberChoices ?? [];
      if (nc.length < 3 || nc.length > 4 || new Set(nc).size !== nc.length) errs.push(`${where}: numberChoices must be 3-4 unique numbers`);
      if (!nc.includes(q.correctAnswer)) errs.push(`${where}: numberChoices must include correctAnswer`);
      // Arithmetic check over the key bar values (two-operand problems)
      const vals = keys.map((c) => c.barValue).filter((v) => typeof v === 'number');
      const sym = correctOps[0]?.symbol;
      if (vals.length === 2 && sym) {
        const [a, b] = vals;
        const cand = { '+': [a + b], '-': [Math.abs(a - b)], '×': [a * b], '÷': [a / b, b / a] }[sym];
        if (!cand.includes(q.correctAnswer)) errs.push(`${where}: correctAnswer ${q.correctAnswer} does not match ${a} ${sym} ${b}`);
      }
      break;
    }
    case 'reading_comprehension': {
      const cards = q.storyCardsIt ?? [];
      if (cards.length < 2 || cards.length > 5 || !cards.every(isNonEmptyString)) errs.push(`${where}: storyCardsIt must be 2-5 non-empty strings`);
      if (!q.inlineGloss || typeof q.inlineGloss !== 'object') errs.push(`${where}: inlineGloss object missing`);
      else for (const word of Object.keys(q.inlineGloss)) {
        if (!cards.some((c) => c.includes(word))) errs.push(`${where}: gloss word «${word}» not found in any card`);
      }
      const qs = q.questions ?? [];
      if (qs.length < 2 || qs.length > 3) errs.push(`${where}: questions must be 2-3`);
      for (const rq of qs) {
        const w = `${where} q ${rq.id}`;
        if (!isNonEmptyString(rq.questionIt)) errs.push(`${w}: questionIt empty`);
        if (!Number.isInteger(rq.evidenceCardIndex) || rq.evidenceCardIndex < 0 || rq.evidenceCardIndex >= cards.length) errs.push(`${w}: evidenceCardIndex out of range`);
        else if (!isNonEmptyString(rq.evidenceQuoteIt) || !cards[rq.evidenceCardIndex].includes(rq.evidenceQuoteIt)) errs.push(`${w}: evidenceQuoteIt must be an exact substring of card ${rq.evidenceCardIndex}`);
        positions.push(validateChoiceOptions(errs, w, rq.options));
      }
      break;
    }
    case 'oral_expression':
      for (const f of ['promptIt', 'modelAnswerIt']) if (!isNonEmptyString(q[f])) errs.push(`${where}: ${f} empty`);
      if (!Array.isArray(q.starterChipsIt) || q.starterChipsIt.length < 2) errs.push(`${where}: starterChipsIt needs >=2`);
      if (!Array.isArray(q.stickerFallbackOptionsIt) || q.stickerFallbackOptionsIt.length < 2) errs.push(`${where}: stickerFallbackOptionsIt needs >=2`);
      break;
  }
}

function validatePackObject(pack, allQuests, seasons, errs, warns) {
  for (const f of ['packId', 'packName', 'createdAt']) if (!isNonEmptyString(pack[f])) errs.push(`pack.${f} empty`);
  const meta = pack.seasonMeta;
  if (!meta) errs.push('pack.seasonMeta missing');
  const isCapstone = Boolean(meta?.isCapstone);
  const quests = Array.isArray(pack.quests) ? pack.quests : [];
  const expectedCount = isCapstone ? 20 : 60;
  if (quests.length !== expectedCount) {
    errs.push(`pack must have exactly ${expectedCount} quests (found ${quests.length})`);
  }

  const existingIds = new Set(
    allQuests.filter((q) => !(meta && q.id.startsWith(`s${meta.seasonNumber}_`))).map((q) => q.id)
  );
  const seen = new Set();
  const seenTitles = new Set();
  const positions = [];
  for (const q of quests) {
    if (seen.has(q.id)) errs.push(`duplicate quest id ${q.id}`);
    seen.add(q.id);
    if (existingIds.has(q.id)) errs.push(`quest id ${q.id} already exists in the app`);
    if (meta && !String(q.id).startsWith(`s${meta.seasonNumber}_`)) errs.push(`quest id ${q.id} must start with s${meta.seasonNumber}_`);
    const titleKey = String(q.titleIt ?? '').trim().toLowerCase();
    if (titleKey && seenTitles.has(titleKey)) errs.push(`duplicate titleIt «${q.titleIt}»`);
    if (titleKey) seenTitles.add(titleKey);
    validateQuest(q, errs, warns, positions);
  }

  if (meta) {
    if (!/^season_\d+$/.test(meta.seasonId) || meta.seasonId !== `season_${meta.seasonNumber}`) errs.push('seasonMeta.seasonId must be season_<seasonNumber>');
    const maxExisting = Math.max(...seasons.filter((s) => s.id !== meta.seasonId).map((s) => s.seasonNumber));
    if (meta.seasonNumber !== maxExisting + 1 && !seasons.some((s) => s.id === meta.seasonId)) {
      errs.push(`seasonNumber should be ${maxExisting + 1}`);
    }
    for (const f of ['titleIt', 'titleZh', 'subtitleZh', 'badgeIcon']) if (!isNonEmptyString(meta[f])) errs.push(`seasonMeta.${f} empty`);
    if (!HEX.test(meta.themeAccentHex ?? '')) errs.push('seasonMeta.themeAccentHex must be #RRGGBB');
    const worlds = meta.worlds ?? [];
    const expectedWorlds = isCapstone ? 3 : 6;
    if (worlds.length !== expectedWorlds) errs.push(`seasonMeta.worlds must have ${expectedWorlds} worlds`);
    const assigned = [];
    worlds.forEach((w, i) => {
      const where = `world ${w.id}`;
      if (w.worldNumber !== i + 1) errs.push(`${where}: worldNumber must be ${i + 1}`);
      for (const f of ['id', 'titleIt', 'titleZh', 'subtitleZh', 'icon']) if (!isNonEmptyString(w[f])) errs.push(`${where}: ${f} empty`);
      if (!HEX.test(w.tintHex ?? '')) errs.push(`${where}: tintHex must be #RRGGBB`);
      if (isCapstone) {
        if (!Array.isArray(w.questIds) || w.questIds.length < 5) errs.push(`${where}: capstone world needs >=5 questIds`);
      } else if (!Array.isArray(w.questIds) || w.questIds.length !== 10) {
        errs.push(`${where}: needs exactly 10 questIds`);
      }
      assigned.push(...(w.questIds ?? []));
      const lastId = w.questIds?.[w.questIds.length - 1];
      const last = quests.find((q) => q.id === lastId);
      if (last && last.kind !== 'oral_expression') warns.push(`${where}: milestone (final) quest is ${last.kind}; oral_expression is the usual calm finale`);
    });
    const assignedSet = new Set(assigned);
    if (assigned.length !== assignedSet.size) errs.push('a quest is assigned to more than one world');
    for (const q of quests) if (!assignedSet.has(q.id)) errs.push(`quest ${q.id} not assigned to any world`);
    for (const id of assigned) if (!seen.has(id)) errs.push(`world references unknown quest ${id}`);
    if (meta.tiers && meta.tiers.length !== 3) errs.push('seasonMeta.tiers must have 3 entries when present');
  }

  const valid = positions.filter((p) => typeof p === 'number' && p >= 0);
  if (valid.length >= 10) {
    const counts = {};
    for (const p of valid) counts[p] = (counts[p] ?? 0) + 1;
    const maxShare = Math.max(...Object.values(counts)) / valid.length;
    if (maxShare > 0.5) errs.push(`correct answers are biased: ${JSON.stringify(counts)} (max share ${(maxShare * 100).toFixed(0)}% > 50%)`);
  }

  const kinds = {};
  for (const q of quests) kinds[q.kind] = (kinds[q.kind] ?? 0) + 1;
  return { quests: quests.length, kinds };
}

async function cmdValidate(file) {
  const pack = JSON.parse(readFileSync(resolve(file), 'utf8'));
  const errs = [];
  const warns = [];
  const { allQuests, seasons } = await loadAppData();
  const { quests, kinds } = validatePackObject(pack, allQuests, seasons, errs, warns);
  console.log(JSON.stringify({ file, quests, kinds, errors: errs.length, warnings: warns.length }, null, 2));
  for (const w of warns) console.log('WARN  ' + w);
  for (const e of errs) console.log('ERROR ' + e);
  if (errs.length) process.exit(1);
  console.log('OK — pack is valid');
}

async function cmdValidateAll() {
  const genDir = resolve(ROOT, 'src/data/generatedSeasons');
  const genFiles = readdirSync(genDir)
    .filter((f) => /^season_\d+\.json$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

  const { allQuests, seasons } = await loadAppData();
  let totalErrors = 0;
  let totalWarnings = 0;
  const globalTitles = new Map();
  const packSummaries = [];

  for (const fileName of genFiles) {
    const fullPath = resolve(genDir, fileName);
    const pack = JSON.parse(readFileSync(fullPath, 'utf8'));
    const errs = [];
    const warns = [];
    const { quests, kinds } = validatePackObject(pack, allQuests, seasons, errs, warns);
    for (const q of pack.quests ?? []) {
      const titleKey = String(q.titleIt ?? '').trim().toLowerCase();
      if (titleKey) {
        if (globalTitles.has(titleKey)) {
          errs.push(`cross-season duplicate titleIt «${q.titleIt}» (already in ${globalTitles.get(titleKey)})`);
        } else {
          globalTitles.set(titleKey, `${fileName}:${q.id}`);
        }
      }
    }
    totalErrors += errs.length;
    totalWarnings += warns.length;
    packSummaries.push({ file: fileName, quests, kinds, errors: errs.length, warnings: warns.length });
    for (const w of warns) console.log(`WARN  [${fileName}] ${w}`);
    for (const e of errs) console.log(`ERROR [${fileName}] ${e}`);
  }

  // Global checks across all bundled + generated seasons
  const idCounts = new Set();
  for (const q of allQuests) {
    if (idCounts.has(q.id)) {
      console.log(`ERROR [global] duplicate quest id ${q.id}`);
      totalErrors += 1;
    }
    idCounts.add(q.id);
  }
  const byId = new Map(allQuests.map((q) => [q.id, q]));
  for (const s of seasons) {
    for (const id of s.questIds) {
      if (!byId.has(id)) {
        console.log(`ERROR [global] season ${s.id} references missing quest ${id}`);
        totalErrors += 1;
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        totalBundledQuests: allQuests.length,
        totalSeasons: seasons.length,
        seasons: seasons.map((s) => ({ id: s.id, seasonNumber: s.seasonNumber, count: s.questIds.length })),
        generatedPacks: packSummaries,
        totalErrors,
        totalWarnings,
      },
      null,
      2
    )
  );
  if (totalErrors > 0) process.exit(1);
  console.log('OK — all seasons valid');
}

async function cmdSyncGas() {
  const { allQuests, seasons } = await loadAppData();
  const byId = new Map(allQuests.map((q) => [q.id, q]));
  const catalog = [];
  const seen = new Set();

  for (const s of seasons) {
    let stageNum = 1;
    for (const w of s.worlds) {
      for (const qid of w.questIds) {
        const q = byId.get(qid);
        if (!q || seen.has(q.id)) continue;
        seen.add(q.id);
        const entry = {
          seasonNumber: s.seasonNumber,
          stageNumber: stageNum,
          worldId: w.id,
          id: q.id,
          module: q.module,
          subSkill: q.subSkill,
          level: q.level,
        };
        if (q.schoolSubject) entry.schoolSubject = q.schoolSubject;
        entry.titleIt = q.titleIt;
        entry.titleZh = q.titleZh;
        catalog.push(entry);
        stageNum += 1;
      }
    }
  }
  for (const q of allQuests) {
    if (seen.has(q.id)) continue;
    const entry = {
      seasonNumber: seasons[seasons.length - 1]?.seasonNumber ?? 1,
      stageNumber: catalog.length + 1,
      worldId: 'bonus',
      id: q.id,
      module: q.module,
      subSkill: q.subSkill,
      level: q.level,
    };
    if (q.schoolSubject) entry.schoolSubject = q.schoolSubject;
    entry.titleIt = q.titleIt;
    entry.titleZh = q.titleZh;
    catalog.push(entry);
  }

  const gasPath = resolve(ROOT, 'google-apps-script/Code.template.gs');
  const gasSrc = readFileSync(gasPath, 'utf8');
  const startMarker = 'const BUILTIN_QUEST_CATALOG = ';
  const startIdx = gasSrc.indexOf(startMarker);
  if (startIdx < 0) throw new Error('Could not find BUILTIN_QUEST_CATALOG in Code.template.gs');
  const endMarker = '];\n';
  const endIdx = gasSrc.indexOf(endMarker, startIdx);
  if (endIdx < 0) throw new Error('Could not find end of BUILTIN_QUEST_CATALOG in Code.template.gs');

  const updated =
    gasSrc.slice(0, startIdx) +
    startMarker +
    JSON.stringify(catalog, null, 2) +
    ';\n' +
    gasSrc.slice(endIdx + endMarker.length);
  writeFileSync(gasPath, updated, 'utf8');
  console.log(`Synced BUILTIN_QUEST_CATALOG in Code.template.gs with ${catalog.length} quests across ${seasons.length} seasons.`);
}

function cmdMerge(out, metaFile, parts) {
  const base = JSON.parse(readFileSync(resolve(metaFile), 'utf8'));
  const quests = [];
  for (const p of parts) {
    const data = JSON.parse(readFileSync(resolve(p), 'utf8'));
    quests.push(...(Array.isArray(data) ? data : data.quests));
  }
  const order = (base.seasonMeta?.worlds ?? []).flatMap((w) => w.questIds);
  const rank = new Map(order.map((id, i) => [id, i]));
  quests.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
  const pack = { ...base, quests };
  writeFileSync(resolve(out), JSON.stringify(pack, null, 2) + '\n');
  console.log(`wrote ${out} with ${quests.length} quests`);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'manifest') await cmdManifest();
else if (cmd === 'validate' && args[0]) await cmdValidate(args[0]);
else if (cmd === 'validate-all') await cmdValidateAll();
else if (cmd === 'sync-gas') await cmdSyncGas();
else if (cmd === 'merge' && args.length >= 3) cmdMerge(args[0], args[1], args.slice(2));
else {
  console.error('usage: season-tools.mjs manifest | validate <pack.json> | validate-all | sync-gas | merge <out.json> <meta.json> <parts...>');
  process.exit(2);
}
