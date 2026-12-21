import { notFound } from 'next/navigation';
import { Card, CardContent } from '@/components/ui';
import { POLICY_LINKS, SITE_CONFIG } from '@/lib/config/site';

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = POLICY_LINKS.find((item) => item.slug === slug);

  if (!policy) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">{policy.label}</h1>
      <Card>
        <CardContent className="space-y-3 text-sm leading-relaxed text-foreground-muted">
          <p>
            Placeholder policy document for <strong className="text-foreground">{SITE_CONFIG.name}</strong>{' '}
            (<code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs">/policy/{policy.slug}</code>).
          </p>
          <p>
            Replace this placeholder with reviewed legal content before launching to production
            retailers.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
