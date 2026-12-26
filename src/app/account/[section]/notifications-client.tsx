'use client';

import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button, Card, CardContent, Checkbox, LoadingState } from '@/components/ui';

interface Prefs {
  emailOrderUpdates: boolean;
  emailStockAlerts: boolean;
  emailPromotions: boolean;
  whatsappOrderAlerts: boolean;
}

export function NotificationsClient() {
  const [prefs, setPrefs] = React.useState<Prefs>({
    emailOrderUpdates: true,
    emailStockAlerts: true,
    emailPromotions: false,
    whatsappOrderAlerts: false,
  });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    fetch('/api/account/notifications', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<{ data: Prefs }>) : null))
      .then((payload) => {
        if (payload?.data) {
          setPrefs({
            emailOrderUpdates: Boolean(payload.data.emailOrderUpdates),
            emailStockAlerts: Boolean(payload.data.emailStockAlerts),
            emailPromotions: Boolean(payload.data.emailPromotions),
            whatsappOrderAlerts: Boolean(payload.data.whatsappOrderAlerts),
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    const res = await fetch('/api/account/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    });
    setSaving(false);
    if (res.ok) setSaved(true);
  };

  if (loading) return <LoadingState label="Loading preferences…" />;

  return (
    <Card>
      <CardContent className="space-y-4 py-6">
        <Checkbox
          label="Email updates for order confirmations, dispatch & delivery"
          checked={prefs.emailOrderUpdates}
          onChange={(e) => setPrefs({ ...prefs, emailOrderUpdates: e.target.checked })}
        />
        <Checkbox
          label="Email alerts when wishlisted out-of-stock devices return"
          checked={prefs.emailStockAlerts}
          onChange={(e) => setPrefs({ ...prefs, emailStockAlerts: e.target.checked })}
        />
        <Checkbox
          label="WhatsApp order status alerts"
          checked={prefs.whatsappOrderAlerts}
          onChange={(e) => setPrefs({ ...prefs, whatsappOrderAlerts: e.target.checked })}
        />
        <Checkbox
          label="Promotional launch offers & wholesale deals"
          checked={prefs.emailPromotions}
          onChange={(e) => setPrefs({ ...prefs, emailPromotions: e.target.checked })}
        />

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Preferences'}
          </Button>
          {saved ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Preferences saved to your account.
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
