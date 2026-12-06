import { useState, useRef, useCallback, useEffect } from 'react';

export type CameraPermissionState =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'error';

export type FacingMode = 'environment' | 'user';

const DEVICE_KEY = 'visionretail:cameraDeviceId';
// On laptops and desktops, cameras with phone-like or virtual names are avoided.
const PHONE_LIKE =
  /phone|link to windows|cross.?device|iphone|android|continuity|virtual|droidcam|iriun|epoccam|camo|obs/i;
const BUILT_IN = /integrated|built.?in|internal|webcam|hd camera|uvc|usb|front|facetime|user.?facing|realtek|chicony/i;

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function scoreDevice(device: MediaDeviceInfo): number {
  const label = device.label || '';
  let score = 0;
  if (BUILT_IN.test(label)) score += 10;
  if (PHONE_LIKE.test(label)) score -= 20;
  return score;
}

function readSavedDeviceId(): string | null {
  try {
    return window.localStorage.getItem(DEVICE_KEY);
  } catch {
    return null;
  }
}

function saveDeviceId(id: string) {
  try {
    window.localStorage.setItem(DEVICE_KEY, id);
  } catch {
    // storage may be unavailable; the choice is just not remembered
  }
}

async function openDesktopCamera(
  baseVideo: MediaTrackConstraints,
  forcedDeviceId: string | undefined,
  onDevices: (list: MediaDeviceInfo[]) => void
): Promise<MediaStream> {
  const first = await navigator.mediaDevices.getUserMedia({ video: baseVideo, audio: false });
  let list: MediaDeviceInfo[] = [];
  try {
    list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  } catch {
    list = [];
  }
  onDevices(list);

  const currentId = first.getVideoTracks()[0]?.getSettings().deviceId;
  const saved = forcedDeviceId ?? readSavedDeviceId();
  let wanted: string | undefined;
  if (saved && list.some((d) => d.deviceId === saved)) {
    wanted = saved;
  } else if (list.length > 1) {
    const best = [...list].sort((a, b) => scoreDevice(b) - scoreDevice(a))[0];
    const current = list.find((d) => d.deviceId === currentId);
    if (best && (!current || scoreDevice(best) > scoreDevice(current))) wanted = best.deviceId;
  }

  if (wanted && wanted !== currentId) {
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        video: { ...baseVideo, deviceId: { exact: wanted } },
        audio: false,
      });
      first.getTracks().forEach((t) => t.stop());
      return next;
    } catch {
      // keep the first camera if the preferred one cannot be opened
    }
  }
  return first;
}

export function useCamera() {
  const mobile = isMobileDevice();
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [permissionState, setPermissionState] = useState<CameraPermissionState>('idle');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<FacingMode>(() =>
    isMobileDevice() ? 'environment' : 'user'
  );
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceLabel, setActiveDeviceLabel] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeDeviceIdRef = useRef<string>('');

  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsSupported(false);
      setPermissionState('unavailable');
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = useCallback(
    async (requestedMode?: FacingMode, forcedDeviceId?: string) => {
      const mode = requestedMode ?? facingMode;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsSupported(false);
        setPermissionState('unavailable');
        const msg =
          'Camera access is unavailable in this browser or context (HTTPS/localhost required). Please use the Image Upload fallback.';
        setError(msg);
        return false;
      }

      stopCamera();
      setPermissionState('requesting');
      setError(null);

      try {
        const baseVideo: MediaTrackConstraints = {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
        const stream = mobile
          ? await navigator.mediaDevices.getUserMedia({
              video: { ...baseVideo, facingMode: { ideal: mode } },
              audio: false,
            })
          : await openDesktopCamera(baseVideo, forcedDeviceId, setDevices);

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        activeDeviceIdRef.current = track?.getSettings().deviceId ?? '';
        setActiveDeviceLabel(track?.label ?? '');
        setPermissionState('granted');
        setIsStreaming(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        return true;
      } catch (err: any) {
        setIsStreaming(false);
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setPermissionState('denied');
          setError(
            'Camera permission was denied. Grant camera access in your browser settings or upload a product photo below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setPermissionState('unavailable');
          setError('No camera hardware detected on this device. Please use the Image Upload fallback.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setPermissionState('error');
          setError('Camera is currently in use by another application. Close other camera apps or upload an image.');
        } else {
          setPermissionState('error');
          setError(err?.message || 'Unable to start camera. Please use the Image Upload fallback.');
        }
        return false;
      }
    },
    [facingMode, mobile, stopCamera]
  );

  const switchCamera = useCallback(async () => {
    if (mobile) {
      const nextMode: FacingMode = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextMode);
      if (isStreaming) await startCamera(nextMode);
      return;
    }
    if (devices.length < 2) return;
    const idx = devices.findIndex((d) => d.deviceId === activeDeviceIdRef.current);
    const next = devices[(idx + 1) % devices.length];
    saveDeviceId(next.deviceId);
    if (isStreaming) await startCamera(undefined, next.deviceId);
  }, [devices, facingMode, isStreaming, mobile, startCamera]);

  const captureFrame = useCallback(async (): Promise<File | null> => {
    const video = videoRef.current;
    if (!video || !isStreaming || video.videoWidth === 0 || video.videoHeight === 0) {
      setError('Camera video stream is not ready yet. Please wait a moment and try again.');
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Could not initialize image capture canvas.');
      return null;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError('Failed to capture image frame from camera.');
            resolve(null);
            return;
          }
          const file = new File([blob], `camera_capture_${Date.now()}.jpg`, {
            type: 'image/jpeg',
          });
          resolve(file);
        },
        'image/jpeg',
        0.92
      );
    });
  }, [isStreaming]);

  return {
    videoRef,
    isSupported,
    permissionState,
    isStreaming,
    facingMode,
    error,
    devices,
    activeDeviceLabel,
    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
  };
}