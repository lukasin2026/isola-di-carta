#!/usr/bin/env node
// Optional drop-in upgrade script: swaps the offline Kokoro MP3 pack for
// Microsoft Azure Neural TTS female teacher voices (IsabellaNeural + XiaoxiaoNeural)
// using the exact same hash keys and Cloudflare Workers Static Assets layout.
//
// Usage:
//   AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=italynorth node scripts/generate-azure-tts.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORPUS_PATH = path.join(ROOT, '.audio-cache/corpus.json');
const DIST_DIR = path.join(ROOT, '.audio-cache/dist');

const KEY = process.env.AZURE_SPEECH_KEY || '';
const REGION = process.env.AZURE_SPEECH_REGION || 'westeurope';
const VOICE_IT = process.env.AZURE_VOICE_IT || 'it-IT-IsabellaNeural';
const VOICE_ZH = process.env.AZURE_VOICE_ZH || 'zh-CN-XiaoxiaoNeural';
const CONCURRENCY = Number(process.env.AZURE_CONCURRENCY || 4);

if (!KEY) {
  console.error('Missing AZURE_SPEECH_KEY env var.');
  process.exit(1);
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSsml(clip) {
  const escaped = escapeXml(clip.text);
  if (clip.lang === 'it') {
    return `<speak version="1.0" xml:lang="it-IT"><voice name="${VOICE_IT}"><prosody rate="-5%">${escaped}</prosody></voice></speak>`;
  }
  const style = /[!！]|太棒|厉害|真棒|你好/.test(clip.text) ? 'cheerful' : 'gentle';
  return `<speak version="1.0" xml:lang="zh-CN" xmlns:mstts="https://www.w3.org/2001/mstts"><voice name="${VOICE_ZH}"><mstts:express-as style="${style}"><prosody rate="-4%">${escaped}</prosody></mstts:express-as></voice></speak>`;
}

async function synthOne(clip, attempt = 1) {
  const endpoint = `https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'isola-di-carta-tts-builder',
    },
    body: buildSsml(clip),
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    await new Promise((r) => setTimeout(r, attempt * 1500));
    return synthOne(clip, attempt + 1);
  }
  if (!res.ok) {
    throw new Error(`Azure TTS HTTP ${res.status}: ${await res.text()}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const corpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  const clips = corpus.clips || [];
  fs.mkdirSync(path.join(DIST_DIR, 'it'), { recursive: true });
  fs.mkdirSync(path.join(DIST_DIR, 'zh'), { recursive: true });

  const todo = clips.filter((c) => {
    const out = path.join(DIST_DIR, c.lang, `${c.key}.mp3`);
    return process.env.FORCE_OVERWRITE === '1' || !fs.existsSync(out) || fs.statSync(out).size < 512;
  });

  console.log(`Azure Neural TTS: ${todo.length} clips to synthesize (${clips.length - todo.length} cached).`);
  let done = 0;
  let failed = 0;
  const cursor = { idx: 0 };

  async function worker() {
    while (cursor.idx < todo.length) {
      const clip = todo[cursor.idx++];
      try {
        const buf = await synthOne(clip);
        fs.writeFileSync(path.join(DIST_DIR, clip.lang, `${clip.key}.mp3`), buf);
        done++;
      } catch (err) {
        failed++;
        console.error(`Failed ${clip.lang}/${clip.key}:`, err.message);
      }
      if ((done + failed) % 50 === 0 || done + failed === todo.length) {
        console.log(`Progress: ${done + failed}/${todo.length} (ok=${done}, failed=${failed})`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (failed > 0) {
    console.error(`Completed with ${failed} failures. Re-run to resume.`);
    process.exit(1);
  }

  const itKeys = clips.filter((c) => c.lang === 'it').map((c) => c.key);
  const zhKeys = clips.filter((c) => c.lang === 'zh').map((c) => c.key);
  fs.writeFileSync(
    path.join(DIST_DIR, 'manifest.json'),
    JSON.stringify({
      version: `v24-azure-${Date.now()}`,
      engine: 'azure-neural',
      voiceIt: VOICE_IT,
      voiceZh: VOICE_ZH,
      generatedAt: new Date().toISOString(),
      counts: { it: itKeys.length, zh: zhKeys.length },
      keys: { it: itKeys, zh: zhKeys },
    })
  );
  console.log('Wrote Azure manifest.json successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
