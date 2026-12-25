'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Settings2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, Checkbox, Input, LoadingState } from '@/components/ui';

interface FirmType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface DocumentType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  requiresNumber: boolean;
  numberLabel: string | null;
  numberRegex: string | null;
  numberPlaceholder: string | null;
  isActive: boolean;
}

interface FirmDocRule {
  id: string;
  firmTypeId: string;
  documentTypeId: string;
  isMandatory: boolean;
  isActive: boolean;
  sortOrder: number;
}

export default function AdminKycConfigClient() {
  const [firmTypes, setFirmTypes] = React.useState<FirmType[]>([]);
  const [docTypes, setDocTypes] = React.useState<DocumentType[]>([]);
  const [rules, setRules] = React.useState<FirmDocRule[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const [newFirm, setNewFirm] = React.useState({ code: '', name: '', description: '' });
  const [newDoc, setNewDoc] = React.useState({
    code: '',
    name: '',
    requiresNumber: true,
    numberLabel: '',
    numberRegex: '',
    numberPlaceholder: '',
  });

  const loadConfig = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/kyc/config', { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as {
        data: { firmTypes: FirmType[]; documentTypes: DocumentType[]; rules: FirmDocRule[] };
      };
      setFirmTypes(payload.data.firmTypes ?? []);
      setDocTypes(payload.data.documentTypes ?? []);
      setRules(payload.data.rules ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleCreateFirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await fetch('/api/admin/kyc/config/firm-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFirm),
    });
    setBusy(false);
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to create firm type.');
      return;
    }
    setNewFirm({ code: '', name: '', description: '' });
    setNotice('Firm type created and logged.');
    await loadConfig();
  };

  const handleToggleFirm = async (firm: FirmType) => {
    setBusy(true);
    setError(null);
    await fetch(`/api/admin/kyc/config/firm-types/${firm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !firm.isActive }),
    });
    setBusy(false);
    setNotice(`${firm.name} ${firm.isActive ? 'disabled' : 're-enabled'}. Existing submissions untouched.`);
    await loadConfig();
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await fetch('/api/admin/kyc/config/document-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDoc),
    });
    setBusy(false);
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to create document type.');
      return;
    }
    setNewDoc({
      code: '',
      name: '',
      requiresNumber: true,
      numberLabel: '',
      numberRegex: '',
      numberPlaceholder: '',
    });
    setNotice('Document type created and logged.');
    await loadConfig();
  };

  const handleToggleDoc = async (doc: DocumentType) => {
    setBusy(true);
    setError(null);
    await fetch(`/api/admin/kyc/config/document-types/${doc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !doc.isActive }),
    });
    setBusy(false);
    setNotice(`${doc.name} ${doc.isActive ? 'disabled' : 're-enabled'}. Existing submissions untouched.`);
    await loadConfig();
  };

  const handleRuleUpdate = async (
    firmTypeId: string,
    documentTypeId: string,
    isActive: boolean,
    isMandatory: boolean
  ) => {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/admin/kyc/config/rules', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firmTypeId, documentTypeId, isActive, isMandatory }),
    });
    setBusy(false);
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string } | null;
      setError(payload?.message ?? 'Unable to update rule.');
      return;
    }
    setNotice('Document rule updated and logged.');
    await loadConfig();
  };

  const getRule = (firmTypeId: string, documentTypeId: string) =>
    rules.find((r) => r.firmTypeId === firmTypeId && r.documentTypeId === documentTypeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/kyc"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-foreground-muted hover:text-brand-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to KYC Queue
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Settings2 className="h-6 w-6 text-brand-primary" />
            KYC Configuration
          </h1>
          <p className="text-sm text-foreground-muted">
            Super Admin only. Manage firm types, PDF document types, and mandatory rules. Changes
            never alter or revoke existing approved submissions.
          </p>
        </div>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Add Firm Type */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Firm Types</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateFirm} className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Code (A-Z, _)"
                placeholder="PROPRIETORSHIP"
                value={newFirm.code}
                onChange={(e) => setNewFirm({ ...newFirm, code: e.target.value.toUpperCase() })}
                required
              />
              <Input
                label="Display Name"
                placeholder="Proprietorship"
                value={newFirm.name}
                onChange={(e) => setNewFirm({ ...newFirm, name: e.target.value })}
                required
              />
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" disabled={busy}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Firm Type</span>
                </Button>
              </div>
            </form>

            <ul className="divide-y divide-border border-t border-border">
              {firmTypes.map((firm) => (
                <li key={firm.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-foreground">{firm.name}</span>{' '}
                    <span className="font-mono text-[11px] text-foreground-subtle">({firm.code})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={firm.isActive ? 'success' : 'default'}>
                      {firm.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleToggleFirm(firm)}
                    >
                      {firm.isActive ? 'Disable' : 'Re-enable'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Add Document Type */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Document Types (PDF, max 2 MB)</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateDoc} className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Code (A-Z, _)"
                placeholder="GST_CERT"
                value={newDoc.code}
                onChange={(e) => setNewDoc({ ...newDoc, code: e.target.value.toUpperCase() })}
                required
              />
              <Input
                label="Document Name"
                placeholder="GST Certificate"
                value={newDoc.name}
                onChange={(e) => setNewDoc({ ...newDoc, name: e.target.value })}
                required
              />
              <Input
                label="Number Label (optional)"
                placeholder="15-character GSTIN"
                value={newDoc.numberLabel}
                onChange={(e) => setNewDoc({ ...newDoc, numberLabel: e.target.value })}
              />
              <Input
                label="Number Regex (optional)"
                placeholder="^[A-Z]{5}[0-9]{4}[A-Z]$"
                value={newDoc.numberRegex}
                onChange={(e) => setNewDoc({ ...newDoc, numberRegex: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Checkbox
                  label="Requires document number"
                  checked={newDoc.requiresNumber}
                  onChange={(e) => setNewDoc({ ...newDoc, requiresNumber: e.target.checked })}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" disabled={busy}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Document Type</span>
                </Button>
              </div>
            </form>

            <ul className="divide-y divide-border border-t border-border">
              {docTypes.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-foreground">{doc.name}</span>{' '}
                    <span className="font-mono text-[11px] text-foreground-subtle">({doc.code})</span>
                    {!doc.requiresNumber ? (
                      <span className="ml-1.5 text-[11px] text-foreground-subtle">No number req.</span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={doc.isActive ? 'success' : 'default'}>
                      {doc.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleToggleDoc(doc)}
                    >
                      {doc.isActive ? 'Disable' : 'Re-enable'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Rules Matrix */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-foreground">
            Document Requirements per Firm Type
          </h2>
          <p className="text-xs text-foreground-muted">
            Enable a document for a firm type and choose whether it is Mandatory or Optional.
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingState label="Loading KYC configuration…" />
          ) : firmTypes.length === 0 || docTypes.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              Add at least one firm type and one document type above to configure rules.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted uppercase text-foreground-subtle">
                  <tr>
                    <th className="px-3 py-2.5">Firm Type</th>
                    {docTypes.map((doc) => (
                      <th key={doc.id} className="px-3 py-2.5">
                        {doc.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {firmTypes.map((firm) => (
                    <tr key={firm.id} className="border-b border-border last:border-b-0">
                      <td className="px-3 py-3 font-medium text-foreground">{firm.name}</td>
                      {docTypes.map((doc) => {
                        const rule = getRule(firm.id, doc.id);
                        const isAssigned = rule?.isActive ?? false;
                        const isMandatory = rule?.isMandatory ?? false;
                        return (
                          <td key={doc.id} className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                size="sm"
                                variant={!isAssigned ? 'outline' : isMandatory ? 'primary' : 'secondary'}
                                disabled={busy}
                                onClick={() => {
                                  if (!isAssigned) {
                                    handleRuleUpdate(firm.id, doc.id, true, true);
                                  } else if (isMandatory) {
                                    handleRuleUpdate(firm.id, doc.id, true, false);
                                  } else {
                                    handleRuleUpdate(firm.id, doc.id, false, false);
                                  }
                                }}
                              >
                                {!isAssigned ? 'Off' : isMandatory ? 'Mandatory' : 'Optional'}
                              </Button>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-foreground-subtle">
                Click any cell to cycle: <strong>Off → Mandatory → Optional → Off</strong>.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
