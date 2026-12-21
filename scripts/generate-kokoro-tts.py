#!/usr/bin/env python3
"""Offline Kokoro-82M neural voice pack generator (IT: if_sara, ZH: zf_001).

Usage:
  python3 -u scripts/generate-kokoro-tts.py --wave wave1
  python3 -u scripts/generate-kokoro-tts.py --wave all
"""

import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

os.environ.setdefault("OMP_NUM_THREADS", "2")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "2")

import numpy as np
from kokoro_onnx import Kokoro
from misaki import zh as misaki_zh

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / ".audio-cache"
MODELS_DIR = CACHE_DIR / "models"
CORPUS_PATH = CACHE_DIR / "corpus.json"
DIST_DIR = CACHE_DIR / "dist"

VOICE_IT = os.environ.get("KOKORO_VOICE_IT", "if_sara")
VOICE_ZH = os.environ.get("KOKORO_VOICE_ZH", "zf_001")
SPEED_IT = float(os.environ.get("KOKORO_SPEED_IT", "0.94"))
SPEED_ZH = float(os.environ.get("KOKORO_SPEED_ZH", "0.95"))


def normalize_zh_text(text: str) -> str:
    # Avoid Kokoro v1.1-zh speaking "dot" for Chinese full stops and strip UI punctuation
    s = text.replace("。", "，").replace("；", "，").replace("：", "，")
    s = s.replace("·", " ").replace("—", "，").replace("–", "，").replace("…", "，")
    s = re.sub(r"[«»“”\"'‘’()（）\[\]【】]", " ", s)
    s = re.sub(r"[/\\→←★✦•=]", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ，,")
    return s or text.strip()


def encode_mp3(samples: np.ndarray, sr: int, out_path: Path) -> None:
    pcm = np.asarray(samples, dtype=np.float32)
    if pcm.size == 0:
        raise ValueError("Empty audio buffer synthesized")
    # Gentle peak normalize to ~-1.5 dBFS (no silenceremove so short words never clip)
    peak = float(np.max(np.abs(pcm)))
    if peak > 1e-4:
        pcm = pcm * (0.84 / peak)
    tmp_path = out_path.with_name(f".{out_path.stem}.tmp.mp3")
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
        "-codec:a", "libmp3lame", "-b:a", "48k", "-ar", "24000", "-ac", "1",
        "-f", "mp3",
        str(tmp_path),
    ]
    subprocess.run(cmd, input=pcm.tobytes(), check=True)
    tmp_path.replace(out_path)


def write_manifest(version_tag: str) -> dict:
    it_keys = sorted(
        p.stem for p in (DIST_DIR / "it").glob("*.mp3") if p.stat().st_size >= 512
    )
    zh_keys = sorted(
        p.stem for p in (DIST_DIR / "zh").glob("*.mp3") if p.stat().st_size >= 512
    )
    manifest = {
        "version": version_tag,
        "engine": "kokoro-82m",
        "voiceIt": VOICE_IT,
        "voiceZh": VOICE_ZH,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "counts": {"it": len(it_keys), "zh": len(zh_keys)},
        "keys": {"it": it_keys, "zh": zh_keys},
    }
    (DIST_DIR / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--wave", choices=["wave1", "all"], default="wave1")
    parser.add_argument("--max-seconds", type=int, default=0)
    args = parser.parse_args()

    corpus = json.loads(CORPUS_PATH.read_text(encoding="utf-8"))
    all_clips = corpus["clips"]
    selected = [c for c in all_clips if args.wave == "all" or c.get("wave", 2) == 1]

    (DIST_DIR / "it").mkdir(parents=True, exist_ok=True)
    (DIST_DIR / "zh").mkdir(parents=True, exist_ok=True)

    todo = []
    for c in selected:
        out = DIST_DIR / c["lang"] / f"{c['key']}.mp3"
        if out.exists() and out.stat().st_size >= 512:
            continue
        todo.append(c)

    print(
        f"Kokoro TTS ({args.wave}): selected={len(selected)}, todo={len(todo)}, cached={len(selected)-len(todo)}",
        flush=True,
    )
    if not todo:
        m = write_manifest(f"v24-kokoro-{'w1' if args.wave == 'wave1' else 'full'}")
        print("[ALL_DONE] All clips cached. Manifest:", m["counts"], flush=True)
        return

    need_it = any(c["lang"] == "it" for c in todo)
    need_zh = any(c["lang"] == "zh" for c in todo)

    kokoro_it = None
    kokoro_zh = None
    zh_g2p = None

    # IT tokenizer is also used as en_callable for Italian words inside Chinese hints
    t0 = time.time()
    kokoro_it = Kokoro(
        str(MODELS_DIR / "kokoro-v1.0.onnx"),
        str(MODELS_DIR / "voices-v1.0.bin"),
    )
    print(f"Loaded IT model ({VOICE_IT}) in {time.time() - t0:.2f}s (needed={need_it})", flush=True)

    if need_zh:
        t1 = time.time()
        kokoro_zh = Kokoro(
            str(MODELS_DIR / "kokoro-v1.1-zh.onnx"),
            str(MODELS_DIR / "voices-v1.1-zh.bin"),
        )
        en_callable = lambda w: kokoro_it.tokenizer.phonemize(w, lang="it")
        zh_g2p = misaki_zh.ZHG2P(version="1.1", en_callable=en_callable)
        print(f"Loaded ZH model ({VOICE_ZH}) + ZHG2P(en_callable=IT) in {time.time() - t1:.2f}s", flush=True)

    # Process IT clips first, then ZH clips (warmer cache locality)
    todo.sort(key=lambda c: (0 if c["lang"] == "it" else 1, c.get("wave", 2), len(c["text"])))

    total_chars = sum(len(c["text"]) for c in todo)
    done_chars = 0
    done = 0
    failed = []
    consec_fail = 0
    start = time.time()

    for c in todo:
        if done + len(failed) > 0 and args.max_seconds > 0 and (time.time() - start) >= args.max_seconds:
            ver = f"v24-kokoro-{'w1' if args.wave == 'wave1' else 'full'}"
            manifest = write_manifest(ver)
            rem = len(todo) - (done + len(failed))
            print(
                f"[BATCH_PAUSED] budget={args.max_seconds}s batch_ok={done} remaining={rem} "
                f"fail={len(failed)} manifest={manifest['counts']}",
                flush=True,
            )
            return

        out_path = DIST_DIR / c["lang"] / f"{c['key']}.mp3"
        try:
            if c["lang"] == "it":
                samples, sr = kokoro_it.create(c["text"], voice=VOICE_IT, speed=SPEED_IT, lang="it")
            else:
                norm_txt = normalize_zh_text(c["text"])
                ph = zh_g2p(norm_txt)
                if isinstance(ph, tuple):
                    ph = ph[0]
                if not ph or not str(ph).strip():
                    raise ValueError(f"Empty ZH phonemes for: {c['text'][:40]}")
                # Guard against rare lone unk symbol crashing synthesis
                ph_str = str(ph).replace("❓", " ").strip()
                samples, sr = kokoro_zh.create(ph_str, voice=VOICE_ZH, speed=SPEED_ZH, is_phonemes=True)
            encode_mp3(samples, sr, out_path)
            done += 1
            consec_fail = 0
            done_chars += len(c["text"])
        except Exception as exc:
            consec_fail += 1
            failed.append({"lang": c["lang"], "key": c["key"], "source": c.get("source"), "err": str(exc)})
            print(f"[FAIL] {c['lang']}/{c['key']} ({c.get('source')}): {exc}", flush=True)
            if consec_fail >= 5:
                print(
                    f"[FATAL] Aborting after {consec_fail} consecutive failures (ok={done}, fail={len(failed)})",
                    flush=True,
                )
                sys.exit(1)

        idx = done + len(failed)
        if idx % 50 == 0 or idx == len(todo):
            elapsed = time.time() - start
            rate_ch = done_chars / max(elapsed, 1e-3)
            rem_ch = max(0, total_chars - done_chars)
            eta_min = (rem_ch / max(rate_ch, 1e-3)) / 60 if rate_ch > 0 else 0
            print(
                f"Progress {idx}/{len(todo)} (ok={done}, fail={len(failed)}) "
                f"elapsed={elapsed/60:.1f}m rate={rate_ch:.1f}ch/s ETA={eta_min:.1f}m [{c['lang']}]",
                flush=True,
            )

    ver = f"v24-kokoro-{'w1' if args.wave == 'wave1' else 'full'}"
    manifest = write_manifest(ver)
    print(f"[ALL_DONE] {ver}: ok={done}, fail={len(failed)}, manifest={manifest['counts']}", flush=True)
    if failed:
        fail_log = CACHE_DIR / f"failed-{args.wave}.json"
        fail_log.write_text(json.dumps(failed, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Wrote failure details to {fail_log}", flush=True)


if __name__ == "__main__":
    main()
