'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DeliveryLocation, KycStatus, LanguageCode } from '@/types';

interface AuthState {
  isAuthenticated: boolean;
  displayName: string | null;
  businessName: string | null;
  kycStatus: KycStatus;
  signInDemo: () => void;
  signOutDemo: () => void;
  setDemoKycStatus: (status: KycStatus) => void;
}

/**
 * Phase 1 Demo Authentication Store (Zustand).
 * Allows previewing locked guest pricing vs. unlocked retailer UX without a real backend.
 * Replace with real server-backed auth/session in Phase 2.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      displayName: null,
      businessName: null,
      kycStatus: 'not_submitted',
      signInDemo: () =>
        set({
          isAuthenticated: true,
          displayName: 'Demo Retailer',
          businessName: 'Sample Electronics Store',
          kycStatus: 'approved',
        }),
      signOutDemo: () =>
        set({
          isAuthenticated: false,
          displayName: null,
          businessName: null,
          kycStatus: 'not_submitted',
        }),
      setDemoKycStatus: (status) => set({ kycStatus: status }),
    }),
    {
      name: 'marketbridge-demo-auth',
    }
  )
);

interface PreferencesState {
  language: LanguageCode;
  location: DeliveryLocation | null;
  setLanguage: (language: LanguageCode) => void;
  setLocation: (location: DeliveryLocation | null) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      language: 'en',
      location: null,
      setLanguage: (language) => set({ language }),
      setLocation: (location) => set({ location }),
    }),
    {
      name: 'marketbridge-preferences',
    }
  )
);
