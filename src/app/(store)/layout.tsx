import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom flex-1">{children}</main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
