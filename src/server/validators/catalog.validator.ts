import { z } from 'zod';

/**
 * Zod validation schema for approved /catalog query parameters:
 * category, q, brand, priceMin, priceMax, ram, storage, rating, availability, sort, page, pageSize.
 */
export const catalogQuerySchema = z.object({
  category: z.string().trim().optional(),
  q: z.string().trim().max(120).optional(),
  brand: z.string().trim().optional(),
  priceMin: z.coerce.number().min(0).optional(),
  priceMax: z.coerce.number().min(0).optional(),
  ram: z.string().trim().optional(),
  storage: z.string().trim().optional(),
  color: z.string().trim().optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  availability: z.enum(['in_stock', 'low_stock', 'out_of_stock', 'all']).optional(),
  sort: z
    .enum(['popular', 'newest', 'price_asc', 'price_desc', 'rating_desc', 'title_asc', 'title_desc'])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const sellInquirySchema = z.object({
  category: z.string().min(1, 'Please select a device category'),
  brandAndModel: z.string().min(2, 'Please enter brand and model details'),
  estimatedQuantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  condition: z.string().min(1, 'Please select condition'),
  contactName: z.string().min(2, 'Please enter your name'),
  contactEmail: z.string().email('Please enter a valid email address'),
  notes: z.string().max(1000).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().email('Please enter a valid business email address'),
});
