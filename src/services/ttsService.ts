// Expressive Bilingual Female Teacher Voice Service (Italian + Chinese)
// Priority order:
// 1. Pre-generated neural MP3 pack (Kokoro-82M IT if_sara + v1.1-zh ZH zf_001) hosted on
//    Cloudflare Workers Static Assets, cached offline in Cache API ('isola-audio-pack-v1')
//    with lossless preservesPitch playbackRate switching (0.85x slow / 1.0x normal).
// 2. Optional user-supplied OpenAI-compatible AI Neural TTS with IndexedDB caching.
// 3. Clean browser/iPadOS female-voice fallback (no comma chopping, pitch = 1.0, male/novelty penalized).

import type { ParentSettings, SpeakTone, VoiceEngineMode } from '../types/curriculum';
import { cleanSpokenText, ttsClipKey } from '../utils/ttsHash';
import { audioEngine } from './audioEngine';
import { storageService } from './storageService';

export const DEFAULT_AUDIO_PACK_BASE_URL =
  'https://isola-di-carta-audio.isola-di-carta.workers.dev';
export const AUDIO_CACHE_NAME = 'isola-audio-pack-v1';
const MANIFEST_LS_KEY = 'isola_audio_manifest_v24';

export interface VoiceOptionInfo {
  name: string;
  lang: string;
  quality: 'premium' | 'enhanced' | 'standard';
  labelZh: string;
}

export interface AudioPackMeta {
  ready: boolean;
  version: string;
  engine: string;
  voiceIt: string;
  voiceZh: string;
  itCount: number;
  zhCount: number;
}

interface ManifestPayload {
  version?: string;
  engine?: string;
  voiceIt?: string;
  voiceZh?: string;
  counts?: { it?: number; zh?: number };
  keys?: { it?: string[]; zh?: string[] };
}

interface TtsConfig {
  rate: 0.78 | 0.88;
  voiceEngine: VoiceEngineMode;
  preferredItVoiceName?: string;
  preferredZhVoiceName?: string;
  aiTtsApiUrl: string;
  aiTtsApiKey: string;
  aiTtsModel: string;
  aiTtsVoice: string;
}

const FEMALE_IT_RE = /federica|isabella|alice|elsa|paola|silvia|giulia|chiara|emma|bianca|sara/;
const FEMALE_ZH_RE =
  /xiaoxiao|xiaoyi|tingting|ting-ting|yushu|meijia|lili|sinji|shanshan|yaoyao|huihui/;
const MALE_OR_NOVELTY_RE =
  /luca|paolo|cosimo|diego|giorgio|matteo|marco|riccardo|kangkang|yunxi|yunjian|yunyang|eddy|reed|rocko|grandpa|shelley|sandy|grandma|flo|albert|fred|junior|zarvox|whisper|bad|bells|boing|bubbles|cellos|deranged|hysterical|organ|superstar|trinoids|wobble|compact/;

function classifyVoiceQuality(name: string): 'premium' | 'enhanced' | 'standard' {
  const n = name.toLowerCase();
  if (/premium|natural|neural|online/.test(n)) return 'premium';
  if (/enhanced|siri|migliorata|avanzata|wavenet|studio|增强|优化|高音质/.test(n)) return 'enhanced';
  return 'standard';
}

function scoreVoice(v: SpeechSynthesisVoice, langPrefix: 'it' | 'zh'): number {
  const n = v.name.toLowerCase();
  const l = v.lang.toLowerCase();
  const q = classifyVoiceQuality(v.name);

  let score = 0;
  if (q === 'premium') score += 220;
  else if (q === 'enhanced') score += 140;
  if (/google/.test(n)) score += 95;
  if (!v.localService) score += 15;
  if (MALE_OR_NOVELTY_RE.test(n)) score -= 180;

  if (langPrefix === 'it') {
    if (l === 'it-it' || l === 'it_it') score += 25;
    if (FEMALE_IT_RE.test(n)) score += 70;
  } else {
    if (l.startsWith('zh-cn') || l.startsWith('zh_cn')) score += 30;
    if (FEMALE_ZH_RE.test(n)) score += 70;
  }

  return score;
}

// Keep full sentences intact; only split very long paragraphs (>180 chars) at sentence punctuation.
function splitLongSentences(text: string): string[] {
  const cleaned = cleanSpokenText(text);
  if (!cleaned) return [];
  if (cleaned.length <= 180) return [cleaned];

  const parts = cleaned
    .split(/(?<=[.!?…。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [cleaned];
}

function hashText(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

class TtsService {
  private italianVoices: VoiceOptionInfo[] = [];
  private chineseVoices: VoiceOptionInfo[] = [];
  private rawVoices: SpeechSynthesisVoice[] = [];
  private initialized = false;
  private generation = 0;
  private pauseTimer: number | null = null;
  private watchdogTimer: number | null = null;

  private itKeys = new Set<string>();
  private zhKeys = new Set<string>();
  private manifestLoaded = false;
  private manifestPromise: Promise<void> | null = null;
  private packMeta: AudioPackMeta = {
    ready: false,
    version: '',
    engine: 'kokoro-82m',
    voiceIt: 'if_sara',
    voiceZh: 'zf_001',
    itCount: 0,
    zhCount: 0,
  };

  private config: TtsConfig = {
    rate: 0.88,
    voiceEngine: 'neural_pack',
    aiTtsApiUrl: 'https://api.openai.com/v1/audio/speech',
    aiTtsApiKey: '',
    aiTtsModel: 'gpt-4o-mini-tts',
    aiTtsVoice: 'coral',
  };

  public init(): void {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }
    this.initialized = true;
    this.hydrateManifestFromStorage();

    if (!('speechSynthesis' in window)) {
      return;
    }

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      this.rawVoices = voices;

      const buildSortedList = (prefix: 'it' | 'zh'): VoiceOptionInfo[] =>
        voices
          .filter((v) => v.lang.toLowerCase().startsWith(prefix))
          .sort((a, b) => scoreVoice(b, prefix) - scoreVoice(a, prefix))
          .map((v) => {
            const quality = classifyVoiceQuality(v.name);
            const isFemalePreferred =
              prefix === 'it'
                ? FEMALE_IT_RE.test(v.name.toLowerCase())
                : FEMALE_ZH_RE.test(v.name.toLowerCase());
            const tag =
              quality === 'premium'
                ? '✨ 超清拟人'
                : quality === 'enhanced'
                ? '✨ 高清增强'
                : /google/i.test(v.name)
                ? '✨ 自然音色'
                : isFemalePreferred
                ? '女声'
                : '基础音色';
            return {
              name: v.name,
              lang: v.lang,
              quality: /google/i.test(v.name) && quality === 'standard' ? 'enhanced' : quality,
              labelZh: `${v.name} (${v.lang}) · ${tag}`,
            };
          });

      this.italianVoices = buildSortedList('it');
      this.chineseVoices = buildSortedList('zh');
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }

  private applyManifestPayload(data: ManifestPayload): void {
    const itArr = Array.isArray(data.keys?.it) ? data.keys!.it! : [];
    const zhArr = Array.isArray(data.keys?.zh) ? data.keys!.zh! : [];
    if (itArr.length === 0 && zhArr.length === 0) return;

    this.itKeys = new Set(itArr);
    this.zhKeys = new Set(zhArr);
    this.manifestLoaded = true;
    this.packMeta = {
      ready: true,
      version: data.version ?? 'v24-kokoro-w1',
      engine: data.engine ?? 'kokoro-82m',
      voiceIt: data.voiceIt ?? 'if_sara',
      voiceZh: data.voiceZh ?? 'zf_001',
      itCount: data.counts?.it ?? itArr.length,
      zhCount: data.counts?.zh ?? zhArr.length,
    };
  }

  private hydrateManifestFromStorage(): void {
    try {
      const raw = window.localStorage.getItem(MANIFEST_LS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as ManifestPayload;
      this.applyManifestPayload(parsed);
    } catch {
      // ignore corrupted storage entry
    }
  }

  public preloadManifest(): Promise<void> {
    this.init();
    return this.ensureManifestLoaded();
  }

  private ensureManifestLoaded(): Promise<void> {
    if (typeof window === 'undefined') return Promise.resolve();
    if (!this.manifestPromise) {
      this.manifestPromise = (async () => {
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 5000);
          const res = await fetch(`${DEFAULT_AUDIO_PACK_BASE_URL}/manifest.json`, {
            signal: controller.signal,
          });
          window.clearTimeout(timer);
          if (!res.ok) return;
          const data = (await res.json()) as ManifestPayload;
          this.applyManifestPayload(data);
          try {
            window.localStorage.setItem(MANIFEST_LS_KEY, JSON.stringify(data));
          } catch {
            // ignore quota limits
          }
        } catch {
          // keep hydrated offline manifest if available
        }
      })();
    }
    return this.manifestPromise;
  }

  public hasAudioClip(lang: 'it' | 'zh', rawText: string): boolean {
    const cleaned = cleanSpokenText(rawText);
    if (!cleaned) return false;
    const key = ttsClipKey(lang, cleaned);
    return lang === 'it' ? this.itKeys.has(key) : this.zhKeys.has(key);
  }

  public getAudioPackMeta(): AudioPackMeta {
    return { ...this.packMeta };
  }

  public setRate(rate: 0.78 | 0.88): void {
    this.config.rate = rate;
  }

  public getPlaybackMultiplier(): number {
    return this.config.rate === 0.78 ? 0.85 : 1.0;
  }

  public configure(settings: ParentSettings): void {
    this.config = {
      rate: settings.ttsRate ?? 0.88,
      voiceEngine: settings.voiceEngine ?? 'neural_pack',
      preferredItVoiceName: settings.preferredItVoiceName,
      preferredZhVoiceName: settings.preferredZhVoiceName,
      aiTtsApiUrl: settings.aiTtsApiUrl?.trim() || 'https://api.openai.com/v1/audio/speech',
      aiTtsApiKey: settings.aiTtsApiKey?.trim() || '',
      aiTtsModel: settings.aiTtsModel?.trim() || 'gpt-4o-mini-tts',
      aiTtsVoice: settings.aiTtsVoice?.trim() || 'coral',
    };
  }

  public getAvailableVoices(langPrefix: 'it' | 'zh'): VoiceOptionInfo[] {
    this.init();
    return langPrefix === 'it' ? this.italianVoices : this.chineseVoices;
  }

  private resolveBrowserVoice(langPrefix: 'it' | 'zh'): SpeechSynthesisVoice | null {
    this.init();
    const list = this.rawVoices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (list.length === 0) return null;

    const preferredName =
      langPrefix === 'it' ? this.config.preferredItVoiceName : this.config.preferredZhVoiceName;
    if (preferredName) {
      const explicit = list.find((v) => v.name === preferredName);
      if (explicit) return explicit;
    }
    return [...list].sort((a, b) => scoreVoice(b, langPrefix) - scoreVoice(a, langPrefix))[0];
  }

  public getActiveVoiceInfo(langPrefix: 'it' | 'zh'): VoiceOptionInfo | null {
    const active = this.resolveBrowserVoice(langPrefix);
    if (!active) return null;
    const avail = this.getAvailableVoices(langPrefix);
    return avail.find((item) => item.name === active.name) ?? null;
  }

  private clearTimers(): void {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  public speakItalian(text: string, onEnd?: () => void, tone: SpeakTone = 'warm'): void {
    this.speakItalianSequence([text], onEnd, tone);
  }

  public speakChinese(text: string, onEnd?: () => void, tone: SpeakTone = 'gentle'): void {
    this.speakChineseSequence([text], onEnd, tone);
  }

  public speakItalianSequence(texts: string[], onEnd?: () => void, tone: SpeakTone = 'warm'): void {
    void this.speakSequenceWithLanguage(texts, 'it', tone, onEnd);
  }

  public speakChineseSequence(
    texts: string[],
    onEnd?: () => void,
    tone: SpeakTone = 'gentle'
  ): void {
    void this.speakSequenceWithLanguage(texts, 'zh', tone, onEnd);
  }

  public testVoice(lang: 'it' | 'zh', onEnd?: () => void): void {
    if (lang === 'it') {
      this.speakItalian(
        'Ciao Yumo! Che gioia esplorare insieme l’isola di carta oggi! Sei pronta?',
        onEnd,
        'cheerful'
      );
    } else {
      this.speakChinese(
        '羽墨你好呀！不用着急，我们一起慢慢看看这一题，小猫头鹰随时陪着你哦。',
        onEnd,
        'gentle'
      );
    }
  }

  private async speakSequenceWithLanguage(
    texts: string[],
    lang: 'it' | 'zh',
    tone: SpeakTone,
    onEnd?: () => void
  ): Promise<void> {
    this.stop();
    const myGen = this.generation;
    const segments = texts.map((t) => cleanSpokenText(t)).filter(Boolean);
    if (segments.length === 0) {
      onEnd?.();
      return;
    }

    const playAt = (idx: number) => {
      if (myGen !== this.generation) return;
      if (idx >= segments.length) {
        onEnd?.();
        return;
      }

      const next = () => {
        if (myGen !== this.generation) return;
        if (idx + 1 >= segments.length) {
          onEnd?.();
          return;
        }
        this.pauseTimer = window.setTimeout(() => {
          playAt(idx + 1);
        }, 200);
      };

      void this.speakSingleSegment(segments[idx], lang, tone, myGen, next);
    };

    playAt(0);
  }

  private async speakSingleSegment(
    cleaned: string,
    lang: 'it' | 'zh',
    tone: SpeakTone,
    myGen: number,
    onEnd?: () => void
  ): Promise<void> {
    if (myGen !== this.generation) return;

    if (this.config.voiceEngine === 'openai_compatible' && this.config.aiTtsApiKey) {
      const playedAi = await this.trySpeakViaAiNeural(cleaned, lang, tone, myGen, onEnd);
      if (playedAi || myGen !== this.generation) {
        return;
      }
    }

    if (this.config.voiceEngine === 'neural_pack') {
      const playedPack = await this.trySpeakViaNeuralPack(cleaned, lang, myGen, onEnd);
      if (playedPack || myGen !== this.generation) {
        return;
      }
    }

    this.speakViaBrowserProsody(cleaned, lang, myGen, onEnd);
  }

  private async trySpeakViaNeuralPack(
    cleanedText: string,
    lang: 'it' | 'zh',
    myGen: number,
    onEnd?: () => void
  ): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    const key = ttsClipKey(lang, cleanedText);
    const url = `${DEFAULT_AUDIO_PACK_BASE_URL}/${lang}/${key}.mp3`;
    const playbackRate = this.getPlaybackMultiplier();

    // 1. Check Cache API first (instant 0ms offline hit!)
    try {
      if ('caches' in window) {
        const cache = await window.caches.open(AUDIO_CACHE_NAME);
        const cached = await cache.match(url);
        if (myGen !== this.generation) return false;
        if (cached && cached.ok) {
          const blob = await cached.blob();
          if (myGen !== this.generation || blob.size < 256) return false;
          await audioEngine.playVoiceMedia(blob, playbackRate, onEnd);
          return true;
        }
      }
    } catch {
      // fall through to network
    }

    // 2. Ensure manifest loaded (cap wait at 1800ms so slow network never stalls playback)
    if (!this.manifestLoaded) {
      await Promise.race([
        this.ensureManifestLoaded(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1800)),
      ]);
      if (myGen !== this.generation) return false;
    }

    // 3. Skip network completely when manifest confirms clip isn't in pack yet (zero 404s)
    const keySet = lang === 'it' ? this.itKeys : this.zhKeys;
    if (this.manifestLoaded && !keySet.has(key)) {
      return false;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return false;
    }

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6500);
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeoutId);

      if (!res.ok || myGen !== this.generation) {
        return false;
      }

      if ('caches' in window) {
        const clone = res.clone();
        void window.caches
          .open(AUDIO_CACHE_NAME)
          .then((c) => c.put(url, clone))
          .catch(() => undefined);
      }

      const blob = await res.blob();
      if (myGen !== this.generation || blob.size < 256) {
        return false;
      }
      await audioEngine.playVoiceMedia(blob, playbackRate, onEnd);
      return true;
    } catch {
      return false;
    }
  }

  private async trySpeakViaAiNeural(
    cleanedText: string,
    lang: 'it' | 'zh',
    tone: SpeakTone,
    myGen: number,
    onEnd?: () => void
  ): Promise<boolean> {
    const model = this.config.aiTtsModel;
    const voice = this.config.aiTtsVoice;
    const speedFactor = this.config.rate === 0.78 ? 0.88 : 0.96;
    const cacheKey = `ai_${model}_${voice}_${lang}_${tone}_${this.config.rate}_${hashText(cleanedText)}`;

    try {
      const cachedB64 = await storageService.getCachedTtsAudio(cacheKey);
      if (myGen !== this.generation) return false;

      if (cachedB64) {
        const buf = base64ToArrayBuffer(cachedB64);
        await audioEngine.playVoiceBuffer(buf, 1.0, onEnd);
        return true;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return false;
      }

      const toneHintIt =
        tone === 'cheerful'
          ? 'Speak with bright smiling encouragement and lively curiosity.'
          : tone === 'gentle'
          ? 'Speak softly, patiently, and soothingly with warm pauses.'
          : 'Speak like a warm, expressive caring older sister storytelling calmly.';
      const toneHintZh =
        tone === 'cheerful'
          ? '用像豆包一样开朗带笑、轻快真诚的语气夸奖或陪伴10岁女孩。'
          : '用像豆包一样温柔自然、有呼吸停顿的大姐姐语气慢慢讲解，亲切不催促。';

      const bodyObj: Record<string, unknown> = {
        model,
        voice,
        input: cleanedText,
        response_format: 'mp3',
        speed: speedFactor,
      };
      if (model.toLowerCase().includes('gpt-4o-mini-tts')) {
        bodyObj.instructions =
          lang === 'it'
            ? `Natural warm expressive Italian for a 10-year-old girl. ${toneHintIt}`
            : toneHintZh;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 9000);
      const res = await fetch(this.config.aiTtsApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.aiTtsApiKey}`,
        },
        body: JSON.stringify(bodyObj),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (!res.ok || myGen !== this.generation) {
        return false;
      }

      const buf = await res.arrayBuffer();
      if (myGen !== this.generation || buf.byteLength < 128) {
        return false;
      }

      void storageService.saveCachedTtsAudio(cacheKey, arrayBufferToBase64(buf));
      await audioEngine.playVoiceBuffer(buf, 1.0, onEnd);
      return true;
    } catch {
      return false;
    }
  }

  private speakViaBrowserProsody(
    cleanedText: string,
    lang: 'it' | 'zh',
    myGen: number,
    onEnd?: () => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }

    const sentences = splitLongSentences(cleanedText);
    if (sentences.length === 0) {
      onEnd?.();
      return;
    }

    const voice = this.resolveBrowserVoice(lang);
    const bcp47 = voice?.lang || (lang === 'it' ? 'it-IT' : 'zh-CN');
    const rate = this.config.rate === 0.78 ? 0.85 : 0.96;
    audioEngine.setSpeechDucking(true);

    const speakChunk = (idx: number) => {
      if (myGen !== this.generation) return;
      if (idx >= sentences.length) {
        this.clearTimers();
        audioEngine.setSpeechDucking(false);
        onEnd?.();
        return;
      }

      const chunk = sentences[idx];
      let settled = false;
      const advance = () => {
        if (settled) return;
        settled = true;
        this.clearTimers();
        if (myGen !== this.generation) return;

        if (idx + 1 >= sentences.length) {
          audioEngine.setSpeechDucking(false);
          onEnd?.();
        } else {
          this.pauseTimer = window.setTimeout(() => {
            speakChunk(idx + 1);
          }, 160);
        }
      };

      try {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = bcp47;
        utterance.rate = rate;
        utterance.pitch = 1.0;
        if (voice) {
          utterance.voice = voice;
        }
        utterance.onend = advance;
        utterance.onerror = advance;

        // Safety watchdog in case iPad Safari drops an utterance onend callback
        this.watchdogTimer = window.setTimeout(advance, Math.max(4500, chunk.length * 165));
        window.speechSynthesis.speak(utterance);
      } catch {
        advance();
      }
    };

    speakChunk(0);
  }

  public stop(): void {
    this.generation += 1;
    this.clearTimers();
    audioEngine.stopVoiceBuffer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    audioEngine.setSpeechDucking(false);
  }
}

export const ttsService = new TtsService();
