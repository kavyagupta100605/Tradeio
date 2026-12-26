import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { getPrisma } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import CheckoutClient from './checkout-client';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'RETAILER') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <CardContent className="space-y-3 py-8 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
            <h1 className="text-lg font-bold text-foreground">Retailer Account Required</h1>
            <p className="text-sm text-foreground-muted">
              Only retailer accounts can place orders through checkout.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user.kycStatus !== 'APPROVED') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
            <h1 className="text-lg font-bold text-foreground">KYC Verification Required</h1>
            <p className="text-sm text-foreground-muted">
              Complete and receive approval for your business KYC before proceeding to checkout.
            </p>
            <Link
              href="/account/kyc"
              className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Go to KYC Verification
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const prisma = getPrisma();
  const cartItems = await prisma.cartItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  if (cartItems.length === 0) {
    redirect('/cart');
  }

  const skus = cartItems.map((i) => i.sku);
  const variants = await prisma.productVariant.findMany({
    where: { sku: { in: skus } },
    include: { product: { select: { title: true } } },
  });
  const bySku = new Map(variants.map((v) => [v.sku, v]));

  const summaryItems = cartItems.map((item) => {
    const v = bySku.get(item.sku);
    return {
      sku: item.sku,
      title: v?.product.title ?? item.title ?? item.sku,
      variantLabel:
        [v?.ram ?? item.ram, v?.storage ?? item.storage, v?.colorName ?? item.colorName]
          .filter(Boolean)
          .join(' • ') || null,
      quantity: item.quantity,
      unitPriceRupees: v?.wholesalePrice ?? null,
      inDbInventory: Boolean(v),
      moq: v?.moq ?? null,
      stockQuantity: v?.stockQuantity ?? null,
    };
  });

  const serverSubtotal = summaryItems.reduce(
    (sum, i) => sum + (i.unitPriceRupees ?? 0) * i.quantity,
    0
  );

  return (
    <CheckoutClient
      userEmail={user.email}
      userName={user.displayName}
      items={summaryItems}
      estimatedTotalRupees={serverSubtotal}
    />
  );
}
