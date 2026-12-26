import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  developerAuditLogs,
  developerDonations,
  developerPaymentMethods,
  developerSupportConfig,
  permissions,
} from '../db/schema.ts';
import { formatArabicPdfText } from './pdfService.ts';

const FONT_REGULAR_PATH = path.resolve(process.cwd(), 'assets/fonts/DejaVuSans.ttf');
const FONT_BOLD_PATH = path.resolve(process.cwd(), 'assets/fonts/DejaVuSans-Bold.ttf');
const UGEM_LOGO_PATH = path.resolve(process.cwd(), 'public/assets/aistudio/image_8c77bc58.png');

export const DEFAULT_SUPPORT_TITLE = 'ادعم مطوّر U.G.E.M';
export const DEFAULT_SUPPORT_INTRO =
  '«مساهمتك تساعدني على مواصلة تطوير النظام، وتحسين أدائه، وإضافة ميزات جديدة لخدمة الطلاب».';
export const DEFAULT_SUPPORT_INSTRUCTIONS =
  'اختر وسيلة الدفع المناسبة لعرض بيانات الاستقبال الرسمية، ثم أرسل إشعار التبرع لتوثيقه لدى المطوّر. تبقى حالة الإشعار «تم الإرسال – غير مؤكد» إلى حين مراجعته وتأكيده يدوياً من المطوّر.';

export const DEFAULT_SUGGESTED_MRU = [100, 200, 500, 1000];
export const DEFAULT_SUGGESTED_USDT = [5, 10, 25, 50];

export const DEFAULT_PAYMENT_METHOD_SEEDS = [
  {
    code: 'bankily',
    nameAr: 'بنكيلي',
    nameEn: 'Bankily',
    currency: 'MRU',
    accountLabelAr: 'رقم حساب بنكيلي (الهاتف)',
    accountValue: null as string | null,
    accountHolderName: null as string | null,
    networks: [] as string[],
    instructionsAr: 'حوّل المبلغ عبر تطبيق Bankily إلى الرقم المعتمد ثم أرسل إشعار التبرع.',
    logoUrl: '/assets/payments/bankily.png',
    isEnabled: true,
    displayOrder: 1,
  },
  {
    code: 'masrvi',
    nameAr: 'مصرفي',
    nameEn: 'Masrvi',
    currency: 'MRU',
    accountLabelAr: 'رقم حساب مصرفي (الهاتف)',
    accountValue: null as string | null,
    accountHolderName: null as string | null,
    networks: [] as string[],
    instructionsAr: 'حوّل المبلغ عبر تطبيق Masrvi إلى الرقم المعتمد ثم أرسل إشعار التبرع.',
    logoUrl: '/assets/payments/masrvi.png',
    isEnabled: true,
    displayOrder: 2,
  },
  {
    code: 'sedad',
    nameAr: 'السداد',
    nameEn: 'Sedad',
    currency: 'MRU',
    accountLabelAr: 'رقم حساب السداد (الهاتف)',
    accountValue: null as string | null,
    accountHolderName: null as string | null,
    networks: [] as string[],
    instructionsAr: 'حوّل المبلغ عبر تطبيق Sedad إلى الرقم المعتمد ثم أرسل إشعار التبرع.',
    logoUrl: '/assets/payments/sedad.png',
    isEnabled: true,
    displayOrder: 3,
  },
  {
    code: 'binance',
    nameAr: 'باينانس USDT',
    nameEn: 'Binance USDT',
    currency: 'USDT',
    accountLabelAr: 'عنوان المحفظة / معرف Binance Pay',
    accountValue: null as string | null,
    accountHolderName: null as string | null,
    networks: [] as string[],
    instructionsAr:
      'تحقق بدقة من اختيار نفس الشبكة المعتمدة قبل التحويل لتفادي فقدان الأصول الرقمية.',
    logoUrl: '/assets/payments/binance.svg',
    isEnabled: true,
    displayOrder: 4,
  },
];

let developerSupportSeeded = false;

export async function ensureDeveloperSupportSeeded(): Promise<void> {
  if (developerSupportSeeded) return;

  await db
    .insert(permissions)
    .values({
      code: 'developer_admin',
      nameAr: 'إدارة صفحة دعم المطوّر',
      category: 'developer',
    })
    .onConflictDoNothing({ target: permissions.code });

  await db
    .insert(developerSupportConfig)
    .values({
      singletonKey: 'default',
      pageTitle: DEFAULT_SUPPORT_TITLE,
      introText: DEFAULT_SUPPORT_INTRO,
      instructionsText: DEFAULT_SUPPORT_INSTRUCTIONS,
      suggestedAmountsMru: DEFAULT_SUGGESTED_MRU,
      suggestedAmountsUsdt: DEFAULT_SUGGESTED_USDT,
    })
    .onConflictDoNothing({ target: developerSupportConfig.singletonKey });

  for (const method of DEFAULT_PAYMENT_METHOD_SEEDS) {
    await db
      .insert(developerPaymentMethods)
      .values(method)
      .onConflictDoNothing({ target: developerPaymentMethods.code });
  }

  developerSupportSeeded = true;
}

export async function logDeveloperAudit(params: {
  developerId: number | null;
  actorEmail: string;
  actionType: string;
  entityType: string;
  entityId: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}): Promise<void> {
  await db.insert(developerAuditLogs).values({
    developerId: params.developerId,
    actorEmail: params.actorEmail,
    actionType: params.actionType,
    entityType: params.entityType,
    entityId: params.entityId,
    previousValues: params.previousValues ?? null,
    newValues: params.newValues ?? null,
  });
}

export function normalizeNetworksArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const cleaned = input
    .map((item) => String(item || '').trim())
    .filter((item) => item.length > 0 && item.length <= 40);
  return Array.from(new Set(cleaned));
}

export function normalizeAmountArray(input: unknown, fallback: number[]): number[] {
  if (!Array.isArray(input)) return fallback;
  const nums = input
    .map((item) => Number(item))
    .filter((num) => Number.isFinite(num) && num > 0 && num <= 1_000_000)
    .map((num) => Math.round(num * 100) / 100);
  const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
  return unique.length > 0 ? unique.slice(0, 8) : fallback;
}

export interface ValidatedReceipt {
  fileName: string;
  mimeType: string;
  base64: string;
}

const ALLOWED_RECEIPT_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

function matchesMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 8) return false;
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

export function validateReceiptAttachment(raw: {
  fileName?: unknown;
  mimeType?: unknown;
  dataBase64?: unknown;
}): { ok: true; value: ValidatedReceipt } | { ok: false; error: string } {
  const fileName = path
    .basename(String(raw.fileName || 'receipt').trim())
    .replace(/[^a-zA-Z0-9._\u0600-\u06FF-]/g, '_')
    .slice(0, 120);
  const mimeType = String(raw.mimeType || '').trim().toLowerCase();
  if (!ALLOWED_RECEIPT_MIME.has(mimeType)) {
    return {
      ok: false,
      error: 'نوع ملف الإيصال غير مدعوم. المسموح فقط: PNG، JPEG، WEBP، أو PDF.',
    };
  }

  let base64Input = String(raw.dataBase64 || '').trim();
  const dataPrefixMatch = base64Input.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataPrefixMatch) {
    base64Input = dataPrefixMatch[2];
  }

  if (!base64Input || base64Input.length > 2_800_000) {
    return {
      ok: false,
      error: 'حجم الإيصال يتجاوز الحد الأقصى المسموح به (2 ميجابايت).',
    };
  }

  const buffer = Buffer.from(base64Input, 'base64');
  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    return {
      ok: false,
      error: 'حجم الإيصال غير صالح أو يتجاوز 2 ميجابايت.',
    };
  }

  if (!matchesMagicBytes(buffer, mimeType)) {
    return {
      ok: false,
      error: 'محتوى الملف لا يطابق صيغة الإيصال المعلنة.',
    };
  }

  return {
    ok: true,
    value: {
      fileName: fileName || 'receipt',
      mimeType,
      base64: buffer.toString('base64'),
    },
  };
}

export function validateLogoInput(
  rawLogoUrl: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (rawLogoUrl === null || rawLogoUrl === undefined || String(rawLogoUrl).trim() === '') {
    return { ok: true, value: null };
  }

  const value = String(rawLogoUrl).trim();
  if (value.startsWith('/assets/payments/')) {
    const cleanFile = path.basename(value);
    if (!/^[a-zA-Z0-9._-]+$/.test(cleanFile)) {
      return { ok: false, error: 'مسار الشعار المحلي غير صالح.' };
    }
    return { ok: true, value: `/assets/payments/${cleanFile}` };
  }

  const match = value.match(/^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return {
      ok: false,
      error:
        'يُسمح فقط بالشعارات الرسمية المخزنة محلياً أو رفع ملف صورة رسمي (PNG/JPEG/WEBP/SVG).',
    };
  }

  const mimeType = match[1].toLowerCase();
  const base64 = match[2];
  const buf = Buffer.from(base64, 'base64');
  if (buf.length === 0 || buf.length > 512 * 1024) {
    return { ok: false, error: 'حجم الشعار يجب ألا يتجاوز 512 كيلوبايت.' };
  }

  if (mimeType === 'image/svg+xml') {
    const text = buf.toString('utf8');
    if (
      !/<svg/i.test(text) ||
      /<script/i.test(text) ||
      /\son[a-z]+\s*=/i.test(text) ||
      /<foreignObject/i.test(text) ||
      /javascript:/i.test(text) ||
      /<!ENTITY/i.test(text)
    ) {
      return { ok: false, error: 'ملف SVG المرفوع غير آمن أو غير صالح.' };
    }
    return { ok: true, value: `data:image/svg+xml;base64,${buf.toString('base64')}` };
  }

  if (!matchesMagicBytes(buf, mimeType)) {
    return { ok: false, error: 'محتوى ملف الشعار لا يطابق الصيغة المحددة.' };
  }

  return { ok: true, value: `data:${mimeType};base64,${buf.toString('base64')}` };
}

export const DONATION_STATUS_LABEL_AR: Record<string, string> = {
  sent_unverified: 'تم الإرسال – غير مؤكد',
  confirmed: 'مؤكد',
  rejected: 'مرفوض',
};

export interface DeveloperStatsSummary {
  totalNotices: number;
  sentUnverifiedCount: number;
  confirmedCount: number;
  rejectedCount: number;
  confirmedAmountMru: number;
  confirmedAmountUsdt: number;
  unverifiedAmountMru: number;
  unverifiedAmountUsdt: number;
  byMethod: Array<{
    code: string;
    nameAr: string;
    currency: string;
    noticesCount: number;
    confirmedCount: number;
    confirmedAmount: number;
  }>;
}

export async function getDeveloperSupportSummary(): Promise<DeveloperStatsSummary> {
  const [methods, donations] = await Promise.all([
    db.select().from(developerPaymentMethods).orderBy(developerPaymentMethods.displayOrder),
    db.select({
      id: developerDonations.id,
      paymentMethodCode: developerDonations.paymentMethodCode,
      paymentMethodNameAr: developerDonations.paymentMethodNameAr,
      currency: developerDonations.currency,
      amount: developerDonations.amount,
      status: developerDonations.status,
    }).from(developerDonations),
  ]);

  let sentUnverifiedCount = 0;
  let confirmedCount = 0;
  let rejectedCount = 0;
  let confirmedAmountMru = 0;
  let confirmedAmountUsdt = 0;
  let unverifiedAmountMru = 0;
  let unverifiedAmountUsdt = 0;

  const methodBuckets = new Map<
    string,
    {
      code: string;
      nameAr: string;
      currency: string;
      noticesCount: number;
      confirmedCount: number;
      confirmedAmount: number;
    }
  >();

  for (const m of methods) {
    methodBuckets.set(m.code, {
      code: m.code,
      nameAr: m.nameAr,
      currency: m.currency,
      noticesCount: 0,
      confirmedCount: 0,
      confirmedAmount: 0,
    });
  }

  for (const d of donations) {
    const amt = Number(d.amount || 0);
    const bucket = methodBuckets.get(d.paymentMethodCode) ?? {
      code: d.paymentMethodCode,
      nameAr: d.paymentMethodNameAr,
      currency: d.currency,
      noticesCount: 0,
      confirmedCount: 0,
      confirmedAmount: 0,
    };
    bucket.noticesCount += 1;

    if (d.status === 'confirmed') {
      confirmedCount += 1;
      bucket.confirmedCount += 1;
      bucket.confirmedAmount = Math.round((bucket.confirmedAmount + amt) * 100) / 100;
      if (d.currency === 'USDT') {
        confirmedAmountUsdt = Math.round((confirmedAmountUsdt + amt) * 100) / 100;
      } else {
        confirmedAmountMru = Math.round((confirmedAmountMru + amt) * 100) / 100;
      }
    } else if (d.status === 'rejected') {
      rejectedCount += 1;
    } else {
      sentUnverifiedCount += 1;
      if (d.currency === 'USDT') {
        unverifiedAmountUsdt = Math.round((unverifiedAmountUsdt + amt) * 100) / 100;
      } else {
        unverifiedAmountMru = Math.round((unverifiedAmountMru + amt) * 100) / 100;
      }
    }

    methodBuckets.set(d.paymentMethodCode, bucket);
  }

  return {
    totalNotices: donations.length,
    sentUnverifiedCount,
    confirmedCount,
    rejectedCount,
    confirmedAmountMru,
    confirmedAmountUsdt,
    unverifiedAmountMru,
    unverifiedAmountUsdt,
    byMethod: Array.from(methodBuckets.values()),
  };
}

export async function generateDeveloperDonationsPdfBuffer(): Promise<Buffer> {
  const [summary, donations] = await Promise.all([
    getDeveloperSupportSummary(),
    db
      .select({
        referenceCode: developerDonations.referenceCode,
        paymentMethodNameAr: developerDonations.paymentMethodNameAr,
        currency: developerDonations.currency,
        amount: developerDonations.amount,
        selectedNetwork: developerDonations.selectedNetwork,
        donorName: developerDonations.donorName,
        isAnonymous: developerDonations.isAnonymous,
        status: developerDonations.status,
        submittedAt: developerDonations.submittedAt,
      })
      .from(developerDonations)
      .orderBy(desc(developerDonations.submittedAt)),
  ]);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      bufferPages: true,
      info: {
        Title: 'تقرير دعم مطوّر منصة U.G.E.M',
        Author: 'لوحة إدارة مطوّر U.G.E.M',
        Subject: 'تقرير إشعارات التبرع المستقل عن حسابات الاتحاد',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const hasRegularFont = fs.existsSync(FONT_REGULAR_PATH);
    const hasBoldFont = fs.existsSync(FONT_BOLD_PATH);
    const hasLogo = fs.existsSync(UGEM_LOGO_PATH);

    if (hasRegularFont) doc.registerFont('UgemRegular', FONT_REGULAR_PATH);
    if (hasBoldFont) doc.registerFont('UgemBold', FONT_BOLD_PATH);

    const regularFont = hasRegularFont ? 'UgemRegular' : 'Helvetica';
    const boldFont = hasBoldFont ? 'UgemBold' : regularFont;
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const marginX = 36;
    const contentWidth = pageWidth - marginX * 2;

    const drawHeader = () => {
      doc.rect(marginX, 26, contentWidth, 66).fill('#0D4A2E');
      doc.rect(marginX, 92, contentWidth, 4).fill('#EAB308');

      if (hasLogo) {
        doc.circle(pageWidth - marginX - 36, 59, 22).fill('#FFFFFF');
        doc.image(UGEM_LOGO_PATH, pageWidth - marginX - 54, 41, { width: 36, height: 36 });
      }

      doc.fillColor('#FFFFFF').font(boldFont).fontSize(13.5);
      doc.text(
        formatArabicPdfText('تقرير دعم مطوّر منصة U.G.E.M (مستقل عن الاتحاد)'),
        marginX + 200,
        38,
        {
          width: contentWidth - (hasLogo ? 270 : 210),
          align: 'right',
          wordSpacing: 2.2,
          lineBreak: false,
        }
      );

      doc.fillColor('#FDE047').font(boldFont).fontSize(10);
      doc.text(
        formatArabicPdfText('إشعارات التبرع المرسلة والمبالغ المؤكدة حسب العملة'),
        marginX + 200,
        62,
        {
          width: contentWidth - (hasLogo ? 270 : 210),
          align: 'right',
          wordSpacing: 2.2,
          lineBreak: false,
        }
      );

      const dateStr = new Date().toISOString().slice(0, 10);
      doc.fillColor('#E5E7EB').font(regularFont).fontSize(9);
      doc.text(formatArabicPdfText(`تاريخ التقرير: ${dateStr}`), marginX + 14, 45, {
        width: 180,
        align: 'left',
        lineBreak: false,
      });
    };

    drawHeader();

    let cursorY = 112;
    const summaryBoxes = [
      { label: 'إجمالي الإشعارات', value: String(summary.totalNotices) },
      { label: 'إشعارات غير مؤكدة', value: String(summary.sentUnverifiedCount) },
      { label: 'المؤكد (MRU)', value: `${summary.confirmedAmountMru.toFixed(2)} MRU` },
      { label: 'المؤكد (USDT)', value: `${summary.confirmedAmountUsdt.toFixed(2)} USDT` },
    ];

    const boxWidth = Math.floor((contentWidth - 24) / 4);
    let boxX = pageWidth - marginX - boxWidth;
    for (const box of summaryBoxes) {
      doc.roundedRect(boxX, cursorY, boxWidth, 46, 6).fillAndStroke('#F3F8F5', '#D1FAE5');
      doc.fillColor('#4B6255').font(regularFont).fontSize(8.5);
      doc.text(formatArabicPdfText(box.label), boxX + 8, cursorY + 8, {
        width: boxWidth - 16,
        align: 'right',
        lineBreak: false,
      });
      doc.fillColor('#0D4A2E').font(boldFont).fontSize(11);
      doc.text(box.value, boxX + 8, cursorY + 24, {
        width: boxWidth - 16,
        align: 'right',
        lineBreak: false,
      });
      boxX -= boxWidth + 8;
    }

    cursorY += 62;
    const cols = [
      { label: 'المرجع', width: 98, align: 'left' as const },
      { label: 'المتبرع', width: 135, align: 'right' as const },
      { label: 'الوسيلة', width: 100, align: 'right' as const },
      { label: 'الشبكة', width: 80, align: 'left' as const },
      { label: 'المبلغ', width: 105, align: 'left' as const },
      { label: 'الحالة', width: 140, align: 'right' as const },
      { label: 'التاريخ', width: contentWidth - 658, align: 'left' as const },
    ];

    const drawTableHeader = (y: number) => {
      doc.rect(marginX, y, contentWidth, 24).fill('#0D4A2E');
      let x = pageWidth - marginX;
      doc.fillColor('#FFFFFF').font(boldFont).fontSize(9);
      for (const col of cols) {
        x -= col.width;
        doc.text(formatArabicPdfText(col.label), x + 6, y + 6, {
          width: col.width - 12,
          align: col.align,
          lineBreak: false,
        });
      }
      return y + 24;
    };

    cursorY = drawTableHeader(cursorY);

    if (donations.length === 0) {
      doc.fillColor('#4B6255').font(regularFont).fontSize(10);
      doc.text(
        formatArabicPdfText('لا توجد إشعارات تبرع مسجلة حالياً.'),
        marginX,
        cursorY + 20,
        { width: contentWidth, align: 'center' }
      );
    } else {
      donations.forEach((d, index) => {
        if (cursorY > pageHeight - 54) {
          doc.addPage({ size: 'A4', layout: 'landscape', margins: { top: 0, bottom: 0, left: 0, right: 0 } });
          drawHeader();
          cursorY = drawTableHeader(112);
        }

        const bg = index % 2 === 0 ? '#FFFFFF' : '#F8FBF9';
        doc.rect(marginX, cursorY, contentWidth, 22).fill(bg);
        doc
          .moveTo(marginX, cursorY + 22)
          .lineTo(pageWidth - marginX, cursorY + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        const donorDisplay = d.isAnonymous
          ? 'متبرع مجهول'
          : d.donorName?.trim() || 'غير محدد';
        const statusDisplay = DONATION_STATUS_LABEL_AR[d.status] || d.status;
        const dateDisplay = new Date(d.submittedAt).toISOString().slice(0, 16).replace('T', ' ');
        const values = [
          d.referenceCode,
          donorDisplay,
          d.paymentMethodNameAr,
          d.selectedNetwork || '-',
          `${Number(d.amount).toFixed(2)} ${d.currency}`,
          statusDisplay,
          dateDisplay,
        ];

        let x = pageWidth - marginX;
        doc.fillColor('#0F2118').font(regularFont).fontSize(8.5);
        cols.forEach((col, ci) => {
          x -= col.width;
          doc.text(formatArabicPdfText(values[ci]), x + 6, cursorY + 6, {
            width: col.width - 12,
            align: col.align,
            lineBreak: false,
          });
        });
        cursorY += 22;
      });
    }

    doc.end();
  });
}

export async function generateDeveloperDonationsExcelBuffer(): Promise<Buffer> {
  const [summary, donations] = await Promise.all([
    getDeveloperSupportSummary(),
    db.select().from(developerDonations).orderBy(desc(developerDonations.submittedAt)),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'U.G.E.M Developer Admin Panel';
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet('ملخص الدعم', {
    views: [{ rightToLeft: true }],
  });
  summarySheet.columns = [
    { header: 'البند', key: 'label', width: 34 },
    { header: 'القيمة', key: 'value', width: 24 },
  ];
  summarySheet.getRow(1).font = { bold: true };
  summarySheet.addRows([
    { label: 'إجمالي إشعارات التبرع المرسلة', value: summary.totalNotices },
    { label: 'الإشعارات بحالة تم الإرسال – غير مؤكد', value: summary.sentUnverifiedCount },
    { label: 'الإشعارات المؤكدة', value: summary.confirmedCount },
    { label: 'الإشعارات المرفوضة', value: summary.rejectedCount },
    { label: 'إجمالي المبالغ المؤكدة (MRU)', value: `${summary.confirmedAmountMru.toFixed(2)} MRU` },
    { label: 'إجمالي المبالغ المؤكدة (USDT)', value: `${summary.confirmedAmountUsdt.toFixed(2)} USDT` },
    { label: 'المبالغ غير المؤكدة المعلقة (MRU)', value: `${summary.unverifiedAmountMru.toFixed(2)} MRU` },
    { label: 'المبالغ غير المؤكدة المعلقة (USDT)', value: `${summary.unverifiedAmountUsdt.toFixed(2)} USDT` },
  ]);

  const listSheet = workbook.addWorksheet('سجل إشعارات التبرع', {
    views: [{ rightToLeft: true }],
  });
  listSheet.columns = [
    { header: 'المرجع', key: 'referenceCode', width: 20 },
    { header: 'اسم المتبرع', key: 'donorDisplay', width: 24 },
    { header: 'مجهول الهوية', key: 'isAnonymous', width: 14 },
    { header: 'وسيلة الدفع', key: 'method', width: 18 },
    { header: 'الشبكة', key: 'network', width: 14 },
    { header: 'المبلغ', key: 'amount', width: 14 },
    { header: 'العملة', key: 'currency', width: 10 },
    { header: 'الحالة', key: 'statusAr', width: 24 },
    { header: 'ملاحظة المتبرع', key: 'donorNote', width: 28 },
    { header: 'ملاحظة المطوّر', key: 'developerNote', width: 28 },
    { header: 'تاريخ الإرسال', key: 'submittedAt', width: 22 },
  ];
  listSheet.getRow(1).font = { bold: true };

  for (const d of donations) {
    listSheet.addRow({
      referenceCode: d.referenceCode,
      donorDisplay: d.isAnonymous ? 'متبرع مجهول' : d.donorName || 'غير محدد',
      isAnonymous: d.isAnonymous ? 'نعم' : 'لا',
      method: d.paymentMethodNameAr,
      network: d.selectedNetwork || '-',
      amount: Number(d.amount),
      currency: d.currency,
      statusAr: DONATION_STATUS_LABEL_AR[d.status] || d.status,
      donorNote: d.donorNote || '',
      developerNote: d.developerNote || '',
      submittedAt: new Date(d.submittedAt).toISOString().replace('T', ' ').slice(0, 19),
    });
  }

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}
