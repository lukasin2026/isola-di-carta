/**
 * L'Isola di Carta · 羽墨折纸星语岛 — Google Apps Script 同步桥梁
 * 部署步骤（约 3 分钟）：
 * 1. 打开 https://script.google.com/ 点击「新建项目」，粘贴本文件全部内容。
 * 2. 在顶部函数下拉栏选择 `setupDatabase`，点击「运行」并完成一次 Google 授权。
 * 3. 点击右上角「部署」→「新建部署」→ 类型选择「Web 应用」：
 *    - 执行身份：我（Me）
 *    - 谁有权限访问：任何人（Anyone，依靠下方 SYNC_TOKEN 鉴权保护数据）
 * 4. 复制生成的 `/exec` Web App URL，连同下方的 SYNC_TOKEN 一起填入家长后台即可。
 */

const ROOT_FOLDER_ID = 'YOUR_ROOT_FOLDER_ID';
const SESSIONS_FOLDER_ID = 'YOUR_SESSIONS_FOLDER_ID';
const VOICE_FOLDER_ID = 'YOUR_VOICE_FOLDER_ID';
const PACKS_FOLDER_ID = 'YOUR_PACKS_FOLDER_ID';
const REPORTS_FOLDER_ID = 'YOUR_REPORTS_FOLDER_ID';

// 可自行修改为任意复杂密钥（修改后请同步填入家长后台）
const SYNC_TOKEN = 'YOUR_SECRET_SYNC_TOKEN';

const PROP_SHEET_ID = 'YUMO_ANALYTICS_SHEET_ID';

function setupDatabase() {
  const ss = ensureSheet_();
  Logger.log('Database ready! Sheet URL: ' + ss.getUrl());
  return ss.getUrl();
}

function ensureSheet_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(PROP_SHEET_ID);
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (err) {
      // recreate if deleted
    }
  }

  const ss = SpreadsheetApp.create('Yumo_Learning_Analytics');
  const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
  DriveApp.getFileById(ss.getId()).moveTo(rootFolder);

  const sessionsSheet = ss.getSheets()[0];
  sessionsSheet.setName('Sessions');
  styleHeader_(sessionsSheet, [
    'sessionId',
    'startedAt',
    'endedAt',
    'moodBefore',
    'questsCompleted',
    'modulesVisited',
    'totalDurationMs',
    'unlockedCharmId',
  ]);

  const attemptsSheet = ss.insertSheet('Attempts');
  styleHeader_(attemptsSheet, [
    'id',
    'sessionId',
    'timestamp',
    'module',
    'subSkill',
    'questId',
    'questTitleIt',
    'level',
    'firstTrySuccess',
    'attemptCount',
    'usedChineseHint',
    'ttsReplays',
    'thinkingTimeMs',
    'durationMs',
    'errorNotes',
  ]);

  const voiceSheet = ss.insertSheet('Voice_Clips');
  styleHeader_(voiceSheet, [
    'id',
    'questId',
    'questTitleIt',
    'createdAt',
    'durationSec',
    'mode',
    'selectedText',
    'driveFileUrl',
  ]);

  const summarySheet = ss.insertSheet('Domain_Summary');
  styleHeader_(summarySheet, [
    'SubSkill',
    'Label_ZH',
    'Total_Attempts',
    'FirstTry_Rate',
    'ChineseHint_Rate',
    'Avg_Thinking_Sec',
  ]);

  const domainRows = [
    ['comic_sequence', '漫画对话排序'],
    ['implicit_meaning', '隐含意思推理'],
    ['metaphor', '比喻理解'],
    ['social_situation', '校园社交语用'],
    ['lexical_naming', '词汇命名'],
    ['synonyms', '近义词联想'],
    ['narrative_order', '叙事连贯'],
    ['reading_comprehension', '阅读理解'],
    ['math_word_problem', '数学应用题'],
    ['oral_expression', '树洞轻表达'],
  ];

  domainRows.forEach(function (pair, idx) {
    const row = idx + 2;
    summarySheet.getRange(row, 1).setValue(pair[0]);
    summarySheet.getRange(row, 2).setValue(pair[1]);
    summarySheet.getRange(row, 3).setFormula('=COUNTIF(Attempts!E:E, A' + row + ')');
    summarySheet
      .getRange(row, 4)
      .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!I:I, TRUE)/C' + row + ')');
    summarySheet
      .getRange(row, 5)
      .setFormula('=IF(C' + row + '=0, 0, COUNTIFS(Attempts!E:E, A' + row + ', Attempts!K:K, TRUE)/C' + row + ')');
    summarySheet
      .getRange(row, 6)
      .setFormula('=IF(C' + row + '=0, 0, AVERAGEIF(Attempts!E:E, A' + row + ', Attempts!M:M)/1000)');
  });
  summarySheet.getRange('D2:E11').setNumberFormat('0.0%');
  summarySheet.getRange('F2:F11').setNumberFormat('0.0"s"');

  props.setProperty(PROP_SHEET_ID, ss.getId());
  return ss;
}

function styleHeader_(sheet, headers) {
  const range = sheet.getRange(1, 1, 1, headers.length);
  range.setValues([headers]);
  range.setBackground('#2A8C82');
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    const params = e && e.parameter ? e.parameter : {};
    if (params.token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: 'Unauthorized: SYNC_TOKEN mismatch' });
    }

    const action = params.action || 'ping';

    if (action === 'ping') {
      const ss = ensureSheet_();
      return jsonOut_({
        ok: true,
        rootFolderId: ROOT_FOLDER_ID,
        sheetUrl: ss.getUrl(),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'get_packs') {
      const folder = DriveApp.getFolderById(PACKS_FOLDER_ID);
      const files = folder.getFiles();
      const packs = [];
      while (files.hasNext()) {
        const file = files.next();
        if (file.getName().toLowerCase().endsWith('.json')) {
          try {
            const parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
            if (parsed && parsed.packId && Array.isArray(parsed.quests)) {
              packs.push(parsed);
            }
          } catch (parseErr) {
            // ignore invalid JSON file
          }
        }
      }
      return jsonOut_({ ok: true, packs: packs });
    }

    if (action === 'get_summary') {
      const ss = ensureSheet_();
      const attemptsSheet = ss.getSheetByName('Attempts');
      return jsonOut_({
        ok: true,
        attemptRows: Math.max(0, attemptsSheet.getLastRow() - 1),
        sheetUrl: ss.getUrl(),
      });
    }

    return jsonOut_({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);

    if (body.token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: 'Unauthorized: SYNC_TOKEN mismatch' });
    }

    const action = body.action || '';
    const payload = body.payload || {};

    if (action === 'sync_batch') {
      const ss = ensureSheet_();
      let written = 0;

      // 1. Attempts
      const attempts = Array.isArray(payload.attempts) ? payload.attempts : [];
      if (attempts.length > 0) {
        const sheet = ss.getSheetByName('Attempts');
        const rows = attempts.map(function (a) {
          return [
            a.id || '',
            a.sessionId || '',
            a.timestamp || '',
            a.module || '',
            a.subSkill || '',
            a.questId || '',
            a.questTitleIt || '',
            a.level || '',
            Boolean(a.firstTrySuccess),
            Number(a.attemptCount || 1),
            Boolean(a.usedChineseHint),
            Number(a.ttsReplays || 0),
            Number(a.thinkingTimeMs || 0),
            Number(a.durationMs || 0),
            a.errorNotes || '',
          ];
        });
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
        written += rows.length;
      }

      // 2. Sessions
      const sessions = Array.isArray(payload.sessions) ? payload.sessions : [];
      if (sessions.length > 0) {
        const sSheet = ss.getSheetByName('Sessions');
        const sRows = sessions.map(function (s) {
          return [
            s.id || '',
            s.startedAt || '',
            s.endedAt || '',
            s.moodBefore || '',
            Number(s.questsCompleted || 0),
            Array.isArray(s.modulesVisited) ? s.modulesVisited.join(', ') : '',
            Number(s.totalDurationMs || 0),
            s.unlockedCharmId || '',
          ];
        });
        sSheet.getRange(sSheet.getLastRow() + 1, 1, sRows.length, sRows[0].length).setValues(sRows);
        written += sRows.length;
      }

      // 3. Save raw JSON snapshot in 01_Sessions_JSON
      if (attempts.length > 0 || sessions.length > 0) {
        const sessFolder = DriveApp.getFolderById(SESSIONS_FOLDER_ID);
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        sessFolder.createFile(
          'sync_batch_' + stamp + '.json',
          JSON.stringify({ syncedAt: new Date().toISOString(), sessions: sessions, attempts: attempts }, null, 2),
          MimeType.PLAIN_TEXT
        );
      }

      // 4. Voice clips / stickers
      const voices = Array.isArray(payload.voices) ? payload.voices : [];
      if (voices.length > 0) {
        const vSheet = ss.getSheetByName('Voice_Clips');
        const vFolder = DriveApp.getFolderById(VOICE_FOLDER_ID);
        voices.forEach(function (v) {
          let fileUrl = '';
          if (v.audioBase64 && v.mode === 'audio') {
            const mime = v.mimeType || 'audio/webm';
            const ext = mime.indexOf('mp4') >= 0 ? '.m4a' : mime.indexOf('ogg') >= 0 ? '.ogg' : '.webm';
            const bytes = Utilities.base64Decode(v.audioBase64);
            const blob = Utilities.newBlob(bytes, mime, (v.id || 'voice') + ext);
            const file = vFolder.createFile(blob);
            fileUrl = file.getUrl();
          }
          vSheet.appendRow([
            v.id || '',
            v.questId || '',
            v.questTitleIt || '',
            v.createdAt || '',
            Number(v.durationSec || 0),
            v.mode || 'sticker',
            v.selectedText || '',
            fileUrl,
          ]);
          written += 1;
        });
      }

      return jsonOut_({ ok: true, written: written });
    }

    if (action === 'save_report') {
      const rFolder = DriveApp.getFolderById(REPORTS_FOLDER_ID);
      const fname = payload.filename || 'Relazione_Yumo.md';
      const content = payload.content || '';
      const file = rFolder.createFile(fname, content, MimeType.PLAIN_TEXT);
      return jsonOut_({ ok: true, fileUrl: file.getUrl() });
    }

    return jsonOut_({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
