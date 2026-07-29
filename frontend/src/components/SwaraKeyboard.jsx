/**
 * SwaraKeyboard.jsx
 * A piano-style virtual keyboard mapped to Carnatic swaras.
 * - Click keys with mouse
 * - Type keyboard keys (a/s/d/f/g/h/j/k for white, w/e/t/y/u for black)
 * - Audio synthesis via Web Audio API (no external files needed)
 */
import React, { useEffect, useRef, useCallback, useState } from "react";

// ── Swara definitions ──────────────────────────────────────────────────────
export const SWARAS = [
  { semitone: 0,  name: "Sa",       shortName: "S",   key: "a", isBlack: false },
  { semitone: 1,  name: "Ri1",      shortName: "R1",  key: "w", isBlack: true  },
  { semitone: 2,  name: "Ri2",      shortName: "R2",  key: "s", isBlack: false },
  { semitone: 3,  name: "Ga2",      shortName: "G2",  key: "e", isBlack: true  },
  { semitone: 4,  name: "Ga3",      shortName: "G3",  key: "d", isBlack: false },
  { semitone: 5,  name: "Ma1",      shortName: "M1",  key: "f", isBlack: false },
  { semitone: 6,  name: "Ma2",      shortName: "M2",  key: "t", isBlack: true  },
  { semitone: 7,  name: "Pa",       shortName: "P",   key: "g", isBlack: false },
  { semitone: 8,  name: "Da1",      shortName: "D1",  key: "y", isBlack: true  },
  { semitone: 9,  name: "Da2",      shortName: "D2",  key: "h", isBlack: false },
  { semitone: 10, name: "Ni2",      shortName: "N2",  key: "u", isBlack: true  },
  { semitone: 11, name: "Ni3",      shortName: "N3",  key: "j", isBlack: false },
  // Upper octave Sa
  { semitone: 12, name: "Sa′",      shortName: "S′",  key: "k", isBlack: false },
];

const KEY_MAP = Object.fromEntries(SWARAS.map(s => [s.key, s]));

// ── Web Audio synthesis ────────────────────────────────────────────────────
const BASE_FREQ = 261.63; // C4 = Sa

function getFrequency(semitone) {
  return BASE_FREQ * Math.pow(2, semitone / 12);
}

function playTone(audioCtx, semitone, duration = 0.8) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const freq = getFrequency(semitone);

  // Main oscillator (sawtooth for a tanpura-like harmonic richness)
  const osc = audioCtx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(freq, now);

  // Second oscillator slightly detuned for warmth
  const osc2 = audioCtx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq, now);
  osc2.detune.setValueAtTime(5, now); // +5 cents

  // Envelope
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(0.22, now + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.12, now + 0.15);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

  // Low-pass filter for mellower tone
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, now);
  filter.Q.setValueAtTime(0.8, now);

  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + duration + 0.05);
  osc2.stop(now + duration + 0.05);
}

// ── Key visual positions ───────────────────────────────────────────────────
const WHITE_KEYS = SWARAS.filter(s => !s.isBlack);
const BLACK_KEYS = SWARAS.filter(s => s.isBlack);

// White key width in percentage units
const WK_W = 100 / WHITE_KEYS.length; // ~12.5% each

// For each black key, compute its left offset relative to the preceding white key
// Pattern mirrors piano: after semitones 0,2,4 → 5,7,9,11 → 12
const BLACK_LEFT_MAP = {
  1:  (0 * WK_W) + WK_W * 0.62,   // Ri1 after Sa
  3:  (1 * WK_W) + WK_W * 0.62,   // Ga2 after Ri2
  6:  (3 * WK_W) + WK_W * 0.62,   // Ma2 after Ma1
  8:  (4 * WK_W) + WK_W * 0.62,   // Da1 after Pa
  10: (5 * WK_W) + WK_W * 0.62,   // Ni2 after Da2
};

export default function SwaraKeyboard({ onSwaraPlay, disabled = false }) {
  const audioCtxRef = useRef(null);
  const [activeKeys, setActiveKeys] = useState(new Set());

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const triggerSwara = useCallback((swara) => {
    if (disabled) return;
    const ctx = getAudioCtx();
    playTone(ctx, swara.semitone % 12);
    setActiveKeys(prev => {
      const next = new Set(prev);
      next.add(swara.semitone);
      return next;
    });
    setTimeout(() => {
      setActiveKeys(prev => {
        const next = new Set(prev);
        next.delete(swara.semitone);
        return next;
      });
    }, 250);
    if (onSwaraPlay) onSwaraPlay(swara);
  }, [disabled, getAudioCtx, onSwaraPlay]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const swara = KEY_MAP[e.key.toLowerCase()];
      if (swara) {
        e.preventDefault();
        triggerSwara(swara);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerSwara]);

  return (
    <div className="w-full select-none" aria-label="Carnatic Swara Keyboard">
      {/* Keyboard label */}
      <div className="text-xs text-white/40 text-center mb-2 tracking-wide">
        Click keys or type: <span className="text-gold-400/70">A S D F G H J K</span> (white) ·{" "}
        <span className="text-gold-400/70">W E T Y U</span> (black)
      </div>

      {/* Piano container */}
      <div className="relative w-full" style={{ height: 130 }}>
        {/* White keys */}
        <div className="absolute inset-0 flex gap-0.5">
          {WHITE_KEYS.map((swara) => {
            const active = activeKeys.has(swara.semitone);
            return (
              <button
                key={swara.semitone}
                onMouseDown={() => triggerSwara(swara)}
                disabled={disabled}
                className={[
                  "flex-1 rounded-b-lg border border-white/20 flex flex-col justify-end items-center pb-2 transition-all duration-75 cursor-pointer",
                  active
                    ? "bg-gold-400 shadow-[0_0_16px_rgba(224,184,79,0.8)]"
                    : disabled
                    ? "bg-white/60 opacity-50 cursor-not-allowed"
                    : "bg-white/90 hover:bg-gold-100 active:bg-gold-300",
                ].join(" ")}
                style={{ minWidth: 0 }}
                aria-label={swara.name}
                title={`${swara.name} (${swara.key.toUpperCase()})`}
              >
                <span className={`text-[10px] font-bold ${active ? "text-amber-900" : "text-gray-700"}`}>
                  {swara.shortName}
                </span>
                <span className={`text-[9px] ${active ? "text-amber-800" : "text-gray-400"}`}>
                  {swara.key.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Black keys (absolutely positioned) */}
        {BLACK_KEYS.map((swara) => {
          const left = BLACK_LEFT_MAP[swara.semitone];
          const active = activeKeys.has(swara.semitone);
          return (
            <button
              key={swara.semitone}
              onMouseDown={() => triggerSwara(swara)}
              disabled={disabled}
              className={[
                "absolute top-0 z-10 rounded-b-md border border-black/30 flex flex-col justify-end items-center pb-1.5 transition-all duration-75 cursor-pointer",
                active
                  ? "bg-gold-500 shadow-[0_0_16px_rgba(224,184,79,0.9)]"
                  : disabled
                  ? "bg-gray-800 opacity-40 cursor-not-allowed"
                  : "bg-gray-900 hover:bg-gray-700 active:bg-gold-600",
              ].join(" ")}
              style={{
                left: `${left}%`,
                width: `${WK_W * 0.65}%`,
                height: "65%",
              }}
              aria-label={swara.name}
              title={`${swara.name} (${swara.key.toUpperCase()})`}
            >
              <span className={`text-[9px] font-bold ${active ? "text-amber-900" : "text-gold-400"}`}>
                {swara.shortName}
              </span>
              <span className={`text-[8px] ${active ? "text-amber-700" : "text-white/40"}`}>
                {swara.key.toUpperCase()}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
