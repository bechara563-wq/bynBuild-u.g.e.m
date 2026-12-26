import crypto from 'node:crypto';
import express from 'express';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  developerAccounts,
  developerAuditLogs,
  developerDonations,
  developerPaymentMethods,
  developerSupportConfig,
} from '../db/schema.ts';
import { requireDeveloperAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  checkDeveloperLoginRateLimit,
  getDeveloperAuthStatus,
  hashDeveloperPassword,
  resetDeveloperLoginRateLimit,
  signDeveloperSessionToken,
  syncEnvDeveloperAccountIfConfigured,
  verifyDeveloperPassword,
} from '../services/developerAuthService.ts';
import {
  DEFAULT_SUGGESTED_MRU,
  DEFAULT_SUGGESTED_USDT,
  DONATION_STATUS_LABEL_AR,
  ensureDeveloperSupportSeeded,
  generateDeveloperDonationsExcelBuffer,
  generateDeveloperDonationsPdfBuffer,
  getDeveloperSupportSummary,
  logDeveloperAudit,
  normalizeAmountArray,
  normalizeNetworksArray,
  validateLogoInput,
  validateReceiptAttachment,
} from '../services/developerSupportService.ts';

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export function createDeveloperSupportRouter(): express.Router {
  const router = express.Router();

  // =========================================================
  // PUBLIC DEVELOPER SUPPORT ENDPOINTS (NO LOGIN REQUIRED)
  // =========================================================

  router.get('/api/public/developer-support', async (_req, res) => {
    try {
      await ensureDeveloperSupportSeeded();

      const [configRows, methods, summary] = await Promise.all([
        db
          .select()
          .from(developerSupportConfig)
          .where(eq(developerSupportConfig.singletonKey, 'default')),
        db
          .select()
          .from(developerPaymentMethods)
          .where(eq(developerPaymentMethods.isEnabled, true))
          .orderBy(developerPaymentMethods.displayOrder, developerPaymentMethods.id),
        getDeveloperSupportSummary(),
      ]);

      const cfg = configRows[0];
      res.json({
        config: {
          pageTitle: cfg?.pageTitle || 'ادعم مطوّر U.G.E.M',
          introText:
            cfg?.introText ||
            '«مساهمتك تساعدني على مواصلة تطوير النظام، وتحسين أدائه، وإضافة ميزات جديدة لخدمة الطلاب».',
          instructionsText: cfg?.instructionsText || '',
          suggestedAmountsMru: cfg?.suggestedAmountsMru || DEFAULT_SUGGESTED_MRU,
          suggestedAmountsUsdt: cfg?.suggestedAmountsUsdt || DEFAULT_SUGGESTED_USDT,
        },
        paymentMethods: methods.map((m) => ({
          id: m.id,
          code: m.code,
          nameAr: m.nameAr,
          nameEn: m.nameEn,
          currency: m.currency,
          accountLabelAr: m.accountLabelAr,
          accountValue: m.accountValue,
          accountHolderName: m.accountHolderName,
          networks: Array.isArray(m.networks) ? m.networks : [],
          instructionsAr: m.instructionsAr,
          logoUrl: m.logoUrl,
          isConfigured: Boolean(m.accountValue && m.accountValue.trim().length > 0),
        })),
        // Public summary strictly separates sent notices from confirmed received amounts
        // and omits all personal donor information or receipt attachments.
        stats: {
          totalNotices: summary.totalNotices,
          confirmedCount: summary.confirmedCount,
          confirmedAmountMru: summary.confirmedAmountMru,
          confirmedAmountUsdt: summary.confirmedAmountUsdt,
        },
      });
    } catch (error) {
      console.error('Public developer support fetch error:', error);
      res.status(500).json({ error: 'تعذر تحميل بيانات صفحة دعم المطوّر.' });
    }
  });

  router.post('/api/public/developer-support/donations', async (req, res) => {
    try {
      await ensureDeveloperSupportSeeded();

      const paymentMethodId = Number(req.body?.paymentMethodId);
      const paymentMethodCode = String(req.body?.paymentMethodCode || '').trim().toLowerCase();
      const amount = Number(req.body?.amount);
      const isAnonymous = Boolean(req.body?.isAnonymous);
      const rawDonorName = String(req.body?.donorName || '').trim();
      const donorNote = String(req.body?.donorNote || '').trim().slice(0, 300) || null;
      const selectedNetworkRaw = String(req.body?.selectedNetwork || '').trim();

      if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
        res.status(400).json({ error: 'يرجى إدخال مبلغ تبرع صالح أكبر من صفر.' });
        return;
      }
      const normalizedAmount = Math.round(amount * 100) / 100;

      const methodQuery = Number.isInteger(paymentMethodId) && paymentMethodId > 0
        ? eq(developerPaymentMethods.id, paymentMethodId)
        : eq(developerPaymentMethods.code, paymentMethodCode);

      const [method] = await db.select().from(developerPaymentMethods).where(methodQuery);
      if (!method || !method.isEnabled) {
        res.status(400).json({ error: 'وسيلة الدفع المختارة غير متاحة حالياً.' });
        return;
      }

      if (!method.accountValue || method.accountValue.trim().length === 0) {
        res.status(400).json({
          error:
            'بيانات الاستقبال لهذه الوسيلة لم يتم ضبطها بعد من قِبل المطوّر. يرجى المحاولة لاحقاً.',
        });
        return;
      }

      const configuredNetworks = Array.isArray(method.networks) ? method.networks : [];
      let selectedNetwork: string | null = null;
      if (configuredNetworks.length > 0) {
        if (!selectedNetworkRaw || !configuredNetworks.includes(selectedNetworkRaw)) {
          res.status(400).json({
            error: 'يرجى اختيار إحدى شبكات التحويل المعتمدة من المطوّر بدقة.',
          });
          return;
        }
        selectedNetwork = selectedNetworkRaw;
      }

      const donorName = isAnonymous ? null : rawDonorName.slice(0, 80) || null;

      let receiptFileName: string | null = null;
      let receiptMimeType: string | null = null;
      let receiptDataBase64: string | null = null;

      if (req.body?.receipt && typeof req.body.receipt === 'object' && req.body.receipt.dataBase64) {
        const checkedReceipt = validateReceiptAttachment(req.body.receipt);
        if (!checkedReceipt.ok) {
          res.status(400).json({ error: checkedReceipt.error });
          return;
        }
        receiptFileName = checkedReceipt.value.fileName;
        receiptMimeType = checkedReceipt.value.mimeType;
        receiptDataBase64 = checkedReceipt.value.base64;
      }

      const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randTag = crypto.randomBytes(3).toString('hex').toUpperCase();
      const referenceCode = `DEV-${dateTag}-${randTag}`;

      const [inserted] = await db
        .insert(developerDonations)
        .values({
          referenceCode,
          paymentMethodId: method.id,
          paymentMethodCode: method.code,
          paymentMethodNameAr: method.nameAr,
          currency: method.currency,
          amount: normalizedAmount,
          selectedNetwork,
          donorName,
          isAnonymous,
          donorNote,
          receiptFileName,
          receiptMimeType,
          receiptDataBase64,
          status: 'sent_unverified',
        })
        .returning({
          id: developerDonations.id,
          referenceCode: developerDonations.referenceCode,
          paymentMethodCode: developerDonations.paymentMethodCode,
          paymentMethodNameAr: developerDonations.paymentMethodNameAr,
          currency: developerDonations.currency,
          amount: developerDonations.amount,
          selectedNetwork: developerDonations.selectedNetwork,
          status: developerDonations.status,
          submittedAt: developerDonations.submittedAt,
        });

      res.status(201).json({
        message:
          'تم إرسال إشعار التبرع بنجاح. الحالة الحالية: «تم الإرسال – غير مؤكد» لحين مراجعة المطوّر وتأكيد الاستلام الفعلي.',
        donation: {
          ...inserted,
          statusLabelAr: DONATION_STATUS_LABEL_AR[inserted.status] || inserted.status,
        },
      });
    } catch (error) {
      console.error('Submit developer donation notice error:', error);
      res.status(500).json({ error: 'تعذر تسجيل إشعار التبرع حالياً.' });
    }
  });

  // =========================================================
  // DEVELOPER AUTHENTICATION (ISOLATED FROM UNION & STUDENTS)
  // =========================================================

  router.get('/api/developer/auth/status', async (_req, res) => {
    try {
      await ensureDeveloperSupportSeeded();
      const status = await getDeveloperAuthStatus();
      res.json(status);
    } catch (error) {
      console.error('Developer auth status error:', error);
      res.status(500).json({ error: 'تعذر التحقق من حالة حساب المطوّر.' });
    }
  });

  router.post('/api/developer/auth/setup', async (req, res) => {
    try {
      const ip = getClientIp(req);
      const rate = checkDeveloperLoginRateLimit(`dev_setup:${ip}`);
      if (!rate.allowed) {
        res.status(429).json({
          error: `تم تجاوز الحد المسموح به للمحاولات. يرجى المحاولة بعد ${rate.retryAfterSeconds} ثانية.`,
        });
        return;
      }

      await ensureDeveloperSupportSeeded();
      await syncEnvDeveloperAccountIfConfigured();

      const email = String(req.body?.email || '').trim().toLowerCase();
      const fullName = String(req.body?.fullName || '').trim() || 'مطوّر منصة U.G.E.M';
      const password = String(req.body?.password || '');

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح لحساب المطوّر.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' });
        return;
      }

      const passwordHash = await hashDeveloperPassword(password);

      const created = await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('developer_account_initial_setup'))`);
        const existing = await tx.select({ id: developerAccounts.id }).from(developerAccounts);
        if (existing.length > 0) {
          return null;
        }

        const [account] = await tx
          .insert(developerAccounts)
          .values({
            email,
            fullName: fullName.slice(0, 80),
            passwordHash,
            permissionCode: 'developer_admin',
            tokenVersion: 1,
            isActive: true,
            lastLoginAt: new Date(),
          })
          .returning();

        await tx.insert(developerAuditLogs).values({
          developerId: account.id,
          actorEmail: account.email,
          actionType: 'developer_account_initialized',
          entityType: 'developer_account',
          entityId: String(account.id),
          previousValues: null,
          newValues: { email: account.email, fullName: account.fullName, permissionCode: 'developer_admin' },
        });

        return account;
      });

      if (!created) {
        res.status(409).json({
          error: 'تمت تهيئة حساب المطوّر مسبقاً. يرجى تسجيل الدخول ببيانات الاعتماد المعتمدة.',
        });
        return;
      }

      resetDeveloperLoginRateLimit(`dev_setup:${ip}`);
      const token = signDeveloperSessionToken(created.id, created.email, created.tokenVersion);
      res.status(201).json({
        token,
        developer: {
          developerId: created.id,
          email: created.email,
          fullName: created.fullName,
          permissionCode: 'developer_admin',
        },
      });
    } catch (error) {
      console.error('Developer initial setup error:', error);
      res.status(500).json({ error: 'تعذر إنشاء حساب المطوّر.' });
    }
  });

  router.post('/api/developer/auth/login', async (req, res) => {
    try {
      const ip = getClientIp(req);
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      const ipRate = checkDeveloperLoginRateLimit(`dev_login_ip:${ip}`);
      const accountRate = checkDeveloperLoginRateLimit(`dev_login_acct:${ip}:${email || 'none'}`);
      if (!ipRate.allowed || !accountRate.allowed) {
        const retry = Math.max(ipRate.retryAfterSeconds, accountRate.retryAfterSeconds);
        res.status(429).json({
          error: `تم حظر محاولات الدخول مؤقتاً لكثرة المحاولات الخاطئة. يرجى الانتظار ${retry} ثانية.`,
        });
        return;
      }

      if (!email || !password) {
        res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
        return;
      }

      await ensureDeveloperSupportSeeded();
      await syncEnvDeveloperAccountIfConfigured();

      const [account] = await db
        .select()
        .from(developerAccounts)
        .where(eq(developerAccounts.email, email));

      if (!account || !account.isActive || account.permissionCode !== 'developer_admin') {
        res.status(401).json({ error: 'بيانات دخول المطوّر غير صحيحة أو الحساب غير مخوّل.' });
        return;
      }

      const validPassword = await verifyDeveloperPassword(password, account.passwordHash);
      if (!validPassword) {
        res.status(401).json({ error: 'بيانات دخول المطوّر غير صحيحة.' });
        return;
      }

      resetDeveloperLoginRateLimit(`dev_login_ip:${ip}`);
      resetDeveloperLoginRateLimit(`dev_login_acct:${ip}:${email}`);

      await db
        .update(developerAccounts)
        .set({ lastLoginAt: new Date(), updatedAt: new Date() })
        .where(eq(developerAccounts.id, account.id));

      await logDeveloperAudit({
        developerId: account.id,
        actorEmail: account.email,
        actionType: 'developer_login_succeeded',
        entityType: 'developer_account',
        entityId: String(account.id),
        newValues: { ip },
      });

      const token = signDeveloperSessionToken(account.id, account.email, account.tokenVersion);
      res.json({
        token,
        developer: {
          developerId: account.id,
          email: account.email,
          fullName: account.fullName,
          permissionCode: 'developer_admin',
        },
      });
    } catch (error) {
      console.error('Developer login error:', error);
      res.status(500).json({ error: 'تعذر إتمام تسجيل دخول المطوّر.' });
    }
  });

  // =========================================================
  // PROTECTED DEVELOPER ADMIN ENDPOINTS (STRICTLY ISOLATED)
  // =========================================================

  router.get('/api/developer/me', requireDeveloperAuth, (req: AuthenticatedRequest, res) => {
    res.json({ developer: req.developerContext });
  });

  router.patch(
    '/api/developer/auth/credentials',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const currentPassword = String(req.body?.currentPassword || '');
        const newEmailRaw = req.body?.email ? String(req.body.email).trim().toLowerCase() : null;
        const newFullNameRaw = req.body?.fullName ? String(req.body.fullName).trim() : null;
        const newPassword = req.body?.newPassword ? String(req.body.newPassword) : null;

        if (!currentPassword) {
          res.status(400).json({ error: 'يرجى إدخال كلمة المرور الحالية لتأكيد الهوية.' });
          return;
        }

        const [account] = await db
          .select()
          .from(developerAccounts)
          .where(eq(developerAccounts.id, ctx.developerId));
        if (!account) {
          res.status(404).json({ error: 'تعذر العثور على حساب المطوّر.' });
          return;
        }

        const ok = await verifyDeveloperPassword(currentPassword, account.passwordHash);
        if (!ok) {
          res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
          return;
        }

        if (newEmailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmailRaw)) {
          res.status(400).json({ error: 'صيغة البريد الإلكتروني الجديد غير صالحة.' });
          return;
        }
        if (newPassword && (newPassword.length < 8 || newPassword.length > 128)) {
          res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.' });
          return;
        }

        const nextEmail = newEmailRaw || account.email;
        const nextFullName = (newFullNameRaw || account.fullName).slice(0, 80);
        const nextHash = newPassword ? await hashDeveloperPassword(newPassword) : account.passwordHash;
        const nextVersion = account.tokenVersion + 1;

        const [updated] = await db
          .update(developerAccounts)
          .set({
            email: nextEmail,
            fullName: nextFullName,
            passwordHash: nextHash,
            tokenVersion: nextVersion,
            updatedAt: new Date(),
          })
          .where(eq(developerAccounts.id, account.id))
          .returning();

        await logDeveloperAudit({
          developerId: updated.id,
          actorEmail: updated.email,
          actionType: 'developer_credentials_updated',
          entityType: 'developer_account',
          entityId: String(updated.id),
          previousValues: { email: account.email, fullName: account.fullName },
          newValues: {
            email: updated.email,
            fullName: updated.fullName,
            passwordChanged: Boolean(newPassword),
          },
        });

        const freshToken = signDeveloperSessionToken(updated.id, updated.email, updated.tokenVersion);
        res.json({
          message: 'تم تحديث بيانات دخول المطوّر بنجاح.',
          token: freshToken,
          developer: {
            developerId: updated.id,
            email: updated.email,
            fullName: updated.fullName,
            permissionCode: 'developer_admin',
          },
        });
      } catch (error) {
        console.error('Update developer credentials error:', error);
        res.status(500).json({ error: 'تعذر تحديث بيانات دخول المطوّر.' });
      }
    }
  );

  router.get('/api/developer/dashboard', requireDeveloperAuth, async (_req, res) => {
    try {
      await ensureDeveloperSupportSeeded();
      const [summary, methods, configRows, recentLogs] = await Promise.all([
        getDeveloperSupportSummary(),
        db.select().from(developerPaymentMethods).orderBy(developerPaymentMethods.displayOrder),
        db
          .select()
          .from(developerSupportConfig)
          .where(eq(developerSupportConfig.singletonKey, 'default')),
        db
          .select()
          .from(developerAuditLogs)
          .orderBy(desc(developerAuditLogs.createdAt))
          .limit(12),
      ]);

      res.json({
        summary,
        paymentMethods: methods,
        config: configRows[0] || null,
        recentLogs,
      });
    } catch (error) {
      console.error('Developer dashboard fetch error:', error);
      res.status(500).json({ error: 'تعذر تحميل لوحة إدارة المطوّر.' });
    }
  });

  router.get('/api/developer/donations', requireDeveloperAuth, async (req, res) => {
    try {
      const statusFilter = String(req.query['status'] || '').trim();
      const methodFilter = String(req.query['method'] || '').trim();
      const q = String(req.query['q'] || '').trim();

      const conditions = [];
      if (
        statusFilter === 'sent_unverified' ||
        statusFilter === 'confirmed' ||
        statusFilter === 'rejected'
      ) {
        conditions.push(eq(developerDonations.status, statusFilter));
      }
      if (methodFilter) {
        conditions.push(eq(developerDonations.paymentMethodCode, methodFilter));
      }
      if (q) {
        conditions.push(
          or(
            ilike(developerDonations.referenceCode, `%${q}%`),
            ilike(developerDonations.donorName, `%${q}%`),
            ilike(developerDonations.donorNote, `%${q}%`)
          )!
        );
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const rows = await db
        .select({
          id: developerDonations.id,
          referenceCode: developerDonations.referenceCode,
          paymentMethodId: developerDonations.paymentMethodId,
          paymentMethodCode: developerDonations.paymentMethodCode,
          paymentMethodNameAr: developerDonations.paymentMethodNameAr,
          currency: developerDonations.currency,
          amount: developerDonations.amount,
          selectedNetwork: developerDonations.selectedNetwork,
          donorName: developerDonations.donorName,
          isAnonymous: developerDonations.isAnonymous,
          donorNote: developerDonations.donorNote,
          receiptFileName: developerDonations.receiptFileName,
          receiptMimeType: developerDonations.receiptMimeType,
          hasReceipt: sql<boolean>`(${developerDonations.receiptDataBase64} IS NOT NULL)`,
          status: developerDonations.status,
          developerNote: developerDonations.developerNote,
          submittedAt: developerDonations.submittedAt,
          reviewedAt: developerDonations.reviewedAt,
        })
        .from(developerDonations)
        .where(whereClause)
        .orderBy(desc(developerDonations.submittedAt));

      const summary = await getDeveloperSupportSummary();

      res.json({
        donations: rows.map((r) => ({
          ...r,
          statusLabelAr: DONATION_STATUS_LABEL_AR[r.status] || r.status,
        })),
        summary,
      });
    } catch (error) {
      console.error('List developer donations error:', error);
      res.status(500).json({ error: 'تعذر تحميل قائمة إشعارات التبرع.' });
    }
  });

  router.get(
    '/api/developer/donations/:id/receipt',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const id = Number(req.params['id']);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف الإشعار غير صالح.' });
          return;
        }

        const [donation] = await db
          .select({
            id: developerDonations.id,
            referenceCode: developerDonations.referenceCode,
            receiptFileName: developerDonations.receiptFileName,
            receiptMimeType: developerDonations.receiptMimeType,
            receiptDataBase64: developerDonations.receiptDataBase64,
          })
          .from(developerDonations)
          .where(eq(developerDonations.id, id));

        if (!donation || !donation.receiptDataBase64 || !donation.receiptMimeType) {
          res.status(404).json({ error: 'لا يوجد إيصال مرفق لهذا التبرع.' });
          return;
        }

        const buffer = Buffer.from(donation.receiptDataBase64, 'base64');
        res.setHeader('Content-Type', donation.receiptMimeType);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader(
          'Content-Disposition',
          `inline; filename="${encodeURIComponent(donation.receiptFileName || `${donation.referenceCode}`)}"`
        );
        res.send(buffer);
      } catch (error) {
        console.error('Fetch donation receipt error:', error);
        res.status(500).json({ error: 'تعذر تحميل الإيصال المرفق.' });
      }
    }
  );

  router.patch(
    '/api/developer/donations/:id',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const id = Number(req.params['id']);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف الإشعار غير صالح.' });
          return;
        }

        const status = String(req.body?.status || '').trim();
        if (status !== 'sent_unverified' && status !== 'confirmed' && status !== 'rejected') {
          res.status(400).json({ error: 'حالة التبرع المطلوبة غير صالحة.' });
          return;
        }

        const developerNote =
          req.body?.developerNote !== undefined
            ? String(req.body.developerNote || '').trim().slice(0, 400) || null
            : undefined;

        const [existing] = await db
          .select()
          .from(developerDonations)
          .where(eq(developerDonations.id, id));
        if (!existing) {
          res.status(404).json({ error: 'تعذر العثور على إشعار التبرع.' });
          return;
        }

        const [updated] = await db
          .update(developerDonations)
          .set({
            status,
            ...(developerNote !== undefined ? { developerNote } : {}),
            reviewedByDeveloperId: ctx.developerId,
            reviewedAt: new Date(),
          })
          .where(eq(developerDonations.id, id))
          .returning({
            id: developerDonations.id,
            referenceCode: developerDonations.referenceCode,
            status: developerDonations.status,
            developerNote: developerDonations.developerNote,
            reviewedAt: developerDonations.reviewedAt,
          });

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'donation_status_updated',
          entityType: 'developer_donation',
          entityId: existing.referenceCode,
          previousValues: { status: existing.status, developerNote: existing.developerNote },
          newValues: { status: updated.status, developerNote: updated.developerNote },
        });

        const summary = await getDeveloperSupportSummary();
        res.json({
          message: 'تم تحديث حالة إشعار التبرع بنجاح.',
          donation: {
            ...updated,
            statusLabelAr: DONATION_STATUS_LABEL_AR[updated.status] || updated.status,
          },
          summary,
        });
      } catch (error) {
        console.error('Update developer donation status error:', error);
        res.status(500).json({ error: 'تعذر تحديث حالة إشعار التبرع.' });
      }
    }
  );

  router.get('/api/developer/payment-methods', requireDeveloperAuth, async (_req, res) => {
    try {
      await ensureDeveloperSupportSeeded();
      const methods = await db
        .select()
        .from(developerPaymentMethods)
        .orderBy(developerPaymentMethods.displayOrder, developerPaymentMethods.id);
      res.json({ paymentMethods: methods });
    } catch (error) {
      console.error('Fetch developer payment methods error:', error);
      res.status(500).json({ error: 'تعذر تحميل وسائل الدفع.' });
    }
  });

  router.post(
    '/api/developer/payment-methods',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const code = String(req.body?.code || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '');
        const nameAr = String(req.body?.nameAr || '').trim();
        const nameEn = String(req.body?.nameEn || '').trim();
        const currency = String(req.body?.currency || 'MRU').trim().toUpperCase();
        const accountLabelAr = String(req.body?.accountLabelAr || 'رقم الحساب / المحفظة').trim();
        const accountValue = String(req.body?.accountValue || '').trim() || null;
        const accountHolderName = String(req.body?.accountHolderName || '').trim() || null;
        const networks = normalizeNetworksArray(req.body?.networks);
        const instructionsAr = String(req.body?.instructionsAr || '').trim() || null;
        const isEnabled = req.body?.isEnabled !== false;
        const displayOrder = Number.isInteger(Number(req.body?.displayOrder))
          ? Number(req.body.displayOrder)
          : 10;

        if (!code || code.length < 2) {
          res.status(400).json({ error: 'يرجى إدخال معرف برمجي صالح للوسيلة (أحرف إنجليزية).' });
          return;
        }
        if (!nameAr || !nameEn) {
          res.status(400).json({ error: 'يرجى إدخال الاسم العربي والإنجليزي لوسيلة الدفع.' });
          return;
        }
        if (currency !== 'MRU' && currency !== 'USDT') {
          res.status(400).json({ error: 'العملة يجب أن تكون MRU أو USDT.' });
          return;
        }

        const logoCheck = validateLogoInput(req.body?.logoUrl);
        if (!logoCheck.ok) {
          res.status(400).json({ error: logoCheck.error });
          return;
        }

        const [existing] = await db
          .select({ id: developerPaymentMethods.id })
          .from(developerPaymentMethods)
          .where(eq(developerPaymentMethods.code, code));
        if (existing) {
          res.status(409).json({ error: 'يوجد وسيلة دفع مسجلة بنفس المعرف البرمجي.' });
          return;
        }

        const [created] = await db
          .insert(developerPaymentMethods)
          .values({
            code,
            nameAr,
            nameEn,
            currency,
            accountLabelAr,
            accountValue,
            accountHolderName,
            networks,
            instructionsAr,
            logoUrl: logoCheck.value,
            isEnabled,
            displayOrder,
          })
          .returning();

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'payment_method_created',
          entityType: 'developer_payment_method',
          entityId: created.code,
          newValues: {
            nameAr: created.nameAr,
            currency: created.currency,
            isEnabled: created.isEnabled,
          },
        });

        res.status(201).json({ message: 'تمت إضافة وسيلة الدفع بنجاح.', paymentMethod: created });
      } catch (error) {
        console.error('Create payment method error:', error);
        res.status(500).json({ error: 'تعذر إضافة وسيلة الدفع.' });
      }
    }
  );

  router.patch(
    '/api/developer/payment-methods/:id',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const id = Number(req.params['id']);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف وسيلة الدفع غير صالح.' });
          return;
        }

        const [existing] = await db
          .select()
          .from(developerPaymentMethods)
          .where(eq(developerPaymentMethods.id, id));
        if (!existing) {
          res.status(404).json({ error: 'تعذر العثور على وسيلة الدفع.' });
          return;
        }

        const patch: Partial<typeof developerPaymentMethods.$inferInsert> = {
          updatedAt: new Date(),
        };

        if (req.body?.nameAr !== undefined) {
          const val = String(req.body.nameAr || '').trim();
          if (!val) {
            res.status(400).json({ error: 'الاسم العربي مطلوب.' });
            return;
          }
          patch.nameAr = val;
        }
        if (req.body?.nameEn !== undefined) {
          const val = String(req.body.nameEn || '').trim();
          if (!val) {
            res.status(400).json({ error: 'الاسم الإنجليزي مطلوب.' });
            return;
          }
          patch.nameEn = val;
        }
        if (req.body?.currency !== undefined) {
          const curr = String(req.body.currency || '').trim().toUpperCase();
          if (curr !== 'MRU' && curr !== 'USDT') {
            res.status(400).json({ error: 'العملة يجب أن تكون MRU أو USDT.' });
            return;
          }
          patch.currency = curr;
        }
        if (req.body?.accountLabelAr !== undefined) {
          patch.accountLabelAr = String(req.body.accountLabelAr || '').trim() || existing.accountLabelAr;
        }
        if (req.body?.accountValue !== undefined) {
          patch.accountValue = String(req.body.accountValue || '').trim() || null;
        }
        if (req.body?.accountHolderName !== undefined) {
          patch.accountHolderName = String(req.body.accountHolderName || '').trim() || null;
        }
        if (req.body?.networks !== undefined) {
          patch.networks = normalizeNetworksArray(req.body.networks);
        }
        if (req.body?.instructionsAr !== undefined) {
          patch.instructionsAr = String(req.body.instructionsAr || '').trim() || null;
        }
        if (req.body?.isEnabled !== undefined) {
          patch.isEnabled = Boolean(req.body.isEnabled);
        }
        if (req.body?.displayOrder !== undefined && Number.isInteger(Number(req.body.displayOrder))) {
          patch.displayOrder = Number(req.body.displayOrder);
        }
        if (req.body?.logoUrl !== undefined) {
          const logoCheck = validateLogoInput(req.body.logoUrl);
          if (!logoCheck.ok) {
            res.status(400).json({ error: logoCheck.error });
            return;
          }
          patch.logoUrl = logoCheck.value;
        }

        const [updated] = await db
          .update(developerPaymentMethods)
          .set(patch)
          .where(eq(developerPaymentMethods.id, id))
          .returning();

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'payment_method_updated',
          entityType: 'developer_payment_method',
          entityId: existing.code,
          previousValues: {
            accountValue: existing.accountValue,
            networks: existing.networks,
            isEnabled: existing.isEnabled,
          },
          newValues: {
            accountValue: updated.accountValue,
            networks: updated.networks,
            isEnabled: updated.isEnabled,
          },
        });

        res.json({ message: 'تم تحديث بيانات وسيلة الدفع بنجاح.', paymentMethod: updated });
      } catch (error) {
        console.error('Update payment method error:', error);
        res.status(500).json({ error: 'تعذر تحديث وسيلة الدفع.' });
      }
    }
  );

  router.delete(
    '/api/developer/payment-methods/:id',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const id = Number(req.params['id']);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف وسيلة الدفع غير صالح.' });
          return;
        }

        const [existing] = await db
          .select()
          .from(developerPaymentMethods)
          .where(eq(developerPaymentMethods.id, id));
        if (!existing) {
          res.status(404).json({ error: 'وسيلة الدفع غير موجودة.' });
          return;
        }

        const [refCount] = await db
          .select({ total: sql<number>`count(*)::int` })
          .from(developerDonations)
          .where(eq(developerDonations.paymentMethodId, id));

        if (Number(refCount?.total ?? 0) > 0) {
          res.status(409).json({
            error:
              'لا يمكن حذف وسيلة دفع مرتبطة بإشعارات تبرع مسجلة؛ يمكنك تعطيل ظهورها بدلاً من الحذف.',
          });
          return;
        }

        await db.delete(developerPaymentMethods).where(eq(developerPaymentMethods.id, id));

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'payment_method_deleted',
          entityType: 'developer_payment_method',
          entityId: existing.code,
          previousValues: { nameAr: existing.nameAr, code: existing.code },
        });

        res.json({ message: 'تم حذف وسيلة الدفع بنجاح.' });
      } catch (error) {
        console.error('Delete payment method error:', error);
        res.status(500).json({ error: 'تعذر حذف وسيلة الدفع.' });
      }
    }
  );

  router.get('/api/developer/config', requireDeveloperAuth, async (_req, res) => {
    try {
      await ensureDeveloperSupportSeeded();
      const [cfg] = await db
        .select()
        .from(developerSupportConfig)
        .where(eq(developerSupportConfig.singletonKey, 'default'));
      res.json({ config: cfg });
    } catch (error) {
      console.error('Get developer config error:', error);
      res.status(500).json({ error: 'تعذر تحميل إعدادات صفحة الدعم.' });
    }
  });

  router.put(
    '/api/developer/config',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        await ensureDeveloperSupportSeeded();

        const [existing] = await db
          .select()
          .from(developerSupportConfig)
          .where(eq(developerSupportConfig.singletonKey, 'default'));

        const pageTitle = String(req.body?.pageTitle || '').trim();
        const introText = String(req.body?.introText || '').trim();
        const instructionsText = String(req.body?.instructionsText ?? '').trim();

        if (pageTitle.length < 3) {
          res.status(400).json({ error: 'عنوان الصفحة يجب أن يكون 3 أحرف على الأقل.' });
          return;
        }
        if (introText.length < 5) {
          res.status(400).json({ error: 'النص التعريفي يجب أن يكون 5 أحرف على الأقل.' });
          return;
        }

        const suggestedAmountsMru = normalizeAmountArray(
          req.body?.suggestedAmountsMru,
          existing?.suggestedAmountsMru || DEFAULT_SUGGESTED_MRU
        );
        const suggestedAmountsUsdt = normalizeAmountArray(
          req.body?.suggestedAmountsUsdt,
          existing?.suggestedAmountsUsdt || DEFAULT_SUGGESTED_USDT
        );

        const [updated] = await db
          .update(developerSupportConfig)
          .set({
            pageTitle,
            introText,
            instructionsText,
            suggestedAmountsMru,
            suggestedAmountsUsdt,
            updatedByDeveloperId: ctx.developerId,
            updatedAt: new Date(),
          })
          .where(eq(developerSupportConfig.singletonKey, 'default'))
          .returning();

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'support_page_config_updated',
          entityType: 'developer_support_config',
          entityId: 'default',
          previousValues: existing
            ? {
                pageTitle: existing.pageTitle,
                suggestedAmountsMru: existing.suggestedAmountsMru,
                suggestedAmountsUsdt: existing.suggestedAmountsUsdt,
              }
            : null,
          newValues: {
            pageTitle: updated.pageTitle,
            suggestedAmountsMru: updated.suggestedAmountsMru,
            suggestedAmountsUsdt: updated.suggestedAmountsUsdt,
          },
        });

        res.json({ message: 'تم حفظ إعدادات صفحة الدعم بنجاح.', config: updated });
      } catch (error) {
        console.error('Update developer config error:', error);
        res.status(500).json({ error: 'تعذر حفظ إعدادات صفحة الدعم.' });
      }
    }
  );

  router.get(
    '/api/developer/reports/pdf',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const pdfBuffer = await generateDeveloperDonationsPdfBuffer();

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'developer_report_pdf_exported',
          entityType: 'developer_report',
          entityId: 'pdf',
        });

        const dateTag = new Date().toISOString().slice(0, 10);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="ugem-developer-support-${dateTag}.pdf"`
        );
        res.send(pdfBuffer);
      } catch (error) {
        console.error('Developer PDF report error:', error);
        res.status(500).json({ error: 'تعذر إنشاء تقرير PDF لدعم المطوّر.' });
      }
    }
  );

  router.get(
    '/api/developer/reports/excel',
    requireDeveloperAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const ctx = req.developerContext!;
        const xlsxBuffer = await generateDeveloperDonationsExcelBuffer();

        await logDeveloperAudit({
          developerId: ctx.developerId,
          actorEmail: ctx.email,
          actionType: 'developer_report_excel_exported',
          entityType: 'developer_report',
          entityId: 'excel',
        });

        const dateTag = new Date().toISOString().slice(0, 10);
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="ugem-developer-support-${dateTag}.xlsx"`
        );
        res.send(xlsxBuffer);
      } catch (error) {
        console.error('Developer Excel report error:', error);
        res.status(500).json({ error: 'تعذر إنشاء ملف Excel لتقرير المطوّر.' });
      }
    }
  );

  router.get('/api/developer/audit-logs', requireDeveloperAuth, async (_req, res) => {
    try {
      const logs = await db
        .select()
        .from(developerAuditLogs)
        .orderBy(desc(developerAuditLogs.createdAt))
        .limit(150);
      res.json({ logs });
    } catch (error) {
      console.error('Developer audit logs error:', error);
      res.status(500).json({ error: 'تعذر تحميل سجل نشاط المطوّر.' });
    }
  });

  return router;
}
