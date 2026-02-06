import React from 'react';
import { useConsent } from '../context/ConsentContext';
import styles from './Privacy.module.css';

export default function Privacy() {
  const { consent, setConsent, optOutAnalytics } = useConsent();

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Privacy & accessibility</h1>

      <section className={styles.card} aria-label="Tracking preferences">
        <h2>Tracking preferences</h2>
        <label className={styles.option}>
          <input
            type="checkbox"
            checked={!!consent.analytics}
            onChange={(e) => setConsent((c) => ({ ...c, decided: true, analytics: e.target.checked }))}
          />
          <span>
            <strong>Analytics tracking</strong>
            <span className={styles.note}>Clicks, navigation, time, scroll, errors.</span>
          </span>
        </label>

        <label className={styles.option}>
          <input
            type="checkbox"
            checked={!!consent.nasaTlx}
            onChange={(e) => setConsent((c) => ({ ...c, decided: true, nasaTlx: e.target.checked }))}
            disabled={!consent.analytics}
          />
          <span>
            <strong>NASA‑TLX surveys</strong>
            <span className={styles.note}>Shown after major tasks.</span>
          </span>
        </label>

        <label className={styles.option}>
          <input
            type="checkbox"
            checked={!!consent.personalization}
            onChange={(e) => setConsent((c) => ({ ...c, decided: true, personalization: e.target.checked }))}
            disabled={!consent.analytics}
          />
          <span>
            <strong>Personalized recommendations</strong>
            <span className={styles.note}>Uses your interactions to reduce choice overload.</span>
          </span>
        </label>

        <label className={styles.option}>
          <input
            type="checkbox"
            checked={!!consent.anonymize}
            onChange={(e) => setConsent((c) => ({ ...c, decided: true, anonymize: e.target.checked }))}
            disabled={!consent.analytics}
          />
          <span>
            <strong>Anonymize analytics</strong>
            <span className={styles.note}>Store pseudonymous IDs instead of direct identifiers.</span>
          </span>
        </label>

        <button type="button" className={styles.danger} onClick={optOutAnalytics}>
          Opt out of tracking
        </button>
      </section>

      <section className={styles.card} aria-label="Accessibility">
        <h2>Accessibility</h2>
        <label className={styles.option}>
          <input
            type="checkbox"
            checked={consent.contrastMode === 'high'}
            onChange={(e) => setConsent((c) => ({ ...c, decided: true, contrastMode: e.target.checked ? 'high' : 'normal' }))}
          />
          <span>
            <strong>High contrast mode</strong>
            <span className={styles.note}>Improves readability for low-vision users.</span>
          </span>
        </label>
      </section>
    </div>
  );
}

