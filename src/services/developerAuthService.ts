import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { developerAccounts } from '../db/schema.ts';

const FALLBACK_DEVELOPER_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_PREFIX = 'ugem_dev.';
const BCRYPT_ROUNDS = 12;

function getDeveloperSigningSecret(): string {
  return process.env['DEVELOPER_SESSION_SECRET']?.trim() || FALLBACK_DEVELOPER_SECRET;
}

export async function hashDeveloperPassword(rawPassword: string): Promise<string> {
  return bcrypt.hash(rawPassword, BCRYPT_ROUNDS);
}

export async function verifyDeveloperPassword(
  rawPassword: string,
  passwordHash: string
): Promise<boolean> {
  if (!rawPassword || !passwordHash) return false;
  try {
    return await bcrypt.compare(rawPassword, passwordHash);
  } catch {
    return false;
  }
}

export interface DeveloperTokenPayload {
  developerId: number;
  email: string;
  permission: 'developer_admin';
  tokenVersion: number;
  exp: number;
}

export function isDeveloperSessionToken(token: string): boolean {
  return token.startsWith(TOKEN_PREFIX);
}

export function signDeveloperSessionToken(
  developerId: number,
  email: string,
  tokenVersion: number
): string {
  const payload: DeveloperTokenPayload = {
    developerId,
    email,
    permission: 'developer_admin',
    tokenVersion,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getDeveloperSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${TOKEN_PREFIX}${encoded}.${sig}`;
}

export function verifyDeveloperSessionToken(token: string): DeveloperTokenPayload | null {
  if (!token.startsWith(TOKEN_PREFIX)) return null;
  const body = token.slice(TOKEN_PREFIX.length);
  const parts = body.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getDeveloperSigningSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(providedSig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as DeveloperTokenPayload;

    if (
      decoded.permission !== 'developer_admin' ||
      !Number.isInteger(decoded.developerId) ||
      typeof decoded.email !== 'string' ||
      !Number.isInteger(decoded.tokenVersion) ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const attemptBuckets = new Map<string, RateBucket>();
const MAX_ATTEMPTS = 6;
const WINDOW_MS = 15 * 60 * 1000;

export function checkDeveloperLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const bucket = attemptBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    attemptBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetDeveloperLoginRateLimit(key: string): void {
  attemptBuckets.delete(key);
}

/**
 * If server-side env vars DEVELOPER_ADMIN_EMAIL & DEVELOPER_ADMIN_PASSWORD are provided,
 * ensure a matching bcrypt-hashed developer account exists in developer_accounts.
 * Never invents or seeds any static fallback password in code or GitHub.
 */
export async function syncEnvDeveloperAccountIfConfigured(): Promise<void> {
  const envEmail = process.env['DEVELOPER_ADMIN_EMAIL']?.trim().toLowerCase();
  const envPassword = process.env['DEVELOPER_ADMIN_PASSWORD']?.trim();
  if (!envEmail || !envPassword || envPassword.length < 8) {
    return;
  }

  const existingRows = await db.select().from(developerAccounts);
  if (existingRows.length > 0) {
    return;
  }

  const passwordHash = await hashDeveloperPassword(envPassword);
  await db
    .insert(developerAccounts)
    .values({
      email: envEmail,
      fullName: 'مطوّر منصة U.G.E.M',
      passwordHash,
      permissionCode: 'developer_admin',
      tokenVersion: 1,
      isActive: true,
    })
    .onConflictDoNothing({ target: developerAccounts.email });
}

export async function getDeveloperAuthStatus(): Promise<{
  initialized: boolean;
  envManaged: boolean;
}> {
  await syncEnvDeveloperAccountIfConfigured();
  const envEmail = process.env['DEVELOPER_ADMIN_EMAIL']?.trim();
  const envPassword = process.env['DEVELOPER_ADMIN_PASSWORD']?.trim();
  const envManaged = Boolean(envEmail && envPassword && envPassword.length >= 8);

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(developerAccounts);
  return {
    initialized: Number(countRow?.total ?? 0) > 0,
    envManaged,
  };
}

export async function findActiveDeveloperByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const [account] = await db
    .select()
    .from(developerAccounts)
    .where(eq(developerAccounts.email, normalized));
  return account ?? null;
}
