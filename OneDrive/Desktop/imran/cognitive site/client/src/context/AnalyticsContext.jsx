import React, { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';
import { useExperiment } from './ExperimentContext';
import { useConsent } from './ConsentContext';

const AnalyticsContext = createContext(null);

function getSessionId() {
  let s = sessionStorage.getItem('analytics_session_id');
  if (!s) {
    s = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
    sessionStorage.setItem('analytics_session_id', s);
  }
  return s;
}

export function AnalyticsProvider({ children }) {
  const { user } = useAuth();
  const { experimentId, variant } = useExperiment();
  const { consent } = useConsent();
  const sessionIdRef = useRef(getSessionId());
  const taskStartTimeRef = useRef(null);
  const eventQueueRef = useRef([]);
  const flushTimeoutRef = useRef(null);
  const sessionUpsertedRef = useRef(false);
  const trackingEnabled = !!consent?.decided && !!consent?.analytics;

  // Upsert session (so backend can attribute analytics to A/B variant)
  useEffect(() => {
    if (!trackingEnabled) return;
    if (sessionUpsertedRef.current) return;
    sessionUpsertedRef.current = true;
    api
      .post('/analytics/session', {
        sessionId: sessionIdRef.current,
        experimentId,
        variant,
        consent: {
          analytics: !!consent.analytics,
          nasaTlx: !!consent.nasaTlx,
          eyeTracking: !!consent.eyeTracking,
          personalization: !!consent.personalization,
          anonymize: !!consent.anonymize,
        },
        device: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          isMobile: /Mobi|Android/i.test(navigator.userAgent),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          locale: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      })
      .catch(() => {});
  }, [experimentId, variant, trackingEnabled, consent]);

  const flush = useCallback(() => {
    if (!trackingEnabled) {
      eventQueueRef.current = [];
      return;
    }
    const queue = eventQueueRef.current;
    if (queue.length === 0) return;
    eventQueueRef.current = [];
    api.post('/analytics/events/batch', { events: queue }).catch(() => {});
  }, [trackingEnabled]);

  const scheduleFlush = useCallback(() => {
    if (flushTimeoutRef.current) clearTimeout(flushTimeoutRef.current);
    flushTimeoutRef.current = setTimeout(() => {
      flush();
      flushTimeoutRef.current = null;
    }, 1000);
  }, [flush]);

  const track = useCallback(
    (eventType, payload = {}) => {
      if (!trackingEnabled) return;
      const event = {
        sessionId: sessionIdRef.current,
        taskId: payload.taskId,
        eventType,
        page: typeof window !== 'undefined' ? window.location.pathname : '',
        payload: {
          ...payload,
          experimentId,
          variant,
          anonymize: !!consent?.anonymize,
          timestamp: Date.now(),
        },
      };
      eventQueueRef.current.push(event);
      scheduleFlush();
    },
    [scheduleFlush, experimentId, variant, trackingEnabled, consent]
  );

  const trackTaskStart = useCallback(
    (taskId, taskName) => {
      taskStartTimeRef.current = Date.now();
      track('task_start', { taskId, taskName });
    },
    [track]
  );

  const trackTaskComplete = useCallback(
    (taskId, taskName, success = true) => {
      const duration = taskStartTimeRef.current ? Date.now() - taskStartTimeRef.current : 0;
      track('task_complete', { taskId, taskName, duration, success });
      taskStartTimeRef.current = null;
    },
    [track]
  );

  const trackClick = useCallback(
    (payload) => track('click', payload),
    [track]
  );

  const trackPageView = useCallback(
    (page) => track('page_view', { page: page || (typeof window !== 'undefined' ? window.location.pathname : '') }),
    [track]
  );

  const trackScroll = useCallback(
    (depthPercent, page) => track('scroll', { depthPercent, page }),
    [track]
  );

  const trackFormError = useCallback(
    (field, message) => track('form_error', { field, message }),
    [track]
  );

  const trackSearch = useCallback(
    (query, resultsCount) => track('search', { query, resultsCount }),
    [track]
  );

  const trackFilterChange = useCallback(
    (filters) => track('filter_change', filters),
    [track]
  );

  const submitTLX = useCallback(
    async (taskId, taskName, dimensions) => {
      if (!trackingEnabled || !consent?.nasaTlx) return;
      const body = {
        sessionId: sessionIdRef.current,
        taskId,
        taskName,
        experimentId,
        variant,
        anonymize: !!consent?.anonymize,
        ...dimensions,
      };
      if (user?.id) body.userId = user.id;
      await api.post('/analytics/tlx', body);
    },
    [user, experimentId, variant, trackingEnabled, consent]
  );

  const submitHeat = useCallback(
    async (page, points, scrollDepths) => {
      if (!trackingEnabled) return;
      await api.post('/analytics/heat', {
        sessionId: sessionIdRef.current,
        userId: user?.id,
        page,
        anonymize: !!consent?.anonymize,
        points: points || [],
        scrollDepths: scrollDepths || [],
      });
    },
    [user, trackingEnabled, consent]
  );

  const value = {
    sessionId: sessionIdRef.current,
    experimentId,
    variant,
    trackingEnabled,
    track,
    trackTaskStart,
    trackTaskComplete,
    trackClick,
    trackPageView,
    trackScroll,
    trackFormError,
    trackSearch,
    trackFilterChange,
    submitTLX,
    submitHeat,
  };

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) throw new Error('useAnalytics must be used within AnalyticsProvider');
  return ctx;
}
