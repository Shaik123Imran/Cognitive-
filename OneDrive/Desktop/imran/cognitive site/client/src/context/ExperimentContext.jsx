import React, { createContext, useContext, useMemo, useState } from 'react';

const ExperimentContext = createContext(null);

function pickVariant() {
  const existing = sessionStorage.getItem('experiment_variant');
  if (existing === 'A' || existing === 'B') return existing;
  const v = Math.random() < 0.5 ? 'A' : 'B';
  sessionStorage.setItem('experiment_variant', v);
  return v;
}

export function ExperimentProvider({ children }) {
  const [experimentId] = useState('ui_layout_ab_v1');
  const [variant] = useState(pickVariant);

  const value = useMemo(() => ({ experimentId, variant }), [experimentId, variant]);
  return <ExperimentContext.Provider value={value}>{children}</ExperimentContext.Provider>;
}

export function useExperiment() {
  const ctx = useContext(ExperimentContext);
  if (!ctx) throw new Error('useExperiment must be used within ExperimentProvider');
  return ctx;
}

