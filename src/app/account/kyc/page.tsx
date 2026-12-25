'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import { z } from 'zod';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Button, Card, CardContent, CardHeader, Input, LoadingState } from '@/components/ui';
import { kycSubmissionSchema } from '@/server/validators/auth.validator';
import { useAuthStore } from '@/store';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

type KycValues = z.infer<typeof kycSubmissionSchema>;

interface RetailerDocSubmission {
  id: string;
  documentTypeId: string;
  version: number;
  docNameSnapshot: string;
  wasMandatory: boolean;
  documentNumber: string | null;
  originalName: string;
  fileSizeBytes: number;
  uploadStatus: 'INCOMPLETE' | 'COMPLETE';
  reviewStatus: 'PENDING' | 'FLAGGED' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  uploadedAt: string;
}

interface FirmTypeConfig {
  id: string;
  code: string;
  name: string;
  documentRules: Array<{
    id: string;
    isMandatory: boolean;
    documentType: {
      id: string;
      code: string;
      name: string;
      requiresNumber: boolean;
      numberLabel: string | null;
      numberPlaceholder: string | null;
    };
  }>;
}

interface SavedKycProfile {
  firmTypeId: string | null;
  businessName: string;
  gstNumber: string;
  businessAddress: string;
  documentNote: string | null;
  status: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  uploadStatus: 'INCOMPLETE' | 'COMPLETE';
  reviewNotes: string | null;
  submittedAt: string;
  documents?: RetailerDocSubmission[];
}

export default function KycSubmissionPage() {
  const [loading, setLoading] = React.useState(true);
  const [savedProfile, setSavedProfile] = React.useState<SavedKycProfile | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Unified firm-type & PDF document state
  const [firmTypes, setFirmTypes] = React.useState<FirmTypeConfig[]>([]);
  const [firmTypeId, setFirmTypeId] = React.useState('');
  const [filesByDoc, setFilesByDoc] = React.useState<Record<string, File | null>>({});
  const [numbersByDoc, setNumbersByDoc] = React.useState<Record<string, string>>({});
  const [statusByDoc, setStatusByDoc] = React.useState<
    Record<string, { state: 'idle' | 'uploading' | 'done' | 'error'; message?: string }>
  >({});
  const [submittingAll, setSubmittingAll] = React.useState(false);

  const setDemoKycStatus = useAuthStore((state) => state.setDemoKycStatus);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<KycValues>({
    resolver: zodResolver(kycSubmissionSchema),
  });

  const loadProfileAndConfig = React.useCallback(async () => {
    const [profileRes, configRes] = await Promise.all([
      fetch('/api/account/kyc', { credentials: 'include', cache: 'no-store' }),
      fetch('/api/account/kyc/config', { credentials: 'include', cache: 'no-store' }),
    ]);

    let nextFirmTypeId = '';
    if (profileRes.ok) {
      const payload = (await profileRes.json()) as { data: SavedKycProfile | null };
      const profile = payload?.data ?? null;
      if (profile) {
        setSavedProfile(profile);
        nextFirmTypeId = profile.firmTypeId ?? '';
        reset({
          businessName: profile.businessName,
          gstNumber: profile.gstNumber,
          businessAddress: profile.businessAddress,
        });
        setDemoKycStatus(
          profile.status === 'APPROVED'
            ? 'approved'
            : profile.status === 'UNDER_REVIEW'
              ? 'under_review'
              : profile.status === 'REJECTED'
                ? 'rejected'
                : 'not_submitted'
        );
      }
    }

    if (configRes.ok) {
      const configPayload = (await configRes.json()) as {
        data: { firmTypes: FirmTypeConfig[] };
      };
      const list = configPayload?.data?.firmTypes ?? [];
      setFirmTypes(list);
      setFirmTypeId((prev) => prev || nextFirmTypeId || list[0]?.id || '');
    }
  }, [reset, setDemoKycStatus]);

  React.useEffect(() => {
    loadProfileAndConfig().finally(() => setLoading(false));
  }, [loadProfileAndConfig]);

  const selectedFirm = firmTypes.find((f) => f.id === firmTypeId) ?? null;

  const latestByDocType = React.useMemo(() => {
    const map = new Map<string, RetailerDocSubmission>();
    for (const doc of savedProfile?.documents ?? []) {
      if (!map.has(doc.documentTypeId)) {
        map.set(doc.documentTypeId, doc);
      }
    }
    return map;
  }, [savedProfile?.documents]);

  const hasFlaggedOrRejectedDoc = React.useMemo(
    () =>
      Array.from(latestByDocType.values()).some(
        (d) => d.reviewStatus === 'FLAGGED' || d.reviewStatus === 'REJECTED'
      ),
    [latestByDocType]
  );

  const handleViewPdf = async (docId: string) => {
    setServerError(null);
    const res = await fetch(`/api/kyc/documents/${docId}/url`, {
      credentials: 'include',
      cache: 'no-store',
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: { url?: string };
      message?: string;
    } | null;
    if (!res.ok || !payload?.data?.url) {
      setServerError(payload?.message ?? 'Unable to open PDF.');
      return;
    }
    window.open(payload.data.url, '_blank', 'noopener,noreferrer');
  };

  const uploadSingleDoc = async (
    targetFirmTypeId: string,
    docTypeId: string,
    file: File
  ): Promise<boolean> => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setStatusByDoc((prev) => ({
        ...prev,
        [docTypeId]: { state: 'error', message: 'Only PDF files are allowed.' },
      }));
      return false;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setStatusByDoc((prev) => ({
        ...prev,
        [docTypeId]: { state: 'error', message: 'PDF must be non-empty and max 2 MB.' },
      }));
      return false;
    }

    setStatusByDoc((prev) => ({ ...prev, [docTypeId]: { state: 'uploading' } }));

    const formData = new FormData();
    formData.append('firmTypeId', targetFirmTypeId);
    formData.append('documentTypeId', docTypeId);
    if (numbersByDoc[docTypeId]) {
      formData.append('documentNumber', numbersByDoc[docTypeId]);
    }
    formData.append('file', file);

    const res = await fetch('/api/account/kyc/documents', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;

    if (!res.ok) {
      setStatusByDoc((prev) => ({
        ...prev,
        [docTypeId]: { state: 'error', message: payload?.message ?? 'Upload failed.' },
      }));
      return false;
    }

    setStatusByDoc((prev) => ({ ...prev, [docTypeId]: { state: 'done', message: 'Uploaded' } }));
    return true;
  };

  // Single unified submit: saves business details -> uploads PDFs one-by-one -> finalizes
  const onUnifiedSubmit = async (values: KycValues) => {
    setServerError(null);
    setNotice(null);
    setSubmittingAll(true);

    try {
      const profileRes = await fetch('/api/account/kyc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const profilePayload = (await profileRes.json().catch(() => null)) as {
        data?: SavedKycProfile;
        message?: string;
      } | null;

      if (!profileRes.ok || !profilePayload?.data) {
        setServerError(profilePayload?.message ?? 'Unable to save business details.');
        return;
      }

      // If no firm types are configured yet, save business details cleanly.
      if (!selectedFirm) {
        setSavedProfile(profilePayload.data);
        setEditing(false);
        setDemoKycStatus('under_review');
        setNotice('Business details saved for KYC review.');
        return;
      }

      // Upload each selected PDF one request at a time so failed files can be retried individually.
      let hadFailure = false;
      for (const rule of selectedFirm.documentRules) {
        const docTypeId = rule.documentType.id;
        const file = filesByDoc[docTypeId];
        if (!file) continue;
        const ok = await uploadSingleDoc(selectedFirm.id, docTypeId, file);
        if (!ok) hadFailure = true;
      }

      if (hadFailure) {
        setServerError('One or more PDFs failed validation or upload. Fix them and retry.');
        return;
      }

      const finalizeRes = await fetch('/api/account/kyc/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ firmTypeId: selectedFirm.id }),
      });
      const finalizePayload = (await finalizeRes.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!finalizeRes.ok) {
        setServerError(finalizePayload?.message ?? 'Could not finalize KYC submission.');
        return;
      }

      setFilesByDoc({});
      setEditing(false);
      setDemoKycStatus('under_review');
      setNotice('KYC details and PDF documents submitted for review.');
      await loadProfileAndConfig();
    } finally {
      setSubmittingAll(false);
    }
  };

  // Allow replacing only FLAGGED/REJECTED documents directly from the status view
  const handleReplaceFlaggedSubmit = async () => {
    if (!selectedFirm) return;
    setServerError(null);
    setNotice(null);
    setSubmittingAll(true);

    try {
      let hadFailure = false;
      for (const rule of selectedFirm.documentRules) {
        const docTypeId = rule.documentType.id;
        const file = filesByDoc[docTypeId];
        if (!file) continue;
        const ok = await uploadSingleDoc(selectedFirm.id, docTypeId, file);
        if (!ok) hadFailure = true;
      }
      if (hadFailure) {
        setServerError('One or more replacement PDFs failed. Fix them and retry.');
        return;
      }

      const finalizeRes = await fetch('/api/account/kyc/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ firmTypeId: selectedFirm.id }),
      });
      const finalizePayload = (await finalizeRes.json().catch(() => null)) as {
        message?: string;
      } | null;
      if (!finalizeRes.ok) {
        setServerError(finalizePayload?.message ?? 'Could not finalize replacement.');
        return;
      }

      setFilesByDoc({});
      setNotice('Replacement document(s) uploaded and submitted for review.');
      await loadProfileAndConfig();
    } finally {
      setSubmittingAll(false);
    }
  };

  const showUnifiedForm =
    !savedProfile || editing || savedProfile.status === 'REJECTED';

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                Business GST &amp; KYC Verification
              </h1>
              <p className="text-xs text-foreground-muted">
                Complete your business details and upload required PDF documents (max 2 MB each).
              </p>
            </div>
            {savedProfile ? (
              <Badge
                variant={
                  savedProfile.status === 'APPROVED'
                    ? 'success'
                    : savedProfile.status === 'REJECTED'
                      ? 'danger'
                      : 'warning'
                }
              >
                {savedProfile.status === 'UNDER_REVIEW'
                  ? 'Being Reviewed'
                  : savedProfile.status === 'APPROVED'
                    ? 'Approved'
                    : savedProfile.status === 'REJECTED'
                      ? 'Rejected'
                      : 'Not Submitted'}
              </Badge>
            ) : (
              <Badge variant="default">Not Submitted</Badge>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {serverError ? (
              <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
                {serverError}
              </p>
            ) : null}
            {notice ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {notice}
              </p>
            ) : null}

            {loading ? (
              <LoadingState label="Checking your KYC status…" />
            ) : showUnifiedForm ? (
              <form onSubmit={handleSubmit(onUnifiedSubmit)} className="space-y-5" noValidate>
                {/* Part 1: Business Details */}
                <div className="space-y-4">
                  <Input
                    label="Registered Business Name"
                    placeholder="Legal entity or store name"
                    error={errors.businessName?.message}
                    {...register('businessName')}
                  />
                  {/* <Input  
                    label="15-Character GSTIN"
                    placeholder="27AABCU9603R1ZM"
                    error={errors.gstNumber?.message}
                    {...register('gstNumber')}
                  /> */}
                  <Input
                    label="Registered Business Address"
                    placeholder="Street, city, state, pincode"
                    error={errors.businessAddress?.message}
                    {...register('businessAddress')}
                  />
                </div>

                {/* Part 2: Firm Type & PDF Documents inside the SAME form */}
                {firmTypes.length > 0 ? (
                  <div className="space-y-4 border-t border-border pt-5">
                    <div className="space-y-1">
                      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <FileText className="h-4 w-4 text-brand-primary" />
                        KYC Documents (PDF only, max 2 MB each)
                      </h2>
                      <p className="text-xs text-foreground-muted">
                        Choose your firm type to load its required documents.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="kyc-firm-type"
                        className="block text-xs font-medium text-foreground"
                      >
                        Firm Type
                      </label>
                      <select
                        id="kyc-firm-type"
                        value={firmTypeId}
                        onChange={(e) => setFirmTypeId(e.target.value)}
                        className="h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
                      >
                        {firmTypes.map((ft) => (
                          <option key={ft.id} value={ft.id}>
                            {ft.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedFirm ? (
                      <div className="space-y-3">
                        {selectedFirm.documentRules.map((rule) => {
                          const dt = rule.documentType;
                          const existing = latestByDocType.get(dt.id);
                          const isLocked =
                            existing?.uploadStatus === 'COMPLETE' &&
                            (existing.reviewStatus === 'PENDING' ||
                              existing.reviewStatus === 'APPROVED');
                          const uploadState = statusByDoc[dt.id];

                          return (
                            <div
                              key={dt.id}
                              className="space-y-2 rounded-lg border border-border p-3.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-foreground">
                                    {dt.name}
                                  </span>
                                  <Badge variant={rule.isMandatory ? 'primary' : 'default'}>
                                    {rule.isMandatory ? 'Mandatory' : 'Optional'}
                                  </Badge>
                                  {existing ? (
                                    <Badge
                                      variant={
                                        existing.reviewStatus === 'APPROVED'
                                          ? 'success'
                                          : existing.reviewStatus === 'REJECTED'
                                            ? 'danger'
                                            : existing.reviewStatus === 'FLAGGED'
                                              ? 'warning'
                                              : 'info'
                                      }
                                    >
                                      v{existing.version} · {existing.reviewStatus}
                                    </Badge>
                                  ) : null}
                                </div>
                                {existing ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    type="button"
                                    onClick={() => handleViewPdf(existing.id)}
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>View PDF</span>
                                  </Button>
                                ) : null}
                              </div>

                              {existing?.reviewNote ? (
                                <p className="rounded bg-amber-50 px-2.5 py-1.5 text-amber-900">
                                  <strong>Reviewer note:</strong> {existing.reviewNote}
                                </p>
                              ) : null}

                              {!isLocked ? (
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <Input
                                    label={
                                      dt.numberLabel ||
                                      `${dt.name} Number${dt.requiresNumber ? ' *' : ' (optional)'}`
                                    }
                                    placeholder={dt.numberPlaceholder || 'Enter document number'}
                                    value={numbersByDoc[dt.id] ?? existing?.documentNumber ?? ''}
                                    onChange={(e) =>
                                      setNumbersByDoc((prev) => ({
                                        ...prev,
                                        [dt.id]: e.target.value,
                                      }))
                                    }
                                  />
                                  <div className="space-y-1">
                                    <label className="block text-xs font-medium text-foreground">
                                      {existing ? 'Replace PDF (max 2 MB)' : 'Upload PDF (max 2 MB)'}
                                    </label>
                                    <input
                                      type="file"
                                      accept="application/pdf,.pdf"
                                      onChange={(e) =>
                                        setFilesByDoc((prev) => ({
                                          ...prev,
                                          [dt.id]: e.target.files?.[0] ?? null,
                                        }))
                                      }
                                      className="block w-full text-xs text-foreground-muted file:mr-2 file:rounded-md file:border-0 file:bg-brand-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand-primary"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <p className="flex items-center gap-1.5 text-foreground-subtle">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  {existing?.reviewStatus === 'APPROVED'
                                    ? 'Approved and locked.'
                                    : 'Submitted and locked while under review.'}
                                </p>
                              )}

                              {uploadState?.state === 'uploading' ? (
                                <p className="text-foreground-muted">Uploading PDF…</p>
                              ) : uploadState?.state === 'done' ? (
                                <p className="text-emerald-700">Uploaded successfully.</p>
                              ) : uploadState?.state === 'error' ? (
                                <div className="flex items-center justify-between gap-2 text-status-danger">
                                  <span>{uploadState.message}</span>
                                  {filesByDoc[dt.id] ? (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      type="button"
                                      onClick={() =>
                                        uploadSingleDoc(selectedFirm.id, dt.id, filesByDoc[dt.id]!)
                                      }
                                    >
                                      <RefreshCw className="h-3 w-3" />
                                      <span>Retry</span>
                                    </Button>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button type="submit" disabled={submittingAll}>
                    <Upload className="h-4 w-4" />
                    <span>
                      {submittingAll ? 'Submitting KYC…' : 'Submit KYC for Review'}
                    </span>
                  </Button>
                  {savedProfile && savedProfile.status !== 'REJECTED' ? (
                    <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            ) : (
              /* Read-only status view when APPROVED or UNDER_REVIEW */
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted p-4">
                  {savedProfile.status === 'APPROVED' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
                  ) : savedProfile.status === 'REJECTED' ? (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-status-danger" />
                  ) : (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-foreground">
                      {savedProfile.status === 'UNDER_REVIEW'
                        ? 'Your KYC is being reviewed'
                        : 'Your business KYC is verified'}
                    </p>
                    <p className="text-xs text-foreground-muted">
                      {savedProfile.reviewNotes ||
                        (savedProfile.status === 'UNDER_REVIEW'
                          ? 'Your submitted details and PDF documents are saved securely. An admin will review and approve your account.'
                          : 'Status synced from your PostgreSQL account record.')}
                    </p>
                  </div>
                </div>

                <dl className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-foreground-subtle">Business Name</dt>
                    <dd className="font-medium text-foreground">{savedProfile.businessName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground-subtle">GSTIN</dt>
                    <dd className="font-mono text-xs font-semibold text-foreground">
                      {savedProfile.gstNumber}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-foreground-subtle">Business Address</dt>
                    <dd className="text-foreground">{savedProfile.businessAddress}</dd>
                  </div>
                </dl>

                {/* Show submitted documents (and allow replacing ONLY flagged/rejected ones) */}
                {latestByDocType.size > 0 ? (
                  <div className="space-y-2.5 border-t border-border pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
                      Submitted Documents
                    </p>
                    {Array.from(latestByDocType.values()).map((doc) => {
                      const canReplace =
                        doc.reviewStatus === 'FLAGGED' || doc.reviewStatus === 'REJECTED';
                      return (
                        <div
                          key={doc.id}
                          className="space-y-2 rounded-lg border border-border p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-foreground">
                                {doc.docNameSnapshot}
                              </span>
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
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewPdf(doc.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View PDF</span>
                            </Button>
                          </div>

                          {doc.reviewNote ? (
                            <p className="rounded bg-amber-50 px-2.5 py-1.5 text-amber-900">
                              <strong>Reviewer note:</strong> {doc.reviewNote}
                            </p>
                          ) : null}

                          {canReplace ? (
                            <div className="grid gap-2 pt-1 sm:grid-cols-2">
                              <Input
                                label="Document Number (if required)"
                                value={numbersByDoc[doc.documentTypeId] ?? doc.documentNumber ?? ''}
                                onChange={(e) =>
                                  setNumbersByDoc((prev) => ({
                                    ...prev,
                                    [doc.documentTypeId]: e.target.value,
                                  }))
                                }
                              />
                              <div className="space-y-1">
                                <label className="block text-xs font-medium text-foreground">
                                  Replace PDF (max 2 MB)
                                </label>
                                <input
                                  type="file"
                                  accept="application/pdf,.pdf"
                                  onChange={(e) =>
                                    setFilesByDoc((prev) => ({
                                      ...prev,
                                      [doc.documentTypeId]: e.target.files?.[0] ?? null,
                                    }))
                                  }
                                  className="block w-full text-xs text-foreground-muted file:mr-2 file:rounded-md file:border-0 file:bg-brand-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand-primary"
                                />
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}

                    {hasFlaggedOrRejectedDoc ? (
                      <Button disabled={submittingAll} onClick={handleReplaceFlaggedSubmit}>
                        <Upload className="h-4 w-4" />
                        <span>
                          {submittingAll ? 'Uploading…' : 'Submit Replacement Document(s)'}
                        </span>
                      </Button>
                    ) : null}
                  </div>
                ) : null}

                {savedProfile.status !== 'APPROVED' ? (
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Update Details &amp; Documents
                  </Button>
                ) : (
                  <Link
                    href="/account"
                    className="inline-flex h-10 items-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
                  >
                    Go to Account Dashboard
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
