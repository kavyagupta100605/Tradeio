'use client';

import * as React from 'react';
import { KeyRound, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, Input, LoadingState } from '@/components/ui';
import { ALL_ADMIN_PERMISSIONS, type AdminPermission } from '@/server/services/rbac';

interface TeamMember {
  id: string;
  email: string;
  displayName: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
  permissions: AdminPermission[];
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  actorId: string;
  targetUserId: string | null;
  action: string;
  beforeJson: string | null;
  afterJson: string | null;
  createdAt: string;
}

interface LinkStatusBanner {
  title: string;
  email: string;
  emailSent: boolean;
  emailReason: string | null;
}

const PERMISSION_LABELS: Record<AdminPermission, string> = {
  DASHBOARD: 'Dashboard',
  KYC: 'KYC Review',
  CUSTOMERS: 'Customers',
  PRODUCTS: 'Products',
  ORDERS: 'Orders',
};

export default function AdminTeamClient({ currentUserId }: { currentUserId: string }) {
  const [members, setMembers] = React.useState<TeamMember[]>([]);
  const [logs, setLogs] = React.useState<AuditLogRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [linkBanner, setLinkBanner] = React.useState<LinkStatusBanner | null>(null);

  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [newPermissions, setNewPermissions] = React.useState<AdminPermission[]>(['DASHBOARD']);
  const [creating, setCreating] = React.useState(false);

  const loadTeam = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/team', { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as {
        data: { members: TeamMember[]; logs: AuditLogRow[] };
      };
      setMembers(payload.data.members ?? []);
      setLogs(payload.data.logs ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const toggleNewPermission = (perm: AdminPermission) => {
    setNewPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLinkBanner(null);
    setCreating(true);
    const res = await fetch('/api/admin/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName,
        email,
        permissions: newPermissions,
      }),
    });
    setCreating(false);

    const payload = (await res.json().catch(() => null)) as {
      message?: string;
      data?: TeamMember;
      emailSent?: boolean;
      emailReason?: string | null;
    } | null;

    if (!res.ok) {
      setError(payload?.message ?? 'Unable to create worker.');
      return;
    }

    setDisplayName('');
    setEmail('');
    setNewPermissions(['DASHBOARD']);

    if (payload?.data) {
      setLinkBanner({
        title: `Worker created: ${payload.data.displayName}`,
        email: payload.data.email,
        emailSent: Boolean(payload.emailSent),
        emailReason: payload.emailReason ?? null,
      });
    }
    await loadTeam();
  };

  const handleToggleMemberPermission = async (member: TeamMember, perm: AdminPermission) => {
    const next = member.permissions.includes(perm)
      ? member.permissions.filter((p) => p !== perm)
      : [...member.permissions, perm];

    setBusyId(member.id);
    setError(null);
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions: next }),
    });
    setBusyId(null);

    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string } | null;
      setError(payload?.message ?? 'Unable to update permissions.');
      return;
    }
    await loadTeam();
  };

  const handleSendSetPasswordLink = async (member: TeamMember) => {
    setError(null);
    setNotice(null);
    setLinkBanner(null);
    setBusyId(member.id);

    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sendSetPasswordLink: true }),
    });
    setBusyId(null);

    const payload = (await res.json().catch(() => null)) as {
      message?: string;
      emailSent?: boolean;
      emailReason?: string | null;
    } | null;

    if (!res.ok) {
      setError(payload?.message ?? 'Unable to send set-password link.');
      return;
    }

    setLinkBanner({
      title: `Set-password link issued for ${member.displayName} (existing sessions revoked)`,
      email: member.email,
      emailSent: Boolean(payload?.emailSent),
      emailReason: payload?.emailReason ?? null,
    });
    await loadTeam();
  };

  const handleToggleActive = async (member: TeamMember) => {
    setBusyId(member.id);
    setError(null);
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    setBusyId(null);

    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string } | null;
      setError(payload?.message ?? 'Unable to update account status.');
      return;
    }
    setNotice(
      member.isActive
        ? `${member.displayName} disabled and all active sessions revoked.`
        : `${member.displayName} re-enabled.`
    );
    await loadTeam();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Team &amp; Permissions</h1>
        <p className="text-sm text-foreground-muted">
          Super Admin only. Workers receive a single-use, expiring link to set their password — no
          plaintext passwords are ever emailed or displayed.
        </p>
      </div>

      {error ? (
        <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {notice}
        </p>
      ) : null}

      {linkBanner ? (
        <div className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{linkBanner.title}</p>
            <Badge variant={linkBanner.emailSent ? 'success' : 'warning'}>
              <Mail className="mr-1 h-3 w-3" />
              {linkBanner.emailSent
                ? 'Set-Password Link Emailed'
                : linkBanner.emailReason === 'EMAIL_NOT_CONFIGURED'
                  ? 'Email Not Configured (RESEND_API_KEY missing)'
                  : `Email Failed (${linkBanner.emailReason})`}
            </Badge>
          </div>
          <p className="text-amber-900">
            {linkBanner.emailSent
              ? `A single-use link valid for 24 hours was sent to ${linkBanner.email}.`
              : `No plaintext password was created. Configure RESEND_API_KEY and click "Send Set-Password Link" again for ${linkBanner.email}.`}
          </p>
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <UserPlus className="h-4 w-4 text-brand-primary" />
          <h2 className="text-base font-semibold text-foreground">Add Worker Account</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Display Name"
                placeholder="e.g. Priya Sharma"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <Input
                label="Work Email"
                type="email"
                placeholder="worker@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <p className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <Mail className="h-3.5 w-3.5 text-brand-primary" />A single-use set-password link
              (expires in 24 hours) will be emailed to the work email above.
            </p>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-foreground-muted">Assigned Modules</p>
              <div className="flex flex-wrap gap-2">
                {ALL_ADMIN_PERMISSIONS.map((perm) => {
                  const checked = newPermissions.includes(perm);
                  return (
                    <label
                      key={perm}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                        checked
                          ? 'border-brand-primary bg-brand-primary-soft text-brand-primary'
                          : 'border-border bg-surface text-foreground-muted'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleNewPermission(perm)}
                        className="h-3.5 w-3.5 accent-brand-primary"
                      />
                      <span>{PERMISSION_LABELS[perm]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <Button type="submit" disabled={creating}>
              {creating ? 'Creating & Sending Email…' : 'Create Worker'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingState label="Loading team members…" />
      ) : (
        <div className="space-y-4">
          {members.map((member) => {
            const isSuper = member.role === 'SUPER_ADMIN';
            const isSelf = member.id === currentUserId;
            return (
              <Card key={member.id}>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {member.displayName}
                        </h3>
                        <Badge variant={isSuper ? 'primary' : 'default'}>{member.role}</Badge>
                        {!member.isActive ? <Badge variant="danger">Disabled</Badge> : null}
                      </div>
                      <p className="text-xs text-foreground-muted">{member.email}</p>
                    </div>

                    {!isSuper && !isSelf ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === member.id}
                          onClick={() => handleSendSetPasswordLink(member)}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>Send Set-Password Link</span>
                        </Button>
                        <Button
                          size="sm"
                          variant={member.isActive ? 'danger' : 'outline'}
                          disabled={busyId === member.id}
                          onClick={() => handleToggleActive(member)}
                        >
                          {member.isActive ? 'Disable Worker' : 'Re-enable Worker'}
                        </Button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-foreground-subtle">
                        <ShieldCheck className="h-3.5 w-3.5 text-brand-primary" />
                        Protected
                      </span>
                    )}
                  </div>

                  {!isSuper ? (
                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                      {ALL_ADMIN_PERMISSIONS.map((perm) => {
                        const granted = member.permissions.includes(perm);
                        return (
                          <label
                            key={perm}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                              granted
                                ? 'border-brand-primary bg-brand-primary-soft text-brand-primary'
                                : 'border-border bg-surface-muted text-foreground-muted'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={granted}
                              disabled={busyId === member.id || isSelf}
                              onChange={() => handleToggleMemberPermission(member, perm)}
                              className="h-3.5 w-3.5 accent-brand-primary"
                            />
                            <span>{PERMISSION_LABELS[perm]}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="border-t border-border pt-2 text-xs text-foreground-subtle">
                      Full access to all admin modules and team management.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-foreground">Admin Audit Log</h2>
          <p className="text-xs text-foreground-muted">
            Latest 25 team, permission, and password security events.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="px-5 py-6 text-center text-xs text-foreground-muted">
              No audit events yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-xs">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5"
                >
                  <div className="space-y-0.5">
                    <Badge variant="info">{log.action}</Badge>
                    {log.afterJson ? (
                      <p className="font-mono text-[11px] text-foreground-muted">{log.afterJson}</p>
                    ) : null}
                  </div>
                  <span className="text-foreground-subtle">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
