'use client';

import * as React from 'react';
import { Badge, Button, Card, CardContent, EmptyState, Input, LoadingState, Select } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';

interface OrderItemRow {
  id: string;
  sku: string;
  title: string;
  variantLabel: string | null;
  quantity: number;
  unitPrice: number;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  shippingAddress: string;
  paymentStatus: string;
  createdAt: string;
  user: { displayName: string; businessName: string; email: string };
  items: OrderItemRow[];
}

const STATUS_OPTIONS = [
  { value: 'PLACED', label: 'Placed' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PACKED', label: 'Packed' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = React.useState<OrderRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [statusMap, setStatusMap] = React.useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadOrders = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/admin/orders', { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { data: OrderRow[] };
      setOrders(payload.data ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleUpdate = async (id: string, fallbackStatus: string) => {
    setBusyId(id);
    const status = statusMap[id] ?? fallbackStatus;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note: noteMap[id] || undefined }),
    });
    setBusyId(null);
    if (res.ok) {
      await loadOrders();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Orders &amp; Status Tracking</h1>
        <p className="text-sm text-foreground-muted">
          Status updates immediately sync to the customer&apos;s My Orders &amp; Track Order timeline.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading orders…" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Wholesale orders placed by verified retailers will appear here for fulfillment and tracking updates."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-mono text-sm font-bold text-foreground">
                      {order.orderNumber}
                    </h2>
                    <p className="text-xs text-foreground-muted">
                      {order.user.businessName} ({order.user.displayName}) • {order.user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{order.status}</Badge>
                    <span className="text-sm font-bold text-foreground">
                      {formatInr(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1 border-t border-border pt-3 text-xs text-foreground-muted">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <span className="font-semibold text-foreground">{item.title}</span>{' '}
                      ({item.sku}) × {item.quantity} — {formatInr(item.unitPrice)}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
                  <div className="w-40">
                    <Select
                      aria-label="Order status"
                      value={statusMap[order.id] ?? order.status}
                      onChange={(e) =>
                        setStatusMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      options={STATUS_OPTIONS}
                    />
                  </div>
                  <div className="min-w-[200px] flex-1">
                    <Input
                      placeholder="Tracking note (optional)"
                      value={noteMap[order.id] ?? ''}
                      onChange={(e) =>
                        setNoteMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    disabled={busyId === order.id}
                    onClick={() => handleUpdate(order.id, order.status)}
                  >
                    Update Status
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
