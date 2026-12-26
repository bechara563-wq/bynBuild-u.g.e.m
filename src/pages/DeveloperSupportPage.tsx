import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileUp,
  Gem,
  Heart,
  HeartHandshake,
  Info,
  Loader2,
  Send,
  Sparkles,
  UserX,
  X,
} from 'lucide-react';
import { PaymentMethodLogo } from '../components/PaymentMethodLogo';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard } from '../components/glass/GlassPrimitives';
import { PublicLayout } from '../layouts/PublicLayout';
import type { DeveloperPaymentMethodDto, DeveloperSupportConfigDto } from '../types';

interface PublicDeveloperSupportResponse {
  config: DeveloperSupportConfigDto;
  paymentMethods: DeveloperPaymentMethodDto[];
  stats: {
    totalNotices: number;
    confirmedCount: number;
    confirmedAmountMru: number;
    confirmedAmountUsdt: number;
  };
}

interface SubmittedNoticeReceipt {
  referenceCode: string;
  paymentMethodNameAr: string;
  currency: string;
  amount: number;
  selectedNetwork: string | null;
  statusLabelAr: string;
  submittedAt: string;
  message: string;
}

export function DeveloperSupportPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<DeveloperSupportConfigDto>({
    pageTitle: 'ادعم مطوّر U.G.E.M',
    introText:
      '«مساهمتك تساعدني على مواصلة تطوير النظام، وتحسين أدائه، وإضافة ميزات جديدة لخدمة الطلاب».',
    instructionsText: '',
    suggestedAmountsMru: [100, 200, 500, 1000],
    suggestedAmountsUsdt: [5, 10, 25, 50],
  });
  const [methods, setMethods] = useState<DeveloperPaymentMethodDto[]>([]);

  const [selectedMethodId, setSelectedMethodId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [donorName, setDonorName] = useState<string>('');
  const [donorNote, setDonorNote] = useState<string>('');
  const [receiptFile, setReceiptFile] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<SubmittedNoticeReceipt | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/public/developer-support');
      const data = (await res.json().catch(() => ({}))) as Partial<PublicDeveloperSupportResponse> & {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'تعذر تحميل صفحة دعم المطوّر.');
        return;
      }
      if (data.config) setConfig(data.config);
      if (Array.isArray(data.paymentMethods)) {
        setMethods(data.paymentMethods);
        if (data.paymentMethods.length > 0) {
          setSelectedMethodId((prev) =>
            prev && data.paymentMethods!.some((m) => m.id === prev)
              ? prev
              : data.paymentMethods![0].id
          );
        }
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeMethod = useMemo(
    () => methods.find((m) => m.id === selectedMethodId) || null,
    [methods, selectedMethodId]
  );

  useEffect(() => {
    if (!activeMethod) return;
    if (activeMethod.networks && activeMethod.networks.length > 0) {
      setSelectedNetwork((prev) =>
        activeMethod.networks.includes(prev) ? prev : activeMethod.networks[0]
      );
    } else {
      setSelectedNetwork('');
    }
    const defaultList =
      activeMethod.currency === 'USDT' ? config.suggestedAmountsUsdt : config.suggestedAmountsMru;
    setAmountInput((prev) => {
      const n = Number(prev);
      if (Number.isFinite(n) && n > 0) return prev;
      return defaultList.length > 0 ? String(defaultList[0]) : '';
    });
  }, [activeMethod, config.suggestedAmountsMru, config.suggestedAmountsUsdt]);

  const suggestedAmounts = useMemo(() => {
    if (!activeMethod) return config.suggestedAmountsMru;
    return activeMethod.currency === 'USDT'
      ? config.suggestedAmountsUsdt
      : config.suggestedAmountsMru;
  }, [activeMethod, config.suggestedAmountsMru, config.suggestedAmountsUsdt]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSubmitError(null);
    const file = event.target.files?.[0];
    if (!file) {
      setReceiptFile(null);
      return;
    }

    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setSubmitError('صيغة الإيصال غير مدعومة. المسموح فقط: PNG، JPG، WEBP، أو PDF.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSubmitError('حجم الإيصال يجب ألا يتجاوز 2 ميجابايت.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptFile({
          fileName: file.name,
          mimeType: file.type,
          dataBase64: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmittedNotice(null);

    if (!activeMethod) {
      setSubmitError('يرجى اختيار وسيلة الدفع أولاً.');
      return;
    }
    if (!activeMethod.accountValue || !activeMethod.accountValue.trim()) {
      setSubmitError(
        'بيانات الاستقبال لهذه الوسيلة غير مفعّلة بعد من قِبل المطوّر. يرجى اختيار وسيلة أخرى مكتملة البيانات.'
      );
      return;
    }
    if (
      activeMethod.networks.length > 0 &&
      (!selectedNetwork || !activeMethod.networks.includes(selectedNetwork))
    ) {
      setSubmitError('يرجى تحديد شبكة التحويل المعتمدة قبل إرسال الإشعار.');
      return;
    }

    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setSubmitError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/public/developer-support/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethodId: activeMethod.id,
          paymentMethodCode: activeMethod.code,
          amount: numericAmount,
          selectedNetwork: selectedNetwork || null,
          isAnonymous,
          donorName: isAnonymous ? null : donorName.trim() || null,
          donorNote: donorNote.trim() || null,
          receipt: receiptFile,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(json.error || 'تعذر تسجيل إشعار التبرع.');
        return;
      }

      setSubmittedNotice({
        referenceCode: json.donation.referenceCode,
        paymentMethodNameAr: json.donation.paymentMethodNameAr,
        currency: json.donation.currency,
        amount: json.donation.amount,
        selectedNetwork: json.donation.selectedNetwork || null,
        statusLabelAr: json.donation.statusLabelAr || 'تم الإرسال – غير مؤكد',
        submittedAt: json.donation.submittedAt,
        message: json.message,
      });

      setDonorNote('');
      setReceiptFile(null);
      await loadData();
    } catch {
      setSubmitError('تعذر الاتصال بالخادم لإرسال إشعار التبرع.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {/* Hero Glass Card */}
        <GlassCard tone="gold" className="relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D4A2E] text-white">
                  <HeartHandshake className="h-4 w-4 text-[#FACC15]" />
                </span>
                <span>مبادرة دعم وتطوير المنصة · مستقل عن مالية الاتحاد</span>
              </div>

              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#0F2118] dark:text-[#ECF5EF] leading-tight">
                {config.pageTitle}
              </h1>

              <p className="text-sm sm:text-base text-[#314B3C] dark:text-[#CBE0D3] leading-relaxed">
                {config.introText}
              </p>

              {config.instructionsText && (
                <div className="rounded-xl ugem-glass-surface px-3.5 py-2.5 text-xs text-[#42594D] dark:text-[#A9C2B3] flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <span>{config.instructionsText}</span>
                </div>
              )}
            </div>

            {/* Static Frosted-Glass Quotes */}
            <div className="grid grid-cols-2 gap-3 lg:w-[365px] shrink-0">
              <div className="ugem-glass-surface rounded-2xl p-3.5 border-[#0D4A2E]/20 dark:border-[#34D399]/25 space-y-1.5">
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#0D4A2E]/10 dark:bg-[#10B981]/18 text-[#0D4A2E] dark:text-[#34D399]">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <p className="font-display font-bold text-xs sm:text-[13px] text-[#0B3B24] dark:text-[#D1FAE5] leading-relaxed">
                  «مساهمتك اليوم تصنع أداةً تخدم آلاف الطلاب غداً»
                </p>
              </div>

              <div className="ugem-glass-surface rounded-2xl p-3.5 border-[#C9971C]/30 dark:border-[#FACC15]/28 space-y-1.5">
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#EAB308]/14 dark:bg-[#FACC15]/18 text-[#8A6104] dark:text-[#FACC15]">
                  <Gem className="h-3.5 w-3.5" />
                </div>
                <p className="font-display font-bold text-xs sm:text-[13px] text-[#6B4705] dark:text-[#FEF08A] leading-relaxed">
                  «العطاء الصادق أثرٌ لا ينقطع، وكل دعمٍ يسرّع الإنجاز»
                </p>
              </div>

              <div className="col-span-2 ugem-glass-surface rounded-2xl p-3.5 border-[#0D4A2E]/20 dark:border-[#FACC15]/25 flex items-center gap-3">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D4A2E] text-white">
                  <Heart className="h-4 w-4 text-[#FACC15]" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-xs sm:text-[13px] text-[#0F2118] dark:text-[#ECF5EF] leading-relaxed">
                    «قليلٌ مستمرٌ منك يُبقي المنصة متطورةً ومتاحةً للجميع»
                  </p>
                  <p className="text-[11px] font-semibold text-[#0D4A2E] dark:text-[#FACC15] mt-0.5">
                    بدعمكم تستمر المسيرة التقنية لخدمة الطلبة
                  </p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {error && (
          <GlassCard tone="crimson" padding="sm" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
            {error}
          </GlassCard>
        )}

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
            <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
              جارٍ تحميل وسائل الدفع المعتمدة...
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Payment Method Cards */}
            <section className="lg:col-span-7 space-y-4" aria-label="وسائل الدفع المتاحة">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SectionGlassIcon section="card" size="sm" />
                  <div>
                    <h2 className="font-display font-bold text-lg">1. اختر وسيلة الدفع</h2>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      اضغط على البطاقة لعرض رقم الاستقبال أو عنوان المحفظة والتعليمات
                    </p>
                  </div>
                </div>
              </div>

              {methods.length === 0 ? (
                <GlassCard padding="md" className="text-center text-sm text-[#4B6255] dark:text-[#9AB3A4]">
                  لا توجد وسائل دفع مفعّلة حالياً. يرجى المحاولة لاحقاً.
                </GlassCard>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {methods.map((method) => {
                    const isSelected = selectedMethodId === method.id;
                    const configured = Boolean(method.accountValue && method.accountValue.trim());

                    return (
                      <div
                        key={method.id}
                        className={`rounded-2xl border overflow-hidden ${
                          isSelected
                            ? 'ugem-glass-panel border-[#0D4A2E]/45 dark:border-[#FACC15]/45'
                            : 'ugem-glass-surface'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedMethodId(method.id)}
                          aria-expanded={isSelected}
                          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-right cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <PaymentMethodLogo
                              logoUrl={method.logoUrl}
                              nameAr={method.nameAr}
                              nameEn={method.nameEn}
                              code={method.code}
                              size="md"
                              active={isSelected}
                              epicSync
                            />

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display font-extrabold text-base sm:text-lg text-[#0F2118] dark:text-[#ECF5EF]">
                                  {method.nameAr}
                                </h3>
                                <span
                                  className="text-xs font-mono-num font-bold text-[#4B6255] dark:text-[#A9C2B3]"
                                  dir="ltr"
                                >
                                  {method.nameEn}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                                <span className="font-mono-num font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                                  العملة: {method.currency}
                                </span>
                                <span aria-hidden="true" className="opacity-35">·</span>
                                <span
                                  className={
                                    configured
                                      ? 'text-[#15803D] dark:text-[#34D399] font-semibold'
                                      : 'text-[#B45309] dark:text-[#FCD34D] font-semibold'
                                  }
                                >
                                  {configured
                                    ? 'بيانات الاستقبال جاهزة'
                                    : 'بانتظار ضبط بيانات المطوّر'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-[#42594D] dark:text-[#9EB6A8] ${
                              isSelected ? 'rotate-180 text-[#0D4A2E] dark:text-[#FACC15]' : ''
                            }`}
                          />
                        </button>

                        {isSelected && (
                          <div className="overflow-hidden">
                              <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-emerald-950/10 dark:border-white/10 space-y-3.5">
                                {configured ? (
                                  <div className="rounded-2xl bg-white/70 dark:bg-[#0B1E14]/75 border border-emerald-900/12 dark:border-emerald-400/20 p-3.5 space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                                        {method.accountLabelAr}
                                      </span>
                                      {method.accountHolderName && (
                                        <span className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
                                          المستفيد: {method.accountHolderName}
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <code
                                        dir="ltr"
                                        className="font-mono-num text-sm sm:text-base font-extrabold text-[#0F2118] dark:text-[#FACC15] break-all select-all"
                                      >
                                        {method.accountValue}
                                      </code>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCopy(method.accountValue!, `acct-${method.id}`)
                                        }
                                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white text-xs font-bold shadow-sm hover:brightness-110 transition-all cursor-pointer shrink-0"
                                      >
                                        {copiedKey === `acct-${method.id}` ? (
                                          <>
                                            <Check className="h-3.5 w-3.5 text-[#FACC15]" />
                                            <span>تم النسخ</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>نسخ</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-[#92400E] dark:text-[#FDE68A] flex items-start gap-2.5">
                                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                                    <div>
                                      <p className="font-bold">بيانات الاستقبال غير مضبوطة بعد</p>
                                      <p className="mt-0.5 opacity-90">
                                        لم يقم المطوّر بإدخال رقم الحساب أو عنوان المحفظة لهذه الوسيلة من لوحة المطوّر بعد.
                                      </p>
                                    </div>
                                  </div>
                                )}

                                {method.networks.length > 0 && (
                                  <div className="rounded-2xl bg-white/70 dark:bg-[#0B1E14]/75 border border-emerald-900/12 dark:border-amber-400/25 p-3.5 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-[#4B6255] dark:text-[#9AB3A4]">
                                        الشبكة الخاصة بعنوان المحفظة
                                      </span>
                                      {selectedNetwork && (
                                        <span className="text-[11px] font-mono-num font-bold text-[#0D4A2E] dark:text-[#FACC15]" dir="ltr">
                                          {selectedNetwork}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      {method.networks.map((net) => {
                                        const netActive = selectedNetwork === net;
                                        return (
                                          <button
                                            key={net}
                                            type="button"
                                            onClick={() => setSelectedNetwork(net)}
                                            dir="ltr"
                                            className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-mono-num font-bold transition-all cursor-pointer border ${
                                              netActive
                                                ? 'bg-[#0D4A2E] text-[#FACC15] border-[#EAB308] shadow-sm'
                                                : 'ugem-glass-surface hover:border-amber-400/50'
                                            }`}
                                          >
                                            {net}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {method.instructionsAr && (
                                  <p className="text-xs text-[#4B6255] dark:text-[#A9C2B3] leading-relaxed">
                                    {method.instructionsAr}
                                  </p>
                                )}
                              </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Donation Notice Registration Form */}
            <section className="lg:col-span-5" aria-label="تسجيل إشعار التبرع">
              <GlassCard tone="emerald" className="space-y-5 sticky top-20">
                <div className="flex items-center gap-2.5 pb-3 border-b border-emerald-950/10 dark:border-white/10">
                  <SectionGlassIcon section="swaps" size="sm" />
                  <div>
                    <h2 className="font-display font-bold text-lg">2. إرسال إشعار التبرع</h2>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      بدون تسجيل دخول · يسجل الإشعار كـ «تم الإرسال – غير مؤكد»
                    </p>
                  </div>
                </div>

                {submittedNotice && (
                  <div
                    role="status"
                    className="rounded-2xl border border-emerald-500/45 bg-emerald-500/12 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 text-[#0D4A2E] dark:text-[#34D399] font-extrabold text-sm">
                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                        <span>تم إرسال إشعار التبرع بنجاح</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubmittedNotice(null)}
                        aria-label="إغلاق الرسالة"
                        className="text-[#4B6255] hover:text-[#0F2118] dark:text-[#9AB3A4] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-[#1E3B2B] dark:text-[#CBE0D3] leading-relaxed">
                      {submittedNotice.message}
                    </p>

                    <div className="rounded-xl bg-white/70 dark:bg-[#0B1E14]/70 p-3 space-y-1.5 border border-emerald-900/10 dark:border-white/10">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#4B6255] dark:text-[#9AB3A4]">رقم المرجع:</span>
                        <span className="font-mono-num font-bold select-all" dir="ltr">
                          {submittedNotice.referenceCode}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#4B6255] dark:text-[#9AB3A4]">الوسيلة والمبلغ:</span>
                        <span className="font-mono-num font-bold">
                          {submittedNotice.paymentMethodNameAr} · {submittedNotice.amount}{' '}
                          {submittedNotice.currency}
                        </span>
                      </div>
                      {submittedNotice.selectedNetwork && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#4B6255] dark:text-[#9AB3A4]">الشبكة:</span>
                          <span className="font-mono-num font-bold" dir="ltr">
                            {submittedNotice.selectedNetwork}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-[#4B6255] dark:text-[#9AB3A4]">الحالة المسجلة:</span>
                        <span className="font-bold text-[#B45309] dark:text-[#FACC15]">
                          {submittedNotice.statusLabelAr}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-semibold"
                  >
                    {submitError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Active Payment Summary */}
                  <div className="rounded-2xl ugem-glass-surface p-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      الوسيلة المحددة:
                    </span>
                    <span className="text-xs font-extrabold text-[#0D4A2E] dark:text-[#FACC15]">
                      {activeMethod
                        ? `${activeMethod.nameAr} (${activeMethod.currency})`
                        : 'لم يتم الاختيار'}
                    </span>
                  </div>

                  {/* Suggested Amounts + Custom */}
                  <div className="space-y-2">
                    <label
                      htmlFor="donation-amount"
                      className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF]"
                    >
                      قيمة المساهمة ({activeMethod?.currency || 'MRU'})
                    </label>

                    <div className="grid grid-cols-4 gap-2">
                      {suggestedAmounts.map((preset) => {
                        const isChosen = Number(amountInput) === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAmountInput(String(preset))}
                            className={`min-h-[38px] rounded-xl font-mono-num text-xs font-bold transition-all cursor-pointer border ${
                              isChosen
                                ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white border-[#10B981] shadow-sm'
                                : 'ugem-glass-surface hover:border-emerald-500/40'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      dir="ltr"
                      className="flex items-stretch rounded-xl ugem-glass-surface overflow-hidden focus-within:ring-2 focus-within:ring-[#10B981]"
                    >
                      <input
                        id="donation-amount"
                        type="number"
                        step="any"
                        min="0.01"
                        required
                        dir="ltr"
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        placeholder="أدخل مبلغاً مخصصاً"
                        className="flex-1 min-w-0 min-h-[44px] bg-transparent px-3.5 py-2.5 text-sm font-mono-num font-bold focus:outline-none placeholder:text-right"
                      />
                      <span className="inline-flex items-center justify-center px-3.5 border-l border-emerald-950/10 dark:border-white/10 bg-emerald-950/[0.04] dark:bg-white/[0.04] text-xs font-mono-num font-bold text-[#0D4A2E] dark:text-[#FACC15] shrink-0 select-none">
                        {activeMethod?.currency || 'MRU'}
                      </span>
                    </div>
                  </div>

                  {/* Anonymous vs Optional Donor Name */}
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-between gap-3 rounded-xl ugem-glass-surface px-3.5 py-2.5 cursor-pointer">
                      <span className="inline-flex items-center gap-2 text-xs font-bold">
                        <UserX className="h-4 w-4 text-[#0D4A2E] dark:text-[#FACC15]" />
                        <span>التبرع كـ «متبرع مجهول»</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={isAnonymous}
                        onChange={(e) => setIsAnonymous(e.target.checked)}
                        className="h-4 w-4 accent-[#0D4A2E] cursor-pointer"
                      />
                    </label>

                    {!isAnonymous && (
                      <div>
                        <label
                          htmlFor="donor-name"
                          className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                        >
                          اسم المتبرع (اختياري)
                        </label>
                        <input
                          id="donor-name"
                          type="text"
                          maxLength={80}
                          value={donorName}
                          onChange={(e) => setDonorName(e.target.value)}
                          placeholder="مثال: أحمد سالم (أو اتركه فارغاً)"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl ugem-glass-surface text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Donor Note */}
                  <div>
                    <label
                      htmlFor="donor-note"
                      className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                    >
                      ملاحظة أو رقم مرجع التحويل (اختياري)
                    </label>
                    <textarea
                      id="donor-note"
                      rows={2}
                      maxLength={300}
                      value={donorNote}
                      onChange={(e) => setDonorNote(e.target.value)}
                      placeholder="رسالة تشجيعية أو آخر 4 أرقام من مرجع العملية..."
                      className="w-full px-3.5 py-2 rounded-xl ugem-glass-surface text-xs focus:outline-none focus:ring-2 focus:ring-[#10B981] resize-none"
                    />
                  </div>

                  {/* Optional Receipt Upload */}
                  <div>
                    <label
                      htmlFor="receipt-upload"
                      className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                    >
                      إرفاق صورة أو ملف الإيصال (اختياري — بحد أقصى 2MB)
                    </label>
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="receipt-upload"
                        className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl ugem-glass-surface border-dashed border-emerald-700/30 dark:border-emerald-300/30 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:border-emerald-500/50 transition-colors"
                      >
                        <FileUp className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                        <span className="truncate">
                          {receiptFile ? receiptFile.fileName : 'اختر صورة PNG/JPG أو PDF'}
                        </span>
                      </label>
                      {receiptFile && (
                        <button
                          type="button"
                          onClick={() => setReceiptFile(null)}
                          aria-label="إزالة الملف المرفق"
                          className="min-h-[42px] px-3 rounded-xl ugem-glass-surface text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <input
                      id="receipt-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] mt-1">
                      الإيصالات المرفقة لا تُنشر للعامة وتُعرض للمطوّر فقط للتحقق.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !activeMethod?.accountValue}
                    className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#14653D] disabled:opacity-55 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>جارٍ إرسال إشعار التبرع...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 text-[#FACC15]" />
                        <span>تأكيد إرسال إشعار التبرع</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-3 border-t border-emerald-950/10 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#EAB308]" />
                    <span>لن يتم إعلان أي مبلغ كمؤكد قبل مراجعة المطوّر</span>
                  </span>
                  <Link
                    to="/developer/login"
                    className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline shrink-0"
                  >
                    دخول المطوّر
                  </Link>
                </div>
              </GlassCard>
            </section>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
