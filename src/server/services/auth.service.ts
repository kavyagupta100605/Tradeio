import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import {
  type AdminGuardFailure,
  type AdminPermission,
  type AppUserRole,
  evaluateAdminPermission,
  evaluatePasswordChangeSession,
  evaluateSuperAdmin,
  isAdminRole,
} from '@/server/services/rbac';

export { hasAdminPermission, isAdminRole, ALL_ADMIN_PERMISSIONS } from '@/server/services/rbac';
export type { AdminGuardFailure, AdminPermission, AppUserRole } from '@/server/services/rbac';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const BCRYPT_ROUNDS = 12;

export function getSessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME?.trim() || 'mb_session';
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  businessName: string;
  role: AppUserRole;
  permissions: AdminPermission[];
  mustChangePassword: boolean;
  isActive: boolean;
  kycStatus: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
}

export async function createDbSession(userId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const prisma = getPrisma();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export async function deleteDbSessionByRawToken(rawToken: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const prisma = getPrisma();
  const tokenHash = hashSessionToken(rawToken);
  await prisma.session.deleteMany({ where: { tokenHash } });
}

export async function getSessionUserFromCookies(): Promise<SessionUser | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(getSessionCookieName())?.value;
  if (!rawToken) return null;

  const prisma = getPrisma();
  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: { kycProfile: true },
      },
    },
  });

  if (!session || session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    displayName: session.user.displayName,
    businessName: session.user.businessName,
    role: session.user.role,
    permissions: session.user.permissions,
    mustChangePassword: session.user.mustChangePassword,
    isActive: session.user.isActive,
    kycStatus: session.user.kycProfile?.status ?? 'NOT_SUBMITTED',
  };
}

export async function getRawSessionTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(getSessionCookieName())?.value ?? null;
}

export type AdminGuardResult = { ok: true; user: SessionUser } | AdminGuardFailure;

export async function requireAdminSession(): Promise<SessionUser | null> {
  const user = await getSessionUserFromCookies();
  if (!user || !user.isActive || !isAdminRole(user.role)) {
    return null;
  }
  return user;
}

export async function requireAdminPermission(
  permission: AdminPermission
): Promise<AdminGuardResult> {
  const user = await getSessionUserFromCookies();
  const check = evaluateAdminPermission(user, permission);
  if (!check.ok) return check;
  return { ok: true, user: user! };
}

export async function requireSuperAdmin(): Promise<AdminGuardResult> {
  const user = await getSessionUserFromCookies();
  const check = evaluateSuperAdmin(user);
  if (!check.ok) return check;
  return { ok: true, user: user! };
}

export async function requirePasswordChangeSession(): Promise<AdminGuardResult> {
  const user = await getSessionUserFromCookies();
  const check = evaluatePasswordChangeSession(user);
  if (!check.ok) return check;
  return { ok: true, user: user! };
}

export function buildSessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires: expiresAt,
  };
}
