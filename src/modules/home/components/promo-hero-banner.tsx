import Link from 'next/link';
import { ArrowRight, Bell, Tag, Truck } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Bell,
    title: 'Early Access',
    subtitle: 'to Latest Devices',
  },
  {
    icon: Tag,
    title: 'Launch Offers',
    subtitle: 'Curated B2B Deals',
  },
  {
    icon: Truck,
    title: 'Priority Dispatch',
    subtitle: 'Stay Ahead of Demand',
  },
] as const;

export function PromoHeroBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-orange-200/80 bg-gradient-to-r from-[#fff8f0] via-[#ffedd5] to-[#fed7aa] shadow-card">
      {/* Subtle decorative warm arcs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[28px] border-white/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-16 h-64 w-64 rounded-full bg-orange-300/30 blur-2xl"
      />

      <div className="relative grid items-center gap-8 px-6 py-8 md:grid-cols-[1.25fr_0.75fr] md:px-10 md:py-10">
        {/* Left copy + highlights + CTA */}
        <div className="space-y-5">
          <div className="inline-flex items-center gap-3">
            <span className="hidden h-px w-10 bg-orange-300 sm:block" aria-hidden="true" />
            <span className="rounded-full bg-gradient-to-r from-brand-primary to-orange-700 px-4 py-1 text-xs font-bold uppercase tracking-widest text-white shadow-sm">
              Coming Soon
            </span>
            <span className="hidden h-px w-10 bg-orange-300 sm:block" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase leading-none tracking-tight text-brand-charcoal-deep sm:text-5xl">
              Advance <span className="text-brand-primary">Booking</span>
            </h1>
            <p className="text-sm font-medium uppercase tracking-wide text-slate-700 sm:text-base">
              Be the first to stock the next big smartphone lineup
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
            {HIGHLIGHTS.map(({ icon: Icon, title, subtitle }) => (
              <div key={title} className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-primary shadow-sm">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-slate-900">{title}</p>
                  <p className="text-[11px] text-slate-600">{subtitle}</p>
                </div>
              </div>
            ))}

            <Link
              href="/catalog?category=smartphones"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-brand-primary to-orange-600 px-6 text-sm font-bold uppercase tracking-wide text-white shadow-md transition-transform hover:scale-[1.02] hover:from-brand-primary-hover hover:to-orange-700"
            >
              <span>Browse Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Right clean original geometric phone silhouettes (zero third-party assets) */}
        <div
          aria-hidden="true"
          className="relative hidden h-56 items-end justify-center md:flex"
        >
          {/* Left tilted device */}
          <div className="absolute left-4 bottom-2 h-44 w-24 -rotate-6 rounded-[20px] border-2 border-white/80 bg-gradient-to-br from-amber-200 via-orange-200 to-amber-400 p-2 shadow-lg">
            <div className="space-y-1.5 rounded-xl bg-amber-950/10 p-1.5">
              <div className="h-4 w-4 rounded-full bg-slate-900/75 ring-2 ring-white/50" />
              <div className="h-4 w-4 rounded-full bg-slate-900/75 ring-2 ring-white/50" />
            </div>
          </div>

          {/* Center featured dark device */}
          <div className="relative z-10 h-52 w-28 -rotate-3 rounded-[24px] border-2 border-white/60 bg-gradient-to-br from-slate-800 via-slate-900 to-black p-2.5 shadow-2xl">
            <div className="grid w-11 grid-cols-2 gap-1.5 rounded-2xl bg-white/10 p-1.5">
              <div className="h-4 w-4 rounded-full bg-black ring-2 ring-slate-500" />
              <div className="h-4 w-4 rounded-full bg-black ring-2 ring-slate-500" />
              <div className="h-4 w-4 rounded-full bg-black ring-2 ring-slate-500" />
            </div>
            <div className="mt-10 h-1.5 w-10 rounded-full bg-brand-primary/80" />
          </div>

          {/* Right tilted lilac/slate device */}
          <div className="absolute right-4 bottom-1 h-44 w-24 rotate-6 rounded-[20px] border-2 border-white/80 bg-gradient-to-br from-slate-300 via-indigo-200 to-slate-400 p-2 shadow-lg">
            <div className="space-y-1.5 rounded-xl bg-white/25 p-1.5">
              <div className="h-4 w-4 rounded-full bg-slate-900/75 ring-2 ring-white/60" />
              <div className="h-4 w-4 rounded-full bg-slate-900/75 ring-2 ring-white/60" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
