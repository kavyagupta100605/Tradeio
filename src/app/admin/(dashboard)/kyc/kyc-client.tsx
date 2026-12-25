'use client';

import * as React from 'react';
import { Badge, Button, Card, CardContent, EmptyState, Input, LoadingState } from '@/components/ui';

interface AdminKycRow {
  id: string;
  businessName: string;
  gstNumber: string;
  businessAddress: string;
  documentNote: string | null;
  status: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewNotes: string | null;
  submittedAt: string;
  user: {
    id: string;
    displayName: string;
    email: string;
  };
}

const FILTER_TABS = [
  { key: '', label: 'All' },
  { key: 'UNDER_REVIEW', label: 'Being Reviewed' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
] as const;

export default function AdminKycPage() {
  const [filter, setFilter] = React.useState('');
  const [rows, setRows] = React.useState<AdminKycRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notesById, setNotesById] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadRows = React.useCallback(async (statusFilter: string) => {
    setLoading(true);
    const url = statusFilter ? `/api/admin/kyc?status=${statusFilter}` : '/api/admin/kyc';
    const res = await fetch(url, { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { data: AdminKycRow[] };
      setRows(payload.data ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadRows(filter);
  }, [filter, loadRows]);

  const handleDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    const res = await fetch(`/api/admin/kyc/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNotes: notesById[id] || undefined }),
    });
    setBusyId(null);
    if (res.ok) {
      await loadRows(filter);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">KYC Verification Queue</h1>
        <p className="text-sm text-foreground-muted">
          Approve or reject retailer GST submissions directly in Neon PostgreSQL.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <Button
            key={tab.label}
            size="sm"
            variant={filter === tab.key ? 'primary' : 'outline'}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading KYC submissions…" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No KYC submissions here"
          description="Submitted retailer GST verification requests will appear in this queue."
        />
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <Card key={row.id}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">{row.businessName}</h2>
                    <p className="text-xs text-foreground-muted">
                      {row.user.displayName} • {row.user.email}
                    </p>
                  </div>
                  <Badge
                    variant={
                      row.status === 'APPROVED'
                        ? 'success'
                        : row.status === 'REJECTED'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {row.status === 'UNDER_REVIEW' ? 'Being Reviewed' : row.status}
                  </Badge>
                </div>

                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-foreground-subtle">GSTIN</dt>
                    <dd className="font-mono text-xs font-semibold text-foreground">
                      {row.gstNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground-subtle">Business Address</dt>
                    <dd className="text-foreground">{row.businessAddress}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
                  <div className="min-w-[220px] flex-1">
                    <Input
                      placeholder="Optional admin review note"
                      value={notesById[row.id] ?? row.reviewNotes ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [row.id]: e.target.value }))
                      }
                    />
                  </div>
                  {row.status !== 'APPROVED' ? (
                    <Button
                      size="sm"
                      disabled={busyId === row.id}
                      onClick={() => handleDecision(row.id, 'APPROVED')}
                    >
                      Approve
                    </Button>
                  ) : null}
                  {row.status !== 'REJECTED' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === row.id}
                      onClick={() => handleDecision(row.id, 'REJECTED')}
                    >
                      {row.status === 'APPROVED' ? 'Revoke' : 'Reject'}
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
