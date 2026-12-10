import type {
  AttemptRecord,
  CustomQuestPack,
  ParentSettings,
  SessionRecord,
  VoiceClipRecord,
} from '../types/curriculum';
import { storageService } from './storageService';

export interface SyncStatusResult {
  ok: boolean;
  message: string;
  syncedCount?: number;
  packsLoaded?: number;
}

// IMPORTANT: Google Apps Script Web App rejects OPTIONS CORS preflight when Content-Type is application/json.
// Sending text/plain;charset=utf-8 avoids preflight and lets Apps Script read e.postData.contents cleanly.
async function postToAppsScript<T>(
  url: string,
  token: string,
  action: string,
  payload: unknown
): Promise<T> {
  const res = await fetch(url.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, token: token.trim(), payload }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function getFromAppsScript<T>(
  url: string,
  token: string,
  action: string
): Promise<T> {
  const sep = url.includes('?') ? '&' : '?';
  const target = `${url.trim()}${sep}action=${encodeURIComponent(action)}&token=${encodeURIComponent(token.trim())}`;
  const res = await fetch(target, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const driveSyncService = {
  // Parse #setup=<base64> one-tap iPad pairing link on app startup
  applyPairingHashIfPresent(currentSettings: ParentSettings): ParentSettings | null {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash || '';
    const match = hash.match(/setup=([A-Za-z0-9+/=_-]+)/);
    if (!match) return null;

    try {
      const normalized = match[1].replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = decodeURIComponent(escape(atob(normalized)));
      const parsed = JSON.parse(jsonStr) as { endpoint?: string; token?: string };
      if (parsed.endpoint && parsed.token) {
        const next: ParentSettings = {
          ...currentSettings,
          appsScriptUrl: parsed.endpoint.trim(),
          syncToken: parsed.token.trim(),
        };
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return next;
      }
    } catch {
      // ignore malformed setup hash
    }
    return null;
  },

  buildPairingLink(endpoint: string, token: string): string {
    const payload = JSON.stringify({ endpoint: endpoint.trim(), token: token.trim() });
    const b64 = btoa(unescape(encodeURIComponent(payload)));
    const origin =
      typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    return `${origin}#setup=${encodeURIComponent(b64)}`;
  },

  async pingConnection(settings: ParentSettings): Promise<SyncStatusResult> {
    if (!settings.appsScriptUrl.trim() || !settings.syncToken.trim()) {
      return { ok: false, message: '请先填写 Apps Script 网址和同步密钥（Token）' };
    }
    try {
      const data = await getFromAppsScript<{
        ok: boolean;
        error?: string;
        sheetUrl?: string;
        rootFolderId?: string;
      }>(settings.appsScriptUrl, settings.syncToken, 'ping');
      if (!data.ok) {
        return { ok: false, message: data.error || '密钥验证失败' };
      }
      return {
        ok: true,
        message: '已成功连接到 Yumo_IsolaDiCarta_DB 与 Google Sheets！',
      };
    } catch (err) {
      return {
        ok: false,
        message: `连接失败：${err instanceof Error ? err.message : '请检查网络或部署权限'}`,
      };
    }
  },

  async flushQueue(settings: ParentSettings): Promise<SyncStatusResult> {
    if (!settings.appsScriptUrl.trim() || !settings.syncToken.trim()) {
      return { ok: false, message: '未配置 Google Drive 同步参数（已保存在本地离线库）' };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { ok: false, message: '当前离线，记录已安全存入 iPad 本地队列' };
    }

    const queue = await storageService.getSyncQueue();
    if (queue.length === 0) {
      return { ok: true, message: '本地数据已是最新，无需补传', syncedCount: 0 };
    }

    const attempts: AttemptRecord[] = [];
    const sessions: SessionRecord[] = [];
    const voices: VoiceClipRecord[] = [];
    for (const item of queue) {
      if (item.kind === 'attempt') attempts.push(item.data);
      else if (item.kind === 'session') sessions.push(item.data);
      else if (item.kind === 'voice') voices.push(item.data);
    }

    try {
      const res = await postToAppsScript<{ ok: boolean; error?: string; written?: number }>(
        settings.appsScriptUrl,
        settings.syncToken,
        'sync_batch',
        { attempts, sessions, voices }
      );
      if (!res.ok) {
        return { ok: false, message: res.error || '云端写入返回异常' };
      }
      for (const item of queue) {
        await storageService.removeSyncItem(item.id);
      }
      for (const v of voices) {
        await storageService.saveVoiceClip({ ...v, synced: true });
      }
      return {
        ok: true,
        message: `已成功同步 ${queue.length} 条记录到 Google Drive 与 Sheets`,
        syncedCount: queue.length,
      };
    } catch (err) {
      return {
        ok: false,
        message: `同步暂缓（稍后自动重传）：${err instanceof Error ? err.message : '网络异常'}`,
      };
    }
  },

  async pullCustomPacks(settings: ParentSettings): Promise<SyncStatusResult> {
    if (!settings.appsScriptUrl.trim() || !settings.syncToken.trim()) {
      return { ok: false, message: '请先配置 Apps Script 同步网址与密钥' };
    }
    try {
      const res = await getFromAppsScript<{
        ok: boolean;
        error?: string;
        packs?: CustomQuestPack[];
      }>(settings.appsScriptUrl, settings.syncToken, 'get_packs');
      if (!res.ok) {
        return { ok: false, message: res.error || '拉取关卡包失败' };
      }
      const packs = res.packs ?? [];
      let validCount = 0;
      for (const p of packs) {
        if (p && p.packId && Array.isArray(p.quests)) {
          await storageService.saveCustomPack(p);
          validCount += 1;
        }
      }
      return {
        ok: true,
        message: `已从 Drive 同步 ${validCount} 个自定义关卡包`,
        packsLoaded: validCount,
      };
    } catch (err) {
      return {
        ok: false,
        message: `拉取失败：${err instanceof Error ? err.message : '网络异常'}`,
      };
    }
  },

  async saveReportToDrive(
    settings: ParentSettings,
    filename: string,
    content: string,
    mimeType = 'text/markdown'
  ): Promise<SyncStatusResult> {
    if (!settings.appsScriptUrl.trim() || !settings.syncToken.trim()) {
      return { ok: false, message: '请先配置 Google Drive 同步参数' };
    }
    try {
      const res = await postToAppsScript<{ ok: boolean; error?: string; fileUrl?: string }>(
        settings.appsScriptUrl,
        settings.syncToken,
        'save_report',
        { filename, content, mimeType }
      );
      if (!res.ok) {
        return { ok: false, message: res.error || '报告上传失败' };
      }
      return { ok: true, message: '报告已自动归档至 Google Drive (04_Reports_Export)' };
    } catch (err) {
      return {
        ok: false,
        message: `上传失败：${err instanceof Error ? err.message : '网络异常'}`,
      };
    }
  },
};
