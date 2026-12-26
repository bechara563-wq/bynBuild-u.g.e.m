import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Printer,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  UserRoundCog,
} from 'lucide-react';
import {
  SmartStudentCard3D,
  type SmartStudentCardData,
} from '../components/SmartStudentCard3D';
import { StudentCharacterSelector } from '../components/StudentCharacterAvatar';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { StudentAvatarCharacter } from '../types';
import {
  FIXED_STUDENT_FACULTY,
  STUDENT_AVATAR_ASSETS,
  UGEM_BRAND,
} from '../utils/constants';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر تحميل الصورة'));
    img.src = src;
  });
}

export function StudentCardPage() {
  const navigate = useNavigate();
  const {
    studentToken,
    studentProfile,
    studentFetch,
    updateStudentProfile,
    signOutStudent,
  } = useAuth();

  const [card, setCard] = useState<SmartStudentCardData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCard = useCallback(async () => {
    if (!studentToken) return;
    try {
      setLoading(true);
      const res = await studentFetch('/api/student/card');
      if (res.status === 401) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر تحميل بطاقة الطالب.');
        return;
      }
      const cardData: SmartStudentCardData = json.card;
      setCard(cardData);
      updateStudentProfile({ avatarCharacter: cardData.avatarCharacter ?? null });

      // QR contains unguessable verification URL only — never the phone number
      const verifyUrl = `${window.location.origin}/verify-card/${cardData.verificationToken}`;
      const qr = await QRCode.toDataURL(verifyUrl, {
        width: 240,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0D4A2E',
          light: '#FFFFFF',
        },
      });
      setQrDataUrl(qr);
    } catch {
      setError('تعذر إنشاء رمز الاستجابة السريعة للبطاقة.');
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch, updateStudentProfile, signOutStudent, navigate]);

  useEffect(() => {
    if (!studentToken) {
      navigate('/student/login', { replace: true });
      return;
    }
    void loadCard();
  }, [studentToken, navigate, loadCard]);

  const handleSelectAvatar = async (choice: StudentAvatarCharacter) => {
    if (!card) return;
    setSavingAvatar(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await studentFetch('/api/student/avatar', {
        method: 'PATCH',
        body: JSON.stringify({ avatarCharacter: choice }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'تعذر حفظ اختيار الشخصية.');
        return;
      }
      setCard((prev) => (prev ? { ...prev, avatarCharacter: choice } : prev));
      updateStudentProfile({ avatarCharacter: choice });
      setShowAvatarPicker(false);
      setStatusMessage(json.message || 'تم حفظ اختيار الشخصية في ملفك وبطاقتك بنجاح.');
    } catch {
      setError('تعذر الاتصال بالخادم لحفظ الشخصية.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleFocusFront = () => {
    setIsFlipped(false);
    setResetSignal((prev) => prev + 1);
  };

  const handleResetOrientation = () => {
    setResetSignal((prev) => prev + 1);
  };

  const handleShareCard = async () => {
    if (!card) return;
    setError(null);
    setStatusMessage(null);
    const verifyUrl = `${window.location.origin}/verify-card/${card.verificationToken}`;
    const shareTitle = `بطاقة الطالب الرقمية — ${card.fullName}`;
    const shareText = `التحقق الرسمي من بطاقة الطالب ${card.fullName} (${UGEM_BRAND.fullNameAr} - ${UGEM_BRAND.shortName})`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: verifyUrl,
        });
        setStatusMessage('تم فتح مشاركة رابط التحقق الرسمي للبطاقة.');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(verifyUrl);
        setStatusMessage('تم نسخ رابط التحقق الرسمي من البطاقة بنجاح.');
        return;
      }
    } catch {
      // Fallback below
    }

    setStatusMessage(`رابط التحقق من البطاقة: ${verifyUrl}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!card) return;
    setDownloadingPdf(true);
    setError(null);
    try {
      const res = await studentFetch('/api/student/card/pdf');
      if (res.status === 401) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || 'تعذر تصدير البطاقة بصيغة PDF حالياً.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ugem-student-card-${card.universityId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('تعذر الاتصال بالخادم لتصدير البطاقة PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!card || !qrDataUrl) return;
    setDownloading(true);
    setError(null);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const width = 1040;
      const height = 620;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Card background
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, width, height);

      // Outer golden-yellow border + inner green hairline
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 5;
      ctx.strokeRect(12, 12, width - 24, height - 24);
      ctx.strokeStyle = '#0D4A2E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(20, 20, width - 40, height - 40);

      // Official UGEM dark green top banner
      const headerGrad = ctx.createLinearGradient(20, 20, width - 20, 156);
      headerGrad.addColorStop(0, '#0D4A2E');
      headerGrad.addColorStop(0.65, '#15803D');
      headerGrad.addColorStop(1, '#0D4A2E');
      ctx.fillStyle = headerGrad;
      ctx.fillRect(21, 21, width - 42, 134);

      // Tricolor UGEM logo ribbon under header (Yellow-Gold + Red + Green)
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(21, 155, width - 42, 7);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(width - 280, 155, 259, 7);

      // Official UGEM logo on right side (RTL)
      let loadedLogo: HTMLImageElement | null = null;
      try {
        loadedLogo = await loadImage(UGEM_BRAND.officialLogoPath);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(width - 96, 88, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.drawImage(loadedLogo, width - 138, 46, 84, 84);
      } catch {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(width - 96, 88, 46, 0, Math.PI * 2);
        ctx.fill();
      }

      // Header Arabic RTL text
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px Cairo, sans-serif';
      ctx.fillText(UGEM_BRAND.fullNameAr, width - 164, 76);

      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 20px Cairo, sans-serif';
      ctx.fillText('بطاقة الطالب الرقمية المعتمدة', width - 164, 118);

      // U.G.E.M Crimson highlight in left side of header
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(46, 56, 136, 48);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 56, 136, 48);
      ctx.fillStyle = '#DC2626';
      ctx.textAlign = 'center';
      ctx.font = 'bold 24px Cairo, sans-serif';
      ctx.fillText('U.G.E.M', 114, 88);

      // Subtle watermark behind student info
      if (loadedLogo) {
        ctx.save();
        ctx.globalAlpha = 0.06;
        ctx.drawImage(loadedLogo, 385, 225, 220, 220);
        ctx.restore();
      }

      // QR code on left side (inside gold-bordered white box)
      const qrBoxX = 44;
      const qrBoxY = 200;
      const qrBoxSize = 232;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      const qrImg = await loadImage(qrDataUrl);
      ctx.drawImage(qrImg, qrBoxX + 12, qrBoxY + 12, qrBoxSize - 24, qrBoxSize - 24);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0D4A2E';
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText('امسح الرمز للتحقق الفوري', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 28);

      // Student Character Portrait on Right Side (RTL)
      const avatarCenterX = width - 136;
      const avatarCenterY = 296;
      const avatarRadius = 78;

      ctx.fillStyle = '#ECFDF5';
      ctx.beginPath();
      ctx.arc(avatarCenterX, avatarCenterY, avatarRadius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0D4A2E';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(avatarCenterX, avatarCenterY, avatarRadius + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 3;
      ctx.stroke();

      const avatarSrc =
        card.avatarCharacter === 'male'
          ? STUDENT_AVATAR_ASSETS.male
          : card.avatarCharacter === 'female'
          ? STUDENT_AVATAR_ASSETS.female
          : null;

      let avatarDrawn = false;
      if (avatarSrc) {
        try {
          const avatarImg = await loadImage(avatarSrc);
          ctx.save();
          ctx.beginPath();
          ctx.arc(avatarCenterX, avatarCenterY, avatarRadius - 1, 0, Math.PI * 2);
          ctx.clip();
          const drawSize = (avatarRadius - 1) * 2.08;
          ctx.drawImage(
            avatarImg,
            avatarCenterX - drawSize / 2,
            avatarCenterY - drawSize / 2,
            drawSize,
            drawSize
          );
          ctx.restore();
          avatarDrawn = true;
        } catch {
          avatarDrawn = false;
        }
      }

      if (!avatarDrawn && loadedLogo) {
        ctx.drawImage(loadedLogo, avatarCenterX - 54, avatarCenterY - 54, 108, 108);
      }

      // Role pill below portrait
      const badgeLabel =
        card.avatarCharacter === 'female'
          ? 'طالبة U.G.E.M'
          : card.avatarCharacter === 'male'
          ? 'طالب U.G.E.M'
          : 'عضوية U.G.E.M';
      ctx.fillStyle = '#0D4A2E';
      ctx.fillRect(avatarCenterX - 68, avatarCenterY + avatarRadius + 16, 136, 32);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(avatarCenterX - 68, avatarCenterY + avatarRadius + 16, 136, 32);
      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center';
      ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.fillText(badgeLabel, avatarCenterX, avatarCenterY + avatarRadius + 37);

      // Student details panel in center-right column (RTL)
      const textX = width - 256;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#854D0E';
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText('البيانات الأكاديمية للطالب', textX, 206);

      ctx.fillStyle = '#0D4A2E';
      ctx.font = 'bold 30px Cairo, sans-serif';
      ctx.fillText(card.fullName, textX, 244);

      // Thin golden divider under student name
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(306, 260, textX - 306, 2);

      const details = [
        { label: 'الرقم الجامعي', value: card.universityId },
        { label: 'الكلية', value: card.faculty || FIXED_STUDENT_FACULTY },
        { label: 'التخصص', value: card.major },
        { label: 'المستوى الدراسي', value: card.academicLevel },
        {
          label: 'حالة العضوية',
          value: card.isRevoked ? 'ملغاة' : card.isActive ? 'نشطة ومعتمدة' : 'معطّلة',
        },
        { label: 'تاريخ الإصدار', value: new Date(card.issuedAt).toLocaleDateString('ar-MR') },
      ];

      details.forEach((item, idx) => {
        const y = 300 + idx * 41;
        ctx.fillStyle = '#6B571B';
        ctx.font = '600 16px Cairo, sans-serif';
        ctx.fillText(`${item.label}:`, textX, y);

        ctx.fillStyle =
          idx === 4 ? (card.isRevoked ? '#DC2626' : '#0D4A2E') : '#142019';
        ctx.font = 'bold 18px Cairo, sans-serif';
        ctx.fillText(item.value, textX - 142, y);
      });

      // Bottom footer stripe
      ctx.fillStyle = '#F7F3E3';
      ctx.fillRect(21, height - 66, width - 42, 44);
      ctx.fillStyle = '#526158';
      ctx.font = '600 14px Cairo, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `رمز التحقق: ${card.verificationToken.slice(0, 16)}...`,
        width - 44,
        height - 38
      );
      ctx.fillStyle = '#DC2626';
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.fillText('الاتحاد العام للطلبة الموريتانيين · U.G.E.M', 44, height - 38);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `ugem-student-card-${card.universityId}.png`;
      link.click();
    } catch {
      setError('تعذر تصدير البطاقة كصورة حالياً. يمكنك استخدام زر الطباعة.');
    } finally {
      setDownloading(false);
    }
  };

  if (!studentToken || !studentProfile) return null;

  return (
    <DashboardLayout role="student" pageTitle="بطاقة الطالب الرقمية">
      <GlassCard tone="gold" padding="sm" className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <SectionGlassIcon section="card" size="md" />
            <div>
              <h2 className="font-display font-bold text-base">
                البطاقة الرقمية الذكية ثلاثية الأبعاد
              </h2>
              <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                بطاقة تفاعلية بشعار وشخصية الطالب الرسمية ورمز تحقق QR آمن دون كشف رقم الهاتف.
              </p>
            </div>
          </div>

          {card && (
            <button
              type="button"
              onClick={() => setShowAvatarPicker((prev) => !prev)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl ugem-glass-surface border border-amber-400/50 hover:border-emerald-500/50 text-xs font-bold text-[#0D4A2E] dark:text-[#FDE047] cursor-pointer"
            >
              <UserRoundCog className="h-4 w-4" />
              <span>
                {card.avatarCharacter ? 'تغيير الشخصية' : 'اختيار شخصية البطاقة'}
              </span>
            </button>
          )}
        </div>

        {card && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-950/10 dark:border-white/10">
            <button
              type="button"
              onClick={handleFocusFront}
              className={`min-h-[40px] px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                !isFlipped
                  ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-sm'
                  : 'ugem-glass-surface hover:border-emerald-500/40'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>عرض البطاقة</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="min-h-[40px] px-3.5 rounded-xl ugem-glass-surface border border-emerald-500/35 hover:border-amber-400/60 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
              <span>{isFlipped ? 'الوجه الأمامي' : 'قلب البطاقة'}</span>
            </button>

            {!staticMode && (
              <button
                type="button"
                onClick={handleResetOrientation}
                className="min-h-[40px] px-3 rounded-xl ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة ضبط الوضع</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setStaticMode((prev) => !prev)}
              aria-pressed={staticMode}
              className={`min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                staticMode
                  ? 'border border-amber-400/70 bg-amber-400/20 text-[#714E05] dark:text-[#FDE047]'
                  : 'ugem-glass-surface hover:border-emerald-500/40'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{staticMode ? 'الوضع الثابت مفعّل' : 'وضع العرض الثابت'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="min-h-[40px] px-3.5 rounded-xl border border-amber-400/55 bg-amber-400/18 hover:bg-amber-400/28 text-[#714E05] dark:text-[#FACC15] inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{downloadingPdf ? 'جارٍ التصدير...' : 'تحميل PDF'}</span>
            </button>

            <button
              type="button"
              disabled={downloading || !qrDataUrl}
              onClick={handleDownloadPng}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white inline-flex items-center gap-1.5 text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading ? 'جارٍ التصدير...' : 'تحميل PNG'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareCard}
              className="min-h-[40px] px-3.5 rounded-xl ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
              <span>مشاركة البطاقة</span>
            </button>

            <Link
              to={`/verify-card/${card.verificationToken}`}
              className="min-h-[40px] px-3.5 rounded-xl ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>التحقق من البطاقة</span>
            </Link>

            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[40px] px-3.5 rounded-xl ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة</span>
            </button>
          </div>
        )}
      </GlassCard>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl ugem-glass-panel border-emerald-500/40 bg-emerald-500/12 p-3.5 flex items-center gap-2 text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] print:hidden"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl ugem-glass-panel border-rose-500/40 bg-rose-500/12 p-4 flex items-center gap-2 text-sm text-[#B91C1C] dark:text-[#F87171] print:hidden"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Manual Character Picker: Automatically visible when unset, or toggled via button */}
      {card && (!card.avatarCharacter || showAvatarPicker) && (
        <GlassCard tone="emerald" className="space-y-3 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
              <Sparkles className="h-4 w-4 text-[#EAB308]" />
              <span>تحديد الشخصية الرسمية للبطاقة</span>
            </span>
            {card.avatarCharacter && (
              <button
                type="button"
                onClick={() => setShowAvatarPicker(false)}
                className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4] hover:underline cursor-pointer"
              >
                إغلاق
              </button>
            )}
          </div>

          <StudentCharacterSelector
            value={card.avatarCharacter}
            onSelect={handleSelectAvatar}
            saving={savingAvatar}
            title={
              card.avatarCharacter
                ? 'تحديث الشخصية المختارة'
                : 'لم يتم تحديد الشخصية بعد — اختر الشخصية المناسبة'
            }
            subtitle="يُحفظ اختيارك مباشرة في ملفك الشخصي ويُدمج في البطاقة الرقمية وصفحة التحقق وملفات PDF وPNG."
          />
        </GlassCard>
      )}

      {loading ? (
        <div className="max-w-3xl mx-auto">
          <GlassSkeleton className="h-88 w-full rounded-3xl" />
        </div>
      ) : card ? (
        <SmartStudentCard3D
          card={card}
          qrDataUrl={qrDataUrl}
          isFlipped={isFlipped}
          onToggleFlip={() => setIsFlipped((prev) => !prev)}
          staticMode={staticMode}
          resetSignal={resetSignal}
        />
      ) : null}
    </DashboardLayout>
  );
}
