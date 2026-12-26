import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ARABIC_WEEKDAYS } from '../utils/constants';
import { GlassCard } from './glass/GlassPrimitives';
import { SectionGlassIcon } from './glass/GlassIcon3D';

export type CalendarViewMode = 'daily' | 'weekly' | 'monthly';

export interface CalendarDutyEvent {
  dutyId: number;
  title: string;
  dutyDate: string; // YYYY-MM-DD
  weekdayAr: string;
  startTime: string;
  endTime: string;
  dutyStatus: string;
  studentId?: number | null;
  studentName?: string | null;
  confirmationStatus?: string | null;
  attendanceStatus?: string | null;
}

interface InteractiveCalendarProps {
  events: CalendarDutyEvent[];
  loading?: boolean;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const CONFIRM_LABELS: Record<string, string> = {
  confirmed: 'تم التأكيد',
  pending: 'بانتظار التأكيد',
  excused: 'اعتذار',
};

const ATTENDANCE_LABELS: Record<string, string> = {
  present: 'حاضر',
  absent: 'غائب',
  late: 'متأخر',
  excused: 'معذور',
};

function toISODateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysInMonthMatrix(year: number, month: number): Array<{ date: Date; inCurrentMonth: boolean }> {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 1) % 7;
  const startDate = new Date(year, month, 1 - startOffset);

  const cells: Array<{ date: Date; inCurrentMonth: boolean }> = [];
  for (let i = 0; i < 35; i += 1) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    cells.push({
      date: d,
      inCurrentMonth: d.getMonth() === month,
    });
  }
  return cells;
}

export function InteractiveCalendar({ events, loading = false }: InteractiveCalendarProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('monthly');
  const [cursorDate, setCursorDate] = useState(() => new Date());

  const todayIso = useMemo(() => toISODateLocal(new Date()), []);
  const cursorIso = useMemo(() => toISODateLocal(cursorDate), [cursorDate]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarDutyEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.dutyDate) || [];
      list.push(ev);
      map.set(ev.dutyDate, list);
    }
    return map;
  }, [events]);

  const cells = useMemo(
    () => getDaysInMonthMatrix(cursorDate.getFullYear(), cursorDate.getMonth()),
    [cursorDate]
  );

  const weekDays = useMemo(() => {
    const startOffset = (cursorDate.getDay() + 1) % 7;
    const saturday = new Date(cursorDate);
    saturday.setDate(cursorDate.getDate() - startOffset);
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(saturday);
      d.setDate(saturday.getDate() + idx);
      return d;
    });
  }, [cursorDate]);

  const handlePrev = () => {
    setCursorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'monthly') next.setMonth(prev.getMonth() - 1);
      else if (viewMode === 'weekly') next.setDate(prev.getDate() - 7);
      else next.setDate(prev.getDate() - 1);
      return next;
    });
  };

  const handleNext = () => {
    setCursorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'monthly') next.setMonth(prev.getMonth() + 1);
      else if (viewMode === 'weekly') next.setDate(prev.getDate() + 7);
      else next.setDate(prev.getDate() + 1);
      return next;
    });
  };

  const headerTitle =
    viewMode === 'daily'
      ? `${ARABIC_WEEKDAYS[(cursorDate.getDay() + 1) % 7]} ${cursorDate.getDate()} ${ARABIC_MONTHS[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`
      : `${ARABIC_MONTHS[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;

  const dayEvents = eventsByDate.get(cursorIso) || [];

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-emerald-950/10 dark:border-white/10">
        <div className="flex items-center gap-3">
          <SectionGlassIcon section="calendar" size="md" />
          <div>
            <h2 className="text-base font-display font-bold text-[#0F2118] dark:text-[#ECF5EF]">
              التقويم التفاعلي للمداومات
            </h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              عرض يومي وأسبوعي وشهري (السبت — الجمعة) مع حالة التأكيد والحضور
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl ugem-glass-surface">
            {(
              [
                { id: 'daily', label: 'يومي' },
                { id: 'weekly', label: 'أسبوعي' },
                { id: 'monthly', label: 'شهري' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-sm dark:from-[#10B981]/30 dark:to-[#0D4A2E]/50 dark:text-[#FACC15]'
                    : 'text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="الفترة السابقة"
              className="ugem-glass-surface h-9 w-9 inline-flex items-center justify-center rounded-xl cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="ugem-glass-surface h-9 px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="الفترة التالية"
              className="ugem-glass-surface h-9 w-9 inline-flex items-center justify-center rounded-xl cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-display font-bold text-[#0F2118] dark:text-[#ECF5EF]">
          {headerTitle}
        </span>
        <span className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
          {loading ? 'جارٍ التحديث...' : `إجمالي السجلات: ${events.length}`}
        </span>
      </div>

      {viewMode === 'monthly' && (
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-[#4B6255] dark:text-[#9AB3A4] pb-2">
              {ARABIC_WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map(({ date, inCurrentMonth }) => {
                const iso = toISODateLocal(date);
                const cellEvents = eventsByDate.get(iso) || [];
                const isToday = iso === todayIso;
                const isSelected = iso === cursorIso;

                return (
                  <div
                    key={iso}
                    onClick={() => setCursorDate(date)}
                    className={`min-h-[96px] rounded-xl border p-2 text-right flex flex-col gap-1.5 transition-all cursor-pointer ${
                      isToday
                        ? 'border-emerald-500/60 bg-emerald-500/12 dark:bg-emerald-500/15 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                        : isSelected
                        ? 'border-amber-500/65 bg-amber-500/10 dark:bg-amber-400/12'
                        : 'ugem-glass-surface'
                    } ${
                      inCurrentMonth
                        ? 'text-[#0F2118] dark:text-[#ECF5EF]'
                        : 'text-[#899C91] dark:text-[#556B5F] opacity-65'
                    }`}
                  >
                    <span className="text-xs font-bold font-mono-num">
                      {date.getDate()}
                    </span>

                    <div className="space-y-1">
                      {cellEvents.slice(0, 2).map((ev, idx) => (
                        <Link
                          key={`${ev.dutyId}-${ev.studentId ?? idx}`}
                          to={`/duties/${ev.dutyId}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`block rounded-lg px-1.5 py-1 text-[11px] truncate border ${
                            ev.dutyStatus === 'cancelled'
                              ? 'border-rose-500/35 bg-rose-500/12 text-[#B91C1C] dark:text-[#FCA5A5]'
                              : 'border-emerald-500/30 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]'
                          }`}
                        >
                          <span className="font-semibold">{ev.studentName || ev.title}</span>{' '}
                          <span className="font-mono-num opacity-80">{ev.startTime}</span>
                        </Link>
                      ))}
                      {cellEvents.length > 2 && (
                        <span className="block text-[10px] font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                          +{cellEvents.length - 2} أخرى
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
          {weekDays.map((date, idx) => {
            const iso = toISODateLocal(date);
            const list = eventsByDate.get(iso) || [];
            const isToday = iso === todayIso;

            return (
              <div
                key={iso}
                className={`rounded-xl border p-3 flex flex-col gap-2 min-h-[160px] ${
                  isToday
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : 'ugem-glass-surface'
                }`}
              >
                <div className="flex items-center justify-between text-xs pb-1.5 border-b border-emerald-950/10 dark:border-white/10">
                  <span className="font-bold">{ARABIC_WEEKDAYS[idx]}</span>
                  <span className="font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                    {date.getDate()}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className="text-[11px] text-[#6B7A70] dark:text-[#7E9286] my-auto text-center">
                    لا توجد مناوبات
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {list.map((ev, i) => (
                      <Link
                        key={`${ev.dutyId}-${ev.studentId ?? i}`}
                        to={`/duties/${ev.dutyId}`}
                        className="block rounded-xl ugem-glass-surface p-2 text-[11px] space-y-0.5 hover:border-emerald-500/50"
                      >
                        <p className="font-bold truncate">{ev.studentName || ev.title}</p>
                        <p className="font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                          {ev.startTime} - {ev.endTime}
                        </p>
                        <p className="text-[10px] font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                          {CONFIRM_LABELS[ev.confirmationStatus || 'pending'] || 'بانتظار التأكيد'}
                          {ev.attendanceStatus
                            ? ` · ${ATTENDANCE_LABELS[ev.attendanceStatus] || ev.attendanceStatus}`
                            : ''}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'daily' && (
        <div className="space-y-2.5">
          {dayEvents.length === 0 ? (
            <div className="rounded-xl ugem-glass-surface p-6 text-center">
              <p className="text-sm font-semibold text-[#0F2118] dark:text-[#ECF5EF]">
                لا توجد مداومات مسجلة ليوم {ARABIC_WEEKDAYS[(cursorDate.getDay() + 1) % 7]}{' '}
                <span className="font-mono-num">{cursorIso}</span>
              </p>
            </div>
          ) : (
            dayEvents.map((ev, idx) => (
              <Link
                key={`${ev.dutyId}-${ev.studentId ?? idx}`}
                to={`/duties/${ev.dutyId}`}
                className="block rounded-xl ugem-glass-surface p-4 hover:border-emerald-500/50 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">
                      {ev.title} {ev.studentName ? `· ${ev.studentName}` : ''}
                    </p>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-1 font-mono-num">
                      {ev.dutyDate} · {ev.startTime} — {ev.endTime}
                    </p>
                  </div>
                  <div className="text-xs text-left space-y-1">
                    <p className="font-bold text-[#0D4A2E] dark:text-[#34D399]">
                      التأكيد: {CONFIRM_LABELS[ev.confirmationStatus || 'pending'] || 'بانتظار التأكيد'}
                    </p>
                    <p className="text-[#4B6255] dark:text-[#9AB3A4]">
                      الحضور:{' '}
                      {ev.attendanceStatus
                        ? ATTENDANCE_LABELS[ev.attendanceStatus] || ev.attendanceStatus
                        : 'لم يُسجّل بعد'}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </GlassCard>
  );
}
