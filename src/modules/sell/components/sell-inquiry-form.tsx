'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import { Button, Card, CardContent, CardHeader, Input, Select } from '@/components/ui';
import { sellInquirySchema } from '@/server/validators/catalog.validator';

type SellInquiryFormValues = z.input<typeof sellInquirySchema>;

const CATEGORY_OPTIONS = [
  { value: 'Smartphones', label: 'Smartphones' },
  { value: 'Tablets', label: 'Tablets' },
  { value: 'Laptops', label: 'Laptops' },
  { value: 'Accessories', label: 'Accessories' },
];

const CONDITION_OPTIONS = [
  { value: 'Brand New (Sealed)', label: 'Brand New (Sealed)' },
  { value: 'Open Box', label: 'Open Box' },
  { value: 'Used — Good', label: 'Used — Good' },
  { value: 'Mixed Lot', label: 'Mixed Lot' },
];

export function SellInquiryForm() {
  const [submittedModel, setSubmittedModel] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SellInquiryFormValues>({
    resolver: zodResolver(sellInquirySchema),
    defaultValues: {
      category: 'Smartphones',
      brandAndModel: '',
      estimatedQuantity: 10,
      condition: 'Brand New (Sealed)',
      contactName: '',
      contactEmail: '',
      notes: '',
    },
  });

  const onSubmit = async (values: SellInquiryFormValues) => {
    setError(null);
    const res = await fetch('/api/account/sell-inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(values),
    });
    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to submit sell inquiry.');
      return;
    }
    setSubmittedModel(values.brandAndModel);
    reset();
  };

  if (submittedModel) {
    return (
      <Card>
        <CardContent className="space-y-4 py-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-status-success" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">
              Sell inquiry submitted
            </h2>
            <p className="text-sm text-foreground-muted">
              Saved your buyback request for <strong>{submittedModel}</strong>. Signed-in users can
              track its status under <strong>Dashboard → Selling History</strong>.
            </p>
          </div>
          <Button variant="outline" onClick={() => setSubmittedModel(null)}>
            Submit another inquiry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold text-foreground">
          Request a Buyback Quote
        </h2>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Device Category"
              options={CATEGORY_OPTIONS}
              error={errors.category?.message}
              {...register('category')}
            />
            <Select
              label="Condition"
              options={CONDITION_OPTIONS}
              error={errors.condition?.message}
              {...register('condition')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <Input
              label="Brand & Model"
              placeholder="e.g., Samsung Galaxy S24 Ultra"
              error={errors.brandAndModel?.message}
              {...register('brandAndModel')}
            />
            <Input
              label="Est. Quantity"
              type="number"
              min={1}
              error={errors.estimatedQuantity?.message}
              {...register('estimatedQuantity')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Contact Name"
              placeholder="Your name"
              error={errors.contactName?.message}
              {...register('contactName')}
            />
            <Input
              label="Business Email"
              type="email"
              placeholder="name@company.example"
              error={errors.contactEmail?.message}
              {...register('contactEmail')}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sell-notes" className="block text-sm font-medium text-foreground">
              Additional Notes (optional)
            </label>
            <textarea
              id="sell-notes"
              rows={3}
              placeholder="Warranty status, packaging, preferred pickup city..."
              className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-subtle focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              {...register('notes')}
            />
            {errors.notes ? (
              <p className="text-xs text-status-danger">{errors.notes.message}</p>
            ) : null}
          </div>

          {error ? (
            <p className="text-xs font-medium text-status-danger">{error}</p>
          ) : null}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : 'Submit Inquiry'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
