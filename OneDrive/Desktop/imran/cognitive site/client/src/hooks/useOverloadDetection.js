import { useEffect, useRef } from 'react';
import { useAnalytics } from '../context/AnalyticsContext';
import { useAdaptiveUX } from '../context/AdaptiveUXContext';

/**
 * Detect overload behavior and enable simplified UI dynamically.
 *
 * Overload heuristics (prototype, tunable):
 * - Long pause without interaction (>= 18s) while on decision-heavy pages (products/cart/checkout)
 * - Backtracking spike (>= 3 back/forward events in 60s)
 * - Filter churn spike (>= 6 filter changes in 45s)
 *
 * Logs:
 * - overload_detected
 * - ui_simplify_on (baseline snapshot)
 * - ui_simplify_off (after snapshot)
 */
export function useOverloadDetection({ enabled = true } = {}) {
  const { track } = useAnalytics();
  const { simplifiedMode, enableSimplifiedMode, disableSimplifiedMode } = useAdaptiveUX();

  const lastInteractionRef = useRef(Date.now());
  const backtrackRef = useRef([]); // timestamps
  const filterRef = useRef([]); // timestamps
  const simplifyBaselineRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
    };

    const onClick = () => markInteraction();
    const onKeydown = () => markInteraction();
    const onScroll = () => markInteraction();

    const onPopState = () => {
      const now = Date.now();
      backtrackRef.current = [...backtrackRef.current, now].filter((t) => now - t < 60_000);
      markInteraction();
    };

    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPopState);

    const interval = setInterval(() => {
      const now = Date.now();
      const path = window.location.pathname || '';
      const decisionHeavy = path.startsWith('/products') || path.startsWith('/cart') || path.startsWith('/checkout');

      if (!decisionHeavy) return;

      const pauseMs = now - lastInteractionRef.current;
      const backtracks = backtrackRef.current.length;
      const filterChurn = filterRef.current.filter((t) => now - t < 45_000).length;

      const overload =
        pauseMs >= 18_000 ||
        backtracks >= 3 ||
        filterChurn >= 6;

      if (overload && !simplifiedMode) {
        const reason =
          pauseMs >= 18_000 ? 'long_pause' :
          backtracks >= 3 ? 'backtracking' :
          'filter_churn';

        track('overload_detected', { reason, pauseMs, backtracks, filterChurn, page: path });

        simplifyBaselineRef.current = {
          at: now,
          pauseMs,
          backtracks,
          filterChurn,
          page: path,
        };

        track('ui_simplify_on', { reason, baseline: simplifyBaselineRef.current });
        enableSimplifiedMode(reason);
      }

      // auto-disable after 90s of simplified mode (prototype)
      if (simplifiedMode && simplifyBaselineRef.current) {
        const elapsed = now - simplifyBaselineRef.current.at;
        if (elapsed >= 90_000) {
          const after = {
            at: now,
            elapsedMs: elapsed,
            backtracks: backtrackRef.current.length,
            filterChurn: filterRef.current.length,
            page: path,
          };
          track('ui_simplify_off', { after, baseline: simplifyBaselineRef.current });
          simplifyBaselineRef.current = null;
          disableSimplifiedMode();
        }
      }
    }, 2000);

    return () => {
      clearInterval(interval);
      window.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeydown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPopState);
    };
  }, [enabled, simplifiedMode, track, enableSimplifiedMode, disableSimplifiedMode]);

  // Public API to record “filter churn” without wiring into all components
  const recordFilterChange = () => {
    const now = Date.now();
    filterRef.current = [...filterRef.current, now].slice(-50);
    lastInteractionRef.current = now;
  };

  return { recordFilterChange };
}

