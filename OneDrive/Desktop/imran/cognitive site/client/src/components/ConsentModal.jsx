import React, { useState } from 'react';
import { useConsent } from '../context/ConsentContext';
import styles from './ConsentModal.module.css';

export default function ConsentModal() {
  const { consent, setConsent, acceptRecommended, rejectAll } = useConsent();
  const [local, setLocal] = useState(() => ({ ...consent, decided: true }));

  if (consent.decided) return null;

  const save = () => {
    setConsent({ ...local, decided: true });
  };

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <div className={styles.modal}>
        <h2 id="consent-title" className={styles.title}>Privacy & research consent</h2>
        <p className={styles.subtitle}>
          This prototype can collect interaction analytics to measure cognitive load. Choose what you’re comfortable with.
        </p>

        <div className={styles.options} role="group" aria-label="Consent options">
          <label className={styles.option}>
            <input
              type="checkbox"
              checked={local.analytics}
              onChange={(e) => setLocal((c) => ({ ...c, analytics: e.target.checked }))}
            />
            <span>
              <strong>Analytics tracking</strong>
              <span className={styles.note}>Clicks, navigation, time, scroll, form errors (no passwords).</span>
            </span>
          </label>

          <label className={styles.option}>
            <input
              type="checkbox"
              checked={local.nasaTlx}
              onChange={(e) => setLocal((c) => ({ ...c, nasaTlx: e.target.checked }))}
              disabled={!local.analytics}
            />
            <span>
              <strong>NASA‑TLX surveys</strong>
              <span className={styles.note}>Short survey prompts after tasks.</span>
            </span>
          </label>

          <label className={styles.option}>
            <input
              type="checkbox"
              checked={local.personalization}
              onChange={(e) => setLocal((c) => ({ ...c, personalization: e.target.checked }))}
              disabled={!local.analytics}
            />
            <span>
              <strong>Personalized recommendations</strong>
              <span className={styles.note}>Uses your interactions to reduce choice overload.</span>
            </span>
          </label>

          <label className={styles.option}>
            <input
              type="checkbox"
              checked={local.eyeTracking}
              onChange={(e) => setLocal((c) => ({ ...c, eyeTracking: e.target.checked }))}
              disabled={!local.analytics}
            />
            <span>
              <strong>Eye-tracking (optional)</strong>
              <span className={styles.note}>Only if a webcam-based eye tracker is enabled. Off by default.</span>
            </span>
          </label>

          <label className={styles.option}>
            <input
              type="checkbox"
              checked={local.anonymize}
              onChange={(e) => setLocal((c) => ({ ...c, anonymize: e.target.checked }))}
              disabled={!local.analytics}
            />
            <span>
              <strong>Anonymize analytics</strong>
              <span className={styles.note}>Stores a pseudonymous session/user key instead of direct identifiers.</span>
            </span>
          </label>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={rejectAll}>Reject all</button>
          <button type="button" className={styles.secondary} onClick={acceptRecommended}>Accept recommended</button>
          <button type="button" className={styles.primary} onClick={save}>Save choices</button>
        </div>

        <p className={styles.footer}>
          You can change these anytime in <strong>Privacy</strong>.
        </p>
      </div>
    </div>
  );
}

