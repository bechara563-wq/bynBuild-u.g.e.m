import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { DEFAULT_PRESENTATION_SLIDES } from '../presentation/presentationData';
import { PresentationSlideVisual } from '../presentation/PresentationSlideVisual';
import {
  VOICE_RATES,
  usePresentationVoiceover,
  type VoiceRate,
} from '../presentation/usePresentationVoiceover';
import type { PresentationSlide } from '../presentation/presentationTypes';

const HologramSceneModal = lazy(() =>
  import('../presentation/HologramSceneModal').then((m) => ({ default: m.HologramSceneModal }))
);

export function PresentationPage() {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const slides: PresentationSlide[] = DEFAULT_PRESENTATION_SLIDES;
  const totalSlides = slides.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSlideGrid, setShowSlideGrid] = useState(false);
  const [showHologram, setShowHologram] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceRate, setVoiceRate] = useState<VoiceRate>(1);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const activeSlide = slides[currentIndex] || slides[0];

  const goToSlide = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, targetIndex));
      setCurrentIndex(clamped);
      setShowSlideGrid(false);
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    if (currentIndex < totalSlides - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsAutoPlaying(false);
    }
  }, [currentIndex, totalSlides]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const handleExit = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit errors on restricted browsers
    }
    navigate('/');
  }, [navigate]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (rootRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Safe no-op when fullscreen is blocked by browser or iframe sandbox
    }
  }, []);

  const toggleAutoPlay = useCallback(() => {
    setIsAutoPlaying((prev) => {
      const next = !prev;
      if (next && currentIndex >= totalSlides - 1) {
        setCurrentIndex(0);
      }
      return next;
    });
  }, [currentIndex, totalSlides]);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const handleVoiceFinished = useCallback(() => {
    if (!isAutoPlaying) return;
    clearAutoAdvance();
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      if (currentIndex < totalSlides - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        setIsAutoPlaying(false);
      }
    }, 850);
  }, [clearAutoAdvance, currentIndex, isAutoPlaying, totalSlides]);

  const {
    supported: voiceSupported,
    speaking: voiceSpeaking,
    blocked: voiceBlocked,
    replay: replayVoice,
    stop: stopVoice,
  } = usePresentationVoiceover({
    text: activeSlide.voiceover,
    slideKey: activeSlide.id,
    enabled: voiceEnabled && !showHologram,
    rate: voiceRate,
    onFinished: handleVoiceFinished,
  });

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopVoice();
      }
      return next;
    });
  }, [stopVoice]);

  const cycleVoiceRate = useCallback(() => {
    setVoiceRate((prev) => {
      const idx = VOICE_RATES.indexOf(prev);
      return VOICE_RATES[(idx + 1) % VOICE_RATES.length];
    });
  }, []);

  useEffect(() => {
    return () => clearAutoAdvance();
  }, [clearAutoAdvance]);

  useEffect(() => {
    clearAutoAdvance();
  }, [currentIndex, isAutoPlaying, voiceEnabled, clearAutoAdvance]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Fallback timer when autoplay is ON and voiceover is unavailable/muted/blocked
  useEffect(() => {
    if (!isAutoPlaying) return;
    if (voiceSupported && voiceEnabled && !voiceBlocked) return;
    const timer = window.setTimeout(() => {
      if (currentIndex < totalSlides - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        setIsAutoPlaying(false);
      }
    }, activeSlide.durationMs);
    return () => window.clearTimeout(timer);
  }, [
    isAutoPlaying,
    voiceSupported,
    voiceEnabled,
    voiceBlocked,
    currentIndex,
    totalSlides,
    activeSlide.durationMs,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (showHologram) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goPrev();
      } else if (event.key === ' ') {
        event.preventDefault();
        toggleAutoPlay();
      } else if (event.key === 'Home') {
        event.preventDefault();
        goToSlide(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goToSlide(totalSlides - 1);
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        toggleFullscreen();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        toggleVoice();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        if (!voiceEnabled) {
          setVoiceEnabled(true);
        } else {
          replayVoice();
        }
      } else if (event.key === 'Escape') {
        if (showSlideGrid) {
          event.preventDefault();
          setShowSlideGrid(false);
        } else if (!document.fullscreenElement) {
          handleExit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    goNext,
    goPrev,
    goToSlide,
    handleExit,
    replayVoice,
    showHologram,
    showSlideGrid,
    toggleAutoPlay,
    toggleFullscreen,
    toggleVoice,
    totalSlides,
    voiceEnabled,
  ]);

  const progressRatio = useMemo(
    () => ((currentIndex + 1) / totalSlides) * 100,
    [currentIndex, totalSlides]
  );

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === totalSlides - 1;

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#071D13] text-[#F1F7F3] flex flex-col justify-between select-none"
    >
      {/* Top Bar */}
      <header className="relative z-20 px-4 sm:px-8 py-4 border-b border-white/10 bg-[#05140D]/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <AnimatedLogo size="sm" animated={false} showHalo={false} />
          <span className="font-display font-bold text-sm sm:text-base text-[#FDE047] whitespace-nowrap">
            عرض U.G.E.M التقديمي
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 text-xs font-medium text-emerald-100/85 whitespace-nowrap">
          <span>{activeSlide.chapterLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-white font-semibold">
            {String(currentIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsAutoPlaying(false);
              setShowSlideGrid(false);
              stopVoice();
              setShowHologram(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-300/40 text-xs font-bold text-cyan-100 cursor-pointer whitespace-nowrap"
            aria-label="فتح عرض الواجهات التفاعلي"
          >
            <Orbit className="h-4 w-4 text-cyan-300" />
            <span className="hidden sm:inline">استعراض الواجهات</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSlideGrid((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            aria-label="عرض جميع الشرائح"
            aria-expanded={showSlideGrid}
          >
            <LayoutGrid className="h-4 w-4 text-[#FACC15]" />
            <span className="hidden sm:inline">الشرائح</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white cursor-pointer"
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-[#34D399]" />
            ) : (
              <Maximize2 className="h-4 w-4 text-[#34D399]" />
            )}
          </button>

          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300/25 text-xs font-semibold text-rose-100 cursor-pointer whitespace-nowrap"
            aria-label="الخروج والعودة إلى التطبيق"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </header>

      {/* Main Slide Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 lg:px-14 py-6 sm:py-10">
        <div className="w-full max-w-6xl mx-auto">
          <section
            key={activeSlide.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
          >
            {/* Text Column */}
            <div className="lg:col-span-6 space-y-5 text-right order-2 lg:order-1">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#FACC15]">
                <span className="font-mono-num">
                  {String(activeSlide.order).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeSlide.chapterLabel}</span>
              </div>

              <h1
                className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {activeSlide.title}
              </h1>

              <p className="font-display font-semibold text-base sm:text-lg text-[#6EE7B7]">
                {activeSlide.subtitle}
              </p>

              <p className="text-sm sm:text-base text-emerald-50/85 leading-[1.85] max-w-2xl">
                {activeSlide.summary}
              </p>

              {/* Bullet points */}
              {activeSlide.points && activeSlide.points.length > 0 && (
                <div className="pt-2 space-y-3 border-t border-white/10">
                  {activeSlide.points.map((pt, idx) => (
                    <div key={pt.id} className="flex items-start gap-3">
                      <span className="font-mono-num text-xs font-bold text-[#FACC15] pt-1 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="space-y-0.5">
                        <h2 className="font-display font-bold text-sm sm:text-base text-white">
                          {pt.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-emerald-100/75 leading-relaxed">
                          {pt.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Problem -> Solution comparison */}
              {activeSlide.comparisons && activeSlide.comparisons.length > 0 && (
                <div className="pt-2 space-y-2.5 border-t border-white/10">
                  {activeSlide.comparisons.map((item) => (
                    <div
                      key={item.after}
                      className="py-2 border-b border-white/10 last:border-b-0 space-y-0.5"
                    >
                      <p className="text-xs text-rose-200/80 line-through decoration-rose-300/40">
                        {item.before}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-emerald-200">
                        {item.after}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeSlide.tagline && (
                <p className="pt-3 border-t border-white/10 text-xs sm:text-sm font-medium text-emerald-100/75">
                  {activeSlide.tagline}
                </p>
              )}

              {isLast && (
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <Link
                    to="/student/register"
                    className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#092417] font-bold text-sm whitespace-nowrap"
                  >
                    إنشاء حساب طالب جديد
                  </Link>
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-semibold text-sm whitespace-nowrap"
                  >
                    العودة إلى الرئيسية
                  </Link>
                </div>
              )}
            </div>

            {/* Visual Column */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
              <PresentationSlideVisual visualKey={activeSlide.visualKey} />
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Presentation Control Bar */}
      <footer className="relative z-20 px-4 sm:px-8 pt-2 pb-4 border-t border-white/10 bg-[#05140D]/92 space-y-3">
        {/* Voiceover Narration Caption Strip */}
        {voiceSupported && (
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (!voiceEnabled) {
                    setVoiceEnabled(true);
                  } else {
                    replayVoice();
                  }
                }}
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-300/30 text-[#6EE7B7] shrink-0 cursor-pointer"
                aria-label="إعادة الاستماع إلى شرح الشريحة"
                title="إعادة الشرح (R)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <p className="text-xs sm:text-[13px] text-emerald-50/90 leading-relaxed line-clamp-2 sm:line-clamp-1">
                {voiceBlocked
                  ? 'اضغط على زر تشغيل الصوت للاستماع إلى الشرح العربي لهذه الشريحة.'
                  : activeSlide.voiceover}
              </p>
            </div>
            {voiceBlocked ? (
              <button
                type="button"
                onClick={replayVoice}
                className="shrink-0 inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#FACC15] text-[#092417] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>تشغيل الشرح</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={cycleVoiceRate}
                className="shrink-0 font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[#FDE047] cursor-pointer whitespace-nowrap"
                aria-label="تغيير سرعة الصوت"
                title="تغيير سرعة القراءة"
              >
                {voiceRate}×
              </button>
            )}
          </div>
        )}

        {/* Thin slide progress rail */}
        <div className="relative h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="absolute inset-y-0 right-0 rounded-full bg-[#34D399]"
            style={{ width: `${progressRatio}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Navigation Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={isFirst}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed border border-white/15 text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
              aria-label="الشريحة السابقة"
            >
              <ChevronRight className="h-4 w-4" />
              <span>السابق</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={isLast}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] disabled:opacity-35 disabled:cursor-not-allowed border border-emerald-300/35 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap"
              aria-label="الشريحة التالية"
            >
              <span>التالي</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Direct Slide Progress Indicator (Desktop) */}
          <div className="hidden lg:flex items-center gap-1.5" aria-label="الانتقال السريع بين الشرائح">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`الانتقال إلى الشريحة ${idx + 1}: ${s.title}`}
                title={`${idx + 1}. ${s.title}`}
                className={`h-2 rounded-full cursor-pointer ${
                  idx === currentIndex
                    ? 'w-6 bg-[#FACC15]'
                    : idx < currentIndex
                    ? 'w-2 bg-emerald-400/75'
                    : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="lg:hidden font-mono-num text-xs font-semibold text-emerald-100/90">
              {String(currentIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>

            {voiceSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                  voiceEnabled
                    ? voiceSpeaking
                      ? 'bg-emerald-500/25 border-emerald-300/50 text-[#A7F3D0]'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                    : 'bg-rose-500/15 border-rose-300/25 text-rose-100'
                }`}
                aria-label={voiceEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
                title={voiceEnabled ? 'كتم الصوت (M)' : 'تفعيل الشرح الصوتي (M)'}
              >
                {voiceEnabled ? (
                  <>
                    <Volume2 className="h-4 w-4 text-[#34D399]" />
                    <span className="hidden sm:inline">الصوت</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4" />
                    <span className="hidden sm:inline">صامت</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleAutoPlay}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                isAutoPlaying
                  ? 'bg-amber-400/20 border-amber-300/50 text-[#FDE047]'
                  : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
              }`}
              aria-label={isAutoPlaying ? 'إيقاف العرض التلقائي' : 'تشغيل العرض تلقائياً'}
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>إيقاف تلقائي</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 text-[#FACC15]" />
                  <span>تشغيل تلقائي</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Slide Jump Index Overlay */}
      {showSlideGrid && (
        <div
          className="fixed inset-0 z-40 bg-[#04110B]/95 flex flex-col p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="فهرس شرائح العرض التقديمي"
        >
          <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pb-4 border-b border-white/15">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-white">
                الانتقال المباشر إلى أي شريحة
              </h2>
              <p className="text-xs text-emerald-100/75">
                اختر الشريحة المطلوبة من بين {totalSlides} شريحة
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSlideGrid(false)}
              className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white cursor-pointer"
              aria-label="إغلاق فهرس الشرائح"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="max-w-5xl w-full mx-auto flex-1 overflow-y-auto py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {slides.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`text-right rounded-2xl border p-4 cursor-pointer space-y-1.5 ${
                    isActive
                      ? 'bg-emerald-500/22 border-amber-300/60'
                      : 'bg-white/[0.06] hover:bg-white/[0.1] border-white/12'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-bold text-[#FACC15]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-emerald-200/75">{slide.chapterLabel}</span>
                  </div>
                  <p className="font-display font-bold text-sm text-white leading-snug">
                    {slide.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Interface Overview Modal */}
      {showHologram && (
        <Suspense fallback={null}>
          <HologramSceneModal
            onClose={() => setShowHologram(false)}
            onStopPresentationVoice={stopVoice}
          />
        </Suspense>
      )}
    </div>
  );
}
