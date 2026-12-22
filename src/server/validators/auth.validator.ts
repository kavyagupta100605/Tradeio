import { z } from 'zod';

/**
 * Standard 15-character Indian GSTIN format validation.
 */
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid business email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  displayName: z.string().trim().min(2, 'Enter your full name').max(80),
  businessName: z.string().trim().min(2, 'Enter your business name').max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export const kycSubmissionSchema = z.object({
  businessName: z.string().trim().min(2, 'Enter registered business name').max(120),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, 'Enter a valid 15-character Indian GSTIN (e.g., 27AABCU9603R1ZM)'),
  businessAddress: z.string().trim().min(10, 'Enter full business address').max(300),
  documentNote: z.string().trim().max(240).optional(),
});

export function isValidGstin(gstin: string): boolean {
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}
