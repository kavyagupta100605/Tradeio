import type { LanguageCode } from '@/types';

/**
 * Centralized brand and navigation configuration for MarketBridge.
 * Original placeholder brand identity — no third-party trademarks or assets.
 */
export const SITE_CONFIG = {
  name: 'MarketBridge',
  tagline: 'B2B Electronics Wholesale Marketplace',
  description:
    'An independent, inventory-driven B2B wholesale electronics marketplace for verified retailers.',
  supportEmail: 'support@marketbridge.example',
  supportPhone: '+91 00000 00000',
  supportHours: 'Mon – Sat, 9:00 AM – 7:00 PM IST',
} as const;

export const MARKETPLACE_CATEGORIES = [
  { slug: 'all', name: 'All Devices' },
  { slug: 'smartphones', name: 'Smartphones' },
  { slug: 'tablets', name: 'Tablets' },
  { slug: 'laptops', name: 'Laptops' },
  { slug: 'accessories', name: 'Accessories' },
] as const;

/**
 * Exactly 4 tabs on mobile bottom navigation per docs/research/approved-decisions.md
 */
export const MOBILE_NAV_TABS = [
  { label: 'Home', href: '/' },
  { label: 'Sell', href: '/sell' },
  { label: 'Cart', href: '/cart' },
  { label: 'Account', href: '/account' },
] as const;

export const POLICY_LINKS = [
  { slug: 'terms-of-use', label: 'Terms of Use' },
  { slug: 'privacy', label: 'Privacy Policy' },
  { slug: 'grievance', label: 'Grievance Redressal' },
  { slug: 'data-sharing', label: 'Data Sharing & Governance' },
  { slug: 'security', label: 'Information Security' },
  { slug: 'onboarding', label: 'Customer Onboarding & Retention' },
  { slug: 'shipping-delivery', label: 'Shipping & Delivery' },
] as const;

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}> = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া' },
];
