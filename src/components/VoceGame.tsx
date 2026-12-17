import React, { useEffect, useRef, useState } from 'react';
import type { AttemptRecord, TermGlossaryEntry, VoceQuest, VoiceClipRecord } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { ComicIllustration } from './ComicIllustration';
import { GlossaryPopover, GlossaryText } from './GlossaryText';
import { MappaLampoCard } from './MappaLampoCard';

interface VoceGameProps {
  quest: VoceQuest;
  sessionId: string;
  onComplete: (attempt: AttemptRecord, voiceClip?: VoiceClipRecord) => void;
  onOpenRule: () => void;
  onCompanionTalk: (it: string, zh: string, mood: 'idle' | 'happy' | 'thinking' | 'encouraging' | 'listening') => void;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export const VoceGame: React.FC<VoceGameProps> = ({
  quest,
  sessionId,
  onComplete,
  onOpenRule,
  onCompanionTalk,
}) => {
  const startTimeRef = useRef<number>(Date.now());
  const firstActionRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [ttsReplays, setTtsReplays] = useState(0);
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState<string>('audio/webm');
  const [micNote, setMicNote] = useState('');
  const [useStickerMode, setUseStickerMode] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    firstActionRef.current = null;
    setShowHint(false);
    setUsedHint(false);
    setTtsReplays(0);
    setActiveGlossary(null);
    setRecording(false);
    setRecordSeconds(0);
    setAudioUrl(null);
    setAudioBlob(null);
    setMicNote('');
    setUseStickerMode(false);
    setSelectedSticker(null);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioEngine.setRecordingMute(false);
    };
  }, [quest]);

  const markFirstAction = () => {
    if (firstActionRef.current === null) {
      firstActionRef.current = Date.now() - startTimeRef.current;
    }
  };

  const speak = (text: string) => {
    setTtsReplays((n) => n + 1);
    ttsService.speakItalian(text);
  };

  const handleSelectTerm = (entry: TermGlossaryEntry) => {
    audioEngine.playHint();
    setUsedHint(true);
    setActiveGlossary(entry);
  };

  const startRecording = async () => {
    markFirstAction();
    setMicNote('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicNote('Il microfono non è disponibile qui: usa pure le carte-frase qui sotto!');
      setUseStickerMode(true);
      return;
    }
    try {
      audioEngine.setRecordingMute(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const supported = pickSupportedMimeType();
      const rec = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
      recorderRef.current = rec;
      setMimeType(rec.mimeType || supported || 'audio/webm');
      chunksRef.current = [];

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        audioEngine.setRecordingMute(false);
      };

      rec.start();
      setRecording(true);
      setRecordSeconds(0);
      onCompanionTalk('Ti ascolto con gioia, prenditi tutto il tempo che vuoi!', '我在认真听哦，慢慢说没关系！', 'listening');
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      audioEngine.setRecordingMute(false);
      setMicNote('Permesso microfono non attivo: puoi rispondere scegliendo una carta-frase qui sotto!');
      setUseStickerMode(true);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      audioEngine.setRecordingMute(false);
    }
    setRecording(false);
  };

  const finishVoiceQuest = async () => {
    const now = Date.now();
    let clip: VoiceClipRecord | undefined;

    if (audioBlob) {
      const b64 = await blobToBase64(audioBlob);
      clip = {
        id: `voice_${now}_${Math.random().toString(36).slice(2, 6)}`,
        questId: quest.id,
        questTitleIt: quest.titleIt,
        createdAt: new Date().toISOString(),
        durationSec: Math.max(1, recordSeconds),
        mode: 'audio',
        mimeType,
        audioBase64: b64,
        synced: false,
      };
    } else if (selectedSticker) {
      clip = {
        id: `voice_${now}_${Math.random().toString(36).slice(2, 6)}`,
        questId: quest.id,
        questTitleIt: quest.titleIt,
        createdAt: new Date().toISOString(),
        durationSec: 0,
        mode: 'sticker',
        selectedText: selectedSticker,
        synced: false,
      };
    }

    audioEngine.playSuccess();
    onCompanionTalk(quest.celebrationIt, '谢谢你和树洞分享心声！', 'happy');
    onComplete(
      {
        id: `att_${now}_${Math.random().toString(36).slice(2, 7)}`,
        sessionId,
        timestamp: new Date().toISOString(),
        module: 'voce',
        subSkill: 'oral_expression',
        questId: quest.id,
        questTitleIt: quest.titleIt,
        level: quest.level,
        schoolSubject: quest.schoolSubject,
        firstTrySuccess: true,
        attemptCount: 1,
        usedChineseHint: usedHint,
        ttsReplays,
        thinkingTimeMs: firstActionRef.current ?? now - startTimeRef.current,
        durationMs: now - startTimeRef.current,
        completed: true,
      },
      clip
    );
  };

  return (
    <section className="paper-card game-stage">
      <div className="game-stage__head">
        <div className="game-stage__title-wrap">
          <span
            className="game-stage__medallion"
            style={{ background: 'linear-gradient(145deg, #7ED957 0%, #408C45 100%)' }}
            aria-hidden="true"
          >
            🌳
          </span>
          <div>
            <div className="game-stage__eyebrow">
              Albero dei Sussurri · {quest.unitTagZh ? `${quest.unitTagZh} · ` : ''}
              {quest.level} · {quest.titleZh}
            </div>
            <h2 className="game-stage__title">{quest.titleIt}</h2>
          </div>
        </div>

        <div className="game-stage__tools">
          <button type="button" className="btn btn--tts btn--sm" onClick={() => speak(quest.promptIt)}>
            🔊 Domanda
          </button>
          <button
            type="button"
            className="btn btn--tts btn--sm"
            onClick={() => speak(quest.modelAnswerIt)}
          >
            💡 Esempio di Pieghetta
          </button>
          <button
            type="button"
            className="btn btn--scaffold btn--sm"
            onClick={() => {
              audioEngine.playHint();
              setShowHint((s) => !s);
              setUsedHint(true);
            }}
          >
            🐼 {showHint ? '收起中文提示' : '中文提示'}
          </button>
          <button type="button" className="btn btn--soft btn--sm" onClick={onOpenRule}>
            ? Regola
          </button>
        </div>
      </div>

      <ComicIllustration sceneId={quest.sceneId} />

      {quest.mappaLampo && (
        <MappaLampoCard
          mappa={quest.mappaLampo}
          glossary={quest.termGlossary}
          onSelectTerm={handleSelectTerm}
          onSpeak={speak}
        />
      )}

      {activeGlossary && (
        <GlossaryPopover
          entry={activeGlossary}
          onSpeak={speak}
          onClose={() => setActiveGlossary(null)}
        />
      )}

      {showHint && (
        <div className="scaffold-box">
          <div className="scaffold-box__title">🐼 中文脚手架</div>
          <p>{quest.hint.zhSummary}</p>
        </div>
      )}

      <div className="instruction-strip">
        <span>
          🌙{' '}
          <GlossaryText
            text={quest.promptIt}
            glossary={quest.termGlossary}
            onSelectTerm={handleSelectTerm}
          />
        </span>
      </div>

      {quest.oralPrepKeywordsIt && quest.oralPrepKeywordsIt.length > 0 && (
        <div className="oral-prep-box">
          <div className="oral-prep-box__head">
            <strong>🎤 Prova Orale Serena · 课堂口试小抄卡</strong>
            <span>Puoi usare sinonimi e fare pause: conta la tua idea, nessun voto!</span>
          </div>
          <div className="oral-prep-chips">
            {quest.oralPrepKeywordsIt.map((kw) => (
              <button
                key={kw.termIt}
                type="button"
                className="oral-prep-chip"
                onClick={() => speak(kw.termIt)}
              >
                <strong>🔊 {kw.termIt}</strong>
                <span>{kw.cueZh}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-soft)', marginBottom: '8px' }}>
          Mattoncini di partenza (tocca per ascoltare):
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {quest.starterChipsIt.map((chip) => (
            <button
              key={chip}
              type="button"
              className="btn btn--soft btn--sm"
              onClick={() => speak(chip)}
            >
              🔊 {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="voce-recorder">
        {!useStickerMode ? (
          <>
            <button
              type="button"
              className={`record-orb ${recording ? 'record-orb--active' : ''}`}
              onClick={() => (recording ? stopRecording() : void startRecording())}
            >
              {recording ? 'Stop ■' : audioUrl ? 'Rifà 🎙️' : 'Parla 🎙️'}
            </button>
            <div style={{ fontWeight: 700 }}>
              {recording
                ? `Sto ascoltando… (${recordSeconds}s)`
                : audioUrl
                ? 'Voce salvata nell’albero! Riascoltala o inviala.'
                : 'Tocca il cerchio quando sei pronta (nessun voto, nessuna fretta)'}
            </div>
            {audioUrl && <audio controls src={audioUrl} style={{ maxWidth: '100%' }} />}

            {micNote && <p style={{ color: 'var(--coral-dark)', fontWeight: 600 }}>{micNote}</p>}

            <button
              type="button"
              className="btn btn--soft btn--sm"
              onClick={() => setUseStickerMode(true)}
            >
              🎴 Preferisco scegliere una carta-frase oggi (用贴纸卡片回应)
            </button>
          </>
        ) : (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <strong>Scegli la frase che ti rappresenta oggi:</strong>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={() => setUseStickerMode(false)}
              >
                🎙️ Torna al microfono
              </button>
            </div>
            <div className="choice-grid">
              {quest.stickerFallbackOptionsIt.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`choice-card ${selectedSticker === st ? 'choice-card--correct' : ''}`}
                  onClick={() => {
                    markFirstAction();
                    audioEngine.playTap();
                    setSelectedSticker(st);
                    speak(st);
                  }}
                >
                  <span>{st}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn--primary"
          disabled={!audioBlob && !selectedSticker}
          onClick={() => void finishVoiceQuest()}
        >
          Custodisci nell’Albero dei Sussurri →
        </button>
        <button
          type="button"
          className="btn btn--soft"
          onClick={() => {
            setSelectedSticker('(Saltato serenamente oggi)');
            void finishVoiceQuest();
          }}
        >
          Salta per oggi con serenità
        </button>
      </div>
    </section>
  );
};
