import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useOverloadDetection } from '../hooks/useOverloadDetection';
import { useAdaptiveUX } from '../context/AdaptiveUXContext';
import ConsentModal from './ConsentModal';
import { useConsent } from '../context/ConsentContext';

export default function Layout() {
  useOverloadDetection({ enabled: true });
  const { simplifiedMode, reason, disableSimplifiedMode } = useAdaptiveUX();
  const { consent } = useConsent();
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <Header />
      {!consent.decided && <ConsentModal />}
      {simplifiedMode && (
        <div style={{ maxWidth: 1280, margin: '0.75rem auto 0', padding: '0 1rem' }}>
          <div style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <strong>Simple mode enabled</strong>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                (trigger: {reason || 'adaptive'})
              </span>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                We’re reducing options to lower cognitive load.
              </div>
            </div>
            <button type="button" onClick={disableSimplifiedMode} style={{ padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)' }}>
              Turn off
            </button>
          </div>
        </div>
      )}
      <main id="main" className="main-content">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
