import React, { useState } from 'react';
import { useAnalytics } from '../context/AnalyticsContext';
import styles from './TLXModal.module.css';

/**
 * NASA-TLX survey modal: 6 dimensions, 0-100 scale.
 * Submits to analytics API and calls onClose/onSubmit.
 */
const DIMENSIONS = [
  { key: 'mentalDemand', label: 'Mental demand', low: 'Low', high: 'High' },
  { key: 'physicalDemand', label: 'Physical demand', low: 'Low', high: 'High' },
  { key: 'temporalDemand', label: 'Time pressure', low: 'Low', high: 'High' },
  { key: 'performance', label: 'How successful were you?', low: 'Perfect', high: 'Failure' },
  { key: 'effort', label: 'Effort', low: 'Low', high: 'High' },
  { key: 'frustration', label: 'Frustration', low: 'Low', high: 'High' },
];

export default function TLXModal({ taskId, taskName, onClose, onSubmit }) {
  const { submitTLX } = useAnalytics();
  const [values, setValues] = useState(
    DIMENSIONS.reduce((acc, d) => ({ ...acc, [d.key]: 50 }), {})
  );
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, v) => {
    const n = Math.max(0, Math.min(100, Number(v)));
    setValues((prev) => ({ ...prev, [key]: n }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitTLX(taskId, taskName, values);
      onSubmit?.();
      onClose?.();
    } catch (err) {
      // still close
      onSubmit?.();
      onClose?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="tlx-title">
      <div className={styles.modal}>
        <h2 id="tlx-title" className={styles.title}>Quick survey (NASA-TLX)</h2>
        <p className={styles.subtitle}>How did you feel during: {taskName || taskId}?</p>
        <form onSubmit={handleSubmit}>
          {DIMENSIONS.map((d) => (
            <div key={d.key} className={styles.row}>
              <label htmlFor={`tlx-${d.key}`}>
                {d.label}
                <span className={styles.rangeLabels}>
                  <span>{d.low}</span>
                  <span>{d.high}</span>
                </span>
              </label>
              <input
                id={`tlx-${d.key}`}
                type="range"
                min="0"
                max="100"
                value={values[d.key]}
                onChange={(e) => handleChange(d.key, e.target.value)}
                className={styles.slider}
              />
              <span className={styles.value} aria-live="polite">{values[d.key]}</span>
            </div>
          ))}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.secondary}>
              Skip
            </button>
            <button type="submit" disabled={submitting} className={styles.primary}>
              {submitting ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
