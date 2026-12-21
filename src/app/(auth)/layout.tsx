import { BrandLogo } from '@/components/common/brand-logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-muted px-4 py-12">
      <div className="mb-6">
        <BrandLogo />
      </div>
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
