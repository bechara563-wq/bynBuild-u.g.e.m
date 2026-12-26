import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Crown,
  IdCard,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { HOLOGRAM_NODES, type HologramNode, type HologramNodeId } from './hologramData';
import { HologramInterfacePreview } from './HologramInterfacePreview';
import { useHologramSounds } from './useHologramSounds';

interface HologramSceneModalProps {
  onClose: () => void;
  onStopPresentationVoice?: () => void;
}

function getNodeIcon(id: HologramNodeId): React.ComponentType<{ className?: string }> {
  switch (id) {
    case 'president-dashboard':
      return Crown;
    case 'student-card':
      return IdCard;
    case 'duty-schedule':
      return ClipboardCheck;
    case 'calendar':
      return Calendar;
    case 'attendance-stats':
      return BarChart3;
    case 'notifications':
      return Bell;
    case 'students-admin':
    default:
      return Users;
  }
}

function getAccentStyles(accent: HologramNode['accent']) {
  switch (accent) {
    case 'gold':
      return {
        border: 'border-amber-300/40 hover:border-amber-300/75',
        icon: 'text-[#FDE047] bg-amber-400/15 border-amber-300/35',
      };
    case 'emerald':
      return {
        border: 'border-emerald-300/35 hover:border-emerald-300/70',
        icon: 'text-[#6EE7B7] bg-emerald-500/15 border-emerald-300/35',
      };
    case 'sky':
      return {
        border: 'border-sky-300/35 hover:border-sky-300/70',
        icon: 'text-sky-200 bg-sky-400/15 border-sky-300/35',
      };
    case 'cyan':
    default:
      return {
        border: 'border-emerald-300/35 hover:border-amber-300/65',
        icon: 'text-[#FDE047] bg-emerald-500/15 border-emerald-300/35',
      };
  }
}

export function HologramSceneModal({
  onClose,
  onStopPresentationVoice,
}: HologramSceneModalProps) {
  const [selectedId, setSelectedId] = useState<HologramNodeId | null>(null);
  const [soundFxEnabled, setSoundFxEnabled] = useState(false);
  const [speakingNodeId, setSpeakingNodeId] = useState<HologramNodeId | null>(null);

  const { play } = useHologramSounds(soundFxEnabled);

  const selectedIndex = useMemo(
    () => (selectedId ? HOLOGRAM_NODES.findIndex((n) => n.id === selectedId) : -1),
    [selectedId]
  );
  const selectedNode = selectedIndex >= 0 ? HOLOGRAM_NODES[selectedIndex] : null;

  const stopNodeSpeech = useCallback(() => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Safe no-op
    }
    setSpeakingNodeId(null);
  }, []);

  const speakNode = useCallback(
    (node: HologramNode) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      onStopPresentationVoice?.();
      if (speakingNodeId === node.id) {
        stopNodeSpeech();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(node.voiceover);
        utt.lang = 'ar-SA';
        utt.rate = 1;
        const voices = window.speechSynthesis.getVoices();
        const arVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('ar-mr')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
        if (arVoice) utt.voice = arVoice;
        utt.onstart = () => setSpeakingNodeId(node.id);
        utt.onend = () => setSpeakingNodeId(null);
        utt.onerror = () => setSpeakingNodeId(null);
        window.speechSynthesis.speak(utt);
      } catch {
        setSpeakingNodeId(null);
      }
    },
    [onStopPresentationVoice, speakingNodeId, stopNodeSpeech]
  );

  useEffect(() => {
    onStopPresentationVoice?.();
    return () => {
      stopNodeSpeech();
    };
  }, [onStopPresentationVoice, stopNodeSpeech]);

  const openNode = useCallback(
    (id: HologramNodeId) => {
      play('open');
      stopNodeSpeech();
      setSelectedId(id);
    },
    [play, stopNodeSpeech]
  );

  const closeSelectedNode = useCallback(() => {
    play('close');
    stopNodeSpeech();
    setSelectedId(null);
  }, [play, stopNodeSpeech]);

  const stepNode = useCallback(
    (delta: number) => {
      if (selectedIndex < 0) return;
      play('switch');
      stopNodeSpeech();
      const next = (selectedIndex + delta + HOLOGRAM_NODES.length) % HOLOGRAM_NODES.length;
      setSelectedId(HOLOGRAM_NODES[next].id);
    },
    [play, selectedIndex, stopNodeSpeech]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedId) {
          closeSelectedNode();
        } else {
          play('close');
          onClose();
        }
      } else if (selectedId && e.key === 'ArrowLeft') {
        e.preventDefault();
        stepNode(1);
      } else if (selectedId && e.key === 'ArrowRight') {
        e.preventDefault();
        stepNode(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [closeSelectedNode, onClose, play, selectedId, stepNode]);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col bg-[#061810] text-[#EFF8F6] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="استعراض واجهات نظام U.G.E.M"
    >
      {/* Top Bar */}
      <header className="relative z-30 px-4 sm:px-8 py-3.5 border-b border-white/12 bg-[#04120C] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AnimatedLogo size="sm" animated={false} showHalo={false} />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm sm:text-base text-[#FDE047] truncate">
              استعراض واجهات نظام U.G.E.M
            </p>
            <p className="hidden sm:block text-[11px] text-emerald-100/75">
              انقر على أي واجهة لاستعراض تفاصيلها وشرحها الصوتي
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundFxEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              soundFxEnabled
                ? 'bg-emerald-500/20 border-emerald-300/50 text-emerald-100'
                : 'bg-white/10 border-white/15 text-white/85 hover:bg-white/15'
            }`}
            aria-pressed={soundFxEnabled}
            aria-label={soundFxEnabled ? 'إيقاف المؤثرات الصوتية' : 'تفعيل المؤثرات الصوتية'}
          >
            {soundFxEnabled ? (
              <Volume2 className="h-4 w-4 text-[#34D399]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {soundFxEnabled ? 'مؤثرات مفعّلة' : 'مؤثرات صوتية'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              play('close');
              onClose();
            }}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            aria-label="العودة إلى شرائح العرض التقديمي"
          >
            <X className="h-4 w-4" />
            <span>العودة للشرائح</span>
          </button>
        </div>
      </header>

      {/* Static Frosted Interface Grid */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Central Brand Banner */}
          <div className="flex flex-col items-center justify-center text-center py-4 rounded-3xl border border-amber-300/30 bg-white/[0.05]">
            <div className="rounded-full p-2 bg-white/10 border border-amber-300/45">
              <AnimatedLogo size="lg" animated={false} showHalo={false} />
            </div>
            <p className="font-display font-extrabold text-lg text-[#FDE047] mt-3">
              U.G.E.M · FLSH
            </p>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              اختر أي واجهة أدناه لفتح عرضها التوضيحي الكامل
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HOLOGRAM_NODES.map((node) => {
              const Icon = getNodeIcon(node.id);
              const accent = getAccentStyles(node.accent);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => openNode(node.id)}
                  className={`w-full text-right rounded-2xl p-4 bg-white/[0.06] hover:bg-white/[0.1] border ${accent.border} space-y-3 cursor-pointer`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 ${accent.icon}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-white truncate">
                        {node.title}
                      </p>
                      <p className="text-[11px] font-mono-num text-emerald-200/75">
                        {node.routeHint}
                      </p>
                    </div>
                  </div>
                  <HologramInterfacePreview nodeId={node.id} mode="compact" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle Footer Hint */}
      <footer className="px-4 py-2.5 border-t border-white/10 bg-[#04120C] text-center text-[11px] text-emerald-100/70">
        واجهات توضيحية مستوحاة من النظام الفعلي دون عرض أي بيانات شخصية حقيقية للطلبة.
      </footer>

      {/* Expanded Interface Detail Modal */}
      {selectedNode && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={closeSelectedNode}
        >
          <div
            key={selectedNode.id}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-4xl rounded-3xl border bg-[#092418] ${
              getAccentStyles(selectedNode.accent).border
            } overflow-hidden`}
          >
            {/* Modal Top Bar */}
            <div className="px-5 sm:px-7 py-4 border-b border-white/12 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {(() => {
                  const SelectedIcon = getNodeIcon(selectedNode.id);
                  return (
                    <span
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        getAccentStyles(selectedNode.accent).icon
                      }`}
                    >
                      <SelectedIcon className="h-5 w-5" />
                    </span>
                  );
                })()}
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-lg sm:text-xl text-white truncate">
                    {selectedNode.title}
                  </h2>
                  <p className="text-[11px] font-mono-num text-emerald-200/75">
                    {selectedNode.routeHint}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => speakNode(selectedNode)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    speakingNodeId === selectedNode.id
                      ? 'bg-emerald-500/25 border-emerald-300/55 text-[#A7F3D0]'
                      : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                  }`}
                >
                  {speakingNodeId === selectedNode.id ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#34D399]" />
                  )}
                  <span className="hidden sm:inline">
                    {speakingNodeId === selectedNode.id ? 'إيقاف الشرح' : 'استمع للشرح'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={closeSelectedNode}
                  className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white cursor-pointer"
                  aria-label="إغلاق العرض التفصيلي"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 space-y-4">
                <p className="text-sm leading-relaxed text-emerald-50/90">
                  {selectedNode.summary}
                </p>
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  {selectedNode.highlights.map((line, i) => (
                    <div key={line} className="flex items-start gap-2.5 text-xs sm:text-sm text-emerald-50/90">
                      <span className="font-mono-num text-[#FACC15] font-bold pt-0.5 shrink-0">
                        0{i + 1}
                      </span>
                      <span className="leading-relaxed">{line}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-7">
                <HologramInterfacePreview nodeId={selectedNode.id} mode="expanded" />
              </div>
            </div>

            {/* Modal Bottom Nav */}
            <div className="px-5 sm:px-7 py-3.5 border-t border-white/10 flex items-center justify-between gap-3 bg-black/20">
              <button
                type="button"
                onClick={() => stepNode(-1)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <ChevronRight className="h-4 w-4" />
                <span>الواجهة السابقة</span>
              </button>

              <span className="font-mono-num text-xs text-emerald-100/80">
                {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                {String(HOLOGRAM_NODES.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                onClick={() => stepNode(1)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] border border-emerald-300/40 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                <span>الواجهة التالية</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
