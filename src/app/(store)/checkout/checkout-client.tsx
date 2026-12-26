'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, Input } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import { useCartStore } from '@/store';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: unknown) => void) => void;
    };
  }
}

interface SummaryItem {
  sku: string;
  title: string;
  variantLabel: string | null;
  quantity: number;
  unitPriceRupees: number | null;
  inDbInventory: boolean;
  moq: number | null;
  stockQuantity: number | null;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.setAttribute('data-razorpay-checkout', 'true');
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function makeIdempotencyKey(): string {
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function CheckoutClient({
  userEmail,
  userName,
  items,
  estimatedTotalRupees,
}: {
  userEmail: string;
  userName: string;
  items: SummaryItem[];
  estimatedTotalRupees: number;
}) {
  const setCartItems = useCartStore((state) => state.setItems);
  const [recipientName, setRecipientName] = React.useState(userName);
  const [phone, setPhone] = React.useState('');
  const [addressLine, setAddressLine] = React.useState('');
  const [landmark, setLandmark] = React.useState('');
  const [pincode, setPincode] = React.useState('');
  const [city, setCity] = React.useState('');
  const [stateName, setStateName] = React.useState('');
  const [pincodeLoading, setPincodeLoading] = React.useState(false);
  const [pincodeHint, setPincodeHint] = React.useState<string | null>(null);
  const [idempotencyKey] = React.useState(() => makeIdempotencyKey());
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Auto-fill City & State from Indian 6-digit pincode via India Post public API
  React.useEffect(() => {
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeHint(null);
      return;
    }

    const controller = new AbortController();
    setPincodeLoading(true);
    setPincodeHint(null);

    fetch(`https://api.postalpincode.in/pincode/${clean}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: Array<{
            Status?: string;
            PostOffice?: Array<{ District?: string; Block?: string; State?: string }>;
          }> | null
        ) => {
          const entry = data?.[0];
          const office = entry?.PostOffice?.[0];
          if (entry?.Status === 'Success' && office) {
            const detectedCity = office.District || office.Block || '';
            const detectedState = office.State || '';
            if (detectedCity) setCity(detectedCity);
            if (detectedState) setStateName(detectedState);
            setPincodeHint(`Auto-filled: ${detectedCity}, ${detectedState}`);
          } else {
            setPincodeHint('Pincode not found — please enter City and State manually.');
          }
        }
      )
      .catch((err) => {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setPincodeHint('Could not auto-fill — please enter City and State manually.');
        }
      })
      .finally(() => setPincodeLoading(false));

    return () => controller.abort();
  }, [pincode]);
  const [pendingOrder, setPendingOrder] = React.useState<{
    orderId: string;
    orderNumber: string;
    paymentStatus: string;
  } | null>(null);
  const [confirmed, setConfirmed] = React.useState<{
    orderId: string;
    orderNumber: string;
  } | null>(null);

  const hasUnavailableItem = items.some((i) => !i.inDbInventory);

  const handleRefreshStatus = async (orderId: string) => {
    setError(null);
    const res = await fetch(`/api/account/checkout/status/${orderId}`, {
      credentials: 'include',
      cache: 'no-store',
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: { id: string; orderNumber: string; paymentStatus: string };
      message?: string;
    } | null;

    if (!res.ok || !payload?.data) {
      setError(payload?.message ?? 'Could not refresh payment status.');
      return;
    }

    if (payload.data.paymentStatus === 'CAPTURED') {
      setConfirmed({ orderId: payload.data.id, orderNumber: payload.data.orderNumber });
      setPendingOrder(null);
      setCartItems([]);
    } else {
      setPendingOrder({
        orderId: payload.data.id,
        orderNumber: payload.data.orderNumber,
        paymentStatus: payload.data.paymentStatus,
      });
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPin = pincode.replace(/\D/g, '');
    const cleanPhone = phone.replace(/\D/g, '');
    if (recipientName.trim().length < 2) {
      setError('Enter the recipient / contact name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (addressLine.trim().length < 5) {
      setError('Enter your complete house/shop/street address.');
      return;
    }
    if (cleanPin.length !== 6) {
      setError('Enter a valid 6-digit Indian pincode.');
      return;
    }
    if (!city.trim() || !stateName.trim()) {
      setError('City and State are required.');
      return;
    }

    const formattedShippingAddress = [
      `${recipientName.trim()} (${cleanPhone})`,
      addressLine.trim(),
      landmark.trim() ? `Landmark: ${landmark.trim()}` : null,
      `${city.trim()}, ${stateName.trim()} - ${cleanPin}`,
    ]
      .filter(Boolean)
      .join(', ');

    setBusy(true);
    const initRes = await fetch('/api/account/checkout/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        shippingAddress: formattedShippingAddress,
        idempotencyKey,
      }),
    });
    const initPayload = (await initRes.json().catch(() => null)) as {
      message?: string;
      data?: {
        orderId: string;
        orderNumber: string;
        paymentAttemptId: string;
        gatewayOrderId: string;
        publicKeyId: string;
        amountInPaise: number;
        currency: string;
      };
    } | null;

    if (!initRes.ok || !initPayload?.data) {
      setBusy(false);
      setError(initPayload?.message ?? 'Unable to initiate checkout.');
      return;
    }

    const orderData = initPayload.data;
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setBusy(false);
      setPendingOrder({
        orderId: orderData.orderId,
        orderNumber: orderData.orderNumber,
        paymentStatus: 'PENDING',
      });
      setError('Could not load Razorpay Checkout script. Check your internet connection.');
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.publicKeyId,
      amount: orderData.amountInPaise,
      currency: orderData.currency,
      name: 'MarketBridge (Test Mode)',
      description: `Order ${orderData.orderNumber} — Test Transaction`,
      order_id: orderData.gatewayOrderId,
      prefill: { name: userName, email: userEmail },
      notes: { orderNumber: orderData.orderNumber, mode: 'test' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verifyRes = await fetch('/api/account/checkout/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            orderId: orderData.orderId,
            paymentAttemptId: orderData.paymentAttemptId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          }),
        });
        const verifyPayload = (await verifyRes.json().catch(() => null)) as {
          message?: string;
          data?: { orderId: string; orderNumber: string };
        } | null;
        setBusy(false);

        if (!verifyRes.ok || !verifyPayload?.data) {
          setPendingOrder({
            orderId: orderData.orderId,
            orderNumber: orderData.orderNumber,
            paymentStatus: 'PENDING',
          });
          setError(verifyPayload?.message ?? 'Payment verification pending or failed.');
          return;
        }

        setConfirmed({
          orderId: verifyPayload.data.orderId,
          orderNumber: verifyPayload.data.orderNumber,
        });
        setPendingOrder(null);
        setCartItems([]);
      },
      modal: {
        ondismiss: () => {
          setBusy(false);
          // Do NOT mark order failed purely on modal close; leave as pending for verification.
          setPendingOrder({
            orderId: orderData.orderId,
            orderNumber: orderData.orderNumber,
            paymentStatus: 'PENDING',
          });
        },
      },
      theme: { color: '#f97316' },
    });

    rzp.on('payment.failed', () => {
      setBusy(false);
      setPendingOrder({
        orderId: orderData.orderId,
        orderNumber: orderData.orderNumber,
        paymentStatus: 'FAILED',
      });
      setError('Test payment failed. Your cart items are preserved.');
    });

    rzp.open();
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <CardContent className="space-y-4 py-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <Badge variant="warning">Razorpay Test Mode</Badge>
            <h1 className="text-2xl font-bold text-foreground">
              Order confirmed — Razorpay Test Mode
            </h1>
            <p className="font-mono text-sm font-semibold text-foreground">
              {confirmed.orderNumber}
            </p>
            <p className="text-xs text-foreground-muted">
              Verified on the server. No real money was charged in this test transaction.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/account/orders"
                className="inline-flex h-10 items-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
              >
                View My Orders
              </Link>
              <Link
                href="/catalog"
                className="inline-flex h-10 items-center rounded-md border border-border px-5 text-sm font-medium text-foreground hover:bg-surface-muted"
              >
                Continue Shopping
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
        <strong>Razorpay Test Mode</strong> — test transactions only; no real money is collected.
        Never enter real card, UPI PIN, or banking credentials.
      </div>

      <h1 className="text-2xl font-bold text-foreground">Checkout</h1>

      {error ? (
        <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
          {error}
        </p>
      ) : null}

      {pendingOrder ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>
                Order <strong className="font-mono">{pendingOrder.orderNumber}</strong> is{' '}
                <strong>{pendingOrder.paymentStatus}</strong>.
              </span>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleRefreshStatus(pendingOrder.orderId)}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Check Payment Status</span>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Shipping Address</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePay} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Full Name / Contact Person"
                  placeholder="Recipient name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  required
                />
                <Input
                  label="Mobile Number (10 digits)"
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                />
              </div>

              <Input
                label="Shop / Building / Street Address"
                placeholder="Shop no., floor, street, locality"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                required
              />

              <Input
                label="Landmark (optional)"
                placeholder="Near metro station, market, etc."
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Input
                    label="Pincode (6 digits)"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="e.g. 400001"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                  {pincodeLoading ? (
                    <p className="flex items-center gap-1 text-[11px] text-foreground-muted">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Looking up pincode…
                    </p>
                  ) : pincodeHint ? (
                    <p className="text-[11px] text-emerald-700">{pincodeHint}</p>
                  ) : null}
                </div>
                <Input
                  label="City / District"
                  placeholder="Auto-filled from pincode"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  label="State"
                  placeholder="Auto-filled from pincode"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  required
                />
              </div>

              {hasUnavailableItem ? (
                <p className="text-xs text-status-danger">
                  One or more cart SKUs are from demo preview data and not present in live database
                  inventory. Add real products via <code>/admin/products</code> before paying.
                </p>
              ) : null}

              <Button type="submit" fullWidth disabled={busy || hasUnavailableItem}>
                <ShieldCheck className="h-4 w-4" />
                <span>{busy ? 'Opening Razorpay…' : 'Pay with Razorpay (Test Mode)'}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Order Summary</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.sku} className="flex justify-between gap-2 py-2">
                  <div>
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="font-mono text-[11px] text-foreground-subtle">
                      {item.sku} × {item.quantity}
                    </p>
                    {!item.inDbInventory ? (
                      <Badge variant="danger">Not in DB Inventory</Badge>
                    ) : null}
                  </div>
                  <span className="font-semibold text-foreground">
                    {item.unitPriceRupees !== null
                      ? formatInr(item.unitPriceRupees * item.quantity)
                      : 'N/A'}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-t border-border pt-3 text-sm font-bold text-foreground">
              <span>Total (INR)</span>
              <span>{formatInr(estimatedTotalRupees)}</span>
            </div>
            <p className="text-[11px] text-foreground-subtle">
              Final amount is strictly recalculated on the server from database pricing before
              creating the Razorpay Test Mode order.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
