import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'consent_v1';

const defaultConsent = {
  decided: false,
  analytics: false,
  nasaTlx: false,
  eyeTracking: false,
  personalization: false,
  anonymize: true, // default to privacy-preserving analytics if enabled
  contrastMode: 'normal', // 'normal' | 'high'
};

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultConsent;
    const parsed = JSON.parse(raw);
    return { ...defaultConsent, ...parsed };
  } catch {
    return defaultConsent;
  }
}

const ConsentContext = createContext(null);

export function ConsentProvider({ children }) {
  const [consent, setConsent] = useState(readStored);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  }, [consent]);

  // Apply contrast mode at document level
  useEffect(() => {
    document.body.dataset.contrast = consent.contrastMode === 'high' ? 'high' : 'normal';
  }, [consent.contrastMode]);

  const value = useMemo(
    () => ({
      consent,
      setConsent,
      acceptRecommended: () =>
        setConsent((c) => ({
          ...c,
          decided: true,
          analytics: true,
          nasaTlx: true,
          personalization: true,
          anonymize: true,
          eyeTracking: false,
        })),
      rejectAll: () =>
        setConsent((c) => ({
          ...c,
          decided: true,
          analytics: false,
          nasaTlx: false,
          personalization: false,
          eyeTracking: false,
          anonymize: true,
        })),
      optOutAnalytics: () =>
        setConsent((c) => ({
          ...c,
          analytics: false,
          nasaTlx: false,
          personalization: false,
          eyeTracking: false,
        })),
    }),
    [consent]
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}

