import { BrandLogo } from '@/components/common/brand-logo';
import { SITE_CONFIG } from '@/lib/config/site';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white md:grid-cols-[42%_58%]">
      {/* Left orange-to-charcoal split hero panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#ea580c] via-[#6e3b2e] to-[#3f3f42] p-10 text-white md:flex lg:p-12">
        <div className="relative z-10 mx-auto my-auto flex w-full max-w-xs flex-col items-center">
          {/* Clean original B2B commerce illustration */}
          <div className="w-full rounded-2xl bg-white p-6 shadow-modal">
            <svg
              viewBox="0 0 260 220"
              className="h-auto w-full"
              role="img"
              aria-label="Verified B2B electronics commerce illustration"
            >
              <circle cx="130" cy="112" r="88" fill="#eef2ff" />
              {/* Phone frame */}
              <rect x="82" y="24" width="96" height="170" rx="16" fill="#1e293b" />
              <rect x="90" y="34" width="80" height="150" rx="10" fill="#dbeafe" />
              {/* Representative silhouette */}
              <circle cx="130" cy="84" r="18" fill="#fb923c" />
              <path d="M112 80c0-12 8-20 18-20s18 8 18 20v6h-36v-6z" fill="#1e1b4b" />
              <path d="M98 148c0-20 14-34 32-34s32 14 32 34v36H98v-36z" fill="#f97316" />
              {/* Verified check badge */}
              <circle cx="188" cy="80" r="24" fill="#ffffff" />
              <path
                d="M178 80l7 7 14-16"
                fill="none"
                stroke="#f97316"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Wholesale boxes */}
              <rect x="28" y="138" width="54" height="34" rx="6" fill="#fdba74" />
              <rect x="34" y="144" width="12" height="10" rx="2" fill="#ffffff" />
              <rect x="18" y="166" width="66" height="36" rx="6" fill="#fb923c" />
              <rect x="26" y="174" width="14" height="10" rx="2" fill="#ffffff" />
              {/* Laptop */}
              <rect x="128" y="128" width="76" height="48" rx="6" fill="#4f46e5" />
              <rect x="118" y="176" width="96" height="8" rx="4" fill="#3730a3" />
            </svg>
          </div>
        </div>

        <div className="relative z-10 max-w-sm space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Welcome to {SITE_CONFIG.name}</h2>
          <p className="text-sm leading-relaxed text-white/85">
            Your trusted partner in bulk smartphone commerce. We&apos;re here to help you source
            smarter, sell faster, and grow stronger.
          </p>
        </div>
      </section>

      {/* Right clean white form panel */}
      <section className="flex flex-col items-center justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-md space-y-8">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
