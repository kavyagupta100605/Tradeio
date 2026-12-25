'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DeliveryLocation, KycStatus, LanguageCode } from '@/types';

export interface ActiveSessionPayload {
  id: string;
  email: string;
  displayName: string;
  businessName: string;
  role?: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN';
  kycStatus: KycStatus;
}

interface AuthState {
  isAuthenticated: boolean;
  isDemoSession: boolean;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  businessName: string | null;
  role: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN' | null;
  kycStatus: KycStatus;
  setSessionUser: (user: ActiveSessionPayload) => void;
  clearSessionUser: () => void;
  signInDemo: () => void;
  signOutDemo: () => void;
  setDemoKycStatus: (status: KycStatus) => void;
}

/**
 * Auth State Store (Zustand).
 * Syncs with real server HTTP-only cookie sessions via GET /api/auth/me,
 * keeping displayName & auth status preserved across reloads.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      isDemoSession: false,
      userId: null,
      email: null,
      displayName: null,
      businessName: null,
      role: null,
      kycStatus: 'not_submitted',
      setSessionUser: (user) =>
        set({
          isAuthenticated: true,
          isDemoSession: false,
          userId: user.id,
          email: user.email,
          displayName: user.displayName,
          businessName: user.businessName,
          role: user.role ?? 'RETAILER',
          kycStatus: user.kycStatus,
        }),
      clearSessionUser: () =>
        set({
          isAuthenticated: false,
          isDemoSession: false,
          userId: null,
          email: null,
          displayName: null,
          businessName: null,
          role: null,
          kycStatus: 'not_submitted',
        }),
      signInDemo: () =>
        set({
          isAuthenticated: true,
          isDemoSession: true,
          userId: 'demo-user',
          email: 'demo@marketbridge.example',
          displayName: 'Demo Retailer',
          businessName: 'Sample Electronics Store',
          role: 'RETAILER',
          kycStatus: 'approved',
        }),
      signOutDemo: () =>
        set({
          isAuthenticated: false,
          isDemoSession: false,
          userId: null,
          email: null,
          displayName: null,
          businessName: null,
          role: null,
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
