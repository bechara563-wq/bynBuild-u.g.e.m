import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceRate = 0.85 | 1 | 1.25;
export const VOICE_RATES: VoiceRate[] = [0.85, 1, 1.25];

interface UsePresentationVoiceoverOptions {
  text: string;
  slideKey: string | number;
  enabled: boolean;
  rate: VoiceRate;
  onFinished?: () => void;
}

function pickBestArabicVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const lower = (v: SpeechSynthesisVoice) => v.lang.toLowerCase();
    return (
      voices.find((v) => lower(v).startsWith('ar-mr')) ||
      voices.find((v) => lower(v).startsWith('ar-sa')) ||
      voices.find((v) => lower(v).startsWith('ar-eg')) ||
      voices.find((v) => lower(v).startsWith('ar-ma')) ||
      voices.find((v) => lower(v).startsWith('ar')) ||
      null
    );
  } catch {
    return null;
  }
}

export function usePresentationVoiceover({
  text,
  slideKey,
  enabled,
  rate,
  onFinished,
}: UsePresentationVoiceoverOptions) {
  const [supported] = useState(
    () =>
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
  );
  const [speaking, setSpeaking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const activeRunIdRef = useRef(0);

  const stop = useCallback(() => {
    activeRunIdRef.current += 1;
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in sandboxed browsers
    }
    setSpeaking(false);
  }, [supported]);

  const replay = useCallback(() => {
    setBlocked(false);
    setReplayNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!supported || !enabled || !text.trim()) {
      stop();
      setBlocked(false);
      return;
    }

    const runId = ++activeRunIdRef.current;
    let finishedCalled = false;
    let fallbackTimer: number | null = null;

    const triggerFinished = () => {
      if (finishedCalled || activeRunIdRef.current !== runId) return;
      finishedCalled = true;
      setSpeaking(false);
      onFinishedRef.current?.();
    };

    const startSpeaking = () => {
      if (activeRunIdRef.current !== runId) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = rate;
        utterance.pitch = 1;

        const arabicVoice = pickBestArabicVoice();
        if (arabicVoice) {
          utterance.voice = arabicVoice;
        }

        utterance.onstart = () => {
          if (activeRunIdRef.current !== runId) return;
          setBlocked(false);
          setSpeaking(true);
        };

        utterance.onend = () => {
          if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
          triggerFinished();
        };

        utterance.onerror = (event) => {
          if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
          if (activeRunIdRef.current !== runId) return;
          setSpeaking(false);
          const errCode = (event as SpeechSynthesisErrorEvent)?.error;
          if (errCode === 'not-allowed') {
            setBlocked(true);
          } else if (errCode !== 'canceled' && errCode !== 'interrupted') {
            triggerFinished();
          }
        };

        window.speechSynthesis.speak(utterance);

        // Safety fallback in case a browser silently drops onend
        const estDurationMs = Math.max(8500, Math.round((text.length * 105) / rate) + 3000);
        fallbackTimer = window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          try {
            if (!window.speechSynthesis.speaking) {
              triggerFinished();
            }
          } catch {
            triggerFinished();
          }
        }, estDurationMs);
      } catch {
        setSpeaking(false);
      }
    };

    const timer = window.setTimeout(startSpeaking, 180);

    // Some browsers populate voices asynchronously after initial load
    const handleVoicesChanged = () => {
      if (activeRunIdRef.current === runId && !speaking) {
        // Keep current utterance running if already started
      }
    };
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    } catch {
      // Ignore unsupported event listener
    }

    return () => {
      activeRunIdRef.current += 1;
      window.clearTimeout(timer);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      try {
        window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cleanup errors
      }
      setSpeaking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported, enabled, text, slideKey, rate, replayNonce]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    supported,
    speaking,
    blocked,
    replay,
    stop,
  };
}
