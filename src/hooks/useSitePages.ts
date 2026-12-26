import { useEffect, useState } from 'react';
import { buildFallbackPageSummaries } from '../data/institutionalPagesDefaults';
import type { SiteContactInfoDto, SitePageSummaryDto } from '../types';

interface SitePagesCachePayload {
  pages: SitePageSummaryDto[];
  contactInfo: SiteContactInfoDto | null;
  fetchedAt: number;
}

const CACHE_TTL_MS = 60_000;
let memoryCache: SitePagesCachePayload | null = null;
let inflightPromise: Promise<SitePagesCachePayload | null> | null = null;
const subscribers = new Set<(payload: SitePagesCachePayload) => void>();

export function invalidateSitePagesCache() {
  memoryCache = null;
}

export async function refreshSitePagesCache(): Promise<SitePagesCachePayload | null> {
  try {
    const res = await fetch('/api/pages');
    if (!res.ok) return null;
    const json = await res.json();
    if (!Array.isArray(json.pages)) return null;
    const payload: SitePagesCachePayload = {
      pages: json.pages as SitePageSummaryDto[],
      contactInfo: (json.contactInfo as SiteContactInfoDto) || null,
      fetchedAt: Date.now(),
    };
    memoryCache = payload;
    subscribers.forEach((cb) => cb(payload));
    return payload;
  } catch {
    return null;
  }
}

export function useSitePages() {
  const [pages, setPages] = useState<SitePageSummaryDto[]>(
    () => memoryCache?.pages || buildFallbackPageSummaries()
  );
  const [contactInfo, setContactInfo] = useState<SiteContactInfoDto | null>(
    () => memoryCache?.contactInfo || null
  );

  useEffect(() => {
    const handleUpdate = (payload: SitePagesCachePayload) => {
      setPages(payload.pages);
      setContactInfo(payload.contactInfo);
    };
    subscribers.add(handleUpdate);

    const isStale = !memoryCache || Date.now() - memoryCache.fetchedAt > CACHE_TTL_MS;
    if (isStale) {
      if (!inflightPromise) {
        inflightPromise = refreshSitePagesCache().finally(() => {
          inflightPromise = null;
        });
      }
      void inflightPromise;
    }

    return () => {
      subscribers.delete(handleUpdate);
    };
  }, []);

  const navPages = pages.filter((p) => p.isPublished && p.showInNav);
  const footerPages = pages.filter((p) => p.isPublished && p.showInFooter);

  return { pages, navPages, footerPages, contactInfo };
}
