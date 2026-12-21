#!/usr/bin/env node
// Prepares Cloudflare Workers Static Assets manifest hashes & uploads MP3 buckets.
//
// Modes:
//   node scripts/deploy-audio-cloudflare.mjs --manifest
//     -> Writes .audio-cache/cf-manifest.json and .audio-cache/cf-hash-map.json
//   node scripts/deploy-audio-cloudflare.mjs --upload --account <id> --jwt-file <f> --buckets-file <f>
//     -> Uploads every bucket with base64 encoding and writes completion JWT to .audio-cache/cf-completion-jwt.txt

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT, '.audio-cache');
const DIST_DIR = path.join(CACHE_DIR, 'dist');

function getArg(name) {
  const idx = process.argv.indexOf(name);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

function walkFiles(dir, baseDir = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = '/' + path.relative(baseDir, full).replace(/\\/g, '/');
      results.push({ full, rel });
    }
  }
  return results;
}

function cfAssetHash(bytes, relPath) {
  const ext = path.extname(relPath).replace(/^\./, '').toLowerCase();
  const b64 = bytes.toString('base64');
  return crypto.createHash('sha256').update(b64 + ext).digest('hex').slice(0, 32);
}

function contentTypeFor(relPath) {
  if (relPath.endsWith('.mp3')) return 'audio/mpeg';
  if (relPath.endsWith('.json')) return 'application/json';
  return 'application/octet-stream';
}

function buildManifest() {
  const files = walkFiles(DIST_DIR).sort((a, b) => a.rel.localeCompare(b.rel));
  const manifest = {};
  const hashToFile = {};
  let totalBytes = 0;
  for (const f of files) {
    const bytes = fs.readFileSync(f.full);
    const hash = cfAssetHash(bytes, f.rel);
    manifest[f.rel] = { hash, size: bytes.byteLength };
    hashToFile[hash] = { full: f.full, rel: f.rel, contentType: contentTypeFor(f.rel) };
    totalBytes += bytes.byteLength;
  }
  const manifestPath = path.join(CACHE_DIR, 'cf-manifest.json');
  const mapPath = path.join(CACHE_DIR, 'cf-hash-map.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  fs.writeFileSync(mapPath, JSON.stringify(hashToFile));
  console.log('Built CF manifest:', {
    files: files.length,
    totalMB: (totalBytes / (1024 * 1024)).toFixed(2),
    manifestBytes: fs.statSync(manifestPath).size,
    manifestPath,
  });
}

async function uploadBucket(accountId, jwt, hashes, hashToFile, attempt = 1) {
  const form = new FormData();
  for (const h of hashes) {
    const meta = hashToFile[h];
    if (!meta) throw new Error(`Hash not found in cf-hash-map.json: ${h}`);
    const b64 = fs.readFileSync(meta.full).toString('base64');
    form.append(h, new Blob([b64], { type: meta.contentType }), h);
  }
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/assets/upload?base64=true`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${jwt}` },
      body: form,
    }
  );
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    const delay = attempt * 2000;
    console.warn(`Bucket retry ${attempt} after HTTP ${res.status}, sleeping ${delay}ms`);
    await new Promise((r) => setTimeout(r, delay));
    return uploadBucket(accountId, jwt, hashes, hashToFile, attempt + 1);
  }
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Upload failed HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
  const json = JSON.parse(text);
  return { status: res.status, jwt: json?.result?.jwt || null };
}

async function runUpload() {
  const accountId = getArg('--account');
  const jwtFile = getArg('--jwt-file');
  const bucketsFile = getArg('--buckets-file');
  if (!accountId || !jwtFile || !bucketsFile) {
    throw new Error('Usage: --upload --account <id> --jwt-file <file> --buckets-file <file>');
  }
  const jwt = fs.readFileSync(jwtFile, 'utf8').trim();
  const buckets = JSON.parse(fs.readFileSync(bucketsFile, 'utf8'));
  const hashToFile = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'cf-hash-map.json'), 'utf8'));

  if (!Array.isArray(buckets) || buckets.length === 0) {
    // Already uploaded; session JWT itself is the completion JWT
    const out = path.join(CACHE_DIR, 'cf-completion-jwt.txt');
    fs.writeFileSync(out, jwt);
    console.log('No missing buckets; saved session JWT as completion JWT.');
    return;
  }

  let completionJwt = null;
  let uploadedBuckets = 0;
  let uploadedFiles = 0;
  const start = Date.now();
  const concurrency = 3;
  const cursor = { idx: 0 };

  async function worker() {
    while (cursor.idx < buckets.length) {
      const i = cursor.idx++;
      const hashes = buckets[i];
      const out = await uploadBucket(accountId, jwt, hashes, hashToFile);
      if (out.jwt) completionJwt = out.jwt;
      uploadedBuckets++;
      uploadedFiles += hashes.length;
      if (uploadedBuckets % 5 === 0 || uploadedBuckets === buckets.length) {
        const sec = ((Date.now() - start) / 1000).toFixed(1);
        console.log(`Uploaded buckets ${uploadedBuckets}/${buckets.length} (${uploadedFiles} files, ${sec}s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, buckets.length) }, () => worker()));

  if (!completionJwt) {
    throw new Error('Upload finished without receiving completion JWT!');
  }
  const outPath = path.join(CACHE_DIR, 'cf-completion-jwt.txt');
  fs.writeFileSync(outPath, completionJwt);
  console.log('SUCCESS! Completion JWT written to', outPath);
}

if (process.argv.includes('--manifest')) {
  buildManifest();
} else if (process.argv.includes('--upload')) {
  runUpload().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  console.error('Specify --manifest or --upload');
  process.exit(1);
}
