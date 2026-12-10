// Italian Web Speech API TTS service calibrated for iPad Safari & bilingual scaffolding

class TtsService {
  private italianVoice: SpeechSynthesisVoice | null = null;
  private rate: 0.78 | 0.88 = 0.84 as 0.78 | 0.88;
  private initialized = false;

  public init(): void {
    if (this.initialized || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    this.initialized = true;
    this.rate = 0.88;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const itVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('it'));
      if (itVoices.length > 0) {
        const preferred = itVoices.find((v) =>
          /alice|federica|elsa|paola|silvia|google italiano/i.test(v.name)
        );
        this.italianVoice = preferred ?? itVoices[0];
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }

  public setRate(rate: 0.78 | 0.88): void {
    this.rate = rate;
  }

  public speakItalian(text: string, onEnd?: () => void): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }
    this.init();
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'it-IT';
      utterance.rate = this.rate;
      utterance.pitch = 1.02;
      if (this.italianVoice) {
        utterance.voice = this.italianVoice;
      }
      if (onEnd) {
        utterance.onend = () => onEnd();
        utterance.onerror = () => onEnd();
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      onEnd?.();
    }
  }

  public stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }
}

export const ttsService = new TtsService();
