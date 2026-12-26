import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Code2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  History,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { PaymentMethodLogo } from '../components/PaymentMethodLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { GlassAmbientBackdrop, GlassCard } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import type {
  DeveloperAuditLogDto,
  DeveloperDonationDto,
  DeveloperDonationStatus,
  DeveloperPaymentMethodDto,
  DeveloperStatsSummaryDto,
  DeveloperSupportConfigDto,
} from '../types';

type DeveloperTab =
  | 'overview'
  | 'donations'
  | 'methods'
  | 'reception'
  | 'support_page'
  | 'reports'
  | 'audit';

const TAB_ITEMS: Array<{
  id: DeveloperTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'donations', label: 'إدارة التبرعات', icon: HeartHandshake },
  { id: 'methods', label: 'وسائل الدفع', icon: CreditCard },
  { id: 'reception', label: 'بيانات الاستقبال', icon: Wallet },
  { id: 'support_page', label: 'إدارة صفحة الدعم', icon: Settings },
  { id: 'reports', label: 'التقارير', icon: BarChart3 },
  { id: 'audit', label: 'سجل النشاط', icon: History },
];

const STATUS_BADGE_MAP: Record<DeveloperDonationStatus, { label: string; cls: string }> = {
  sent_unverified: {
    label: 'تم الإرسال – غير مؤكد',
    cls: 'border-amber-500/40 bg-amber-500/12 text-[#92400E] dark:text-[#FACC15]',
  },
  confirmed: {
    label: 'مؤكد',
    cls: 'border-emerald-500/40 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]',
  },
  rejected: {
    label: 'مرفوض',
    cls: 'border-rose-500/40 bg-rose-500/12 text-[#B91C1C] dark:text-[#FCA5A5]',
  },
};

export function DeveloperDashboardPage() {
  const navigate = useNavigate();
  const { developerProfile, developerToken, developerFetch, signOutDeveloper, setDeveloperSession } =
    useAuth();

  const [activeTab, setActiveTab] = useState<DeveloperTab>('overview');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [summary, setSummary] = useState<DeveloperStatsSummaryDto | null>(null);
  const [methods, setMethods] = useState<DeveloperPaymentMethodDto[]>([]);
  const [donations, setDonations] = useState<DeveloperDonationDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<DeveloperAuditLogDto[]>([]);
  const [configForm, setConfigForm] = useState<DeveloperSupportConfigDto>({
    pageTitle: 'ادعم مطوّر U.G.E.M',
    introText:
      '«مساهمتك تساعدني على مواصلة تطوير النظام، وتحسين أدائه، وإضافة ميزات جديدة لخدمة الطلاب».',
    instructionsText: '',
    suggestedAmountsMru: [100, 200, 500, 1000],
    suggestedAmountsUsdt: [5, 10, 25, 50],
  });

  // Filters & Donation edits
  const [donationStatusFilter, setDonationStatusFilter] = useState('');
  const [donationMethodFilter, setDonationMethodFilter] = useState('');
  const [donationQuery, setDonationQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [updatingDonationId, setUpdatingDonationId] = useState<number | null>(null);

  // Receipt Preview Modal
  const [receiptPreview, setReceiptPreview] = useState<{
    referenceCode: string;
    mimeType: string;
    objectUrl: string;
  } | null>(null);

  // Reception & Payment Methods edits
  const [methodDrafts, setMethodDrafts] = useState<Record<number, DeveloperPaymentMethodDto>>({});
  const [networkInputDrafts, setNetworkInputDrafts] = useState<Record<number, string>>({});
  const [savingMethodId, setSavingMethodId] = useState<number | null>(null);

  // Add new method form
  const [newMethod, setNewMethod] = useState({
    code: '',
    nameAr: '',
    nameEn: '',
    currency: 'MRU' as 'MRU' | 'USDT',
    accountLabelAr: 'رقم الحساب / الهاتف',
    instructionsAr: '',
    logoUrl: '',
  });
  const [creatingMethod, setCreatingMethod] = useState(false);

  // Config amounts inputs
  const [mruAmountsInput, setMruAmountsInput] = useState('100, 200, 500, 1000');
  const [usdtAmountsInput, setUsdtAmountsInput] = useState('5, 10, 25, 50');
  const [savingConfig, setSavingConfig] = useState(false);

  // Export state
  const [exportingType, setExportingType] = useState<'pdf' | 'excel' | null>(null);

  // Credentials update modal/panel
  const [credOpen, setCredOpen] = useState(false);
  const [credForm, setCredForm] = useState({
    currentPassword: '',
    email: '',
    fullName: '',
    newPassword: '',
  });
  const [savingCred, setSavingCred] = useState(false);

  useEffect(() => {
    if (!developerToken || !developerProfile) {
      navigate('/developer/login', { replace: true });
    }
  }, [developerToken, developerProfile, navigate]);

  const loadAll = useCallback(async () => {
    if (!developerToken) return;
    try {
      setLoading(true);
      const [dashRes, donRes, logsRes] = await Promise.all([
        developerFetch('/api/developer/dashboard'),
        developerFetch('/api/developer/donations'),
        developerFetch('/api/developer/audit-logs'),
      ]);

      if (dashRes.status === 401 || dashRes.status === 403) {
        signOutDeveloper();
        navigate('/developer/login', { replace: true });
        return;
      }

      const dashJson = await dashRes.json().catch(() => ({}));
      const donJson = await donRes.json().catch(() => ({}));
      const logsJson = await logsRes.json().catch(() => ({}));

      if (dashRes.ok) {
        setSummary(dashJson.summary || null);
        const list = (dashJson.paymentMethods || []) as DeveloperPaymentMethodDto[];
        setMethods(list);
        const drafts: Record<number, DeveloperPaymentMethodDto> = {};
        for (const m of list) {
          drafts[m.id] = { ...m, networks: Array.isArray(m.networks) ? [...m.networks] : [] };
        }
        setMethodDrafts(drafts);
        if (dashJson.config) {
          setConfigForm({
            pageTitle: dashJson.config.pageTitle || 'ادعم مطوّر U.G.E.M',
            introText: dashJson.config.introText || '',
            instructionsText: dashJson.config.instructionsText || '',
            suggestedAmountsMru: dashJson.config.suggestedAmountsMru || [100, 200, 500, 1000],
            suggestedAmountsUsdt: dashJson.config.suggestedAmountsUsdt || [5, 10, 25, 50],
          });
          setMruAmountsInput((dashJson.config.suggestedAmountsMru || [100, 200, 500, 1000]).join(', '));
          setUsdtAmountsInput((dashJson.config.suggestedAmountsUsdt || [5, 10, 25, 50]).join(', '));
        }
      }
      if (donRes.ok) {
        const donList = (donJson.donations || []) as DeveloperDonationDto[];
        setDonations(donList);
        const notes: Record<number, string> = {};
        for (const d of donList) notes[d.id] = d.developerNote || '';
        setNoteDrafts(notes);
      }
      if (logsRes.ok) {
        setAuditLogs(logsJson.logs || []);
      }
    } catch {
      setBanner({ type: 'err', text: 'تعذر تحميل بيانات لوحة المطوّر.' });
    } finally {
      setLoading(false);
    }
  }, [developerToken, developerFetch, signOutDeveloper, navigate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (developerProfile) {
      setCredForm((prev) => ({
        ...prev,
        email: developerProfile.email,
        fullName: developerProfile.fullName,
      }));
    }
  }, [developerProfile]);

  useEffect(() => {
    return () => {
      if (receiptPreview?.objectUrl) {
        URL.revokeObjectURL(receiptPreview.objectUrl);
      }
    };
  }, [receiptPreview]);

  const filteredDonations = useMemo(() => {
    const q = donationQuery.trim().toLowerCase();
    return donations.filter((d) => {
      if (donationStatusFilter && d.status !== donationStatusFilter) return false;
      if (donationMethodFilter && d.paymentMethodCode !== donationMethodFilter) return false;
      if (q) {
        const hay = `${d.referenceCode} ${d.donorName || ''} ${d.donorNote || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [donations, donationStatusFilter, donationMethodFilter, donationQuery]);

  const handleUpdateDonationStatus = async (
    donationId: number,
    nextStatus: DeveloperDonationStatus
  ) => {
    try {
      setUpdatingDonationId(donationId);
      setBanner(null);
      const res = await developerFetch(`/api/developer/donations/${donationId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          developerNote: noteDrafts[donationId] ?? '',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر تحديث حالة الإشعار.' });
        return;
      }
      setBanner({ type: 'ok', text: json.message || 'تم تحديث حالة التبرع بنجاح.' });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setUpdatingDonationId(null);
    }
  };

  const handleOpenReceipt = async (donation: DeveloperDonationDto) => {
    try {
      const res = await developerFetch(`/api/developer/donations/${donation.id}/receipt`);
      if (!res.ok) {
        setBanner({ type: 'err', text: 'تعذر تحميل الإيصال المرفق.' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setReceiptPreview((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return {
          referenceCode: donation.referenceCode,
          mimeType: donation.receiptMimeType || blob.type,
          objectUrl: url,
        };
      });
    } catch {
      setBanner({ type: 'err', text: 'تعذر فتح الإيصال.' });
    }
  };

  const updateMethodDraft = (id: number, partial: Partial<DeveloperPaymentMethodDto>) => {
    setMethodDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || methods.find((m) => m.id === id)!), ...partial },
    }));
  };

  const handleAddNetwork = (id: number) => {
    const val = (networkInputDrafts[id] || '').trim();
    if (!val) return;
    const current = methodDrafts[id]?.networks || [];
    if (!current.includes(val)) {
      updateMethodDraft(id, { networks: [...current, val] });
    }
    setNetworkInputDrafts((prev) => ({ ...prev, [id]: '' }));
  };

  const handleRemoveNetwork = (id: number, net: string) => {
    const current = methodDrafts[id]?.networks || [];
    updateMethodDraft(id, { networks: current.filter((n) => n !== net) });
  };

  const handleUploadMethodLogo = (id: number, file?: File | null) => {
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) {
      setBanner({ type: 'err', text: 'صيغة الشعار يجب أن تكون PNG أو JPG أو WEBP أو SVG.' });
      return;
    }
    if (file.size > 512 * 1024) {
      setBanner({ type: 'err', text: 'حجم الشعار يجب ألا يتجاوز 512 كيلوبايت.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateMethodDraft(id, { logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMethod = async (id: number) => {
    const draft = methodDrafts[id];
    if (!draft) return;

    const pendingRaw = (networkInputDrafts[id] || '').trim();
    const pendingList = pendingRaw
      ? pendingRaw
          .split(/[،,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const mergedNetworks = Array.from(new Set([...(draft.networks || []), ...pendingList]));

    try {
      setSavingMethodId(id);
      setBanner(null);
      const res = await developerFetch(`/api/developer/payment-methods/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          nameAr: draft.nameAr,
          nameEn: draft.nameEn,
          currency: draft.currency,
          accountLabelAr: draft.accountLabelAr,
          accountValue: draft.accountValue,
          accountHolderName: draft.accountHolderName,
          networks: mergedNetworks,
          instructionsAr: draft.instructionsAr,
          logoUrl: draft.logoUrl,
          isEnabled: draft.isEnabled,
          displayOrder: draft.displayOrder,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر حفظ وسيلة الدفع.' });
        return;
      }
      if (pendingRaw) {
        setNetworkInputDrafts((prev) => ({ ...prev, [id]: '' }));
      }
      setBanner({
        type: 'ok',
        text: `تم حفظ إعدادات «${draft.nameAr}» وتحديث صفحة الدعم العامة فوراً.`,
      });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSavingMethodId(null);
    }
  };

  const handleCreateMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingMethod(true);
      setBanner(null);
      const res = await developerFetch('/api/developer/payment-methods', {
        method: 'POST',
        body: JSON.stringify(newMethod),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر إضافة وسيلة الدفع.' });
        return;
      }
      setBanner({ type: 'ok', text: json.message || 'تمت إضافة وسيلة الدفع بنجاح.' });
      setNewMethod({
        code: '',
        nameAr: '',
        nameEn: '',
        currency: 'MRU',
        accountLabelAr: 'رقم الحساب / الهاتف',
        instructionsAr: '',
        logoUrl: '',
      });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setCreatingMethod(false);
    }
  };

  const handleDeleteMethod = async (method: DeveloperPaymentMethodDto) => {
    try {
      setBanner(null);
      const res = await developerFetch(`/api/developer/payment-methods/${method.id}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر حذف وسيلة الدفع.' });
        return;
      }
      setBanner({ type: 'ok', text: json.message || 'تم حذف وسيلة الدفع.' });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const parseNums = (str: string) =>
      str
        .split(/[،,\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);

    try {
      setSavingConfig(true);
      setBanner(null);
      const res = await developerFetch('/api/developer/config', {
        method: 'PUT',
        body: JSON.stringify({
          pageTitle: configForm.pageTitle,
          introText: configForm.introText,
          instructionsText: configForm.instructionsText,
          suggestedAmountsMru: parseNums(mruAmountsInput),
          suggestedAmountsUsdt: parseNums(usdtAmountsInput),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر حفظ إعدادات صفحة الدعم.' });
        return;
      }
      setBanner({
        type: 'ok',
        text: 'تم تحديث محتوى صفحة دعم المطوّر والمبالغ المقترحة بنجاح.',
      });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleExport = async (type: 'pdf' | 'excel') => {
    try {
      setExportingType(type);
      setBanner(null);
      const res = await developerFetch(`/api/developer/reports/${type}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setBanner({ type: 'err', text: json.error || 'تعذر تصدير التقرير.' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      a.download =
        type === 'pdf'
          ? `ugem-developer-support-${dateStr}.pdf`
          : `ugem-developer-support-${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر تصدير التقرير.' });
    } finally {
      setExportingType(null);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingCred(true);
      setBanner(null);
      const res = await developerFetch('/api/developer/auth/credentials', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: credForm.currentPassword,
          email: credForm.email,
          fullName: credForm.fullName,
          newPassword: credForm.newPassword || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({ type: 'err', text: json.error || 'تعذر تحديث بيانات الاعتماد.' });
        return;
      }
      if (json.token && json.developer) {
        setDeveloperSession(json.token, json.developer);
      }
      setCredForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      setCredOpen(false);
      setBanner({ type: 'ok', text: json.message || 'تم تحديث بيانات دخول المطوّر بنجاح.' });
      await loadAll();
    } catch {
      setBanner({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSavingCred(false);
    }
  };

  if (!developerToken || !developerProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center ugem-canvas-bg">
        <Loader2 className="h-7 w-7 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
      </div>
    );
  }

  return (
    <div className="ugem-canvas-bg min-h-screen text-[#0F2118] dark:text-[#ECF5EF] relative">
      <GlassAmbientBackdrop />

      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 ugem-glass-bar border-b border-emerald-950/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#0D4A2E] via-[#14653D] to-[#EAB308] text-white flex items-center justify-center shadow-md ring-1 ring-amber-300/60 shrink-0">
              <Code2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display font-extrabold text-sm sm:text-base truncate">
                  لوحة إدارة مطوّر U.G.E.M
                </h1>
                <span className="hidden sm:inline-block font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-lg border border-amber-400/40 bg-amber-400/12 text-[#9A6F09] dark:text-[#FACC15]">
                  developer_admin
                </span>
              </div>
              <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] truncate" dir="ltr">
                {developerProfile.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/support-developer"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold hover:border-emerald-500/40"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
              <span>صفحة الدعم العامة</span>
            </Link>
            <button
              type="button"
              onClick={() => setCredOpen((prev) => !prev)}
              aria-label="إعدادات حساب المطوّر"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold cursor-pointer hover:border-amber-400/50"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#C9971C] dark:text-[#FACC15]" />
              <span className="hidden md:inline">بيانات الدخول</span>
            </button>
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => {
                signOutDeveloper();
                navigate('/developer/login');
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 relative z-10">
        {/* 7-Section Navigation Tabs */}
        <nav
          aria-label="أقسام لوحة المطوّر"
          className="flex flex-wrap items-center gap-2 p-2 rounded-2xl ugem-glass-panel"
        >
          {TAB_ITEMS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-l from-[#0D4A2E] via-[#14653D] to-[#10B981] text-white shadow-[0_8px_18px_-6px_rgba(13,74,46,0.5)]'
                    : 'text-[#314B3C] dark:text-[#A9C2B3] hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#FACC15]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => void loadAll()}
            aria-label="تحديث البيانات"
            className="mr-auto inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">تحديث</span>
          </button>
        </nav>

        {banner && (
          <div
            role="status"
            className={`rounded-2xl p-3.5 text-xs font-bold flex items-center justify-between gap-3 border ${
              banner.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]'
                : 'border-rose-500/40 bg-rose-500/12 text-[#B91C1C] dark:text-[#FCA5A5]'
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Credentials Modal/Drawer */}
        {credOpen && (
          <GlassCard tone="gold" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#C9971C] dark:text-[#FACC15]" />
                <span>تحديث بيانات اعتماد المطوّر (تُحفظ بتشفير bcrypt)</span>
              </h2>
              <button type="button" onClick={() => setCredOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateCredentials} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={credForm.fullName}
                  onChange={(e) => setCredForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full min-h-[40px] px-3 rounded-xl ugem-glass-surface text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={credForm.email}
                  onChange={(e) => setCredForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full min-h-[40px] px-3 rounded-xl ugem-glass-surface text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كلمة المرور الحالية (إلزامي)</label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={credForm.currentPassword}
                  onChange={(e) =>
                    setCredForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl ugem-glass-surface text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  كلمة مرور جديدة (اختياري — 8 أحرف على الأقل)
                </label>
                <input
                  type="password"
                  dir="ltr"
                  value={credForm.newPassword}
                  onChange={(e) => setCredForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full min-h-[40px] px-3 rounded-xl ugem-glass-surface text-xs font-mono-num"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingCred}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {savingCred ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>حفظ بيانات الدخول</span>
                </button>
              </div>
            </form>
          </GlassCard>
        )}

        {loading && !summary ? (
          <div className="py-20 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
          </div>
        ) : (
          <>
            {/* SECTION 1: OVERVIEW */}
            {activeTab === 'overview' && summary && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <GlassCard tone="emerald" padding="sm" className="space-y-1">
                    <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                      إجمالي الإشعارات المرسلة
                    </p>
                    <p className="font-mono-num font-extrabold text-2xl text-[#0D4A2E] dark:text-[#34D399]">
                      {summary.totalNotices}
                    </p>
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                      مؤكد: {summary.confirmedCount} · غير مؤكد: {summary.sentUnverifiedCount} · مرفوض:{' '}
                      {summary.rejectedCount}
                    </p>
                  </GlassCard>

                  <GlassCard tone="gold" padding="sm" className="space-y-1">
                    <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                      إجمالي المبالغ المؤكدة (MRU)
                    </p>
                    <p className="font-mono-num font-extrabold text-2xl text-[#9A6F09] dark:text-[#FACC15]" dir="ltr">
                      {summary.confirmedAmountMru.toLocaleString('en-US')} MRU
                    </p>
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                      معلق غير مؤكد: {summary.unverifiedAmountMru.toLocaleString('en-US')} MRU
                    </p>
                  </GlassCard>

                  <GlassCard tone="gold" padding="sm" className="space-y-1">
                    <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                      إجمالي المبالغ المؤكدة (USDT)
                    </p>
                    <p className="font-mono-num font-extrabold text-2xl text-[#9A6F09] dark:text-[#FACC15]" dir="ltr">
                      {summary.confirmedAmountUsdt.toLocaleString('en-US')} USDT
                    </p>
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                      معلق غير مؤكد: {summary.unverifiedAmountUsdt.toLocaleString('en-US')} USDT
                    </p>
                  </GlassCard>

                  <GlassCard padding="sm" className="space-y-1">
                    <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                      وسائل الدفع المفعلة
                    </p>
                    <p className="font-mono-num font-extrabold text-2xl">
                      {methods.filter((m) => m.isEnabled).length} / {methods.length}
                    </p>
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                      جاهزة للاستقبال: {methods.filter((m) => Boolean(m.accountValue)).length}
                    </p>
                  </GlassCard>
                </div>

                <GlassCard className="space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <h2 className="font-display font-bold text-base">ملخص التبرعات حسب الوسيلة</h2>
                    <span className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      تُحتسب المبالغ المؤكدة فقط في الإجمالي الفعلي
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right">
                      <thead>
                        <tr className="border-b border-emerald-950/10 dark:border-white/10 text-[#4B6255] dark:text-[#9AB3A4]">
                          <th className="py-2.5 px-3">الوسيلة</th>
                          <th className="py-2.5 px-3">العملة</th>
                          <th className="py-2.5 px-3">إجمالي الإشعارات</th>
                          <th className="py-2.5 px-3">المؤكد عددياً</th>
                          <th className="py-2.5 px-3">الإجمالي المؤكد</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.byMethod.map((row) => (
                          <tr
                            key={row.code}
                            className="border-b border-emerald-950/5 dark:border-white/5"
                          >
                            <td className="py-2.5 px-3 font-bold">{row.nameAr}</td>
                            <td className="py-2.5 px-3 font-mono-num">{row.currency}</td>
                            <td className="py-2.5 px-3 font-mono-num">{row.noticesCount}</td>
                            <td className="py-2.5 px-3 font-mono-num text-[#0D4A2E] dark:text-[#34D399]">
                              {row.confirmedCount}
                            </td>
                            <td className="py-2.5 px-3 font-mono-num font-bold" dir="ltr">
                              {row.confirmedAmount.toLocaleString('en-US')} {row.currency}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </GlassCard>
              </div>
            )}

            {/* SECTION 2: DONATIONS MANAGEMENT */}
            {activeTab === 'donations' && (
              <GlassCard className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-emerald-950/10 dark:border-white/10">
                  <div>
                    <h2 className="font-display font-bold text-base">
                      إدارة إشعارات التبرع والتحقق اليدوي
                    </h2>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      راجع الإشعارات والإيصالات المرفقة وحدد الحالة (مؤكد / مرفوض / غير مؤكد)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-[#4B6255] absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={donationQuery}
                        onChange={(e) => setDonationQuery(e.target.value)}
                        placeholder="بحث بالمرجع أو المتبرع..."
                        className="min-h-[38px] pr-8 pl-3 py-1.5 rounded-xl ugem-glass-surface text-xs"
                      />
                    </div>
                    <select
                      value={donationStatusFilter}
                      onChange={(e) => setDonationStatusFilter(e.target.value)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs"
                    >
                      <option value="">كل الحالات</option>
                      <option value="sent_unverified">تم الإرسال – غير مؤكد</option>
                      <option value="confirmed">مؤكد</option>
                      <option value="rejected">مرفوض</option>
                    </select>
                    <select
                      value={donationMethodFilter}
                      onChange={(e) => setDonationMethodFilter(e.target.value)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs"
                    >
                      <option value="">كل الوسائل</option>
                      {methods.map((m) => (
                        <option key={m.code} value={m.code}>
                          {m.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredDonations.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    لا توجد إشعارات تبرع مطابقة للتصفية الحالية.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredDonations.map((d) => {
                      const badge = STATUS_BADGE_MAP[d.status] || STATUS_BADGE_MAP.sent_unverified;
                      const busy = updatingDonationId === d.id;
                      return (
                        <div
                          key={d.id}
                          className="rounded-2xl ugem-glass-surface p-4 space-y-3 border border-emerald-950/10 dark:border-white/10"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span
                                dir="ltr"
                                className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg bg-white/70 dark:bg-white/10"
                              >
                                {d.referenceCode}
                              </span>
                              <span className="font-bold text-sm">
                                {d.isAnonymous
                                  ? 'متبرع مجهول'
                                  : d.donorName || 'غير محدد'}
                              </span>
                              <span className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                                · {d.paymentMethodNameAr}
                                {d.selectedNetwork ? ` (${d.selectedNetwork})` : ''}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                dir="ltr"
                                className="font-mono-num font-extrabold text-sm text-[#0D4A2E] dark:text-[#FACC15]"
                              >
                                {d.amount.toLocaleString('en-US')} {d.currency}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                            <span>
                              تاريخ الإرسال:{' '}
                              <span className="font-mono-num" dir="ltr">
                                {new Date(d.submittedAt).toLocaleString('ar-MR')}
                              </span>
                            </span>
                            {d.donorNote && (
                              <span className="text-[#0F2118] dark:text-[#ECF5EF]">
                                ملاحظة المتبرع: «{d.donorNote}»
                              </span>
                            )}
                            {d.hasReceipt && (
                              <button
                                type="button"
                                onClick={() => void handleOpenReceipt(d)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-[#0D4A2E] dark:text-[#34D399] font-bold cursor-pointer hover:brightness-110"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>عرض الإيصال المرفق</span>
                              </button>
                            )}
                          </div>

                          <div className="pt-2 border-t border-emerald-950/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center gap-2.5">
                            <input
                              type="text"
                              value={noteDrafts[d.id] ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                              }
                              placeholder="ملاحظة المطوّر الداخلية (اختياري)..."
                              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs"
                            />
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleUpdateDonationStatus(d.id, 'confirmed')}
                                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>تأكيد</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleUpdateDonationStatus(d.id, 'rejected')}
                                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>رفض</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleUpdateDonationStatus(d.id, 'sent_unverified')
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                تعليق
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </GlassCard>
            )}

            {/* SECTION 3: PAYMENT METHODS & LOGOS */}
            {activeTab === 'methods' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {methods.map((m) => {
                    const draft = methodDrafts[m.id] || m;
                    return (
                      <GlassCard key={m.id} className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <PaymentMethodLogo
                              logoUrl={draft.logoUrl}
                              nameAr={draft.nameAr}
                              nameEn={draft.nameEn}
                              code={draft.code}
                              size="sm"
                            />
                            <div>
                              <h3 className="font-display font-bold text-sm">
                                {draft.nameAr} ({draft.nameEn})
                              </h3>
                              <span className="font-mono-num text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                                {draft.code} · {draft.currency}
                              </span>
                            </div>
                          </div>

                          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.isEnabled}
                              onChange={(e) =>
                                updateMethodDraft(m.id, { isEnabled: e.target.checked })
                              }
                              className="h-4 w-4 accent-[#0D4A2E]"
                            />
                            <span>{draft.isEnabled ? 'مفعّلة' : 'معطّلة'}</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <label className="block font-bold mb-1">الاسم العربي</label>
                            <input
                              type="text"
                              value={draft.nameAr}
                              onChange={(e) => updateMethodDraft(m.id, { nameAr: e.target.value })}
                              className="w-full min-h-[38px] px-2.5 rounded-xl ugem-glass-surface"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1">الاسم الإنجليزي</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={draft.nameEn}
                              onChange={(e) => updateMethodDraft(m.id, { nameEn: e.target.value })}
                              className="w-full min-h-[38px] px-2.5 rounded-xl ugem-glass-surface font-mono-num"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1">العملة</label>
                            <select
                              value={draft.currency}
                              onChange={(e) =>
                                updateMethodDraft(m.id, {
                                  currency: e.target.value as 'MRU' | 'USDT',
                                })
                              }
                              className="w-full min-h-[38px] px-2.5 rounded-xl ugem-glass-surface"
                            >
                              <option value="MRU">MRU</option>
                              <option value="USDT">USDT</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-bold mb-1">الترتيب</label>
                            <input
                              type="number"
                              value={draft.displayOrder}
                              onChange={(e) =>
                                updateMethodDraft(m.id, {
                                  displayOrder: Number(e.target.value) || 1,
                                })
                              }
                              className="w-full min-h-[38px] px-2.5 rounded-xl ugem-glass-surface font-mono-num"
                            />
                          </div>
                        </div>

                        <div className="text-xs">
                          <label className="block font-bold mb-1">التعليمات المختصرة</label>
                          <textarea
                            rows={2}
                            value={draft.instructionsAr || ''}
                            onChange={(e) =>
                              updateMethodDraft(m.id, { instructionsAr: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl ugem-glass-surface resize-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/10 dark:border-white/10">
                          <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold cursor-pointer hover:border-emerald-500/40">
                            <Upload className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
                            <span>تحديث الشعار الرسمي</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              onChange={(e) =>
                                handleUploadMethodLogo(m.id, e.target.files?.[0] || null)
                              }
                              className="sr-only"
                            />
                          </label>

                          <div className="flex items-center gap-2">
                            {!['bankily', 'masrvi', 'sedad', 'binance'].includes(m.code) && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteMethod(m)}
                                className="min-h-[36px] px-3 py-1.5 rounded-xl ugem-glass-surface text-rose-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>حذف</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={savingMethodId === m.id}
                              onClick={() => void handleSaveMethod(m.id)}
                              className="min-h-[36px] px-4 py-1.5 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {savingMethodId === m.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              <span>حفظ</span>
                            </button>
                          </div>
                        </div>
                      </GlassCard>
                    );
                  })}
                </div>

                {/* Add new payment method */}
                <GlassCard tone="emerald" className="space-y-4">
                  <h3 className="font-display font-bold text-base flex items-center gap-2">
                    <Plus className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                    <span>إضافة وسيلة دفع جديدة</span>
                  </h3>
                  <form onSubmit={handleCreateMethod} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="المعرف البرمجي (مثل click)"
                      value={newMethod.code}
                      onChange={(e) => setNewMethod((p) => ({ ...p, code: e.target.value }))}
                      className="min-h-[40px] px-3 rounded-xl ugem-glass-surface font-mono-num"
                    />
                    <input
                      type="text"
                      required
                      placeholder="الاسم بالعربية"
                      value={newMethod.nameAr}
                      onChange={(e) => setNewMethod((p) => ({ ...p, nameAr: e.target.value }))}
                      className="min-h-[40px] px-3 rounded-xl ugem-glass-surface"
                    />
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="English Name"
                      value={newMethod.nameEn}
                      onChange={(e) => setNewMethod((p) => ({ ...p, nameEn: e.target.value }))}
                      className="min-h-[40px] px-3 rounded-xl ugem-glass-surface font-mono-num"
                    />
                    <select
                      value={newMethod.currency}
                      onChange={(e) =>
                        setNewMethod((p) => ({
                          ...p,
                          currency: e.target.value as 'MRU' | 'USDT',
                        }))
                      }
                      className="min-h-[40px] px-3 rounded-xl ugem-glass-surface"
                    >
                      <option value="MRU">MRU</option>
                      <option value="USDT">USDT</option>
                    </select>
                    <input
                      type="text"
                      placeholder="وصف حقل الحساب (مثل رقم الهاتف)"
                      value={newMethod.accountLabelAr}
                      onChange={(e) =>
                        setNewMethod((p) => ({ ...p, accountLabelAr: e.target.value }))
                      }
                      className="min-h-[40px] px-3 rounded-xl ugem-glass-surface sm:col-span-2"
                    />
                    <div className="sm:col-span-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={creatingMethod}
                        className="min-h-[40px] px-5 py-2 rounded-xl bg-[#0D4A2E] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        {creatingMethod ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        <span>إضافة الوسيلة</span>
                      </button>
                    </div>
                  </form>
                </GlassCard>
              </div>
            )}

            {/* SECTION 4: RECEPTION DATA & BINANCE NETWORKS */}
            {activeTab === 'reception' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {methods.map((m) => {
                  const draft = methodDrafts[m.id] || m;
                  const isBinance = draft.code === 'binance' || draft.currency === 'USDT';
                  return (
                    <GlassCard key={m.id} tone={isBinance ? 'gold' : 'emerald'} className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <PaymentMethodLogo
                            logoUrl={draft.logoUrl}
                            nameAr={draft.nameAr}
                            nameEn={draft.nameEn}
                            code={draft.code}
                            size="sm"
                          />
                          <div>
                            <h3 className="font-display font-bold text-base">
                              {draft.nameAr} – {draft.nameEn}
                            </h3>
                            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                              بيانات الاستقبال الظاهرة في /support-developer
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="block font-bold mb-1">
                            {draft.accountLabelAr || 'رقم الحساب / المحفظة'}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={draft.accountValue || ''}
                            onChange={(e) =>
                              updateMethodDraft(m.id, { accountValue: e.target.value })
                            }
                            placeholder={
                              isBinance
                                ? 'أدخل عنوان المحفظة الحقيقي أو Binance Pay ID'
                                : 'أدخل رقم الهاتف / الحساب المعتمد'
                            }
                            className="w-full min-h-[42px] px-3 rounded-xl ugem-glass-surface font-mono-num font-bold"
                          />
                        </div>

                        <div>
                          <label className="block font-bold mb-1">اسم المستفيد (اختياري)</label>
                          <input
                            type="text"
                            value={draft.accountHolderName || ''}
                            onChange={(e) =>
                              updateMethodDraft(m.id, { accountHolderName: e.target.value })
                            }
                            placeholder="الاسم الظاهر للمتبرع عند التحويل"
                            className="w-full min-h-[40px] px-3 rounded-xl ugem-glass-surface"
                          />
                        </div>

                        {isBinance && (
                          <div className="rounded-2xl ugem-glass-surface p-3.5 space-y-2.5 border border-amber-400/35">
                            <p className="font-bold text-[#92400E] dark:text-[#FACC15]">
                              شبكات التحويل المعتمدة لـ Binance (يظهر في الصفحة ما يُضاف هنا فقط)
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {draft.networks.length === 0 ? (
                                <span className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                                  لا توجد شبكات مضافة بعد.
                                </span>
                              ) : (
                                draft.networks.map((net) => (
                                  <span
                                    key={net}
                                    dir="ltr"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0D4A2E] text-[#FACC15] font-mono-num font-bold"
                                  >
                                    <span>{net}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveNetwork(m.id, net)}
                                      aria-label={`إزالة ${net}`}
                                      className="hover:text-white cursor-pointer"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                dir="ltr"
                                value={networkInputDrafts[m.id] || ''}
                                onChange={(e) =>
                                  setNetworkInputDrafts((prev) => ({
                                    ...prev,
                                    [m.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddNetwork(m.id);
                                  }
                                }}
                                placeholder="مثال: TRC20 أو BEP20"
                                className="flex-1 min-h-[38px] px-3 rounded-xl ugem-glass-surface font-mono-num"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddNetwork(m.id)}
                                className="min-h-[38px] px-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 font-bold text-[#92400E] dark:text-[#FACC15] cursor-pointer"
                              >
                                إضافة شبكة
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-emerald-950/10 dark:border-white/10">
                        <button
                          type="button"
                          disabled={savingMethodId === m.id}
                          onClick={() => void handleSaveMethod(m.id)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {savingMethodId === m.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                          <span>حفظ بيانات الاستقبال</span>
                        </button>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            )}

            {/* SECTION 5: SUPPORT PAGE CONFIG */}
            {activeTab === 'support_page' && (
              <GlassCard className="space-y-5">
                <div className="pb-3 border-b border-emerald-950/10 dark:border-white/10">
                  <h2 className="font-display font-bold text-base">
                    إدارة نصوص صفحة الدعم والمبالغ المقترحة
                  </h2>
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    تُحدّث التعديلات مباشرة صفحة /support-developer العامة دون الحاجة لإعادة تشغيل
                  </p>
                </div>

                <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold mb-1.5">عنوان الصفحة</label>
                    <input
                      type="text"
                      required
                      value={configForm.pageTitle}
                      onChange={(e) => setConfigForm((p) => ({ ...p, pageTitle: e.target.value }))}
                      className="w-full min-h-[42px] px-3.5 rounded-xl ugem-glass-surface text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1.5">النص التعريفي</label>
                    <textarea
                      rows={3}
                      required
                      value={configForm.introText}
                      onChange={(e) => setConfigForm((p) => ({ ...p, introText: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl ugem-glass-surface text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1.5">إرشادات الدعم الإضافية</label>
                    <textarea
                      rows={2}
                      value={configForm.instructionsText}
                      onChange={(e) =>
                        setConfigForm((p) => ({ ...p, instructionsText: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl ugem-glass-surface text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1.5">
                        المبالغ المقترحة (MRU — مفصولة بفاصلة)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={mruAmountsInput}
                        onChange={(e) => setMruAmountsInput(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 rounded-xl ugem-glass-surface font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1.5">
                        المبالغ المقترحة (USDT — مفصولة بفاصلة)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={usdtAmountsInput}
                        onChange={(e) => setUsdtAmountsInput(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 rounded-xl ugem-glass-surface font-mono-num"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingConfig}
                      className="min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      {savingConfig ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      <span>حفظ إعدادات الصفحة</span>
                    </button>
                  </div>
                </form>
              </GlassCard>
            )}

            {/* SECTION 6: REPORTS (PDF & EXCEL ISOLATED) */}
            {activeTab === 'reports' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <GlassCard tone="emerald" className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 text-[#0D4A2E] dark:text-[#34D399] flex items-center justify-center">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base">تصدير تقرير PDF عربي</h3>
                      <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                        ملخص المبالغ المؤكدة وسجل إشعارات الدعم (مستقل عن تقارير الاتحاد)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={exportingType === 'pdf'}
                    onClick={() => void handleExport('pdf')}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {exportingType === 'pdf' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>تحميل تقرير PDF</span>
                  </button>
                </GlassCard>

                <GlassCard tone="gold" className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-amber-500/15 text-[#9A6F09] dark:text-[#FACC15] flex items-center justify-center">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base">تصدير ملف Excel (.xlsx)</h3>
                      <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                        جدول بيانات منسق بالعربية يضم ورقة الملخص وسجل الإشعارات التفصيلي
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={exportingType === 'excel'}
                    onClick={() => void handleExport('excel')}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#9A6F09] to-[#EAB308] text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {exportingType === 'excel' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>تحميل ملف Excel</span>
                  </button>
                </GlassCard>
              </div>
            )}

            {/* SECTION 7: DEVELOPER AUDIT LOGS */}
            {activeTab === 'audit' && (
              <GlassCard className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-950/10 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                    <h2 className="font-display font-bold text-base">سجل نشاط لوحة المطوّر</h2>
                  </div>
                  <span className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                    {auditLogs.length} سجل
                  </span>
                </div>

                {auditLogs.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    لا توجد نشاطات مسجلة بعد.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl ugem-glass-surface p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                              {log.actionType}
                            </span>
                            <span className="text-[#4B6255] dark:text-[#9AB3A4]">
                              ({log.entityType} · {log.entityId})
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]" dir="ltr">
                            {log.actorEmail}
                          </p>
                        </div>

                        <span className="font-mono-num text-[11px] text-[#4B6255] dark:text-[#9AB3A4] shrink-0" dir="ltr">
                          {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            )}
          </>
        )}
      </div>

      {/* Receipt Preview Modal */}
      {receiptPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06120C]/75">
          <GlassCard className="w-full max-w-2xl max-h-[88vh] flex flex-col space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-emerald-950/10 dark:border-white/10">
              <span className="font-mono-num font-bold text-sm">
                إيصال المرجع: {receiptPreview.referenceCode}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={receiptPreview.objectUrl}
                  download={`receipt-${receiptPreview.referenceCode}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تنزيل</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(receiptPreview.objectUrl);
                    setReceiptPreview(null);
                  }}
                  className="p-1.5 rounded-xl ugem-glass-surface cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center bg-black/5 dark:bg-black/30 rounded-xl p-2 min-h-[300px]">
              {receiptPreview.mimeType === 'application/pdf' ? (
                <iframe
                  title={`إيصال ${receiptPreview.referenceCode}`}
                  src={receiptPreview.objectUrl}
                  className="w-full h-[65vh] rounded-lg"
                />
              ) : (
                <img
                  src={receiptPreview.objectUrl}
                  alt={`إيصال التبرع ${receiptPreview.referenceCode}`}
                  className="max-h-[65vh] max-w-full object-contain rounded-lg"
                />
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
