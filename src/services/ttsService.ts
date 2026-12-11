// Expressive Bilingual Voice Service (Italian + Chinese)
// - Smart voice ranking prioritizing iPadOS Neural Premium / Enhanced / Siri voices
// - Doubao-style clause splitting, natural breathing pauses & emotional pitch/rate contours
// - Automatic BGM ducking during speech + iPad Safari end-event watchdog
// - Optional OpenAI-compatible AI Neural TTS (e.g. gpt-4o-mini-tts / Doubao-compatible proxy)
//   with permanent IndexedDB audio caching and graceful offline fallback.

import type { ParentSettings, SpeakTone, VoiceEngineMode } from '../types/curriculum';
import { audioEngine } from './audioEngine';
import { storageService } from './storageService';

export interface VoiceOptionInfo {
  name: string;
  lang: string;
  quality: 'premium' | 'enhanced' | 'standard';
  labelZh: string;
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
  if (/compact|fred|albert|junior|bad|whisper|zarvox/.test(n)) score -= 90;

  if (langPrefix === 'it') {
    if (l === 'it-it' || l === 'it_it') score += 20;
    if (/federica|isabella|emma/.test(n)) score += 60;
    else if (/elsa|paola|silvia|alice|giulia|chiara/.test(n)) score += 40;
  } else {
    if (l.startsWith('zh-cn') || l.startsWith('zh_cn')) score += 30;
    if (/xiaoxiao|yushu|tingting|ting-ting|lili|meijia|sinji/.test(n)) score += 55;
  }

  return score;
}

function cleanSpokenText(raw: string): string {
  return raw
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/_+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSpokenClauses(text: string): string[] {
  const cleaned = cleanSpokenText(text);
  if (!cleaned) return [];

  // Split gently at sentence endings and narrator colons ("dice:", "esempio:")
  const rawParts = cleaned
    .split(/(?<=[.!?…。！？；;])\s+|(?<=\bdice:|\besempio:)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  // Split extra-long clauses (>48 chars) at commas so pacing breathes naturally
  const result: string[] = [];
  for (const part of rawParts) {
    if (part.length > 48 && /[,，]/.test(part)) {
      const subParts = part
        .split(/(?<=[,，])\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const sp of subParts) {
        result.push(sp);
      }
    } else {
      result.push(part);
    }
  }
  return result.length > 0 ? result : [cleaned];
}

function computeClauseProsody(
  clause: string,
  baseRate: number,
  tone: SpeakTone
): { pitch: number; rate: number; pauseAfterMs: number } {
  const trimmed = clause.trim();
  const endsQuestion = /[?？]$/.test(trimmed);
  const endsExclaim = /[!！]$/.test(trimmed);
  const endsSoftPause = /[,，:：]$/.test(trimmed);

  let pitch = 1.04;
  let rateMul = 1.0;
  let pauseAfterMs = 210;

  if (tone === 'cheerful') {
    pitch = 1.09;
    rateMul = 1.04;
    pauseAfterMs = 190;
  } else if (tone === 'gentle') {
    pitch = 1.02;
    rateMul = 0.94;
    pauseAfterMs = 230;
  } else if (tone === 'story') {
    pitch = 1.03;
    rateMul = 0.97;
    pauseAfterMs = 230;
  }

  if (endsQuestion) {
    pitch = Math.min(1.13, pitch + 0.05);
    rateMul *= 0.98;
    pauseAfterMs = 240;
  } else if (endsExclaim) {
    pitch = Math.min(1.14, pitch + 0.05);
    rateMul *= 1.03;
    pauseAfterMs = 200;
  } else if (endsSoftPause) {
    pauseAfterMs = 135;
  }

  const rate = Math.min(1.06, Math.max(0.72, baseRate * rateMul));
  return { pitch, rate, pauseAfterMs };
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

  private config: TtsConfig = {
    rate: 0.88,
    voiceEngine: 'browser',
    aiTtsApiUrl: 'https://api.openai.com/v1/audio/speech',
    aiTtsApiKey: '',
    aiTtsModel: 'gpt-4o-mini-tts',
    aiTtsVoice: 'coral',
  };

  public init(): void {
    if (this.initialized || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    this.initialized = true;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      this.rawVoices = voices;

      const buildSortedList = (prefix: 'it' | 'zh'): VoiceOptionInfo[] =>
        voices
          .filter((v) => v.lang.toLowerCase().startsWith(prefix))
          .sort((a, b) => scoreVoice(b, prefix) - scoreVoice(a, prefix))
          .map((v) => {
            const quality = classifyVoiceQuality(v.name);
            const tag =
              quality === 'premium'
                ? '✨ 超清拟人'
                : quality === 'enhanced'
                ? '✨ 高清增强'
                : /google/i.test(v.name)
                ? '✨ 自然音色'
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

  public setRate(rate: 0.78 | 0.88): void {
    this.config.rate = rate;
  }

  public configure(settings: ParentSettings): void {
    this.config = {
      rate: settings.ttsRate ?? 0.88,
      voiceEngine: settings.voiceEngine ?? 'browser',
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
    void this.speakWithLanguage(text, 'it', tone, onEnd);
  }

  public speakChinese(text: string, onEnd?: () => void, tone: SpeakTone = 'gentle'): void {
    void this.speakWithLanguage(text, 'zh', tone, onEnd);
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

  private async speakWithLanguage(
    text: string,
    lang: 'it' | 'zh',
    tone: SpeakTone,
    onEnd?: () => void
  ): Promise<void> {
    this.stop();
    const myGen = this.generation;
    const cleaned = cleanSpokenText(text);
    if (!cleaned) {
      onEnd?.();
      return;
    }

    if (this.config.voiceEngine === 'openai_compatible' && this.config.aiTtsApiKey) {
      const playedAi = await this.trySpeakViaAiNeural(cleaned, lang, tone, myGen, onEnd);
      if (playedAi || myGen !== this.generation) {
        return;
      }
    }

    this.speakViaBrowserProsody(cleaned, lang, tone, myGen, onEnd);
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
    tone: SpeakTone,
    myGen: number,
    onEnd?: () => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }

    const clauses = splitSpokenClauses(cleanedText);
    if (clauses.length === 0) {
      onEnd?.();
      return;
    }

    const voice = this.resolveBrowserVoice(lang);
    const bcp47 = voice?.lang || (lang === 'it' ? 'it-IT' : 'zh-CN');
    audioEngine.setSpeechDucking(true);

    const speakChunk = (idx: number) => {
      if (myGen !== this.generation) return;
      if (idx >= clauses.length) {
        this.clearTimers();
        audioEngine.setSpeechDucking(false);
        onEnd?.();
        return;
      }

      const clause = clauses[idx];
      const { pitch, rate, pauseAfterMs } = computeClauseProsody(clause, this.config.rate, tone);

      let settled = false;
      const advance = () => {
        if (settled) return;
        settled = true;
        this.clearTimers();
        if (myGen !== this.generation) return;

        if (idx + 1 >= clauses.length) {
          audioEngine.setSpeechDucking(false);
          onEnd?.();
        } else {
          this.pauseTimer = window.setTimeout(() => {
            speakChunk(idx + 1);
          }, pauseAfterMs);
        }
      };

      try {
        const utterance = new SpeechSynthesisUtterance(clause);
        utterance.lang = bcp47;
        utterance.rate = rate;
        utterance.pitch = pitch;
        if (voice) {
          utterance.voice = voice;
        }
        utterance.onend = advance;
        utterance.onerror = advance;

        // Safety watchdog in case iPad Safari drops an utterance onend callback
        this.watchdogTimer = window.setTimeout(advance, Math.max(4500, clause.length * 170));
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
