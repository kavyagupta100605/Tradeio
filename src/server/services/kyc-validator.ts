export const KYC_MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const PDF_MAGIC = Buffer.from('%PDF-', 'ascii');
const PDF_EOF_MARKER = Buffer.from('%%EOF', 'ascii');
const PDF_ENCRYPT_MARKER = Buffer.from('/Encrypt', 'ascii');

export type KycValidationResult =
  | { ok: true; mimeType: 'application/pdf'; fileSizeBytes: number }
  | {
      ok: false;
      code:
        | 'FILE_EMPTY'
        | 'FILE_TOO_LARGE'
        | 'NOT_PDF'
        | 'PDF_DAMAGED'
        | 'PDF_PASSWORD_PROTECTED';
      message: string;
    };

/**
 * Strict server-side PDF validation for KYC uploads.
 * Every failure rejects the upload immediately (HTTP 400).
 * Checks: non-empty, <= 2 MB, real %PDF- magic bytes, %%EOF trailer, no /Encrypt.
 */
export function validateKycPdfBuffer(buffer: Buffer): KycValidationResult {
  if (!buffer || buffer.length === 0) {
    return { ok: false, code: 'FILE_EMPTY', message: 'Uploaded PDF file is empty.' };
  }

  if (buffer.length > KYC_MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      message: 'PDF file exceeds the maximum allowed size of 2 MB.',
    };
  }

  if (buffer.length < PDF_MAGIC.length || !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    return {
      ok: false,
      code: 'NOT_PDF',
      message: 'Only valid PDF files are accepted. The uploaded file is not a real PDF.',
    };
  }

  // Check tail window (last 2 KB) for %%EOF trailer to catch truncated/damaged PDFs
  const tailStart = Math.max(0, buffer.length - 2048);
  const tail = buffer.subarray(tailStart);
  if (!tail.includes(PDF_EOF_MARKER)) {
    return {
      ok: false,
      code: 'PDF_DAMAGED',
      message: 'The uploaded PDF appears damaged or incomplete. Please re-export and try again.',
    };
  }

  // Reject password-protected/encrypted PDFs so admins can always review documents in-panel
  if (buffer.includes(PDF_ENCRYPT_MARKER)) {
    return {
      ok: false,
      code: 'PDF_PASSWORD_PROTECTED',
      message: 'Password-protected PDFs are not allowed. Please upload an unlocked PDF.',
    };
  }

  return { ok: true, mimeType: 'application/pdf', fileSizeBytes: buffer.length };
}

export type DocumentNumberValidationResult =
  | { ok: true; value: string | null }
  | {
      ok: false;
      code: 'NUMBER_REQUIRED' | 'INVALID_NUMBER_FORMAT' | 'INVALID_NUMBER_PATTERN';
      message: string;
    };

/**
 * Validates optional/required document number against KycDocumentType config.
 */
export function validateKycDocumentNumber(
  rawValue: string | null | undefined,
  config: {
    name: string;
    requiresNumber: boolean;
    numberLabel?: string | null;
    numberRegex?: string | null;
  }
): DocumentNumberValidationResult {
  const trimmed = (rawValue ?? '').trim();

  if (config.requiresNumber && !trimmed) {
    return {
      ok: false,
      code: 'NUMBER_REQUIRED',
      message: `${config.numberLabel || `${config.name} number`} is required.`,
    };
  }

  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (config.numberRegex) {
    let regex: RegExp;
    try {
      regex = new RegExp(config.numberRegex);
    } catch {
      // AUD-018: Reject upload if stored validation regex is invalid instead of skipping check.
      return {
        ok: false,
        code: 'INVALID_NUMBER_PATTERN',
        message: `Document validation rule for ${config.name} is misconfigured. Please contact support.`,
      };
    }

    if (!regex.test(trimmed)) {
      return {
        ok: false,
        code: 'INVALID_NUMBER_FORMAT',
        message: `Invalid format for ${config.numberLabel || `${config.name} number`}.`,
      };
    }
  }

  return { ok: true, value: trimmed };
}
