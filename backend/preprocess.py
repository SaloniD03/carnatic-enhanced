"""
preprocess.py — audio loading, trimming and normalization utilities shared
by feature_extraction.py, train.py and predict.py.
"""
import io
import numpy as np
import librosa

SAMPLE_RATE = 22050
TOP_DB = 30


def load_audio(source, sr=SAMPLE_RATE, duration=None):
    """Load audio from a file path or raw bytes into a mono numpy array.

    `source` may be a filesystem path (str) or raw bytes (e.g. an uploaded
    file's .read() result).
    """
    if isinstance(source, (bytes, bytearray)):
        y, orig_sr = librosa.load(io.BytesIO(source), sr=sr, mono=True, duration=duration)
    else:
        y, orig_sr = librosa.load(source, sr=sr, mono=True, duration=duration)
    return y, sr


def trim_silence(y, top_db=TOP_DB):
    trimmed, _ = librosa.effects.trim(y, top_db=top_db)
    if trimmed.size == 0:
        return y  # fall back to original if trimming removed everything
    return trimmed


def normalize(y):
    peak = np.max(np.abs(y)) if y.size else 0
    if peak > 0:
        y = y / peak
    return y


def preprocess_audio(source, sr=SAMPLE_RATE, duration=None):
    """Full pipeline: load -> trim -> normalize. Returns (y, sr)."""
    y, sr = load_audio(source, sr=sr, duration=duration)
    y = trim_silence(y)
    y = normalize(y)
    if y.size == 0:
        raise ValueError("Audio is empty/silent after preprocessing.")
    return y, sr


def downsample_waveform(y, target_points=600):
    """Return a small array of amplitude points for plotting a waveform
    in the browser without shipping the full sample array."""
    if len(y) <= target_points:
        return y.tolist()
    step = len(y) // target_points
    return y[::step][:target_points].tolist()
