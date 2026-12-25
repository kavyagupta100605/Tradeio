import { describe, expect, it } from 'vitest';
import {
  KYC_MAX_FILE_SIZE_BYTES,
  validateKycDocumentNumber,
  validateKycPdfBuffer,
} from '@/server/services/kyc-validator';
import { buildPrivatePdfKey } from '@/server/infrastructure/storage';

const validPdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n', 'ascii');

describe('KYC PDF validator (strict V1 rules)', () => {
  it('accepts a valid PDF under 2 MB', () => {
    const result = validateKycPdfBuffer(validPdf);
    expect(result).toEqual({
      ok: true,
      mimeType: 'application/pdf',
      fileSizeBytes: validPdf.length,
    });
  });

  it('rejects empty files', () => {
    const result = validateKycPdfBuffer(Buffer.alloc(0));
    expect(result).toMatchObject({ ok: false, code: 'FILE_EMPTY' });
  });

  it('rejects files larger than 2 MB', () => {
    const oversized = Buffer.alloc(KYC_MAX_FILE_SIZE_BYTES + 1, 0x20);
    oversized.write('%PDF-1.4', 0, 'ascii');
    oversized.write('%%EOF', oversized.length - 5, 'ascii');
    const result = validateKycPdfBuffer(oversized);
    expect(result).toMatchObject({ ok: false, code: 'FILE_TOO_LARGE' });
  });

  it('rejects non-PDF files even if renamed to .pdf', () => {
    const fakePdf = Buffer.from('not a real pdf document %%EOF', 'ascii');
    const result = validateKycPdfBuffer(fakePdf);
    expect(result).toMatchObject({ ok: false, code: 'NOT_PDF' });
  });

  it('rejects damaged / truncated PDFs missing %%EOF', () => {
    const truncated = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n', 'ascii');
    const result = validateKycPdfBuffer(truncated);
    expect(result).toMatchObject({ ok: false, code: 'PDF_DAMAGED' });
  });

  it('rejects password-protected PDFs containing /Encrypt', () => {
    const encrypted = Buffer.from(
      '%PDF-1.4\n1 0 obj<</Encrypt 2 0 R>>endobj\ntrailer<<>>\n%%EOF\n',
      'ascii'
    );
    const result = validateKycPdfBuffer(encrypted);
    expect(result).toMatchObject({ ok: false, code: 'PDF_PASSWORD_PROTECTED' });
  });
});

describe('KYC document number validator & storage key builder', () => {
  it('enforces requiresNumber and regex when configured', () => {
    expect(
      validateKycDocumentNumber('', { name: 'GST Certificate', requiresNumber: true })
    ).toMatchObject({ ok: false, code: 'NUMBER_REQUIRED' });

    expect(
      validateKycDocumentNumber('', { name: 'Cancelled Cheque', requiresNumber: false })
    ).toEqual({ ok: true, value: null });

    expect(
      validateKycDocumentNumber('INVALID', {
        name: 'PAN Card',
        requiresNumber: true,
        numberRegex: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
      })
    ).toMatchObject({ ok: false, code: 'INVALID_NUMBER_FORMAT' });

    expect(
      validateKycDocumentNumber('ABCDE1234F', {
        name: 'PAN Card',
        requiresNumber: true,
        numberRegex: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
      })
    ).toEqual({ ok: true, value: 'ABCDE1234F' });
  });

  it('generates traversal-safe private .pdf object keys', () => {
    const key = buildPrivatePdfKey({
      userId: '../user-1',
      kycProfileId: 'prof-1',
      documentTypeCode: 'GST_CERT',
      version: 2,
    });
    expect(key.endsWith('.pdf')).toBe(true);
    expect(key.includes('..')).toBe(false);
    expect(key.includes('GST_CERT-v2-')).toBe(true);
  });
});
