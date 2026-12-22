'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Smartphone, Star } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import { formatInr } from '@/lib/utils/format';
import type { PhoneSpecifications, Product } from '@/types';
import { DemoDataBanner } from './demo-data-banner';

function buildSpecRows(specs?: PhoneSpecifications): Array<{ label: string; value: string }> {
  if (!specs) return [];
  const orNA = (value: string | null) => value ?? 'Not available';

  return [
    { label: 'Display Size', value: orNA(specs.displaySize) },
    { label: 'Display Type', value: orNA(specs.displayType) },
    { label: 'Resolution', value: orNA(specs.resolution) },
    { label: 'Refresh Rate', value: orNA(specs.refreshRate) },
    { label: 'Processor', value: orNA(specs.processor) },
    { label: 'GPU', value: orNA(specs.gpu) },
    { label: 'RAM Options', value: specs.ramOptions.length ? specs.ramOptions.join(', ') : 'Not available' },
    { label: 'Storage Options', value: specs.storageOptions.length ? specs.storageOptions.join(', ') : 'Not available' },
    { label: 'Rear Camera', value: orNA(specs.rearCamera) },
    { label: 'Front Camera', value: orNA(specs.frontCamera) },
    { label: 'Battery Capacity', value: orNA(specs.batteryCapacity) },
    { label: 'Charging Speed', value: orNA(specs.chargingSpeed) },
    { label: 'Operating System', value: orNA(specs.operatingSystem) },
    { label: 'Network Connectivity', value: orNA(specs.networkConnectivity) },
    { label: '5G Support', value: specs.has5G === null ? 'Not available' : specs.has5G ? 'Yes' : 'No' },
    { label: 'SIM Type', value: orNA(specs.simType) },
    { label: 'Dimensions', value: orNA(specs.dimensions) },
    { label: 'Weight', value: orNA(specs.weight) },
    { label: 'Water Resistance', value: orNA(specs.waterResistance) },
  ];
}

export function ProductDetailView({ product }: { product: Product }) {
  const images =
    product.productImages && product.productImages.length > 0
      ? product.productImages
      : (product.images ?? (product.thumbnail ? [product.thumbnail] : [])).map((url) => ({
          url,
          alt: `${product.brandName} ${product.title}`,
        }));

  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0);
  const [imgFailed, setImgFailed] = React.useState(false);
  const [selectedVariantId, setSelectedVariantId] = React.useState(product.variants[0]?.id ?? '');

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const activeImage = images[selectedImageIndex] ?? images[0];
  const specRows = buildSpecRows(product.detailedSpecs);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <Link
        href="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      {product.isDemo ? <DemoDataBanner /> : null}

      <div className="grid gap-8 md:grid-cols-2">
        {/* Image gallery */}
        <div className="space-y-3">
          <Card className="overflow-hidden">
            <div className="aspect-square w-full bg-surface-muted">
              {activeImage && !imgFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeImage.url}
                  alt={activeImage.alt}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-contain p-6"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-foreground-subtle">
                  <Smartphone className="h-12 w-12 text-border-strong" aria-hidden="true" />
                  <span>Image unavailable</span>
                </div>
              )}
            </div>
          </Card>

          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, index) => (
                <button
                  key={`${img.url}-${index}`}
                  type="button"
                  onClick={() => {
                    setSelectedImageIndex(index);
                    setImgFailed(false);
                  }}
                  aria-label={`View image ${index + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-surface p-1 ${
                    selectedImageIndex === index
                      ? 'border-brand-primary ring-2 ring-brand-primary/20'
                      : 'border-border'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt} className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Product info & independent variant selector */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary" className="capitalize">
              {product.categorySlug}
            </Badge>
            {product.modelNumber ? (
              <Badge variant="default">Model: {product.modelNumber}</Badge>
            ) : null}
            {product.releaseYear ? <Badge variant="default">{product.releaseYear}</Badge> : null}
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
              {product.brandName}
              {product.manufacturer ? ` • ${product.manufacturer}` : ''}
            </p>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{product.title}</h1>
          </div>

          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-semibold text-foreground">{product.rating.toFixed(1)}</span>
            <span>Demo rating</span>
          </div>

          <p className="text-sm leading-relaxed text-foreground-muted">
            {product.overview || 'Description unavailable.'}
          </p>

          {/* Interactive variant selector — strictly independent per variant */}
          {product.variants.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Select Variant (RAM / Storage / Color)
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const active = variant.id === selectedVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-brand-primary bg-brand-primary-soft ring-2 ring-brand-primary/20'
                          : 'border-border bg-surface hover:border-border-strong'
                      }`}
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {[variant.ram, variant.storage].filter(Boolean).join(' / ') || 'Standard'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-foreground-muted">
                        {variant.colorHex ? (
                          <span
                            className="inline-block h-3 w-3 rounded-full border border-border-strong"
                            style={{ backgroundColor: variant.colorHex }}
                            aria-hidden="true"
                          />
                        ) : null}
                        {variant.colorName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Selected variant authoritative demo details */}
          {selectedVariant ? (
            <Card>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-status-warning">
                    Simulated Demo Wholesale Price
                  </span>
                  <Badge
                    variant={
                      selectedVariant.availabilityStatus === 'in_stock'
                        ? 'success'
                        : selectedVariant.availabilityStatus === 'low_stock'
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {selectedVariant.availabilityStatus.replace('_', ' ')} (Demo)
                  </Badge>
                </div>

                <p className="text-3xl font-bold text-foreground">
                  {typeof selectedVariant.demoWholesalePrice === 'number'
                    ? formatInr(selectedVariant.demoWholesalePrice)
                    : 'Unavailable'}
                </p>

                <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-foreground-subtle">Variant SKU</dt>
                    <dd className="font-mono text-xs font-semibold text-foreground">
                      {selectedVariant.sku}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground-subtle">Qty Available (Demo)</dt>
                    <dd className="font-semibold text-foreground">
                      {selectedVariant.stockQuantity} units
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground-subtle">MOQ (Demo)</dt>
                    <dd className="font-semibold text-foreground">{selectedVariant.moq} units</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted px-4 py-3 text-xs text-foreground-muted">
            Ordering, cart checkout, and payment processing are intentionally disabled for demo
            inventory. Quantities, MOQs, and wholesale prices shown above are simulated development
            data only.
          </div>
        </div>
      </div>

      {/* Full Technical Specifications Table */}
      {specRows.length > 0 ? (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Technical Specifications</h2>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <tbody>
                  {specRows.map((row, idx) => (
                    <tr
                      key={row.label}
                      className={idx % 2 === 0 ? 'bg-surface' : 'bg-surface-muted/60'}
                    >
                      <th className="w-48 px-5 py-3 font-medium text-foreground-muted">
                        {row.label}
                      </th>
                      <td className="px-5 py-3 text-foreground">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
