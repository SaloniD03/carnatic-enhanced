"""
feature_extraction.py — extracts the full audio feature set used across the
app: MFCC, Chroma, Mel Spectrogram, Spectral Contrast, Tonnetz, Zero
Crossing Rate, Spectral Centroid, RMS Energy, Pitch and Tempo.

Two entry points:
  - extract_feature_vector(y, sr): a single fixed-length numeric vector
    (means/stds of each feature) — this is what the ML model consumes.
  - extract_display_features(y, sr): richer, JSON-serializable summaries
    (including a base64 mel-spectrogram image and a small chroma matrix)
    used to render visualizations in the UI.
"""
import base64
import io

import numpy as np
import librosa

import matplotlib
matplotlib.use("Agg")  # headless backend — required on servers with no display
import matplotlib.pyplot as plt

from preprocess import SAMPLE_RATE, downsample_waveform

N_MFCC = 13


def _safe_mean_std(mat):
    return mat.mean(axis=1), mat.std(axis=1)


def extract_feature_vector(y, sr=SAMPLE_RATE):
    """Returns a 1D numpy array combining mean+std of each feature family.
    This fixed-length vector is what's fed into the scaler + Keras model.
    """
    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=N_MFCC)
    mfcc_mean, mfcc_std = _safe_mean_std(mfcc)

    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, bins_per_octave=36)
    chroma_mean, chroma_std = _safe_mean_std(chroma)

    contrast = librosa.feature.spectral_contrast(y=y, sr=sr)
    contrast_mean, contrast_std = _safe_mean_std(contrast)

    y_harmonic = librosa.effects.harmonic(y)
    tonnetz = librosa.feature.tonnetz(y=y_harmonic, sr=sr)
    tonnetz_mean, tonnetz_std = _safe_mean_std(tonnetz)

    zcr = librosa.feature.zero_crossing_rate(y)
    zcr_mean, zcr_std = zcr.mean(), zcr.std()

    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)
    centroid_mean, centroid_std = centroid.mean(), centroid.std()

    rms = librosa.feature.rms(y=y)
    rms_mean, rms_std = rms.mean(), rms.std()

    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    tempo = float(np.atleast_1d(tempo)[0])

    f0, voiced_flag, _ = librosa.pyin(
        y, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C7"), sr=sr
    )
    voiced = f0[~np.isnan(f0)] if f0 is not None else np.array([])
    pitch_mean = float(np.mean(voiced)) if voiced.size else 0.0
    pitch_std = float(np.std(voiced)) if voiced.size else 0.0

    vec = np.concatenate([
        mfcc_mean, mfcc_std,             # 26
        chroma_mean, chroma_std,         # 24
        contrast_mean, contrast_std,     # 14
        tonnetz_mean, tonnetz_std,       # 12
        [zcr_mean, zcr_std],             # 2
        [centroid_mean, centroid_std],   # 2
        [rms_mean, rms_std],             # 2
        [tempo],                          # 1
        [pitch_mean, pitch_std],         # 2
    ]).astype(np.float32)                # total = 85

    return vec


FEATURE_VECTOR_SIZE = 85


def _fig_to_base64(fig):
    buf = io.BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight", dpi=90, facecolor="#12070a")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")


def _mel_spectrogram_image(y, sr):
    mel = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=96)
    mel_db = librosa.power_to_db(mel, ref=np.max)

    fig, ax = plt.subplots(figsize=(6, 3))
    fig.patch.set_facecolor("#12070a")
    ax.set_facecolor("#12070a")
    img = librosa.display.specshow(mel_db, sr=sr, x_axis="time", y_axis="mel", ax=ax, cmap="magma")
    ax.set_axis_off()
    fig.tight_layout(pad=0)
    return _fig_to_base64(fig)


def extract_display_features(y, sr=SAMPLE_RATE):
    """Richer, JSON-friendly feature summary + visualizations for the UI."""
    import librosa.display  # noqa: F401  (registers librosa.display.specshow)

    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=N_MFCC)
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, bins_per_octave=36)
    contrast = librosa.feature.spectral_contrast(y=y, sr=sr)
    y_harmonic = librosa.effects.harmonic(y)
    tonnetz = librosa.feature.tonnetz(y=y_harmonic, sr=sr)
    zcr = librosa.feature.zero_crossing_rate(y)
    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)
    rms = librosa.feature.rms(y=y)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    tempo = float(np.atleast_1d(tempo)[0])

    spectrogram_b64 = _mel_spectrogram_image(y, sr)

    return {
        "waveform": downsample_waveform(y, 600),
        "duration_seconds": round(len(y) / sr, 2),
        "mel_spectrogram_png_base64": spectrogram_b64,
        "chroma_matrix": [[round(float(v), 3) for v in row] for row in chroma[:, ::max(1, chroma.shape[1] // 60)]],
        "mfcc_mean": [round(float(v), 3) for v in mfcc.mean(axis=1)],
        "spectral_contrast_mean": [round(float(v), 3) for v in contrast.mean(axis=1)],
        "tonnetz_mean": [round(float(v), 3) for v in tonnetz.mean(axis=1)],
        "zero_crossing_rate": round(float(zcr.mean()), 5),
        "spectral_centroid_hz": round(float(centroid.mean()), 2),
        "rms_energy": round(float(rms.mean()), 5),
        "tempo_bpm": round(tempo, 1),
    }
