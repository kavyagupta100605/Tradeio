import Link from 'next/link';
import { BrandLogo } from '@/components/common/brand-logo';
import { MARKETPLACE_CATEGORIES, POLICY_LINKS, SITE_CONFIG } from '@/lib/config/site';

export function SiteFooter() {
  return (
    <footer className="bg-brand-charcoal-deep text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <BrandLogo inverted />
          <p className="text-sm leading-relaxed text-gray-400">{SITE_CONFIG.description}</p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Categories</h3>
          <ul className="space-y-2 text-sm">
            {MARKETPLACE_CATEGORIES.filter((c) => c.slug !== 'all').map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/catalog?category=${category.slug}`}
                  className="text-gray-400 hover:text-brand-primary"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Company</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/about" className="text-gray-400 hover:text-brand-primary">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/sell" className="text-gray-400 hover:text-brand-primary">
                Sell to {SITE_CONFIG.name}
              </Link>
            </li>
            <li>
              <Link href="/support" className="text-gray-400 hover:text-brand-primary">
                Help &amp; Support
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Policies</h3>
          <ul className="space-y-2 text-sm">
            {POLICY_LINKS.map((policy) => (
              <li key={policy.slug}>
                <Link
                  href={`/policy/${policy.slug}`}
                  className="text-gray-400 hover:text-brand-primary"
                >
                  {policy.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-gray-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.
          </p>
          <p>Independent B2B marketplace foundation — placeholder brand identity.</p>
        </div>
      </div>
    </footer>
  );
}
