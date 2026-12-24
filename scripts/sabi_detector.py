#!/usr/bin/env python3
"""
StellPlay - 3중 자동 사비(후렴구) 추출 엔진 (sabi_detector.py, Phase 3-B 튜닝판)
- 모든 엔진이 먼저 정확한 사비 드롭 시점(chorusStart)을 산출한 뒤:
    start = max(8, chorusStart - 4)   (4초 예열/크로스페이드 버퍼)
    end   = min(duration - 5, chorusStart + 32)
- 0순위: data/manual-overrides.json 내 검증된 사비 (source: "verified")
- 캐시: data/sabi-db.json 내 heatmap / audio_dsp / verified (chorusStart 포함) 재사용
- 1순위: YouTube Heatmap 최고 피크에서 왼쪽 rising edge(peak_val * 0.65) 역추적
- 2순위: Audio DSP 22초 코어 윈도우(SSM 반복도 + RMS 에너지 + 1절 22~48% +15% 가중)
         -> [core_start-6, core_start+10] 국소 음압 급상승 + 스펙트럴 플럭스/크로마 노벨티 드롭 스냅
         -> 비트/온셋 ±1.5초 스냅
- 3순위: 안전 폴백 (chorusStart = 30%, confidence = 0.2)
"""

import argparse
import concurrent.futures
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from datetime import datetime, timedelta, timezone

import numpy as np

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

try:
    import yt_dlp
    HAS_YTDLP = True
except ImportError:
    HAS_YTDLP = False

try:
    import librosa
    HAS_LIBROSA = True
except ImportError:
    HAS_LIBROSA = False

KST = timezone(timedelta(hours=9))
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT_DIR, 'data')
MANUAL_OVERRIDES_PATH = os.path.join(DATA_DIR, 'manual-overrides.json')
SABI_DB_PATH = os.path.join(DATA_DIR, 'sabi-db.json')
YT_ID_RE = re.compile(r'^[a-zA-Z0-9_-]{11}$')
_DB_LOCK = threading.Lock()


def today_kst():
    return datetime.now(KST).strftime('%Y-%m-%d')


def _read_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def _write_json_lf(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    serialized = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').replace('\r\n', '\n')
    tmp_path = path + '.tmp'
    with open(tmp_path, 'wb') as f:
        f.write(serialized.encode('utf-8'))
    os.replace(tmp_path, path)


def load_manual_overrides():
    raw = _read_json(MANUAL_OVERRIDES_PATH, {})
    tracks = raw.get('tracks', {}) if isinstance(raw, dict) else {}
    return tracks if isinstance(tracks, dict) else {}


def load_sabi_db():
    raw = _read_json(SABI_DB_PATH, {})
    return raw if isinstance(raw, dict) else {}


def save_sabi_db(db):
    sorted_db = {k: db[k] for k in sorted(db.keys())}
    _write_json_lf(SABI_DB_PATH, sorted_db)


def _bounds_from_chorus(chorus_start, duration, preroll=4, postroll=32):
    dur = int(duration) if duration and duration > 0 else 200
    cs = max(8, int(round(chorus_start)))
    if cs >= dur - 6:
        cs = max(8, int(dur * 0.30))
    start = max(8, cs - preroll)
    end = min(dur - 5, cs + postroll)
    if end <= start + 5:
        end = min(dur, start + postroll)
    if end <= start:
        start = max(0, dur - 10)
        end = max(start + 1, dur)
    return int(start), int(end), int(cs)


def _normalize_01(arr):
    arr = np.asarray(arr, dtype=np.float64)
    if arr.size == 0:
        return arr
    mn = float(np.min(arr))
    mx = float(np.max(arr))
    if mx - mn < 1e-9:
        return np.zeros_like(arr)
    return (arr - mn) / (mx - mn)


def _cosine_distance(a, b):
    na = float(np.linalg.norm(a))
    nb = float(np.linalg.norm(b))
    if na < 1e-9 or nb < 1e-9:
        return 0.0
    sim = float(np.dot(a, b) / (na * nb))
    return max(0.0, min(1.0, 1.0 - sim))


def _detect_js_runtimes():
    runtimes = {}
    if shutil.which('deno'):
        runtimes['deno'] = {}
    if shutil.which('node'):
        runtimes['node'] = {}
    return runtimes


def _fetch_yt_info(youtube_id):
    if not HAS_YTDLP:
        return None
    url = f'https://www.youtube.com/watch?v={youtube_id}'
    base_opts = {
        'quiet': True,
        'no_warnings': True,
        'skip_download': True,
        'extract_flat': False,
        'noplaylist': True,
        'socket_timeout': 15,
    }
    try:
        with yt_dlp.YoutubeDL(base_opts) as ydl:
            return ydl.extract_info(url, download=False)
    except Exception:
        js_runtimes = _detect_js_runtimes()
        if js_runtimes:
            retry_opts = {
                **base_opts,
                'js_runtimes': js_runtimes,
                'remote_components': ['ejs:github'],
            }
            try:
                with yt_dlp.YoutubeDL(retry_opts) as ydl:
                    return ydl.extract_info(url, download=False)
            except Exception as e:
                print(f"[sabi_detector] Metadata fetch failed for {youtube_id}: {e}", file=sys.stderr)
                return None
        return None


def _try_heatmap(info, duration):
    if not info or not isinstance(info, dict):
        return None
    heatmap = info.get('heatmap')
    if not heatmap or not isinstance(heatmap, list) or len(heatmap) < 5:
        return None

    dur = int(duration or info.get('duration') or 0)
    if dur <= 20:
        return None

    heat_1s = np.zeros(dur, dtype=np.float64)
    for seg in heatmap:
        if not isinstance(seg, dict):
            continue
        st = max(0, int(math.floor(float(seg.get('start_time', 0)))))
        en = min(dur, int(math.ceil(float(seg.get('end_time', st)))))
        val = float(seg.get('value', 0.0))
        if en > st:
            heat_1s[st:en] = np.maximum(heat_1s[st:en], val)

    lo = max(10, int(dur * 0.15))
    hi = int(dur * 0.80)
    if hi - lo < 10:
        return None

    region = heat_1s[lo:hi]
    peak_val = float(np.max(region))
    med_val = float(np.median(region))

    if med_val <= 1e-9:
        if peak_val <= 0.5:
            return None
        ratio = 2.0
    else:
        ratio = peak_val / med_val
        if peak_val <= med_val * 1.25:
            return None

    peak_t = lo + int(np.argmax(region))
    threshold = peak_val * 0.65
    walk_min = max(lo, peak_t - 25)
    t = peak_t
    while t > walk_min and heat_1s[t - 1] > threshold:
        t -= 1

    start, end, chorus_start = _bounds_from_chorus(t, dur)
    conf = round(max(0.60, min(0.98, 0.60 + 0.18 * (ratio - 1.25) + 0.10 * peak_val)), 3)

    return {
        'start': start,
        'end': end,
        'chorusStart': chorus_start,
        'source': 'heatmap',
        'confidence': conf,
        'updatedAt': today_kst(),
    }


def detect_heatmap_only(youtube_id, duration=None):
    """CI 자가 치유용: YouTube Heatmap만 빠르게 재조회해 유효하면 dict 반환, 없으면 None 반환."""
    vid = str(youtube_id or '').strip()
    if not YT_ID_RE.match(vid):
        return None
    info = _fetch_yt_info(vid)
    resolved_dur = duration
    if (not resolved_dur or resolved_dur <= 0) and isinstance(info, dict):
        resolved_dur = info.get('duration')
    return _try_heatmap(info, resolved_dur)


def _score_chorus_from_features(chroma_1s, rms_1s, flux_1s, duration):
    """
    22초 코어 윈도우 기반 SSM 반복도 + RMS 에너지 (+ 1절 22~48% +15% 가중)로 core_start를 찾은 뒤,
    [core_start - 6, core_start + 10] 범위에서 국소 음압 급상승 + 스펙트럴 플럭스/크로마 노벨티
    최대 지점으로 드롭 시점(chorusStart)을 정밀 스냅한다.
    """
    T = min(chroma_1s.shape[1], rms_1s.shape[0], flux_1s.shape[0])
    if T < 18:
        return None, 0.0

    dur = int(duration) if duration and duration > 0 else T
    win = max(10, int(round(min(22, dur * 0.30))))
    lo = max(10, int(dur * 0.18))
    hi = min(T, int(dur * 0.80))
    if hi - lo <= win:
        lo = max(8, int(T * 0.15))
        hi = min(T, int(T * 0.85))
    if hi - lo < 8:
        return None, 0.0
    win = min(win, hi - lo)

    C = chroma_1s[:, :T].astype(np.float64)
    norms = np.linalg.norm(C, axis=0, keepdims=True)
    norms = np.where(norms < 1e-9, 1.0, norms)
    C = C / norms

    S = np.clip(C.T @ C, 0.0, 1.0)
    min_lag = max(18, win - 2)
    n_pos = max(1, hi - win - lo + 1)
    rep_scores = np.zeros(n_pos, dtype=np.float64)
    energy_scores = np.zeros(n_pos, dtype=np.float64)

    rms = rms_1s[:T].astype(np.float64)
    flux = flux_1s[:T].astype(np.float64)
    idx_offsets = np.arange(win)

    for i in range(n_pos):
        t = lo + i
        energy_scores[i] = float(np.mean(rms[t:t + win]))
        best_sim = 0.0
        for s in range(0, T - win + 1):
            if abs(s - t) < min_lag:
                continue
            sim = float(np.mean(S[t + idx_offsets, s + idx_offsets]))
            if sim > best_sim:
                best_sim = sim
        rep_scores[i] = best_sim

    rep_norm = _normalize_01(rep_scores)
    rms_norm = _normalize_01(energy_scores)
    combined = 0.55 * rep_norm + 0.45 * rms_norm

    # 1절 사비 구간(곡의 22%~48%) 약한 가중치 +15%
    c1_lo = 0.22 * dur
    c1_hi = 0.48 * dur
    for i in range(n_pos):
        t = lo + i
        if c1_lo <= t <= c1_hi:
            combined[i] *= 1.15

    best_idx = int(np.argmax(combined))
    core_start = lo + best_idx
    rep_raw = float(rep_scores[best_idx])
    prominence = max(0.0, float(combined[best_idx] - np.median(combined)))

    # 정밀 드롭 스냅: [core_start - 6, core_start + 10]
    ref_lo = max(lo, core_start - 6)
    ref_hi = min(T - 5, core_start + 10)
    if ref_hi > ref_lo:
        ref_times = list(range(ref_lo, ref_hi + 1))
        rms_jumps = np.zeros(len(ref_times), dtype=np.float64)
        step_jumps = np.zeros(len(ref_times), dtype=np.float64)
        chroma_novs = np.zeros(len(ref_times), dtype=np.float64)
        flux_vals = np.zeros(len(ref_times), dtype=np.float64)
        for j, t in enumerate(ref_times):
            before = rms[max(0, t - 5):t]
            after = rms[t:min(T, t + 5)]
            rms_jumps[j] = (float(np.mean(after)) if after.size else 0.0) - (float(np.mean(before)) if before.size else 0.0)

            # 직전 브레이크/무음 딥 이후 즉각적인 드롭 상승 감지
            dip_win = rms[max(0, t - 2):t + 1]
            post_win = rms[t:min(T, t + 2)]
            step_jumps[j] = (float(np.mean(post_win)) if post_win.size else 0.0) - (float(np.min(dip_win)) if dip_win.size else 0.0)

            c_before = np.mean(C[:, max(0, t - 3):t], axis=1) if t > 0 else C[:, 0]
            c_after = np.mean(C[:, t:min(T, t + 3)], axis=1)
            chroma_novs[j] = _cosine_distance(c_before, c_after)
            flux_vals[j] = float(np.mean(flux[t:min(T, t + 2)]))

        jump_norm = _normalize_01(rms_jumps)
        step_norm = _normalize_01(step_jumps)
        nov_mix = _normalize_01(_normalize_01(chroma_novs) + _normalize_01(flux_vals))
        drop_score = 0.30 * jump_norm + 0.45 * step_norm + 0.25 * nov_mix
        best_j = int(np.argmax(drop_score))
        chorus_start = float(ref_times[best_j])
    else:
        chorus_start = float(core_start)

    conf = 0.45 + 0.25 * min(1.0, prominence * 1.8) + 0.22 * min(1.0, max(0.0, (rep_raw - 0.5) * 2.0))
    conf = round(max(0.45, min(0.92, conf)), 3)
    return chorus_start, conf


def _snap_to_nearest_time(target_sec, candidates, tol=1.5):
    if candidates is None or len(candidates) == 0:
        return target_sec
    cands = np.asarray(candidates, dtype=np.float64)
    diffs = np.abs(cands - target_sec)
    min_i = int(np.argmin(diffs))
    if diffs[min_i] <= tol:
        return float(cands[min_i])
    return target_sec


def _convert_to_wav_ffmpeg(src_path, wav_path, sr=22050):
    ffmpeg_bin = shutil.which('ffmpeg')
    if not ffmpeg_bin:
        return False
    cmd = [
        ffmpeg_bin, '-y', '-loglevel', 'error',
        '-i', src_path,
        '-ac', '1',
        '-ar', str(sr),
        '-f', 'wav',
        wav_path,
    ]
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=90)
    return res.returncode == 0 and os.path.exists(wav_path) and os.path.getsize(wav_path) > 1000


def _analyze_with_librosa(audio_path, tmp_dir, duration):
    sr = 22050
    try:
        y, sr = librosa.load(audio_path, sr=sr, mono=True)
    except Exception:
        wav_path = os.path.join(tmp_dir, 'converted.wav')
        if not _convert_to_wav_ffmpeg(audio_path, wav_path, sr=sr):
            return None
        y, sr = librosa.load(wav_path, sr=sr, mono=True)

    if y is None or y.size < sr * 15:
        return None

    dur = int(duration) if duration and duration > 0 else int(y.size / sr)
    hop = 512
    fps = sr / hop

    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)

    n_sec = int(min(chroma.shape[1], rms.shape[0], onset_env.shape[0]) // fps)
    if n_sec < 18:
        return None

    chroma_1s = np.zeros((chroma.shape[0], n_sec), dtype=np.float64)
    rms_1s = np.zeros(n_sec, dtype=np.float64)
    flux_1s = np.zeros(n_sec, dtype=np.float64)
    for sec in range(n_sec):
        f0 = int(round(sec * fps))
        f1 = max(f0 + 1, int(round((sec + 1) * fps)))
        chroma_1s[:, sec] = np.mean(chroma[:, f0:f1], axis=1)
        rms_1s[sec] = float(np.mean(rms[f0:f1]))
        flux_1s[sec] = float(np.mean(onset_env[f0:f1]))

    chorus_raw, conf = _score_chorus_from_features(chroma_1s, rms_1s, flux_1s, dur)
    if chorus_raw is None:
        return None

    try:
        _, beat_frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=hop)
        beat_times = librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop)
        snapped_t = _snap_to_nearest_time(chorus_raw, beat_times, tol=1.5)
    except Exception:
        snapped_t = chorus_raw

    start, end, chorus_start = _bounds_from_chorus(snapped_t, dur)
    return {
        'start': start,
        'end': end,
        'chorusStart': chorus_start,
        'source': 'audio_dsp',
        'confidence': conf,
        'updatedAt': today_kst(),
    }


def _analyze_with_scipy_fallback(audio_path, tmp_dir, duration):
    from scipy.io import wavfile
    from scipy.signal import find_peaks, stft

    sr_target = 22050
    wav_path = os.path.join(tmp_dir, 'converted.wav')
    if not _convert_to_wav_ffmpeg(audio_path, wav_path, sr=sr_target):
        return None

    sr, data = wavfile.read(wav_path)
    if data.ndim > 1:
        data = np.mean(data, axis=1)
    if np.issubdtype(data.dtype, np.integer):
        y = data.astype(np.float32) / float(np.iinfo(data.dtype).max)
    else:
        y = data.astype(np.float32)

    if y.size < sr * 15:
        return None

    dur = int(duration) if duration and duration > 0 else int(y.size / sr)

    nperseg = 2048
    hop = 512
    freqs, times, Zxx = stft(y, fs=sr, nperseg=nperseg, noverlap=nperseg - hop, boundary=None)
    mag = np.abs(Zxx)

    freq_mask = (freqs >= 65.0) & (freqs <= 2100.0)
    f_sel = freqs[freq_mask]
    m_sel = mag[freq_mask, :]
    if f_sel.size == 0 or m_sel.shape[1] < 20:
        return None

    midi_notes = 69.0 + 12.0 * np.log2(f_sel / 440.0)
    pitch_classes = np.mod(np.round(midi_notes).astype(np.int32), 12)
    chroma = np.zeros((12, m_sel.shape[1]), dtype=np.float64)
    for pc in range(12):
        idx = pitch_classes == pc
        if np.any(idx):
            chroma[pc, :] = np.sum(m_sel[idx, :] ** 2, axis=0)
    chroma = np.sqrt(chroma)

    rms = np.sqrt(np.mean(mag ** 2, axis=0))
    log_mag = np.log1p(10.0 * mag)
    onset_env = np.zeros(mag.shape[1], dtype=np.float64)
    if mag.shape[1] > 1:
        onset_env[1:] = np.maximum(0.0, np.diff(log_mag, axis=1)).mean(axis=0)

    fps = sr / hop
    n_sec = int(min(m_sel.shape[1], rms.shape[0], onset_env.shape[0]) // fps)
    if n_sec < 18:
        return None

    chroma_1s = np.zeros((12, n_sec), dtype=np.float64)
    rms_1s = np.zeros(n_sec, dtype=np.float64)
    flux_1s = np.zeros(n_sec, dtype=np.float64)
    for sec in range(n_sec):
        f0 = int(round(sec * fps))
        f1 = max(f0 + 1, int(round((sec + 1) * fps)))
        chroma_1s[:, sec] = np.mean(chroma[:, f0:f1], axis=1)
        rms_1s[sec] = float(np.mean(rms[f0:f1]))
        flux_1s[sec] = float(np.mean(onset_env[f0:f1]))

    chorus_raw, conf = _score_chorus_from_features(chroma_1s, rms_1s, flux_1s, dur)
    if chorus_raw is None:
        return None

    try:
        if onset_env.size > 5:
            thr = float(np.mean(onset_env) + 0.5 * np.std(onset_env))
            peaks, _ = find_peaks(onset_env, height=thr, distance=max(1, int(round(0.25 * fps))))
            onset_times = times[np.minimum(peaks, times.size - 1)]
            snapped_t = _snap_to_nearest_time(chorus_raw, onset_times, tol=1.5)
        else:
            snapped_t = chorus_raw
    except Exception:
        snapped_t = chorus_raw

    start, end, chorus_start = _bounds_from_chorus(snapped_t, dur)
    return {
        'start': start,
        'end': end,
        'chorusStart': chorus_start,
        'source': 'audio_dsp',
        'confidence': conf,
        'updatedAt': today_kst(),
    }


def _try_audio_dsp(youtube_id, duration):
    if not HAS_YTDLP:
        return None
    if not HAS_LIBROSA and not shutil.which('ffmpeg'):
        print("[sabi_detector] Neither librosa nor ffmpeg is available for Audio DSP.", file=sys.stderr)
        return None

    url = f'https://www.youtube.com/watch?v={youtube_id}'
    js_runtimes = _detect_js_runtimes()
    attempts = [
        {'format': 'worstaudio/bestaudio/18', 'http_chunk_size': 1048576},
        {
            'format': '140/ba[ext=m4a]/18/worstaudio/bestaudio',
            'http_chunk_size': 1048576,
            'extractor_args': {'youtube': {'player_client': ['android_vr', 'web']}},
        },
        {'format': '18', 'http_chunk_size': 1048576},
    ]

    with tempfile.TemporaryDirectory(prefix='stellplay_sabi_') as tmp_dir:
        out_tpl = os.path.join(tmp_dir, 'audio.%(ext)s')
        audio_path = None
        last_err = None

        for attempt_idx, extra in enumerate(attempts, 1):
            for old_f in glob.glob(os.path.join(tmp_dir, 'audio.*')):
                try:
                    os.remove(old_f)
                except OSError:
                    pass
            opts = {
                'outtmpl': out_tpl,
                'quiet': True,
                'no_warnings': True,
                'noplaylist': True,
                'socket_timeout': 25,
                'retries': 2,
                **extra,
            }
            if js_runtimes:
                opts['js_runtimes'] = js_runtimes
                opts['remote_components'] = ['ejs:github']
            try:
                with yt_dlp.YoutubeDL(opts) as ydl:
                    info = ydl.extract_info(url, download=True)
                    if not duration and isinstance(info, dict):
                        duration = info.get('duration')
                files = [
                    f for f in glob.glob(os.path.join(tmp_dir, 'audio.*'))
                    if not f.endswith('.part') and os.path.getsize(f) > 1000
                ]
                if files:
                    audio_path = files[0]
                    break
            except Exception as e:
                last_err = e
                print(f"[sabi_detector] Download attempt {attempt_idx} failed for {youtube_id}: {e}", file=sys.stderr)

        if not audio_path:
            if last_err:
                print(f"[sabi_detector] All audio download attempts failed for {youtube_id}: {last_err}", file=sys.stderr)
            return None

        try:
            if HAS_LIBROSA:
                return _analyze_with_librosa(audio_path, tmp_dir, duration)
            return _analyze_with_scipy_fallback(audio_path, tmp_dir, duration)
        except Exception as e:
            print(f"[sabi_detector] Audio DSP analysis failed for {youtube_id}: {e}", file=sys.stderr)
            return None


def _make_fallback(duration):
    dur = int(duration) if duration and duration > 0 else 200
    start, end, chorus_start = _bounds_from_chorus(int(dur * 0.30), dur)
    return {
        'start': start,
        'end': end,
        'chorusStart': chorus_start,
        'source': 'fallback',
        'confidence': 0.2,
        'updatedAt': today_kst(),
    }


def detect_sabi(youtube_id, duration=None, force=False, save=True):
    vid = str(youtube_id or '').strip()
    if not YT_ID_RE.match(vid):
        return _make_fallback(duration)

    # 0순위: 수동 검증 오버라이드
    overrides = load_manual_overrides()
    ov = overrides.get(vid)
    if isinstance(ov, dict) and isinstance(ov.get('sabi'), dict):
        sb = ov['sabi']
        if sb.get('start') is not None and sb.get('end') is not None:
            st = int(sb['start'])
            en = int(sb['end'])
            if 0 <= st < en:
                cs = int(sb.get('chorusStart', st + 4))
                result = {
                    'start': st,
                    'end': en,
                    'chorusStart': cs,
                    'source': 'verified',
                    'confidence': 1.0,
                    'updatedAt': today_kst(),
                }
                if save:
                    with _DB_LOCK:
                        db = load_sabi_db()
                        db[vid] = result
                        save_sabi_db(db)
                return result

    # 캐시 조회 (heatmap / audio_dsp / verified, chorusStart 포함 엔트리만 재사용)
    if not force:
        with _DB_LOCK:
            db = load_sabi_db()
            cached = db.get(vid)
        if isinstance(cached, dict) and cached.get('source') in ('heatmap', 'audio_dsp', 'verified') and cached.get('chorusStart') is not None:
            st = cached.get('start')
            en = cached.get('end')
            cs = cached.get('chorusStart')
            if isinstance(st, (int, float)) and isinstance(en, (int, float)) and 0 <= int(st) < int(en):
                return {
                    'start': int(st),
                    'end': int(en),
                    'chorusStart': int(cs),
                    'source': cached['source'],
                    'confidence': float(cached.get('confidence', 0.5)),
                    'updatedAt': str(cached.get('updatedAt', today_kst())),
                }

    # 1순위: YouTube Heatmap
    info = _fetch_yt_info(vid)
    resolved_dur = duration
    if (not resolved_dur or resolved_dur <= 0) and isinstance(info, dict):
        resolved_dur = info.get('duration')

    result = _try_heatmap(info, resolved_dur)

    # 2순위: Audio DSP Fallback
    if result is None:
        result = _try_audio_dsp(vid, resolved_dur)

    # 3순위: 안전 폴백
    if result is None:
        result = _make_fallback(resolved_dur)

    if save:
        with _DB_LOCK:
            db = load_sabi_db()
            db[vid] = result
            save_sabi_db(db)

    return result


def _load_default_songs_from_js():
    candidates = [
        os.path.join(ROOT_DIR, 'mobile', 'assets', 'js', 'songs.js'),
        os.path.join(ROOT_DIR, 'assets', 'js', 'songs.js'),
    ]
    for path in candidates:
        if not os.path.exists(path):
            continue
        with open(path, 'r', encoding='utf-8') as f:
            txt = f.read()
        m_start = re.search(r'const\s+DEFAULT_SONGS\s*=\s*(\[)', txt)
        if not m_start:
            continue
        idx = m_start.start(1)
        m_end = re.search(r'^\];', txt[idx:], re.M)
        if not m_end:
            continue
        return json.loads(txt[idx:idx + m_end.start() + 1])
    return []


def run_batch(limit=None, force=False, save=True, workers=1, delay=0.4):
    songs = _load_default_songs_from_js()
    if not songs:
        print("[sabi_detector] DEFAULT_SONGS not found.", file=sys.stderr)
        return 1

    workers = max(1, min(4, int(workers or 1)))
    delay = max(0.0, float(delay or 0.0))

    db = load_sabi_db()
    overrides = load_manual_overrides()

    # verified 오버라이드는 즉시 DB 동기화 보장
    if save:
        ver_added = 0
        for vid, ov in overrides.items():
            if isinstance(ov, dict) and isinstance(ov.get('sabi'), dict):
                sb = ov['sabi']
                if sb.get('start') is not None and sb.get('end') is not None:
                    st, en = int(sb['start']), int(sb['end'])
                    cs = int(sb.get('chorusStart', st + 4))
                    entry = {
                        'start': st,
                        'end': en,
                        'chorusStart': cs,
                        'source': 'verified',
                        'confidence': 1.0,
                        'updatedAt': today_kst(),
                    }
                    if db.get(vid) != entry:
                        db[vid] = entry
                        ver_added += 1
        if ver_added:
            save_sabi_db(db)

    todo = []
    seen_yt = set()
    for song in songs:
        vid = song.get('youtubeId')
        if not vid or not YT_ID_RE.match(str(vid)) or vid in seen_yt:
            continue
        seen_yt.add(vid)
        if not force:
            ov = overrides.get(vid)
            if isinstance(ov, dict) and isinstance(ov.get('sabi'), dict):
                continue
            cached = db.get(vid)
            if isinstance(cached, dict) and cached.get('source') in ('heatmap', 'audio_dsp', 'verified') and cached.get('chorusStart') is not None:
                continue
        todo.append(song)
        if limit is not None and len(todo) >= limit:
            break

    total = len(todo)
    print(f"Batch start: todo={total}, workers={workers}, delay={delay}s, existing_db={len(db)}", flush=True)
    if total == 0:
        return 0

    stats = {'verified': 0, 'heatmap': 0, 'audio_dsp': 0, 'fallback': 0}
    done = 0
    stats_lock = threading.Lock()
    working_db = dict(db)

    def _worker(song):
        vid = song['youtubeId']
        dur = song.get('duration')
        if delay > 0:
            time.sleep(delay)
        res = detect_sabi(vid, duration=dur, force=force, save=False)
        return song, vid, res

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        futures = [ex.submit(_worker, s) for s in todo]
        for fut in concurrent.futures.as_completed(futures):
            song, vid, res = fut.result()
            with stats_lock:
                done += 1
                stats[res['source']] = stats.get(res['source'], 0) + 1
                working_db[vid] = res
                if done % 10 == 0 or done == total:
                    if save:
                        with _DB_LOCK:
                            save_sabi_db(working_db)
                print(
                    f"[{done}/{total}] {vid} ({song.get('title', '')}) -> "
                    f"{res['source']} chorus={res['chorusStart']}s play={res['start']}~{res['end']}s (conf={res['confidence']})",
                    flush=True
                )

    print(f"Batch complete: processed={done}, total_db={len(working_db)}, stats={json.dumps(stats, ensure_ascii=False)}", flush=True)
    return 0


def main():
    parser = argparse.ArgumentParser(description='StellPlay 3-tier automatic sabi (chorus) detector')
    parser.add_argument('--id', dest='video_id', help='Single YouTube video ID to analyze')
    parser.add_argument('--duration', type=int, default=None, help='Optional track duration in seconds')
    parser.add_argument('--force', action='store_true', help='Ignore cached sabi-db.json entry and re-analyze')
    parser.add_argument('--no-save', action='store_true', help='Do not write result to data/sabi-db.json')
    parser.add_argument('--batch-songs-js', action='store_true', help='Batch analyze DEFAULT_SONGS in songs.js')
    parser.add_argument('--limit', type=int, default=None, help='Max tracks to analyze in batch mode')
    parser.add_argument('--workers', type=int, default=1, help='Parallel workers for batch mode (1-4)')
    parser.add_argument('--delay', type=float, default=0.4, help='Delay per request in seconds for batch mode')
    args = parser.parse_args()

    if args.batch_songs_js:
        sys.exit(run_batch(limit=args.limit, force=args.force, save=not args.no_save, workers=args.workers, delay=args.delay))

    if not args.video_id:
        parser.error('Either --id <ytId> or --batch-songs-js is required.')

    res = detect_sabi(args.video_id, duration=args.duration, force=args.force, save=not args.no_save)
    output = {'id': args.video_id, **res}
    print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
