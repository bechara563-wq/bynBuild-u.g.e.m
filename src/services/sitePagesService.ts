import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { siteContactInfo, sitePages, type SitePageSectionData } from '../db/schema.ts';
import {
  DEFAULT_CONTACT_INFO,
  DEFAULT_INSTITUTIONAL_PAGES,
  getInstitutionalRoutePath,
  isInstitutionalPageSlug,
} from '../data/institutionalPagesDefaults.ts';
import type {
  InstitutionalPageSlug,
  SiteContactInfoDto,
  SitePageDto,
  SitePageSection,
  SitePageSectionKind,
  SitePageSummaryDto,
} from '../types/index.ts';

const ALLOWED_TONES = new Set(['emerald', 'gold', 'teal', 'sky', 'violet', 'crimson', 'neutral']);
const ALLOWED_KINDS = new Set<SitePageSectionKind>(['article', 'card', 'faq', 'pillar', 'highlight']);

export function sanitizeOptionalUrl(raw: unknown): { value: string | null; valid: boolean } {
  if (raw === null || raw === undefined) return { value: null, valid: true };
  const text = String(raw).trim();
  if (!text) return { value: null, valid: true };
  try {
    const parsed = new URL(text);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { value: null, valid: false };
    }
    return { value: parsed.toString(), valid: true };
  } catch {
    return { value: null, valid: false };
  }
}

export function sanitizeOptionalText(raw: unknown, maxLength: number): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

export function sanitizeSections(raw: unknown): SitePageSection[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length > 40) return null;

  const cleaned: SitePageSection[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const heading = String(obj.heading || '').trim().slice(0, 220);
    const body = String(obj.body || '').trim().slice(0, 4000);
    if (!heading && !body) continue;

    const rawKind = String(obj.kind || 'article') as SitePageSectionKind;
    const kind: SitePageSectionKind = ALLOWED_KINDS.has(rawKind) ? rawKind : 'article';

    const items: string[] = Array.isArray(obj.items)
      ? obj.items
          .map((line) => String(line || '').trim().slice(0, 600))
          .filter(Boolean)
          .slice(0, 25)
      : [];

    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim().slice(0, 64)
        : `sec-${i + 1}-${Date.now()}`;

    cleaned.push({
      id,
      heading: heading || 'قسم',
      body,
      kind,
      ...(items.length > 0 ? { items } : {}),
    });
  }
  return cleaned;
}

let seedInFlight: Promise<void> | null = null;

export async function ensureInstitutionalPagesSeeded(): Promise<void> {
  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    try {
      const existingPages = await db
        .select({ slug: sitePages.slug })
        .from(sitePages);
      const existingSet = new Set(existingPages.map((p) => p.slug));

      const missing = DEFAULT_INSTITUTIONAL_PAGES.filter((p) => !existingSet.has(p.slug));
      for (const page of missing) {
        await db
          .insert(sitePages)
          .values({
            slug: page.slug,
            titleAr: page.titleAr,
            subtitleAr: page.subtitleAr,
            heroSummaryAr: page.heroSummaryAr,
            iconKey: page.iconKey,
            tone: page.tone,
            sectionsJson: page.sections as SitePageSectionData[],
            closingNoteAr: page.closingNoteAr,
            isPublished: page.isPublished,
            showInNav: page.showInNav,
            showInFooter: page.showInFooter,
            displayOrder: page.displayOrder,
          })
          .onConflictDoNothing({ target: sitePages.slug });
      }

      await db
        .insert(siteContactInfo)
        .values({
          singletonKey: 'default',
          organizationNameAr: DEFAULT_CONTACT_INFO.organizationNameAr,
          facultyOfficeAr: DEFAULT_CONTACT_INFO.facultyOfficeAr,
          email: DEFAULT_CONTACT_INFO.email,
          phone: DEFAULT_CONTACT_INFO.phone,
          whatsapp: DEFAULT_CONTACT_INFO.whatsapp,
          addressAr: DEFAULT_CONTACT_INFO.addressAr,
          workingHoursAr: DEFAULT_CONTACT_INFO.workingHoursAr,
          facebookUrl: DEFAULT_CONTACT_INFO.facebookUrl,
          instagramUrl: DEFAULT_CONTACT_INFO.instagramUrl,
          telegramUrl: DEFAULT_CONTACT_INFO.telegramUrl,
          xUrl: DEFAULT_CONTACT_INFO.xUrl,
          additionalNoteAr: DEFAULT_CONTACT_INFO.additionalNoteAr,
        })
        .onConflictDoNothing({ target: siteContactInfo.singletonKey });
    } finally {
      seedInFlight = null;
    }
  })();

  return seedInFlight;
}

function normalizeTone(
  raw: string
): 'emerald' | 'gold' | 'teal' | 'sky' | 'violet' | 'crimson' | 'neutral' {
  return ALLOWED_TONES.has(raw)
    ? (raw as 'emerald' | 'gold' | 'teal' | 'sky' | 'violet' | 'crimson' | 'neutral')
    : 'emerald';
}

export function mapSitePageRow(row: typeof sitePages.$inferSelect): SitePageDto | null {
  if (!isInstitutionalPageSlug(row.slug)) return null;
  const slug = row.slug as InstitutionalPageSlug;
  return {
    id: row.id,
    slug,
    routePath: getInstitutionalRoutePath(slug),
    titleAr: row.titleAr,
    subtitleAr: row.subtitleAr,
    heroSummaryAr: row.heroSummaryAr,
    iconKey: row.iconKey,
    tone: normalizeTone(row.tone),
    sections: Array.isArray(row.sectionsJson) ? row.sectionsJson : [],
    closingNoteAr: row.closingNoteAr || null,
    isPublished: row.isPublished,
    showInNav: row.showInNav,
    showInFooter: row.showInFooter,
    displayOrder: row.displayOrder,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapSitePageSummaryRow(
  row: typeof sitePages.$inferSelect
): SitePageSummaryDto | null {
  if (!isInstitutionalPageSlug(row.slug)) return null;
  const slug = row.slug as InstitutionalPageSlug;
  return {
    slug,
    routePath: getInstitutionalRoutePath(slug),
    titleAr: row.titleAr,
    subtitleAr: row.subtitleAr,
    iconKey: row.iconKey,
    tone: normalizeTone(row.tone),
    isPublished: row.isPublished,
    showInNav: row.showInNav,
    showInFooter: row.showInFooter,
    displayOrder: row.displayOrder,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapContactInfoRow(
  row: typeof siteContactInfo.$inferSelect
): SiteContactInfoDto {
  return {
    organizationNameAr: row.organizationNameAr,
    facultyOfficeAr: row.facultyOfficeAr,
    email: row.email || null,
    phone: row.phone || null,
    whatsapp: row.whatsapp || null,
    addressAr: row.addressAr || null,
    workingHoursAr: row.workingHoursAr || null,
    facebookUrl: row.facebookUrl || null,
    instagramUrl: row.instagramUrl || null,
    telegramUrl: row.telegramUrl || null,
    xUrl: row.xUrl || null,
    additionalNoteAr: row.additionalNoteAr || null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getAllSitePagesRows() {
  await ensureInstitutionalPagesSeeded();
  return db.select().from(sitePages).orderBy(asc(sitePages.displayOrder), asc(sitePages.id));
}

export async function getContactInfoRow() {
  await ensureInstitutionalPagesSeeded();
  const [row] = await db
    .select()
    .from(siteContactInfo)
    .where(eq(siteContactInfo.singletonKey, 'default'));
  return row || null;
}
