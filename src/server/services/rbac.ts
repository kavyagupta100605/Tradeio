export type AppUserRole = 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN';

export type AdminPermission = 'DASHBOARD' | 'KYC' | 'CUSTOMERS' | 'PRODUCTS' | 'ORDERS';

export const ALL_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  'DASHBOARD',
  'KYC',
  'CUSTOMERS',
  'PRODUCTS',
  'ORDERS',
];

export interface AdminGuardSubject {
  role: AppUserRole;
  permissions: readonly AdminPermission[];
  mustChangePassword: boolean;
  isActive: boolean;
}

export type AdminGuardFailure = {
  ok: false;
  status: 401 | 403;
  error: 'UNAUTHORIZED' | 'FORBIDDEN' | 'PASSWORD_CHANGE_REQUIRED';
  message: string;
};

export function isAdminRole(role: string | null | undefined): role is 'ADMIN' | 'SUPER_ADMIN' {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

export function hasAdminPermission(
  user: Pick<AdminGuardSubject, 'role' | 'permissions' | 'isActive'>,
  permission: AdminPermission
): boolean {
  if (!user.isActive) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'ADMIN') return user.permissions.includes(permission);
  return false;
}

export function evaluateAdminPermission(
  user: AdminGuardSubject | null,
  permission: AdminPermission
): { ok: true } | AdminGuardFailure {
  if (!user || !user.isActive) {
    return { ok: false, status: 401, error: 'UNAUTHORIZED', message: 'Authentication required.' };
  }
  if (!isAdminRole(user.role)) {
    return { ok: false, status: 403, error: 'FORBIDDEN', message: 'Admin access required.' };
  }
  if (user.mustChangePassword) {
    return {
      ok: false,
      status: 403,
      error: 'PASSWORD_CHANGE_REQUIRED',
      message: 'You must change your temporary password before accessing admin modules.',
    };
  }
  if (!hasAdminPermission(user, permission)) {
    return {
      ok: false,
      status: 403,
      error: 'FORBIDDEN',
      message: `Missing required permission: ${permission}.`,
    };
  }
  return { ok: true };
}

export function evaluateSuperAdmin(
  user: AdminGuardSubject | null
): { ok: true } | AdminGuardFailure {
  if (!user || !user.isActive) {
    return { ok: false, status: 401, error: 'UNAUTHORIZED', message: 'Authentication required.' };
  }
  if (user.role !== 'SUPER_ADMIN') {
    return { ok: false, status: 403, error: 'FORBIDDEN', message: 'Super Admin access required.' };
  }
  if (user.mustChangePassword) {
    return {
      ok: false,
      status: 403,
      error: 'PASSWORD_CHANGE_REQUIRED',
      message: 'You must change your temporary password before accessing admin modules.',
    };
  }
  return { ok: true };
}

export function evaluatePasswordChangeSession(
  user: AdminGuardSubject | null
): { ok: true } | AdminGuardFailure {
  if (!user || !user.isActive) {
    return { ok: false, status: 401, error: 'UNAUTHORIZED', message: 'Authentication required.' };
  }
  if (!isAdminRole(user.role)) {
    return { ok: false, status: 403, error: 'FORBIDDEN', message: 'Admin access required.' };
  }
  return { ok: true };
}
