'use client';

import * as React from 'react';
import { Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, EmptyState, Input, LoadingState } from '@/components/ui';

interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  landmark: string | null;
  pincode: string;
  city: string;
  state: string;
  isDefault: boolean;
}

export function AddressesClient() {
  const [addresses, setAddresses] = React.useState<SavedAddress[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pinLoading, setPinLoading] = React.useState(false);

  const [form, setForm] = React.useState({
    label: 'Store',
    recipientName: '',
    phone: '',
    addressLine: '',
    landmark: '',
    pincode: '',
    city: '',
    state: '',
  });

  const loadAddresses = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/account/addresses', { credentials: 'include', cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { data: SavedAddress[] };
      setAddresses(payload.data ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  React.useEffect(() => {
    const clean = form.pincode.replace(/\D/g, '');
    if (clean.length !== 6) return;
    const controller = new AbortController();
    setPinLoading(true);
    fetch(`https://api.postalpincode.in/pincode/${clean}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: Array<{
            Status?: string;
            PostOffice?: Array<{ District?: string; Block?: string; State?: string }>;
          }> | null
        ) => {
          const office = data?.[0]?.Status === 'Success' ? data[0].PostOffice?.[0] : null;
          if (office) {
            setForm((prev) => ({
              ...prev,
              city: office.District || office.Block || prev.city,
              state: office.State || prev.state,
            }));
          }
        }
      )
      .catch(() => {})
      .finally(() => setPinLoading(false));
    return () => controller.abort();
  }, [form.pincode]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setBusy(false);
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to save address.');
      return;
    }
    setForm({
      label: 'Store',
      recipientName: '',
      phone: '',
      addressLine: '',
      landmark: '',
      pincode: '',
      city: '',
      state: '',
    });
    await loadAddresses();
  };

  const handleSetDefault = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, { method: 'PATCH' });
    await loadAddresses();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    await loadAddresses();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Plus className="h-4 w-4 text-brand-primary" />
            Add Delivery Address
          </h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Label"
                placeholder="Store / Warehouse"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                required
              />
              <Input
                label="Recipient Name"
                value={form.recipientName}
                onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                required
              />
              <Input
                label="Mobile (10 digits)"
                maxLength={10}
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                }
                required
              />
            </div>
            <Input
              label="Shop / Building / Street Address"
              value={form.addressLine}
              onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
              required
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Input
                  label="Pincode (6 digits)"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) =>
                    setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                  }
                  required
                />
                {pinLoading ? (
                  <p className="flex items-center gap-1 text-[11px] text-foreground-muted">
                    <Loader2 className="h-3 w-3 animate-spin" /> Looking up…
                  </p>
                ) : null}
              </div>
              <Input
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
              />
              <Input
                label="State"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                required
              />
            </div>
            {error ? <p className="text-xs font-medium text-status-danger">{error}</p> : null}
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save Address'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingState label="Loading saved addresses…" />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No saved addresses yet"
          description="Save your warehouse or retail store delivery locations above."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <Card key={addr.id}>
              <CardContent className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{addr.label}</span>
                    {addr.isDefault ? <Badge variant="success">Default</Badge> : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${addr.label}`}
                    onClick={() => handleDelete(addr.id)}
                    className="rounded p-1 text-foreground-subtle hover:bg-status-danger-soft hover:text-status-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-medium text-foreground">
                  {addr.recipientName} • {addr.phone}
                </p>
                <p className="text-foreground-muted">
                  {addr.addressLine}
                  {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}, {addr.state} -{' '}
                  {addr.pincode}
                </p>
                {!addr.isDefault ? (
                  <Button size="sm" variant="outline" onClick={() => handleSetDefault(addr.id)}>
                    Set as Default
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
