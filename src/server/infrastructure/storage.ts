import crypto from 'crypto';

/**
 * Private S3/R2 object storage helper using native Node.js crypto (AWS SigV4).
 * Zero extra dependencies. NEVER logs presigned URLs. NEVER stores files in public/ or DB.
 */

export interface KycStorageConfig {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  retentionDays: number;
}

export function getKycStorageConfig(): KycStorageConfig | null {
  const endpoint = process.env.KYC_STORAGE_ENDPOINT?.trim().replace(/\/$/, '');
  const bucket = process.env.KYC_STORAGE_BUCKET?.trim();
  const accessKeyId = process.env.KYC_STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.KYC_STORAGE_SECRET_ACCESS_KEY?.trim();
  const region = process.env.KYC_STORAGE_REGION?.trim() || 'auto';
  const rawRetention = Number(process.env.KYC_RETENTION_DAYS ?? '365');
  const retentionDays = Number.isFinite(rawRetention) && rawRetention > 0 ? Math.floor(rawRetention) : 365;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey, region, retentionDays };
}

export function isKycStorageConfigured(): boolean {
  return getKycStorageConfig() !== null;
}

/**
 * Builds an unpredictable, traversal-safe private object key ending in .pdf.
 */
export function buildPrivatePdfKey(params: {
  userId: string;
  kycProfileId: string;
  documentTypeCode: string;
  version: number;
}): string {
  const sanitize = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'doc';
  const uid = crypto.randomUUID();
  return `kyc/${sanitize(params.userId)}/${sanitize(params.kycProfileId)}/${sanitize(params.documentTypeCode)}-v${Math.max(1, params.version)}-${uid}.pdf`;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function getSigningKey(secretKey: string, dateStamp: string, region: string, service: string): Buffer {
  const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function encodeS3Path(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildObjectUrl(cfg: KycStorageConfig, key: string): URL {
  return new URL(`${cfg.endpoint}/${encodeURIComponent(cfg.bucket)}/${encodeS3Path(key)}`);
}

/**
 * Uploads a validated PDF buffer to the private S3/R2 bucket.
 */
export async function putPrivatePdfObject(
  key: string,
  buffer: Buffer
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const cfg = getKycStorageConfig();
  if (!cfg) {
    return { ok: false, reason: 'KYC_STORAGE_NOT_CONFIGURED' };
  }
  if (!key.endsWith('.pdf')) {
    return { ok: false, reason: 'INVALID_PDF_KEY' };
  }

  const url = buildObjectUrl(cfg, key);
  const now = new Date();
  const { amzDate, dateStamp } = formatAmzDate(now);
  const payloadHash = sha256Hex(buffer);
  const canonicalUri = url.pathname;
  const host = url.host;

  const canonicalHeaders =
    `content-type:application/pdf\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp, cfg.region, 's3');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  try {
    const res = await fetch(url.toString(), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/pdf',
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: authorization,
      },
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      return { ok: false, reason: `STORAGE_PUT_FAILED_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'STORAGE_NETWORK_ERROR' };
  }
}

/**
 * Deletes a private PDF object from S3/R2 (used for orphan cleanup & retention).
 */
export async function deletePrivatePdfObject(
  key: string
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const cfg = getKycStorageConfig();
  if (!cfg) {
    return { ok: false, reason: 'KYC_STORAGE_NOT_CONFIGURED' };
  }

  const url = buildObjectUrl(cfg, key);
  const now = new Date();
  const { amzDate, dateStamp } = formatAmzDate(now);
  const payloadHash = sha256Hex('');
  const canonicalHeaders =
    `host:${url.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'DELETE',
    url.pathname,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp, cfg.region, 's3');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  try {
    const res = await fetch(url.toString(), {
      method: 'DELETE',
      headers: {
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: authorization,
      },
    });
    if (!res.ok && res.status !== 404) {
      return { ok: false, reason: `STORAGE_DELETE_FAILED_${res.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'STORAGE_NETWORK_ERROR' };
  }
}

/**
 * Generates a short-lived presigned GET URL (default 120 seconds).
 * SECURITY: NEVER log the returned URL.
 */
export function createPresignedPdfGetUrl(
  key: string,
  expiresInSeconds = 120
): { url: string; expiresInSeconds: number } | null {
  const cfg = getKycStorageConfig();
  if (!cfg || !key.endsWith('.pdf')) {
    return null;
  }

  const clampedExpiry = Math.min(300, Math.max(30, Math.floor(expiresInSeconds)));
  const url = buildObjectUrl(cfg, key);
  const now = new Date();
  const { amzDate, dateStamp } = formatAmzDate(now);
  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;

  const queryParams: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${cfg.accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(clampedExpiry)],
    ['X-Amz-SignedHeaders', 'host'],
  ];

  const canonicalQuery = queryParams
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .sort()
    .join('&');

  const canonicalRequest = [
    'GET',
    url.pathname,
    canonicalQuery,
    `host:${url.host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp, cfg.region, 's3');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  return {
    url: `${url.origin}${url.pathname}?${canonicalQuery}&X-Amz-Signature=${signature}`,
    expiresInSeconds: clampedExpiry,
  };
}
