import express from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { auditLogs, siteContactInfo, sitePages } from '../db/schema.ts';
import {
  DEFAULT_INSTITUTIONAL_PAGES,
  isInstitutionalPageSlug,
} from '../data/institutionalPagesDefaults.ts';
import {
  requireAdminAuth,
  requireSuperAdmin,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  ensureInstitutionalPagesSeeded,
  getAllSitePagesRows,
  getContactInfoRow,
  mapContactInfoRow,
  mapSitePageRow,
  mapSitePageSummaryRow,
  sanitizeOptionalText,
  sanitizeOptionalUrl,
  sanitizeSections,
} from '../services/sitePagesService.ts';
import type { SiteContactInfoDto, SitePageDto, SitePageSummaryDto } from '../types/index.ts';
import { publicCache } from '../services/memoryCache.ts';

const PUBLIC_PAGES_CACHE_KEY = 'public:site_pages:list';
const PUBLIC_PAGE_CACHE_PREFIX = 'public:site_pages:item:';
const PUBLIC_PAGES_TTL_MS = 60_000;

function invalidatePublicPagesCache(slug?: string): void {
  publicCache.invalidate(PUBLIC_PAGES_CACHE_KEY);
  if (slug) {
    publicCache.invalidate(`${PUBLIC_PAGE_CACHE_PREFIX}${slug}`);
  } else {
    publicCache.invalidatePrefix(PUBLIC_PAGE_CACHE_PREFIX);
  }
}

const ALLOWED_TONES = new Set(['emerald', 'gold', 'teal', 'sky', 'violet', 'crimson', 'neutral']);

export function createSitePagesRouter(): express.Router {
  const router = express.Router();

  // =========================================================
  // PUBLIC READ-ONLY ENDPOINTS (NO LOGIN REQUIRED)
  // =========================================================

  router.get('/api/pages', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      const cached = publicCache.get<{
        pages: SitePageSummaryDto[];
        contactInfo: SiteContactInfoDto | null;
      }>(PUBLIC_PAGES_CACHE_KEY);
      if (cached) {
        res.json(cached);
        return;
      }

      const [pageRows, contactRow] = await Promise.all([
        getAllSitePagesRows(),
        getContactInfoRow(),
      ]);

      const pages: SitePageSummaryDto[] = pageRows
        .filter((row) => row.isPublished)
        .map(mapSitePageSummaryRow)
        .filter((p): p is SitePageSummaryDto => p !== null);

      const contactInfo: SiteContactInfoDto | null = contactRow
        ? mapContactInfoRow(contactRow)
        : null;

      const payload = { pages, contactInfo };
      publicCache.set(PUBLIC_PAGES_CACHE_KEY, payload, PUBLIC_PAGES_TTL_MS);
      res.json(payload);
    } catch (error) {
      console.error('Failed to load public site pages:', error);
      res.status(500).json({ error: 'تعذر تحميل قائمة الصفحات التعريفية.' });
    }
  });

  router.get('/api/pages/:slug', async (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim().toLowerCase();
      if (!isInstitutionalPageSlug(slug)) {
        res.status(404).json({ error: 'الصفحة المطلوبة غير موجودة.' });
        return;
      }

      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      const cacheKey = `${PUBLIC_PAGE_CACHE_PREFIX}${slug}`;
      const cached = publicCache.get<{
        page: SitePageDto | null;
        contactInfo: SiteContactInfoDto | null;
      }>(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      await ensureInstitutionalPagesSeeded();

      const [row] = await db.select().from(sitePages).where(eq(sitePages.slug, slug));
      if (!row || !row.isPublished) {
        res.status(404).json({
          code: 'PAGE_HIDDEN',
          error: 'هذه الصفحة غير متاحة حالياً للعرض العام.',
        });
        return;
      }

      const page = mapSitePageRow(row);
      const contactRow = slug === 'contact' ? await getContactInfoRow() : null;
      const payload = {
        page,
        contactInfo: contactRow ? mapContactInfoRow(contactRow) : null,
      };
      publicCache.set(cacheKey, payload, PUBLIC_PAGES_TTL_MS);

      res.json(payload);
    } catch (error) {
      console.error('Failed to load public site page:', error);
      res.status(500).json({ error: 'تعذر تحميل محتوى الصفحة حالياً.' });
    }
  });

  // =========================================================
  // SUPER ADMIN (PRESIDENT) PAGE MANAGEMENT ENDPOINTS
  // =========================================================

  router.get(
    '/api/admin/pages',
    requireAdminAuth,
    requireSuperAdmin,
    async (_req: AuthenticatedRequest, res) => {
      try {
        const [pageRows, contactRow] = await Promise.all([
          getAllSitePagesRows(),
          getContactInfoRow(),
        ]);

        const pages: SitePageDto[] = pageRows
          .map(mapSitePageRow)
          .filter((p): p is SitePageDto => p !== null);

        res.json({
          pages,
          contactInfo: contactRow ? mapContactInfoRow(contactRow) : null,
        });
      } catch (error) {
        console.error('Failed to fetch admin site pages:', error);
        res.status(500).json({ error: 'تعذر تحميل الصفحات للإدارة.' });
      }
    }
  );

  router.put(
    '/api/admin/pages/:slug',
    requireAdminAuth,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const slug = String(req.params.slug || '').trim().toLowerCase();
        if (!isInstitutionalPageSlug(slug)) {
          res.status(404).json({ error: 'الصفحة المحددة غير صالحة.' });
          return;
        }

        await ensureInstitutionalPagesSeeded();

        const [existing] = await db.select().from(sitePages).where(eq(sitePages.slug, slug));
        if (!existing) {
          res.status(404).json({ error: 'تعذر العثور على الصفحة.' });
          return;
        }

        const titleAr = String(req.body?.titleAr ?? existing.titleAr).trim().slice(0, 140);
        const subtitleAr = String(req.body?.subtitleAr ?? existing.subtitleAr).trim().slice(0, 260);
        const heroSummaryAr = String(req.body?.heroSummaryAr ?? existing.heroSummaryAr)
          .trim()
          .slice(0, 1200);
        const closingNoteAr =
          req.body?.closingNoteAr !== undefined
            ? sanitizeOptionalText(req.body.closingNoteAr, 600)
            : existing.closingNoteAr;

        if (!titleAr) {
          res.status(400).json({ error: 'عنوان الصفحة مطلوب ولا يمكن تركه فارغاً.' });
          return;
        }

        const rawSections =
          req.body?.sections !== undefined ? sanitizeSections(req.body.sections) : existing.sectionsJson;
        if (rawSections === null) {
          res.status(400).json({ error: 'صيغة أقسام الصفحة غير صالحة (الحد الأقصى 40 قسماً).' });
          return;
        }

        const rawTone = String(req.body?.tone ?? existing.tone).trim();
        const tone = ALLOWED_TONES.has(rawTone) ? rawTone : existing.tone;

        const isPublished =
          typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : existing.isPublished;
        const showInNav =
          typeof req.body?.showInNav === 'boolean' ? req.body.showInNav : existing.showInNav;
        const showInFooter =
          typeof req.body?.showInFooter === 'boolean'
            ? req.body.showInFooter
            : existing.showInFooter;

        const rawOrder = Number(req.body?.displayOrder ?? existing.displayOrder);
        const displayOrder =
          Number.isInteger(rawOrder) && rawOrder >= 1 && rawOrder <= 50
            ? rawOrder
            : existing.displayOrder;

        const ctx = req.adminContext!;

        const [updated] = await db.transaction(async (tx) => {
          const rows = await tx
            .update(sitePages)
            .set({
              titleAr,
              subtitleAr: subtitleAr || existing.subtitleAr,
              heroSummaryAr: heroSummaryAr || existing.heroSummaryAr,
              closingNoteAr,
              sectionsJson: rawSections,
              tone,
              isPublished,
              showInNav,
              showInFooter,
              displayOrder,
              updatedByAdminId: ctx.adminId,
              updatedAt: new Date(),
            })
            .where(eq(sitePages.id, existing.id))
            .returning();

          await tx.insert(auditLogs).values({
            actorProfileId: ctx.profileId,
            actorName: ctx.fullName,
            actionType: 'site_page_updated',
            entityType: 'site_page',
            entityId: slug,
            previousValues: {
              titleAr: existing.titleAr,
              isPublished: existing.isPublished,
              showInNav: existing.showInNav,
              showInFooter: existing.showInFooter,
            },
            newValues: {
              titleAr,
              isPublished,
              showInNav,
              showInFooter,
              sectionsCount: rawSections.length,
            },
          });

          return rows;
        });

        invalidatePublicPagesCache(slug);
        res.json({
          message: 'تم حفظ ونشر تعديلات الصفحة بنجاح.',
          page: mapSitePageRow(updated),
        });
      } catch (error) {
        console.error('Failed to update site page:', error);
        res.status(500).json({ error: 'تعذر حفظ تعديلات الصفحة حالياً.' });
      }
    }
  );

  router.patch(
    '/api/admin/pages/:slug/visibility',
    requireAdminAuth,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const slug = String(req.params.slug || '').trim().toLowerCase();
        if (!isInstitutionalPageSlug(slug)) {
          res.status(404).json({ error: 'الصفحة المحددة غير صالحة.' });
          return;
        }

        await ensureInstitutionalPagesSeeded();

        const [existing] = await db.select().from(sitePages).where(eq(sitePages.slug, slug));
        if (!existing) {
          res.status(404).json({ error: 'تعذر العثور على الصفحة.' });
          return;
        }

        const isPublished =
          typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : existing.isPublished;
        const showInNav =
          typeof req.body?.showInNav === 'boolean' ? req.body.showInNav : existing.showInNav;
        const showInFooter =
          typeof req.body?.showInFooter === 'boolean'
            ? req.body.showInFooter
            : existing.showInFooter;

        const ctx = req.adminContext!;

        const [updated] = await db.transaction(async (tx) => {
          const rows = await tx
            .update(sitePages)
            .set({
              isPublished,
              showInNav,
              showInFooter,
              updatedByAdminId: ctx.adminId,
              updatedAt: new Date(),
            })
            .where(eq(sitePages.id, existing.id))
            .returning();

          await tx.insert(auditLogs).values({
            actorProfileId: ctx.profileId,
            actorName: ctx.fullName,
            actionType: 'site_page_visibility_changed',
            entityType: 'site_page',
            entityId: slug,
            previousValues: {
              isPublished: existing.isPublished,
              showInNav: existing.showInNav,
              showInFooter: existing.showInFooter,
            },
            newValues: { isPublished, showInNav, showInFooter },
          });

          return rows;
        });

        invalidatePublicPagesCache(slug);
        res.json({
          message: isPublished ? 'تم إظهار الصفحة للزوار.' : 'تم إخفاء الصفحة عن الزوار.',
          page: mapSitePageRow(updated),
        });
      } catch (error) {
        console.error('Failed to update page visibility:', error);
        res.status(500).json({ error: 'تعذر تحديث حالة إظهار الصفحة.' });
      }
    }
  );

  router.post(
    '/api/admin/pages/:slug/reset',
    requireAdminAuth,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const slug = String(req.params.slug || '').trim().toLowerCase();
        if (!isInstitutionalPageSlug(slug)) {
          res.status(404).json({ error: 'الصفحة المحددة غير صالحة.' });
          return;
        }

        const def = DEFAULT_INSTITUTIONAL_PAGES.find((p) => p.slug === slug);
        if (!def) {
          res.status(404).json({ error: 'المحتوى الافتراضي غير متوفر.' });
          return;
        }

        await ensureInstitutionalPagesSeeded();
        const ctx = req.adminContext!;

        const [updated] = await db.transaction(async (tx) => {
          const rows = await tx
            .update(sitePages)
            .set({
              titleAr: def.titleAr,
              subtitleAr: def.subtitleAr,
              heroSummaryAr: def.heroSummaryAr,
              closingNoteAr: def.closingNoteAr,
              sectionsJson: def.sections,
              tone: def.tone,
              updatedByAdminId: ctx.adminId,
              updatedAt: new Date(),
            })
            .where(eq(sitePages.slug, slug))
            .returning();

          await tx.insert(auditLogs).values({
            actorProfileId: ctx.profileId,
            actorName: ctx.fullName,
            actionType: 'site_page_reset_default',
            entityType: 'site_page',
            entityId: slug,
            previousValues: null,
            newValues: { titleAr: def.titleAr },
          });

          return rows;
        });

        invalidatePublicPagesCache(slug);
        res.json({
          message: 'تمت استعادة النص الرسمي الافتراضي لهذه الصفحة.',
          page: mapSitePageRow(updated),
        });
      } catch (error) {
        console.error('Failed to reset site page:', error);
        res.status(500).json({ error: 'تعذر استعادة النص الافتراضي.' });
      }
    }
  );

  router.put(
    '/api/admin/contact-info',
    requireAdminAuth,
    requireSuperAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        await ensureInstitutionalPagesSeeded();

        const [existing] = await db
          .select()
          .from(siteContactInfo)
          .where(eq(siteContactInfo.singletonKey, 'default'));

        const organizationNameAr =
          sanitizeOptionalText(req.body?.organizationNameAr, 160) ||
          existing?.organizationNameAr ||
          'الاتحاد العام للطلبة الموريتانيين (U.G.E.M)';
        const facultyOfficeAr =
          sanitizeOptionalText(req.body?.facultyOfficeAr, 160) ||
          existing?.facultyOfficeAr ||
          'قسم كلية الآداب والعلوم الإنسانية (FLSH)';
        const email = sanitizeOptionalText(req.body?.email, 160);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صحيحة.' });
          return;
        }

        const phone = sanitizeOptionalText(req.body?.phone, 60);
        const whatsapp = sanitizeOptionalText(req.body?.whatsapp, 60);
        const addressAr = sanitizeOptionalText(req.body?.addressAr, 300);
        const workingHoursAr = sanitizeOptionalText(req.body?.workingHoursAr, 240);
        const additionalNoteAr = sanitizeOptionalText(req.body?.additionalNoteAr, 600);

        const fb = sanitizeOptionalUrl(req.body?.facebookUrl);
        const ig = sanitizeOptionalUrl(req.body?.instagramUrl);
        const tg = sanitizeOptionalUrl(req.body?.telegramUrl);
        const xUrl = sanitizeOptionalUrl(req.body?.xUrl);

        if (!fb.valid || !ig.valid || !tg.valid || !xUrl.valid) {
          res.status(400).json({
            error: 'يرجى التأكد من أن روابط التواصل الاجتماعي تبدأ بـ https:// أو http:// فقط.',
          });
          return;
        }

        const ctx = req.adminContext!;

        const [updated] = await db.transaction(async (tx) => {
          const rows = await tx
            .update(siteContactInfo)
            .set({
              organizationNameAr,
              facultyOfficeAr,
              email,
              phone,
              whatsapp,
              addressAr,
              workingHoursAr,
              facebookUrl: fb.value,
              instagramUrl: ig.value,
              telegramUrl: tg.value,
              xUrl: xUrl.value,
              additionalNoteAr,
              updatedByAdminId: ctx.adminId,
              updatedAt: new Date(),
            })
            .where(eq(siteContactInfo.singletonKey, 'default'))
            .returning();

          await tx.insert(auditLogs).values({
            actorProfileId: ctx.profileId,
            actorName: ctx.fullName,
            actionType: 'site_contact_info_updated',
            entityType: 'site_contact_info',
            entityId: 'default',
            previousValues: existing
              ? { email: existing.email, phone: existing.phone, whatsapp: existing.whatsapp }
              : null,
            newValues: { email, phone, whatsapp, addressAr },
          });

          return rows;
        });

        invalidatePublicPagesCache('contact');
        res.json({
          message: 'تم حفظ ونشر معلومات التواصل الرسمية بنجاح.',
          contactInfo: mapContactInfoRow(updated),
        });
      } catch (error) {
        console.error('Failed to update contact info:', error);
        res.status(500).json({ error: 'تعذر حفظ معلومات التواصل حالياً.' });
      }
    }
  );

  return router;
}
