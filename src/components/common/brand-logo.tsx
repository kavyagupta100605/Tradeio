import Link from 'next/link';
import { SITE_CONFIG } from '@/lib/config/site';

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-brand-primary text-sm font-bold text-white">
        M
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={
            inverted
              ? 'text-base font-bold tracking-tight text-white'
              : 'text-base font-bold tracking-tight text-foreground'
          }
        >
          {SITE_CONFIG.name}
        </span>
        <span
          className={
            inverted
              ? 'hidden text-[10px] text-gray-300 sm:block'
              : 'hidden text-[10px] text-foreground-subtle sm:block'
          }
        >
          B2B Wholesale
        </span>
      </span>
    </Link>
  );
}
