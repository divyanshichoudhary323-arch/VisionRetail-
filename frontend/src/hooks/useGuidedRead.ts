import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

// ---- Tuning values ----
const CHECK_MS = 500; // how often the timer wakes up
const INTERVAL_MS = 3500; // time between two pictures (protects the Gemini quota)
const SETTLE_MS = 1500; // time to move the package after the app finished speaking
const BACKOFF_MS = 9000; // wait after a server error or quota limit
const WARMUP_MS = 1200; // let the camera adjust its exposure first
const MIN_BRIGHTNESS = 22; // 0-255, below this the picture is too dark to send
const W = 64;
const H = 36;

export type GuidedOutcome = 'clear' | 'unclear' | 'error';

interface Options {
  videoRef: RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  startCamera: () => Promise<boolean>;
  captureFrame: () => Promise<File | null>;
  /** Reads one picture and speaks the result or a short direction. */
  onPicture: (file: File) => Promise<GuidedOutcome>;
  onProblem: (problem: 'dark' | 'camera') => void;
  /** true while the app is speaking: no pictures are taken */
  paused: boolean;
}

export function useGuidedRead({
  videoRef,
  isStreaming,
  startCamera,
  captureFrame,
  onPicture,
  onProblem,
  paused,
}: Options) {
  const [active, setActive] = useState(false);

  const busyRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startedAtRef = useRef(0);
  const nextAtRef = useRef(0);
  const pausedRef = useRef(paused);
  const wasPausedRef = useRef(paused);

  // keep the latest callbacks without restarting the timer
  const captureRef = useRef(captureFrame);
  const onPictureRef = useRef(onPicture);
  const onProblemRef = useRef(onProblem);
  useEffect(() => {
    captureRef.current = captureFrame;
    onPictureRef.current = onPicture;
    onProblemRef.current = onProblem;
    pausedRef.current = paused;
    // after the app stops speaking, give the person a moment to move the package
    if (wasPausedRef.current && !paused) {
      nextAtRef.current = Math.max(nextAtRef.current, Date.now() + SETTLE_MS);
    }
    wasPausedRef.current = paused;
  });

  useEffect(() => {
    if (!isStreaming) setActive(false);
  }, [isStreaming]);

  useEffect(() => {
    if (!active || !isStreaming) return;

    const timer = window.setInterval(async () => {
      if (busyRef.current || pausedRef.current) return;
      const now = Date.now();
      if (now - startedAtRef.current < WARMUP_MS || now < nextAtRef.current) return;
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) return;

      // do not call the server when the picture is too dark
      if (!canvasRef.current) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        canvasRef.current = c;
      }
      const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, W, H);
        const { data } = ctx.getImageData(0, 0, W, H);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        if (sum / (data.length / 4) < MIN_BRIGHTNESS) {
          nextAtRef.current = now + INTERVAL_MS;
          onProblemRef.current('dark');
          return;
        }
      }

      busyRef.current = true;
      try {
        const file = await captureRef.current();
        if (!file) {
          onProblemRef.current('camera');
          nextAtRef.current = Date.now() + INTERVAL_MS;
          return;
        }
        const outcome = await onPictureRef.current(file);
        nextAtRef.current = Date.now() + (outcome === 'error' ? BACKOFF_MS : INTERVAL_MS);
      } catch {
        nextAtRef.current = Date.now() + BACKOFF_MS;
      } finally {
        busyRef.current = false;
      }
    }, CHECK_MS);

    return () => window.clearInterval(timer);
  }, [active, isStreaming, videoRef]);

  const start = useCallback(async () => {
    if (!isStreaming) {
      const ok = await startCamera();
      if (!ok) {
        onProblemRef.current('camera');
        return false;
      }
    }
    startedAtRef.current = Date.now();
    nextAtRef.current = 0;
    setActive(true);
    return true;
  }, [isStreaming, startCamera]);

  const stop = useCallback(() => {
    setActive(false);
  }, []);

  return { active, start, stop };
}