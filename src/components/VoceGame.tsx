import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AttemptRecord, TermGlossaryEntry, VoceQuest, VoiceClipRecord } from '../types/curriculum';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import { buildQuestDictionary } from '../utils/dizionario';
import { QuestEmblemBadge } from './ComicIllustration';
import { getSubjectMeta } from '../utils/subjectEmblems';
import { GlossaryText } from './GlossaryText';
import { QuestStageShell } from './QuestStageShell';
import type { DockMode } from './QuestStageShell';

interface VoceGameProps {
  quest: VoceQuest;
  sessionId: string;
  stageLabel?: string;
  sessionCombo?: number;
  bgmPlaying?: boolean;
  onToggleBgm?: () => void;
  ttsRate?: 0.78 | 0.88;
  onToggleTtsRate?: () => void;
  onBack?: () => void;
  onComplete: (attempt: AttemptRecord, voiceClip?: VoiceClipRecord) => void;
  onOpenRule: () => void;
  onOpenOwlGuide?: () => void;
  onCompanionTalk: (
    it: string,
    zh: string,
    mood: 'idle' | 'happy' | 'thinking' | 'encouraging' | 'listening'
  ) => void;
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
  stageLabel,
  sessionCombo = 0,
  bgmPlaying = false,
  onToggleBgm,
  ttsRate,
  onToggleTtsRate,
  onBack,
  onComplete,
  onOpenRule,
  onOpenOwlGuide,
  onCompanionTalk,
}) => {
  const startTimeRef = useRef<number>(0);
  const firstActionRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [usedHint, setUsedHint] = useState(false);
  const [ttsReplays, setTtsReplays] = useState(0);
  const [activeGlossary, setActiveGlossary] = useState<TermGlossaryEntry | null>(null);
  const [litKeywords, setLitKeywords] = useState<string[]>([]);

  const { questEntries, inlineEntries, allEntries } = useMemo(
    () => buildQuestDictionary(quest),
    [quest]
  );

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
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioEngine.setRecordingMute(false);
    };
  }, [quest.id]);

  const markFirstAction = () => {
    if (firstActionRef.current === null) {
      firstActionRef.current = Date.now() - startTimeRef.current;
    }
  };

  const speak = (text: string) => {
    audioEngine.unlock();
    setTtsReplays((n) => n + 1);
    ttsService.speakItalian(text);
  };

  const handleSelectTerm = (entry: TermGlossaryEntry) => {
    audioEngine.playHint();
    setActiveGlossary(entry);
  };

  const lightKeyword = (termIt: string) => {
    markFirstAction();
    speak(termIt);
    if (!litKeywords.includes(termIt)) {
      const next = [...litKeywords, termIt];
      setLitKeywords(next);
      audioEngine.playComboChime(next.length);
    } else {
      audioEngine.playTap();
    }
  };

  const startRecording = async () => {
    markFirstAction();
    setMicNote('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicNote('Il microfono non è disponibile qui: scegli una carta-frase qui sotto!');
      setUseStickerMode(true);
      return;
    }
    try {
      audioEngine.setRecordingMute(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const supported = pickSupportedMimeType();
      const rec = supported
        ? new MediaRecorder(stream, { mimeType: supported })
        : new MediaRecorder(stream);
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
      setMicNote('Permesso microfono non attivo: puoi scegliere una carta-frase qui sotto!');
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

  const finishVoiceQuest = async (skipOverride?: string) => {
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
    } else if (skipOverride || selectedSticker) {
      clip = {
        id: `voice_${now}_${Math.random().toString(36).slice(2, 6)}`,
        questId: quest.id,
        questTitleIt: quest.titleIt,
        createdAt: new Date().toISOString(),
        durationSec: 0,
        mode: 'sticker',
        selectedText: skipOverride ?? selectedSticker ?? undefined,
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

  const meta = getSubjectMeta(quest.schoolSubject, quest.sceneId);
  const kwTotal = quest.oralPrepKeywordsIt?.length ?? 0;
  const kwPct = kwTotal > 0 ? Math.round((litKeywords.length / kwTotal) * 60) : 0;
  const readyToSave = Boolean(audioBlob || selectedSticker);
  const progressPct = readyToSave ? 100 : Math.min(80, 20 + kwPct);

  const dockMode: DockMode = readyToSave ? 'ready' : 'idle';
  const dockMessageIt = recording
    ? `Sto ascoltando con gioia… (${recordSeconds}s)`
    : readyToSave
    ? 'Fantastica! Premi CONSERVA ★ per salvare nell’albero.'
    : 'Nessun voto! Tocca le parole d’oro e parla o scegli una carta.';

  const leftPane = (
    <div className="quest-story-card">
      <QuestEmblemBadge
        sceneId={quest.sceneId}
        schoolSubject={quest.schoolSubject}
        variant="floating"
        highlightCue={readyToSave}
      />
      <div className="duo-dialogue-bubble">
        <span>
          <GlossaryText
            text={quest.promptIt}
            glossary={inlineEntries}
            onSelectTerm={handleSelectTerm}
          />
        </span>
        <button
          type="button"
          className="quest-mini-audio"
          onClick={() => speak(quest.promptIt)}
          aria-label="Ascolta domanda"
        >
          🔊
        </button>
      </div>

      {kwTotal > 0 && (
        <div className="duo-oral-prep">
          <div className="duo-oral-prep__head">
            <strong>✨ 点亮关键词 ({litKeywords.length}/{kwTotal})</strong>
            <button
              type="button"
              className="duo-mini-pill-btn"
              onClick={() => speak(quest.modelAnswerIt)}
            >
              💡 听示范
            </button>
          </div>
          <div className="duo-oral-chips">
            {quest.oralPrepKeywordsIt?.map((kw) => {
              const lit = litKeywords.includes(kw.termIt);
              return (
                <button
                  key={kw.termIt}
                  type="button"
                  className={`duo-kw-chip ${lit ? 'duo-kw-chip--lit' : ''}`}
                  onClick={() => lightKeyword(kw.termIt)}
                >
                  <strong>
                    {lit ? '★ ' : '🔊 '}
                    {kw.termIt}
                  </strong>
                  <span>{kw.cueZh}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="duo-starter-row">
        {quest.starterChipsIt.map((chip) => (
          <button
            key={chip}
            type="button"
            className="duo-mini-tag duo-mini-tag--btn"
            onClick={() => speak(chip)}
          >
            🔊 {chip}
          </button>
        ))}
      </div>
    </div>
  );

  const rightPane = (
    <div className="quest-choice-pane">
      <div className="quest-choice-pane__top">
        <span className="duo-subject-pill" style={{ background: meta.pillBg }}>
          🌳 Albero dei Sussurri · {meta.labelIt}
        </span>
        <button
          type="button"
          className="duo-mini-pill-btn"
          onClick={() => setUseStickerMode((m) => !m)}
        >
          {useStickerMode ? '🎙️ 切换录音' : '🎴 用贴纸回应'}
        </button>
      </div>

      {!useStickerMode ? (
        <div className="duo-voce-orb-box">
          <button
            type="button"
            className={`duo-record-orb ${recording ? 'duo-record-orb--active' : ''}`}
            onClick={() => (recording ? stopRecording() : void startRecording())}
          >
            <span className="duo-record-orb__ico">{recording ? '■' : '🎙️'}</span>
            <span className="duo-record-orb__lbl">
              {recording ? `Stop (${recordSeconds}s)` : audioUrl ? 'Rifà' : 'Parla'}
            </span>
          </button>
          <p className="duo-voce-orb-box__hint">
            {recording
              ? 'Ti ascolto con calma…'
              : audioUrl
              ? 'Voce salvata! Riascoltala o premi CONSERVA ★'
              : 'Tocca il microfono quando sei pronta (nessun voto)'}
          </p>
          {audioUrl && <audio controls src={audioUrl} className="duo-audio-player" />}
          {micNote && <div className="quest-inline-nudge">💛 {micNote}</div>}
        </div>
      ) : (
        <div className="duo-tile-list">
          {quest.stickerFallbackOptionsIt.map((st, idx) => {
            const isPicked = selectedSticker === st;
            return (
              <button
                key={st}
                type="button"
                className={`duo-tile duo-tile--choice ${isPicked ? 'duo-tile--correct' : ''}`}
                onClick={() => {
                  markFirstAction();
                  audioEngine.playTap();
                  setSelectedSticker(st);
                  speak(st);
                }}
              >
                <span className="duo-tile__letter">{idx + 1}</span>
                <span className="duo-tile__text">{st}</span>
                <span className="duo-tile__status" aria-hidden="true">
                  {isPicked ? '✓' : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <QuestStageShell
      sceneId={quest.sceneId}
      schoolSubject={quest.schoolSubject}
      module="voce"
      titleIt={quest.titleIt}
      titleZh={quest.titleZh}
      unitTagZh={quest.unitTagZh}
      stageLabel={stageLabel}
      level={quest.level}
      progressPct={progressPct}
      progressLabel={kwTotal > 0 ? `${litKeywords.length}/${kwTotal}` : undefined}
      sessionCombo={sessionCombo}
      layout="split"
      bgmPlaying={bgmPlaying}
      onToggleBgm={onToggleBgm}
      ttsRate={ttsRate}
      onToggleTtsRate={onToggleTtsRate}
      onBack={onBack}
      onSpeak={() => speak(quest.promptIt)}
      hint={quest.hint}
      usedHint={usedHint}
      onHintToggle={(open) => {
        if (open) setUsedHint(true);
      }}
      mappaLampo={quest.mappaLampo}
      glossary={inlineEntries}
      onSelectTerm={handleSelectTerm}
      activeGlossary={activeGlossary}
      onCloseGlossary={() => setActiveGlossary(null)}
      dizionarioEntries={questEntries}
      allDizionarioEntries={allEntries}
      onSpeakText={speak}
      onOpenRule={onOpenRule}
      onOpenOwlGuide={onOpenOwlGuide}
      dockMode={dockMode}
      dockMessageIt={dockMessageIt}
      dockSecondaryLabel="Salta per oggi"
      onDockSecondary={() => void finishVoiceQuest('(Saltato serenamente oggi)')}
      dockPrimaryLabel="CONSERVA ★"
      dockPrimaryDisabled={!readyToSave}
      onDockPrimary={() => void finishVoiceQuest()}
      leftPane={leftPane}
      rightPane={rightPane}
    />
  );
};
