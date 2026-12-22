'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, Globe } from 'lucide-react';
import { Button, Card, CardContent, CardHeader } from '@/components/ui';
import { SUPPORTED_LANGUAGES } from '@/lib/config/site';
import { usePreferencesStore } from '@/store';
import type { LanguageCode } from '@/types';

export default function LanguageSelectionPage() {
  const router = useRouter();
  const savedLanguage = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const [selected, setSelected] = React.useState<LanguageCode>(savedLanguage);

  const handleContinue = () => {
    setLanguage(selected);
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card>
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 text-brand-primary">
            <Globe className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wide">Preferences</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Choose Your Language</h1>
          <p className="text-sm text-foreground-muted">
            Your selection is saved locally for this preview. Full multi-language UI translations
            are scheduled for Phase 3.
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = selected === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setSelected(lang.code)}
                  aria-pressed={active}
                  className={`relative flex flex-col items-start rounded-lg border px-3.5 py-3 text-left transition-colors ${
                    active
                      ? 'border-brand-primary bg-brand-primary-soft ring-2 ring-brand-primary/20'
                      : 'border-border bg-surface hover:border-border-strong'
                  }`}
                >
                  {active ? (
                    <Check
                      className="absolute right-2.5 top-2.5 h-4 w-4 text-brand-primary"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="text-sm font-semibold text-foreground">{lang.nativeLabel}</span>
                  <span className="text-xs text-foreground-muted">{lang.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button variant="ghost" onClick={() => router.back()}>
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => router.push('/')}>
                Skip for now
              </Button>
              <Button onClick={handleContinue}>Continue</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
