import { useCallback, useEffect, useRef } from 'react';

type SoundKind = 'hover' | 'open' | 'close' | 'switch';

/**
 * مؤثرات صوتية اختيارية وهادئة مولَّدة عبر Web Audio API (بدون أي ملفات خارجية).
 * معطلة افتراضياً حتى يفعّلها الزائر بضغطة زر.
 */
export function useHologramSounds(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const lastHoverAtRef = useRef(0);

  const ensureContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    try {
      if (!ctxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        ctxRef.current = new AudioCtx();
      }
      if (ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {});
      }
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playTone = useCallback(
    (
      ctx: AudioContext,
      freq: number,
      durationSec: number,
      peakGain: number,
      type: OscillatorType = 'sine',
      delaySec = 0
    ) => {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    },
    []
  );

  const play = useCallback(
    (kind: SoundKind) => {
      if (!enabled) return;
      const ctx = ensureContext();
      if (!ctx) return;

      try {
        if (kind === 'hover') {
          const nowMs = Date.now();
          if (nowMs - lastHoverAtRef.current < 140) return;
          lastHoverAtRef.current = nowMs;
          playTone(ctx, 680, 0.14, 0.022, 'sine');
          playTone(ctx, 1020, 0.16, 0.012, 'triangle', 0.015);
        } else if (kind === 'open') {
          playTone(ctx, 392, 0.34, 0.038, 'sine', 0);
          playTone(ctx, 587.33, 0.38, 0.028, 'sine', 0.055);
          playTone(ctx, 880, 0.44, 0.02, 'triangle', 0.11);
        } else if (kind === 'close') {
          playTone(ctx, 660, 0.24, 0.026, 'sine', 0);
          playTone(ctx, 440, 0.3, 0.024, 'sine', 0.05);
        } else if (kind === 'switch') {
          playTone(ctx, 523.25, 0.18, 0.024, 'sine', 0);
          playTone(ctx, 783.99, 0.22, 0.018, 'sine', 0.04);
        }
      } catch {
        // Silent fallback if audio playback is restricted
      }
    },
    [enabled, ensureContext, playTone]
  );

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  return { play };
}
