import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Card, CardContent, CardHeader, EmptyState } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import { getPrisma } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export const dynamic = 'force-dynamic';

const SECTION_META = {
  selling: {
    title: 'Selling History',
    badge: 'Phase 2',
    description: 'Track your trade-in and bulk sell requests submitted to MarketBridge.',
    ctaLabel: 'Submit a Sell Request',
    ctaHref: '/sell',
  },
  reports: {
    title: 'Order Reports',
    badge: 'Phase 2',
    description: 'Generate and export filtered wholesale order summaries and GST reports.',
    ctaLabel: 'Back to My Account',
    ctaHref: '/account',
  },
  addresses: {
    title: 'My Address',
    badge: 'Phase 2',
    description: 'Manage your saved warehouse and retail store delivery locations.',
    ctaLabel: 'Back to My Account',
    ctaHref: '/account',
  },
  notifications: {
    title: 'Notification Preferences',
    badge: 'Phase 2',
    description: 'Control email, WhatsApp, and back-in-stock alert preferences.',
    ctaLabel: 'View Stock Alerts',
    ctaHref: '/wishlist',
  },
} as const;

type SectionKey = keyof typeof SECTION_META;

export default async function AccountSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect('/login');
  }

  const { section } = await params;

  // Live Customer My Orders & Tracking Timeline from Neon PostgreSQL
  if (section === 'orders') {
    const prisma = getPrisma();
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: true,
        statusEvents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mobile-nav-safe-bottom mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Account
          </Link>

          <h1 className="text-2xl font-bold text-foreground">My Orders &amp; Tracking</h1>

          {orders.length === 0 ? (
            <EmptyState
              title="No orders placed yet"
              description="Your wholesale orders and live fulfillment status timeline will appear here."
              action={
                <Link
                  href="/catalog"
                  className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
                >
                  Browse Catalog
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id}>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <p className="font-mono text-sm font-bold text-foreground">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-foreground-muted">{order.shippingAddress}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{order.status}</Badge>
                      <span className="text-sm font-bold text-foreground">
                        {formatInr(order.totalAmount)}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <ul className="space-y-1 text-xs text-foreground-muted">
                      {order.items.map((item) => (
                        <li key={item.id}>
                          <strong className="text-foreground">{item.title}</strong> ({item.sku}) ×{' '}
                          {item.quantity} — {formatInr(item.unitPrice)}
                        </li>
                      ))}
                    </ul>
                    {order.statusEvents.length > 0 ? (
                      <div className="border-t border-border pt-3">
                        <p className="mb-1.5 text-xs font-semibold text-foreground">
                          Tracking Timeline
                        </p>
                        <ul className="space-y-1 text-xs text-foreground-muted">
                          {order.statusEvents.map((ev) => (
                            <li key={ev.id}>
                              <strong className="text-foreground">{ev.status}</strong>
                              {ev.note ? ` — ${ev.note}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
        <SiteFooter />
        <MobileBottomNav />
      </div>
    );
  }

  // Dedicated live Account Information view from PostgreSQL session
  if (section === 'profile') {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mobile-nav-safe-bottom mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Account
          </Link>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h1 className="text-lg font-semibold text-foreground">Account Information</h1>
              <Badge variant={user.kycStatus === 'APPROVED' ? 'success' : 'warning'}>
                {user.kycStatus === 'UNDER_REVIEW' ? 'KYC Being Reviewed' : user.kycStatus}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                <strong className="text-foreground">Full Name:</strong>{' '}
                <span className="text-foreground-muted">{user.displayName}</span>
              </p>
              <p>
                <strong className="text-foreground">Business Name:</strong>{' '}
                <span className="text-foreground-muted">{user.businessName}</span>
              </p>
              <p>
                <strong className="text-foreground">Email:</strong>{' '}
                <span className="text-foreground-muted">{user.email}</span>
              </p>
              <p>
                <strong className="text-foreground">Role:</strong>{' '}
                <span className="text-foreground-muted">{user.role}</span>
              </p>
            </CardContent>
          </Card>
        </main>
        <SiteFooter />
        <MobileBottomNav />
      </div>
    );
  }

  const meta = SECTION_META[section as SectionKey];
  if (!meta) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Account
        </Link>

        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-foreground">{meta.title}</h1>
          <Badge variant="info">{meta.badge}</Badge>
        </div>

        <EmptyState
          title={`No ${meta.title.toLowerCase()} yet`}
          description={meta.description}
          action={
            <Link
              href={meta.ctaHref}
              className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              {meta.ctaLabel}
            </Link>
          }
        />
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
