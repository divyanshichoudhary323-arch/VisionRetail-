import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

// ---- Tuning values: adjust these if scanning starts too easily or never starts ----
const CHECK_INTERVAL_MS = 400; // how often a small copy of the camera frame is checked
const STEADY_MS = 800; // the product must be held still and sharp this long
const MIN_BRIGHTNESS = 25; // 0-255, below this the picture is too dark
const MIN_DETAIL = 40; // sharpness score, below this the picture is blurry or empty
const MAX_MOTION = 12; // average pixel change between checks, above this it is moving
const NEW_SCENE_CHANGE = 22; // how different the picture must be to count as a new product
const MIN_GAP_MS = 4000; // minimum time between two scans (protects the Gemini quota)
const HINT_GAP_MS = 5000; // minimum time between spoken hints
const WARMUP_MS = 1500; // ignore the first frames while the camera adjusts its exposure
const W = 160;
const H = 90;

interface Options {
  videoRef: RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  startCamera: () => Promise<boolean>;
  captureFrame: () => Promise<File | null>;
  onCapture: (file: File) => Promise<void> | void;
  announce: (message: string) => void;
  debug?: boolean;
  paused?: boolean; // when true, nothing is checked or captured (used while the app is speaking)
}

function analyse(ctx: CanvasRenderingContext2D, video: HTMLVideoElement) {
  ctx.drawImage(video, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);
  const gray = new Uint8ClampedArray(W * H);
  let sum = 0;
  for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
    const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[p] = g;
    sum += g;
  }
  const brightness = sum / gray.length;

  // sharpness = variance of the Laplacian (higher means more fine detail)
  let s = 0;
  let s2 = 0;
  let n = 0;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const c = gray[y * W + x];
      const lap =
        4 * c - gray[(y - 1) * W + x] - gray[(y + 1) * W + x] - gray[y * W + x - 1] - gray[y * W + x + 1];
      s += lap;
      s2 += lap * lap;
      n++;
    }
  }
  const mean = s / n;
  const detail = s2 / n - mean * mean;
  return { gray, brightness, detail };
}

function meanAbsDiff(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

export function useAutoCapture({
  videoRef,
  isStreaming,
  startCamera,
  captureFrame,
  onCapture,
  announce,
  debug = false,
  paused = false,
}: Options) {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState('Auto scan is off.');

  const busyRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevRef = useRef<Uint8ClampedArray | null>(null);
  const capturedRef = useRef<Uint8ClampedArray | null>(null);
  const steadySinceRef = useRef<number | null>(null);
  const lastScanRef = useRef(0);
  const lastHintRef = useRef({ text: '', at: 0 });
  const startedAtRef = useRef(0);

  // keep the latest callbacks without restarting the timer
  const captureFrameRef = useRef(captureFrame);
  const onCaptureRef = useRef(onCapture);
  const announceRef = useRef(announce);
  const pausedRef = useRef(paused);
  useEffect(() => {
    captureFrameRef.current = captureFrame;
    onCaptureRef.current = onCapture;
    announceRef.current = announce;
    pausedRef.current = paused;
  });

  const hint = useCallback((text: string, force = false) => {
    setStatus(text);
    const now = Date.now();
    const last = lastHintRef.current;
    const isNew = text !== last.text && now - last.at > HINT_GAP_MS;
    const isRepeat = now - last.at > 20000;
    if (force || isNew || isRepeat) {
      lastHintRef.current = { text, at: now };
      announceRef.current(text);
    }
  }, []);

  useEffect(() => {
    if (!isStreaming) {
      setActive(false);
      setStatus('Auto scan is off.');
    }
  }, [isStreaming]);

  useEffect(() => {
    if (!active || !isStreaming) return;

    const timer = window.setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || busyRef.current) return;

      if (pausedRef.current) {
        prevRef.current = null;
        steadySinceRef.current = null;
        return;
      }

      if (!canvasRef.current) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        canvasRef.current = c;
      }
      const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const { gray, brightness, detail } = analyse(ctx, video);
      const prev = prevRef.current;
      prevRef.current = gray;
      if (!prev) return;
      const motion = meanAbsDiff(gray, prev);
      const now = Date.now();
      if (now - startedAtRef.current < WARMUP_MS) return;

      if (debug) {
        console.debug(
          `[auto-scan] brightness=${brightness.toFixed(0)} detail=${detail.toFixed(0)} motion=${motion.toFixed(1)}`
        );
      }

      // after a scan, wait until the picture clearly changes (a new product)
      if (capturedRef.current) {
        if (meanAbsDiff(gray, capturedRef.current) < NEW_SCENE_CHANGE) {
          steadySinceRef.current = null;
          return;
        }
        capturedRef.current = null;
      }
      if (now - lastScanRef.current < MIN_GAP_MS) {
        steadySinceRef.current = null;
        return;
      }

      let problem: string | null = null;
      if (brightness < MIN_BRIGHTNESS) problem = 'It is too dark. Move to a brighter place.';
      else if (motion > MAX_MOTION) problem = 'Hold the product still.';
      else if (detail < MIN_DETAIL) problem = 'Move the product a little closer to the camera.';
      if (problem) {
        steadySinceRef.current = null;
        hint(problem);
        return;
      }

      if (steadySinceRef.current === null) {
        steadySinceRef.current = now;
        setStatus('Hold still...');
        return;
      }
      if (now - steadySinceRef.current < STEADY_MS) return;

      // sharp and steady long enough: scan now
      busyRef.current = true;
      steadySinceRef.current = null;
      lastScanRef.current = now;
      hint('Hold still. Scanning.', true);
      try {
        const file = await captureFrameRef.current();
        if (file) {
          capturedRef.current = gray;
          await onCaptureRef.current(file);
        } else {
          hint('Could not take the picture. Please try again.', true);
        }
      } catch {
        hint('The scan failed. Please try again.', true);
      } finally {
        busyRef.current = false;
        lastScanRef.current = Date.now();
      }
    }, CHECK_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [active, isStreaming, videoRef, hint, debug]);

  const start = useCallback(async () => {
    if (!isStreaming) {
      const ok = await startCamera();
      if (!ok) {
        hint('The camera could not start.', true);
        return false;
      }
    }
    prevRef.current = null;
    capturedRef.current = null;
    steadySinceRef.current = null;
    lastScanRef.current = 0;
    startedAtRef.current = Date.now();
    setActive(true);
    hint('Auto scan is on. Hold the product in front of the camera and keep it still.', true);
    return true;
  }, [isStreaming, startCamera, hint]);

  const stop = useCallback(() => {
    setActive(false);
    steadySinceRef.current = null;
    setStatus('Auto scan is off.');
    announceRef.current('Auto scan stopped.');
  }, []);

  // Forget the last scanned picture so the next steady frame is scanned again (used after an unclear read).
  const rearm = useCallback(() => {
    capturedRef.current = null;
    steadySinceRef.current = null;
    lastScanRef.current = Date.now() - MIN_GAP_MS + 1500;
  }, []);

  return { active, status, start, stop, rearm };
}