'use client';

import * as React from 'react';
import { ExternalLink, Eye, FileText, X } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState, Input, LoadingState } from '@/components/ui';

interface AdminKycDoc {
  id: string;
  documentTypeId: string;
  version: number;
  docNameSnapshot: string;
  wasMandatory: boolean;
  documentNumber: string | null;
  originalName: string;
  fileSizeBytes: number;
  reviewStatus: 'PENDING' | 'FLAGGED' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  uploadedAt: string;
}

interface AdminKycRow {
  id: string;
  businessName: string;
  gstNumber: string;
  businessAddress: string;
  documentNote: string | null;
  status: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewNotes: string | null;
  submittedAt: string;
  user: { id: string; displayName: string; email: string };
  firmType: { id: string; code: string; name: string } | null;
  documents: AdminKycDoc[];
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
  const [docNotesById, setDocNotesById] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [viewer, setViewer] = React.useState<{ title: string; url: string } | null>(null);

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

  const handleOpenPdf = async (doc: AdminKycDoc) => {
    setError(null);
    const res = await fetch(`/api/kyc/documents/${doc.id}/url`, {
      credentials: 'include',
      cache: 'no-store',
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: { url?: string };
      message?: string;
    } | null;
    if (!res.ok || !payload?.data?.url) {
      setError(payload?.message ?? 'Unable to generate PDF viewing link.');
      return;
    }
    setViewer({ title: `${doc.docNameSnapshot} (v${doc.version})`, url: payload.data.url });
  };

  const handleDocDecision = async (
    profileId: string,
    doc: AdminKycDoc,
    reviewStatus: 'APPROVED' | 'FLAGGED' | 'REJECTED'
  ) => {
    setError(null);
    const note = (docNotesById[doc.id] ?? '').trim();
    if (reviewStatus !== 'APPROVED' && !note) {
      setError(`Enter a note before marking "${doc.docNameSnapshot}" as ${reviewStatus}.`);
      return;
    }
    setBusyId(doc.id);
    const res = await fetch(`/api/admin/kyc/${profileId}/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewStatus, reviewNote: note || undefined }),
    });
    setBusyId(null);
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to update document status.');
      return;
    }
    await loadRows(filter);
  };

  const handleDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setBusyId(id);
    const res = await fetch(`/api/admin/kyc/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNotes: notesById[id] || undefined }),
    });
    setBusyId(null);
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to update KYC status.');
      return;
    }
    await loadRows(filter);
  };

  const getLatestDocs = (docs: AdminKycDoc[]) => {
    const map = new Map<string, AdminKycDoc>();
    for (const d of docs) {
      if (!map.has(d.documentTypeId)) map.set(d.documentTypeId, d);
    }
    return Array.from(map.values());
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">KYC Verification Queue</h1>
        <p className="text-sm text-foreground-muted">
          Review retailer PDF documents in-panel. Every mandatory document must be APPROVED before
          overall KYC approval.
        </p>
      </div>

      {error ? (
        <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
          {error}
        </p>
      ) : null}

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
          description="Submitted retailer verification requests will appear in this queue."
        />
      ) : (
        <div className="space-y-4">
          {rows.map((row) => {
            const latestDocs = getLatestDocs(row.documents ?? []);
            return (
              <Card key={row.id}>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">{row.businessName}</h2>
                      <p className="text-xs text-foreground-muted">
                        {row.user.displayName} • {row.user.email}
                        {row.firmType ? ` • ${row.firmType.name}` : ''}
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
                      <dd className="font-mono text-xs font-semibold text-foreground">{row.gstNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-foreground-subtle">Business Address</dt>
                      <dd className="text-foreground">{row.businessAddress}</dd>
                    </div>
                  </dl>

                  {latestDocs.length > 0 ? (
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
                        <FileText className="h-3.5 w-3.5" />
                        Uploaded PDF Documents ({latestDocs.length})
                      </p>
                      {latestDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="space-y-2 rounded-lg border border-border bg-surface-muted p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-foreground">{doc.docNameSnapshot}</span>
                              <Badge variant={doc.wasMandatory ? 'primary' : 'default'}>
                                {doc.wasMandatory ? 'Mandatory' : 'Optional'}
                              </Badge>
                              <Badge
                                variant={
                                  doc.reviewStatus === 'APPROVED'
                                    ? 'success'
                                    : doc.reviewStatus === 'REJECTED'
                                      ? 'danger'
                                      : doc.reviewStatus === 'FLAGGED'
                                        ? 'warning'
                                        : 'info'
                                }
                              >
                                v{doc.version} · {doc.reviewStatus}
                              </Badge>
                              {doc.documentNumber ? (
                                <span className="font-mono text-foreground-muted">{doc.documentNumber}</span>
                              ) : null}
                            </div>
                            <Button size="sm" variant="outline" onClick={() => handleOpenPdf(doc)}>
                              <Eye className="h-3.5 w-3.5" />
                              <span>View PDF</span>
                            </Button>
                          </div>

                          <div className="flex flex-wrap items-end gap-2">
                            <div className="min-w-[200px] flex-1">
                              <Input
                                placeholder="Note (required to Flag/Reject, optional to Approve)"
                                value={docNotesById[doc.id] ?? doc.reviewNote ?? ''}
                                onChange={(e) =>
                                  setDocNotesById((prev) => ({ ...prev, [doc.id]: e.target.value }))
                                }
                              />
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === doc.id}
                              onClick={() => handleDocDecision(row.id, doc, 'FLAGGED')}
                            >
                              Flag
                            </Button>
                            <Button
                              size="sm"
                              disabled={busyId === doc.id}
                              onClick={() => handleDocDecision(row.id, doc, 'APPROVED')}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === doc.id}
                              onClick={() => handleDocDecision(row.id, doc, 'REJECTED')}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
                    <div className="min-w-[220px] flex-1">
                      <Input
                        placeholder="Optional overall admin review note"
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
                        Approve KYC
                      </Button>
                    ) : null}
                    {row.status !== 'REJECTED' ? (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyId === row.id}
                        onClick={() => handleDecision(row.id, 'REJECTED')}
                      >
                        {row.status === 'APPROVED' ? 'Revoke' : 'Reject KYC'}
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {viewer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={viewer.title}
        >
          <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-sm font-semibold text-foreground">{viewer.title}</p>
              <div className="flex items-center gap-2">
                <a
                  href={viewer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Tab
                </a>
                <button
                  type="button"
                  onClick={() => setViewer(null)}
                  aria-label="Close PDF viewer"
                  className="rounded-md p-1.5 text-foreground-muted hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={viewer.url}
              title={viewer.title}
              className="h-full w-full flex-1 bg-surface-muted"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
