import { useCallback, useRef } from 'react';
import api from '../api/client';
import { useAnalytics } from '../context/AnalyticsContext';

/**
 * Prototype screenshot capture hook for admin heatmap overlays.
 *
 * IMPORTANT:
 * - Requires `html2canvas` dependency (added separately).
 * - Captures viewport screenshot of current page and posts to /api/analytics/snapshot.
 * - Throttled to avoid spamming.
 */
export function usePageSnapshot() {
  const { sessionId } = useAnalytics();
  const lastCaptureRef = useRef(0);

  const captureAndSend = useCallback(
    async ({ page, taskId } = {}) => {
      const now = Date.now();
      if (now - lastCaptureRef.current < 5000) return; // throttle: 1 per 5s
      lastCaptureRef.current = now;

      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(document.body, {
        useCORS: true,
        backgroundColor: '#ffffff',
        scale: 1,
        logging: false,
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight,
      });
      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.7);

      await api.post('/analytics/snapshot', {
        sessionId,
        page: page || window.location.pathname,
        taskId,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
        },
        imageDataUrl,
      });
    },
    [sessionId]
  );

  return { captureAndSend };
}

