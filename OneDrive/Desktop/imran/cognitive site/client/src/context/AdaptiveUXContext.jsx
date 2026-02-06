import React, { createContext, useContext, useMemo, useState } from 'react';
import { useExperiment } from './ExperimentContext';

/**
 * Adaptive UX state:
 * - simplifiedMode: when true, UI reduces complexity (fewer filters, fewer choices, more guidance)
 *
 * This is intentionally minimal: the “intelligence” lives in hooks + analytics.
 */
const AdaptiveUXContext = createContext(null);

export function AdaptiveUXProvider({ children }) {
  const { variant } = useExperiment();
  // Variant B starts with a simplified baseline layout; Variant A is full UI by default.
  const [simplifiedMode, setSimplifiedMode] = useState(variant === 'B');
  const [reason, setReason] = useState('');

  const value = useMemo(
    () => ({
      simplifiedMode,
      reason,
      enableSimplifiedMode: (why) => {
        setReason(why || '');
        setSimplifiedMode(true);
      },
      disableSimplifiedMode: () => {
        setReason('');
        setSimplifiedMode(false);
      },
      setSimplifiedMode,
    }),
    [simplifiedMode, reason]
  );

  return <AdaptiveUXContext.Provider value={value}>{children}</AdaptiveUXContext.Provider>;
}

export function useAdaptiveUX() {
  const ctx = useContext(AdaptiveUXContext);
  if (!ctx) throw new Error('useAdaptiveUX must be used within AdaptiveUXProvider');
  return ctx;
}

