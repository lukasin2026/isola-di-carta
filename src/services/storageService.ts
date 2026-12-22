import type {
  AttemptRecord,
  CustomQuestPack,
  ParentSettings,
  SessionRecord,
  StudioCanvasState,
  SyncQueueItem,
  UserProfile,
  VoiceClipRecord,
} from '../types/curriculum';

const DB_NAME = 'yumo_isola_db';
const DB_VERSION = 2;
const LS_FALLBACK_PREFIX = 'yumo_isola_fallback_';

export const DEFAULT_PROFILE: UserProfile = {
  childName: 'Yumo',
  unlockedCharmIds: ['charm_crane', 'charm_fox'],
  completedQuestIds: [],
  streakDays: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  totalQuestsCompleted: 0,
};

export const DEFAULT_SETTINGS: ParentSettings = {
  pinCode: '2015',
  difficultyMode: 'auto',
  ttsRate: 0.88,
  dailyGoal: 3,
  bgmEnabled: true,
  bgmVolume: 'soft',
  voiceEngine: 'neural_pack',
  aiTtsApiUrl: 'https://api.openai.com/v1/audio/speech',
  aiTtsModel: 'gpt-4o-mini-tts',
  aiTtsVoice: 'coral',
  appsScriptUrl: '',
  syncToken: '',
};

export const DEFAULT_STUDIO: StudioCanvasState = {
  backgroundId: 'meadow',
  placements: [
    { uid: 'seed_1', charmId: 'charm_crane', xPercent: 32, yPercent: 42, scale: 1.1 },
    { uid: 'seed_2', charmId: 'charm_fox', xPercent: 64, yPercent: 68, scale: 1.0 },
  ],
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const stores = ['attempts', 'sessions', 'voiceClips', 'syncQueue', 'customPacks', 'kv', 'ttsCache'];
      for (const name of stores) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === 'kv' ? 'key' : 'id' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_PREFIX + storeName);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }
}

async function putInStore<T extends Record<string, unknown>>(
  storeName: string,
  value: T
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const key = LS_FALLBACK_PREFIX + storeName;
    const existing = await getAllFromStore<T>(storeName);
    const idField = storeName === 'kv' ? 'key' : 'id';
    const next = existing.filter((x) => x[idField] !== value[idField]);
    next.push(value);
    localStorage.setItem(key, JSON.stringify(next));
  }
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const key = LS_FALLBACK_PREFIX + storeName;
    const existing = await getAllFromStore<Record<string, unknown>>(storeName);
    const idField = storeName === 'kv' ? 'key' : 'id';
    const next = existing.filter((x) => x[idField] !== id);
    localStorage.setItem(key, JSON.stringify(next));
  }
}

async function clearStore(storeName: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(LS_FALLBACK_PREFIX + storeName);
  }
}

async function getKv<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDb();
    const record = await new Promise<{ key: string; value: T } | undefined>((resolve, reject) => {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.result as { key: string; value: T } | undefined);
      req.onerror = () => reject(req.error);
    });
    return record ? record.value : fallback;
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_PREFIX + 'kv_' + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
}

async function setKv<T>(key: string, value: T): Promise<void> {
  try {
    await putInStore('kv', { key, value });
  } catch {
    localStorage.setItem(LS_FALLBACK_PREFIX + 'kv_' + key, JSON.stringify(value));
  }
}

export const storageService = {
  getProfile: () => getKv<UserProfile>('profile', DEFAULT_PROFILE),
  saveProfile: (profile: UserProfile) => setKv('profile', profile),

  async getSettings(): Promise<ParentSettings> {
    const saved = await getKv<ParentSettings>('settings', DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...saved };
  },
  saveSettings: (settings: ParentSettings) => setKv('settings', settings),

  getBgmAutoEnabledV4: () => getKv<boolean>('bgmAutoEnabledV4', false),
  setBgmAutoEnabledV4: (done: boolean) => setKv('bgmAutoEnabledV4', done),

  getDeviceAccessState: () => getKv<'granted' | 'locked' | null>('deviceAccessStateV1', null),
  setDeviceAccessState: (state: 'granted' | 'locked') => setKv('deviceAccessStateV1', state),

  getStudioState: () => getKv<StudioCanvasState>('studioCanvas', DEFAULT_STUDIO),
  saveStudioState: (state: StudioCanvasState) => setKv('studioCanvas', state),

  getSeenRuleKinds: () => getKv<string[]>('seenRuleKinds', []),
  saveSeenRuleKinds: (kinds: string[]) => setKv('seenRuleKinds', kinds),

  getAttempts: () => getAllFromStore<AttemptRecord>('attempts'),
  saveAttempt: (attempt: AttemptRecord) =>
    putInStore('attempts', attempt as unknown as Record<string, unknown>),

  getSessions: () => getAllFromStore<SessionRecord>('sessions'),
  saveSession: (session: SessionRecord) =>
    putInStore('sessions', session as unknown as Record<string, unknown>),

  getVoiceClips: () => getAllFromStore<VoiceClipRecord>('voiceClips'),
  saveVoiceClip: (clip: VoiceClipRecord) =>
    putInStore('voiceClips', clip as unknown as Record<string, unknown>),

  getSyncQueue: () => getAllFromStore<SyncQueueItem>('syncQueue'),
  enqueueSync: (item: SyncQueueItem) =>
    putInStore('syncQueue', item as unknown as Record<string, unknown>),
  removeSyncItem: (id: string) => deleteFromStore('syncQueue', id),
  clearSyncQueue: () => clearStore('syncQueue'),

  getCustomPacks: async (): Promise<CustomQuestPack[]> => {
    const rows = await getAllFromStore<{ id: string; pack: CustomQuestPack }>('customPacks');
    return rows.map((r) => r.pack);
  },
  saveCustomPack: (pack: CustomQuestPack) =>
    putInStore('customPacks', { id: pack.packId, pack }),
  deleteCustomPack: (packId: string) => deleteFromStore('customPacks', packId),

  async getCachedTtsAudio(key: string): Promise<string | null> {
    try {
      const db = await openDb();
      const row = await new Promise<{ id: string; audioBase64: string } | undefined>((resolve, reject) => {
        const tx = db.transaction('ttsCache', 'readonly');
        const req = tx.objectStore('ttsCache').get(key);
        req.onsuccess = () => resolve(req.result as { id: string; audioBase64: string } | undefined);
        req.onerror = () => reject(req.error);
      });
      return row?.audioBase64 ?? null;
    } catch {
      return null;
    }
  },

  async saveCachedTtsAudio(key: string, audioBase64: string): Promise<void> {
    try {
      const existing = await getAllFromStore<{ id: string; createdAt?: number }>('ttsCache');
      if (existing.length >= 300) {
        const oldest = [...existing]
          .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
          .slice(0, existing.length - 260);
        for (const item of oldest) {
          await deleteFromStore('ttsCache', item.id);
        }
      }
      await putInStore('ttsCache', {
        id: key,
        audioBase64,
        createdAt: Date.now(),
      });
    } catch {
      // ignore storage quota limits gracefully
    }
  },

  async getCachedTtsCount(): Promise<number> {
    try {
      const rows = await getAllFromStore<{ id: string }>('ttsCache');
      return rows.length;
    } catch {
      return 0;
    }
  },

  clearTtsCache: () => clearStore('ttsCache'),

  getVoiceEngineMigratedV24: () => getKv<boolean>('voiceEngineMigratedV24', false),
  setVoiceEngineMigratedV24: (done: boolean) => setKv('voiceEngineMigratedV24', done),

  async getAudioPackCacheCount(): Promise<number> {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return 0;
      const cache = await window.caches.open('isola-audio-pack-v1');
      const keys = await cache.keys();
      return keys.length;
    } catch {
      return 0;
    }
  },

  async clearAudioPackCache(): Promise<void> {
    try {
      if (typeof window === 'undefined' || !('caches' in window)) return;
      await window.caches.delete('isola-audio-pack-v1');
    } catch {
      // ignore storage errors gracefully
    }
  },

  async clearDemoRecords(): Promise<void> {
    const attempts = await this.getAttempts();
    for (const a of attempts) {
      if (a.isDemo) await deleteFromStore('attempts', a.id);
    }
    const sessions = await this.getSessions();
    for (const s of sessions) {
      if (s.isDemo) await deleteFromStore('sessions', s.id);
    }
  },

  async resetAllData(): Promise<void> {
    await clearStore('attempts');
    await clearStore('sessions');
    await clearStore('voiceClips');
    await clearStore('syncQueue');
    await setKv('profile', DEFAULT_PROFILE);
    await setKv('studioCanvas', DEFAULT_STUDIO);
    await setKv('seenRuleKinds', []);
  },

  async exportAllJson(): Promise<string> {
    const [profile, settings, attempts, sessions, voiceClips, customPacks] = await Promise.all([
      this.getProfile(),
      this.getSettings(),
      this.getAttempts(),
      this.getSessions(),
      this.getVoiceClips(),
      this.getCustomPacks(),
    ]);
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile,
        settings: {
          ...settings,
          pinCode: '***',
          syncToken: settings.syncToken ? '***' : '',
          aiTtsApiKey: settings.aiTtsApiKey ? '***' : '',
        },
        attempts,
        sessions,
        voiceClips: voiceClips.map((v) => ({ ...v, audioBase64: v.audioBase64 ? '[AUDIO_DATA]' : undefined })),
        customPacks,
      },
      null,
      2
    );
  },
};
