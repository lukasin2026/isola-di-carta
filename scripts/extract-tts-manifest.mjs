#!/usr/bin/env node
// Extracts every unique Italian & Chinese spoken clip across active quests (Seasons 3-7),
// offline Dizionario (merged dizionarioBase.ts + termGlossary + inlineGloss + hint.keyWords),
// OwlGuide static step guides, and UI/Dashboard test phrases.
// Splits clips into wave: 1 (all UI/OwlGuide + full Season 3 gameplay/hints + Stage 1-5 modals/defs
// + all dizionarioBase & Season 3 dictionary headwords & ZH meanings) and wave: 2 (rest).
// Hash algorithm MUST stay byte-for-byte identical to src/utils/ttsHash.ts.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SEASONS_DIR = path.join(ROOT, 'src/data/generatedSeasons');
const CACHE_DIR = path.join(ROOT, '.audio-cache');
const OUT_CORPUS = path.join(CACHE_DIR, 'corpus.json');
const CJK_RE = /[\u4e00-\u9fff]/;

export function cleanSpokenText(raw) {
  return String(raw || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
    .replace(/_+/g, ', ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ttsClipKey(lang, rawText) {
  const input = `${lang}:${cleanSpokenText(rawText)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c;
    h2 = Math.imul(h2, 0x01000193);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}`;
}

function selfCheckHash() {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/ttsHash.ts'), 'utf8');
  if (!src.includes('0x811c9dc5') || !src.includes('0x050c5d1f') || !src.includes('0x01000193')) {
    throw new Error('ttsHash.ts constants drifted from extract-tts-manifest.mjs');
  }
}

function defaultSimpleIt(zh, subject) {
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

function parseDizionarioBase() {
  const src = fs.readFileSync(path.join(ROOT, 'src/data/dizionarioBase.ts'), 'utf8');
  const entries = [];
  const blockRe = /\{([^{}]+)\}/g;
  const pickStr = (block, field) => {
    const m = block.match(new RegExp(`\\b${field}:\\s*'((?:\\\\'|[^'])*)'|\\b${field}:\\s*"((?:\\\\"|[^"])*)"`));
    if (!m) return '';
    return (m[1] ?? m[2] ?? '').replace(/\\'/g, "'").replace(/\\"/g, '"');
  };
  let m;
  while ((m = blockRe.exec(src)) !== null) {
    const block = m[1];
    const it = pickStr(block, 'it');
    const zh = pickStr(block, 'zh');
    const simpleIt = pickStr(block, 'simpleIt');
    if (it && zh && simpleIt) {
      entries.push({ it, zh, simpleIt });
    }
  }
  return entries;
}

function parseOwlGuideStaticLines() {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/OwlGuide.tsx'), 'utf8');
  const fnMatch = src.match(/function getStepGuide[\s\S]*?^}/m);
  if (!fnMatch) return { it: [], zh: [] };
  const body = fnMatch[0];
  const it = [];
  const zh = [];
  const extractArr = (label, target) => {
    const re = new RegExp(`${label}:\\s*\\[([\\s\\S]*?)\\]`, 'g');
    let m;
    while ((m = re.exec(body)) !== null) {
      const strRe = /'((?:\\'|[^'])*)'/g;
      let sm;
      while ((sm = strRe.exec(m[1])) !== null) {
        target.push(sm[1].replace(/\\'/g, "'"));
      }
    }
  };
  extractArr('howIt', it);
  extractArr('howZh', zh);
  return { it, zh };
}

function main() {
  selfCheckHash();
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  const seasonFiles = fs
    .readdirSync(SEASONS_DIR)
    .filter((f) => /^season_\d+\.json$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

  const clips = new Map();
  const addClip = (lang, rawText, wave, source) => {
    const text = cleanSpokenText(rawText);
    if (!text) return;
    const key = ttsClipKey(lang, text);
    const prev = clips.get(key);
    if (!prev) {
      clips.set(key, { key, lang, text, wave, priority: wave, source });
    } else if (wave < prev.wave) {
      prev.wave = wave;
      prev.priority = wave;
    }
  };

  // Wave 1: Static UI, test voices, OwlGuide step instructions
  addClip('it', "Ciao Yumo! Che gioia esplorare insieme l'isola di carta oggi! Sei pronta?", 1, 'testVoice_it');
  addClip('zh', '羽墨你好呀！不用着急，我们一起慢慢看看这一题，小猫头鹰随时陪着你哦。', 1, 'testVoice_zh');
  addClip('it', 'Ciao Yumo! Scegli una tappa sulla mappa del regno.', 1, 'hub_greeting');
  addClip('it', 'Ottimo lavoro! Continua così!', 1, 'dock_correct');

  const owlStatic = parseOwlGuideStaticLines();
  for (const s of owlStatic.it) addClip('it', s, 1, 'owl_static_it');
  for (const s of owlStatic.zh) addClip('zh', s, 1, 'owl_static_zh');

  const dictByKey = new Map();
  const upsertDict = (entry, overwriteSimpleIfLonger = false) => {
    const k = String(entry.it || '').trim().toLowerCase();
    if (!k) return;
    const prev = dictByKey.get(k);
    if (!prev) {
      dictByKey.set(k, {
        it: String(entry.it).trim(),
        zh: String(entry.zh || '').trim(),
        simpleIt: String(entry.simpleIt || '').trim(),
      });
      return;
    }
    const useNew =
      overwriteSimpleIfLonger &&
      String(entry.simpleIt || '').trim().length > prev.simpleIt.length;
    dictByKey.set(k, {
      it: prev.it,
      zh: prev.zh || String(entry.zh || '').trim(),
      simpleIt: useNew ? String(entry.simpleIt).trim() : prev.simpleIt,
    });
  };

  const activeQuests = [];
  const s3Terms = new Set();
  const s3Top5Terms = new Set();
  for (const file of seasonFiles) {
    const pack = JSON.parse(fs.readFileSync(path.join(SEASONS_DIR, file), 'utf8'));
    if (pack.archived) continue;
    const isS3 = file === 'season_3.json';
    (pack.quests || []).forEach((q, idx) => {
      activeQuests.push({ q, isS3, s3Index: isS3 ? idx : 9999, file });
      if (isS3) {
        for (const tg of q.termGlossary || []) {
          const lk = tg.it.trim().toLowerCase();
          s3Terms.add(lk);
          if (idx < 5) s3Top5Terms.add(lk);
        }
        if (q.kind === 'reading_comprehension') {
          for (const k of Object.keys(q.inlineGloss || {})) {
            s3Terms.add(k.trim().toLowerCase());
          }
        }
        for (const kw of q.hint?.keyWords || []) {
          s3Terms.add(kw.it.trim().toLowerCase());
        }
      }
    });
  }

  for (const { q, isS3, s3Index } of activeQuests) {
    const coreWave = isS3 ? 1 : 2;
    const modalWave = isS3 && s3Index < 5 ? 1 : 2;

    // Rule modal
    if (q.ruleIt && q.exampleNoteIt) {
      addClip('it', `${q.ruleIt} Esempio: ${q.exampleNoteIt}`, modalWave, `${q.id}:rule`);
    }

    // Mappa Lampo / Flip Deck
    if (q.mappaLampo) {
      if (q.mappaLampo.titleIt) addClip('it', q.mappaLampo.titleIt, modalWave, `${q.id}:mappa_title`);
      if (q.mappaLampo.takeawayIt) addClip('it', q.mappaLampo.takeawayIt, modalWave, `${q.id}:mappa_takeaway`);
      for (const n of q.mappaLampo.nodes || []) {
        addClip('it', `${n.labelIt}. ${n.detailIt}`, modalWave, `${q.id}:mappa_node`);
      }
    }

    // FaroGame
    if (q.fullProblemIt) addClip('it', q.fullProblemIt, coreWave, `${q.id}:fullProblem`);
    if (Array.isArray(q.storyCardsIt)) {
      for (const c of q.storyCardsIt) addClip('it', c, coreWave, `${q.id}:storyCard`);
    }
    if (Array.isArray(q.questions)) {
      for (const qq of q.questions) {
        if (qq.questionIt) addClip('it', qq.questionIt, coreWave, `${q.id}:q`);
      }
    }

    // ParoleGame
    if (q.instructionIt) addClip('it', q.instructionIt, coreWave, `${q.id}:instr`);
    if (Array.isArray(q.steps)) {
      for (const s of q.steps) {
        addClip('it', `${s.connectorIt}, ${s.textIt}`, coreWave, `${q.id}:step`);
      }
    }
    if (Array.isArray(q.items)) {
      for (const it of q.items) {
        if (it.leftIt) addClip('it', it.leftIt, coreWave, `${q.id}:matchItem`);
      }
    }
    if (q.promptIt && q.sentenceFrameIt) {
      addClip('it', `${q.promptIt} ${q.sentenceFrameIt.replace('________', '')}`, coreWave, `${q.id}:promptFrame`);
      for (const opt of q.options || []) {
        if (opt.textIt) {
          addClip('it', q.sentenceFrameIt.replace('________', opt.textIt), coreWave, `${q.id}:filledFrame`);
        }
      }
    } else if (q.promptIt) {
      addClip('it', q.promptIt, coreWave, `${q.id}:prompt`);
    }

    // FumettiGame
    if (Array.isArray(q.panels)) {
      for (const p of q.panels) {
        addClip('it', `${p.speaker} dice: ${p.textIt}`, coreWave, `${q.id}:panel`);
      }
    }
    if (q.storySetupIt) addClip('it', q.storySetupIt, coreWave, `${q.id}:storySetup`);
    if (q.dialogueOrPhraseIt) addClip('it', q.dialogueOrPhraseIt, coreWave, `${q.id}:dialogue`);
    if (q.questionIt) addClip('it', q.questionIt, coreWave, `${q.id}:question`);

    // VoceGame
    if (q.modelAnswerIt) addClip('it', q.modelAnswerIt, coreWave, `${q.id}:modelAnswer`);
    for (const kw of q.oralPrepKeywordsIt || []) {
      if (kw.termIt) addClip('it', kw.termIt, coreWave, `${q.id}:oralKw`);
    }
    for (const chip of q.starterChipsIt || []) addClip('it', chip, coreWave, `${q.id}:starter`);
    for (const st of q.stickerFallbackOptionsIt || []) addClip('it', st, coreWave, `${q.id}:sticker`);

    // OwlGuide hints & QuestStageShell Chinese hint popover (no duplicated zhHintOwl!)
    if (q.hint?.clueIt) addClip('it', `Piccolo indizio: ${q.hint.clueIt}`, coreWave, `${q.id}:clue`);
    if (q.hint?.zhSummary) {
      addClip('zh', q.hint.zhSummary, coreWave, `${q.id}:zhHint`);
    }

    for (const tg of q.termGlossary || []) {
      upsertDict({ it: tg.it, zh: tg.zh, simpleIt: tg.simpleIt });
    }
  }

  const baseEntries = parseDizionarioBase();
  const baseTerms = new Set(baseEntries.map((e) => e.it.trim().toLowerCase()));
  for (const base of baseEntries) {
    upsertDict(base, true);
  }

  for (const { q } of activeQuests) {
    if (q.kind === 'reading_comprehension') {
      for (const [k, zh] of Object.entries(q.inlineGloss || {})) {
        upsertDict({ it: k, zh, simpleIt: defaultSimpleIt(zh, q.schoolSubject) });
      }
    }
    for (const kw of q.hint?.keyWords || []) {
      upsertDict({ it: kw.it, zh: kw.zh, simpleIt: defaultSimpleIt(kw.zh, q.schoolSubject) });
    }
  }

  // Dictionary entries: headword IT + clean simpleIt IT (no CJK!) + ZH meaning
  for (const entry of dictByKey.values()) {
    const lk = entry.it.trim().toLowerCase();
    const inWave1Head = baseTerms.has(lk) || s3Terms.has(lk);
    addClip('it', entry.it, inWave1Head ? 1 : 2, `dictHead:${entry.it}`);
    if (entry.simpleIt && !CJK_RE.test(entry.simpleIt)) {
      const inWave1Def = s3Top5Terms.has(lk);
      addClip('it', entry.simpleIt, inWave1Def ? 1 : 2, `dictDef:${entry.it}`);
    }
    if (entry.zh) {
      addClip('zh', entry.zh, inWave1Head ? 1 : 2, `dictZh:${entry.it}`);
    }
  }

  const list = Array.from(clips.values()).sort((a, b) => a.wave - b.wave || a.lang.localeCompare(b.lang));
  const stat = (arr) => ({
    itClips: arr.filter((c) => c.lang === 'it').length,
    zhClips: arr.filter((c) => c.lang === 'zh').length,
    totalClips: arr.length,
    itChars: arr.filter((c) => c.lang === 'it').reduce((s, c) => s + c.text.length, 0),
    zhChars: arr.filter((c) => c.lang === 'zh').reduce((s, c) => s + c.text.length, 0),
  });
  const w1 = list.filter((c) => c.wave === 1);
  const w2 = list.filter((c) => c.wave === 2);

  const payload = {
    generatedAt: new Date().toISOString(),
    activeQuests: activeQuests.length,
    dictEntries: dictByKey.size,
    owlStaticCounts: { it: owlStatic.it.length, zh: owlStatic.zh.length },
    wave1: stat(w1),
    wave2: stat(w2),
    total: stat(list),
    clips: list,
  };
  fs.writeFileSync(OUT_CORPUS, JSON.stringify(payload, null, 2));
  console.log('Extracted corpus:', {
    activeQuests: payload.activeQuests,
    dictEntries: payload.dictEntries,
    wave1: payload.wave1,
    wave2: payload.wave2,
    total: payload.total,
    outFile: OUT_CORPUS,
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
