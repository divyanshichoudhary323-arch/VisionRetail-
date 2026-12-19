import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useCamera } from '@/hooks/useCamera';
import { useGuidedRead, GuidedOutcome } from '@/hooks/useGuidedRead';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { useAuth } from '@/context/AuthContext';
import { saveHistoryItem } from '@/services/module9Api';
import { getLocalPreferences } from '@/services/userPreferences';
import {
  fetchOCRStatus,
  readProductLabelImage,
  OCRStatusResponse,
  SmartLabelResponse,
} from '@/services/ocrApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Camera,
  CameraOff,
  Upload,
  ScanText,
  Volume2,
  VolumeX,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  SwitchCamera,
  RotateCcw,
  Loader2,
  Image as ImageIcon,
  Languages,
  Info,
  Calendar,
  DollarSign,
  Barcode,
  ShieldAlert,
  FileText,
  Sparkles,
} from 'lucide-react';

const ALLOWED_EXTENSIONS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const GUIDE_TEXT: Record<string, { en: string; hi: string }> = {
  MOVE_LEFT: { en: 'Move the package a little to the left.', hi: 'पैकेट को थोड़ा बाईं ओर ले जाएं।' },
  MOVE_RIGHT: { en: 'Move the package a little to the right.', hi: 'पैकेट को थोड़ा दाईं ओर ले जाएं।' },
  MOVE_UP: { en: 'Move the package a little up.', hi: 'पैकेट को थोड़ा ऊपर ले जाएं।' },
  MOVE_DOWN: { en: 'Move the package a little down.', hi: 'पैकेट को थोड़ा नीचे ले जाएं।' },
  CLOSER: { en: 'Bring the package a little closer.', hi: 'पैकेट को थोड़ा करीब लाएं।' },
  FARTHER: { en: 'Move the package a little farther away.', hi: 'पैकेट को थोड़ा दूर ले जाएं।' },
  TILT: { en: 'Tilt the package a little to avoid the glare.', hi: 'चमक से बचने के लिए पैकेट को थोड़ा झुकाएं।' },
  TURN_OVER: {
    en: 'Turn the package around. Look for the side with the printed details.',
    hi: 'पैकेट को पलटें। जिस तरफ तारीख और कीमत छपी हो वह दिखाएं।',
  },
  DARK: { en: 'It is too dark. Move to a brighter place.', hi: 'रोशनी कम है। कृपया तेज़ रोशनी में जाएं।' },
  NO_LABEL: { en: 'I cannot see the package. Hold it in front of the camera.', hi: 'पैकेट नहीं दिख रहा। उसे कैमरे के सामने पकड़ें।' },
  DEFAULT: { en: 'Move the package slowly in front of the camera.', hi: 'पैकेट को धीरे-धीरे कैमरे के सामने घुमाएं।' },
};

function isClearRead(res: SmartLabelResponse): boolean {
  if (res.poor_image_quality) return false;
  const hard = [
    Boolean(res.price),
    res.manufacturing_date.detected,
    res.expiry_date.detected,
    res.barcode.detected,
  ].filter(Boolean).length;
  return hard >= 2 || (hard >= 1 && Boolean(res.product_name));
}

function pickGuide(hint: string | null | undefined, unclearCount: number, flip: boolean, hindi: boolean): string {
  let key = (hint || '').toUpperCase();
  if (unclearCount % 4 === 0 || key === 'GOOD') key = 'TURN_OVER';
  if (flip && key === 'MOVE_LEFT') key = 'MOVE_RIGHT';
  else if (flip && key === 'MOVE_RIGHT') key = 'MOVE_LEFT';
  const entry = GUIDE_TEXT[key] ?? GUIDE_TEXT.DEFAULT;
  return hindi ? entry.hi : entry.en;
}

export const SmartLabelReaderPanel: React.FC = () => {
  const [statusInfo, setStatusInfo] = useState<OCRStatusResponse | null>(null);
  const [language, setLanguage] = useState<'en-US' | 'hi-IN'>(() => getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US');
  const [demoScenario, setDemoScenario] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [result, setResult] = useState<SmartLabelResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { token } = useAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { announce } = useLiveAnnouncer();
  const isHindi = language === 'hi-IN';

  useEffect(() => {
    const onLang = (e: Event) => setLanguage((e as CustomEvent<'en-US' | 'hi-IN'>).detail);
    window.addEventListener('vr:language', onLang);
    return () => window.removeEventListener('vr:language', onLang);
  }, []);

  const {
    videoRef,
    isSupported: cameraSupported,
    permissionState,
    isStreaming,
    facingMode,
    error: cameraError,
    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
  } = useCamera();

  const {
    isSupported: ttsSupported,
    isSpeaking,
    isPreparingSpeech,
    autoSpeak,
    speak,
    stopSpeaking,
  } = useTextToSpeech();

  useEffect(() => {
    fetchOCRStatus()
      .then((data) => setStatusInfo(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const runOCR = useCallback(
    async (file: File, source: 'camera' | 'upload'): Promise<SmartLabelResponse | null> => {
      setErrorMsg(null);
      setResult(null);
      setIsReading(true);
      stopSpeaking();

      const url = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });

      announce(
        isHindi
          ? 'उत्पाद लेबल का पाठ पढ़ा जा रहा है...'
          : 'Reading product label text with OCR. Please wait...',
        'polite'
      );

      try {
        const res = await readProductLabelImage(file, {
          language,
          source,
          demoScenario: demoScenario || undefined,
        });
        setResult(res);
        if (token) {
          void saveHistoryItem(token, {
            scan_type: 'ocr',
            product_name: res.product_name || 'Unidentified label',
            category: 'Product label',
            summary: res.spoken_summary,
            details: { raw_ocr_text: res.raw_ocr_text, ingredients: res.ingredients, allergens: res.allergens, nutrition: res.nutritional_info, expiry_date: res.expiry_date, warnings: res.date_warnings, price: res.price, barcode: res.barcode },
            is_simulated: res.is_simulated,
          }).catch(() => announce('The label was read, but it could not be saved to scan history.', 'polite'));
        }
        setIsReading(false);

        if (ttsSupported && autoSpeak) {
          speak(res.spoken_summary, language);
        }
        announce(res.spoken_summary, 'assertive');
        return res;
      } catch (err: any) {
        setIsReading(false);
        const msg =
          err?.message ||
          'OCR Smart Label Reader service failed. Please verify backend connection and try again.';
        setErrorMsg(msg);
        announce(msg, 'assertive');
        return null;
      }
    },
    [announce, autoSpeak, demoScenario, isHindi, language, speak, stopSpeaking, ttsSupported, token]
  );

  const handleStartCamera = async () => {
    setErrorMsg(null);
    const ok = await startCamera();
    if (ok) {
      announce(
        isHindi
          ? 'लेबल स्कैनिंग के लिए कैमरा सक्रिय है।'
          : 'Camera active for label scanning. Align the product label and press Detect Label.',
        'assertive'
      );
    } else if (cameraError) {
      announce(cameraError, 'assertive');
    }
  };

  const handleCaptureAndRead = async () => {
    const file = await captureFrame();
    if (!file) {
      announce('Could not capture label frame from camera.', 'assertive');
      return;
    }
    stopCamera();
    await runOCR(file, 'camera');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.type && !ALLOWED_EXTENSIONS.includes(file.type.toLowerCase())) {
      const msg = `Unsupported file format '${file.type}'. Please upload a JPEG, PNG, or WebP label image.`;
      setErrorMsg(msg);
      announce(msg, 'assertive');
      return;
    }

    if (isStreaming) stopCamera();
    await runOCR(file, 'upload');
  };

  const handleScanAgain = () => {
    stopSpeaking();
    setResult(null);
    setErrorMsg(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    announce('Cleared previous label scan. Ready to capture or upload another label.', 'polite');
  };

  // ---- Guided hands-free reading ----
  const lastSignatureRef = useRef('');
  const unclearCountRef = useRef(0);
  const flip = facingMode !== 'environment'; // a front camera mirrors left and right

  const sayShort = useCallback(
    (text: string) => {
      announce(text, 'polite');
      if (ttsSupported) speak(text, language);
    },
    [announce, speak, ttsSupported, language]
  );

  const readGuided = useCallback(
    async (file: File): Promise<GuidedOutcome> => {
      try {
        const res = await readProductLabelImage(file, {
          language,
          source: 'camera',
          demoScenario: demoScenario || undefined,
        });
        if (isClearRead(res)) {
          unclearCountRef.current = 0;
          const signature = [
            res.product_name,
            res.price,
            res.manufacturing_date.normalized_date,
            res.expiry_date.normalized_date,
          ].join('|');
          if (signature === lastSignatureRef.current) return 'clear'; // same label again: stay quiet
          lastSignatureRef.current = signature;
          setErrorMsg(null);
          setResult(res);
          if (token) {
            void saveHistoryItem(token, {
              scan_type: 'ocr',
              product_name: res.product_name || 'Unidentified label',
              category: 'Product label',
              summary: res.spoken_summary,
              details: { raw_ocr_text: res.raw_ocr_text, ingredients: res.ingredients, allergens: res.allergens, nutrition: res.nutritional_info, expiry_date: res.expiry_date, warnings: res.date_warnings, price: res.price, barcode: res.barcode },
              is_simulated: res.is_simulated,
            }).catch(() => announce('The label was read, but it could not be saved to scan history.', 'polite'));
          }
          announce(res.spoken_summary, 'assertive');
          if (ttsSupported && autoSpeak) speak(res.spoken_summary, language);
          return 'clear';
        }
        // not clear: only a short direction, never the long summary
        unclearCountRef.current += 1;
        sayShort(pickGuide(res.framing_hint, unclearCountRef.current, flip, isHindi));
        return 'unclear';
      } catch (err: any) {
        setErrorMsg(
          err?.message || 'OCR Smart Label Reader service failed. Please verify backend connection and try again.'
        );
        sayShort(isHindi ? 'एक क्षण रुकें।' : 'One moment please.');
        return 'error';
      }
    },
    [announce, autoSpeak, demoScenario, flip, isHindi, language, sayShort, speak, token, ttsSupported]
  );

  const {
    active: guidedActive,
    start: guidedStart,
    stop: guidedStop,
  } = useGuidedRead({
    videoRef,
    isStreaming,
    startCamera,
    captureFrame,
    paused: isSpeaking || isPreparingSpeech,
    onPicture: readGuided,
    onProblem: (problem) =>
      sayShort(
        problem === 'dark'
          ? isHindi ? GUIDE_TEXT.DARK.hi : GUIDE_TEXT.DARK.en
          : isHindi ? 'कैमरा काम नहीं कर रहा।' : 'I cannot use the camera.'
      ),
  });

  const startGuided = useCallback(async () => {
    unclearCountRef.current = 0;
    lastSignatureRef.current = '';
    const ok = await guidedStart();
    if (ok) {
      sayShort(
        isHindi
          ? 'पैकेट को कैमरे के सामने रखें। मैं आपको बताता रहूँगा।'
          : 'Hold the package in front of the camera. I will guide you.'
      );
    }
  }, [guidedStart, isHindi, sayShort]);

  // Started by the voice assistant ("read label"): begin auto read by itself.
  const location = useLocation();
  const autostartStamp = (location.state as { autostart?: number | boolean } | null)?.autostart;
  const lastAutostart = useRef<unknown>(null);
  useEffect(() => {
    if (autostartStamp && lastAutostart.current !== autostartStamp) {
      lastAutostart.current = autostartStamp;
      void startGuided();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autostartStamp]);

  // The voice assistant says "stop": stop auto read and switch the camera off.
  useEffect(() => {
    const onStop = () => {
      guidedStop();
      stopCamera();
      stopSpeaking();
    };
    window.addEventListener('vr:stop', onStop);
    return () => window.removeEventListener('vr:stop', onStop);
  });

  // Alt+A starts or stops auto read.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === 'KeyA') {
        e.preventDefault();
        if (guidedActive) guidedStop();
        else void startGuided();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isDemoActive = statusInfo ? !statusInfo.ocr_configured : true;
  const activeCameraAlert =
    cameraError ||
    (!cameraSupported
      ? 'Camera API is unavailable in this browser. Use the Image Upload Fallback below.'
      : null);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* 1. OCR Engine Status & Language Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-jet-surface border border-aubergine-border">
        <div className="space-y-1 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusInfo?.ocr_configured ? 'cyan' : 'warning'} size="sm">
              OCR Engine: {statusInfo?.ocr_configured ? statusInfo.active_provider : 'Demo Placeholder Mode'}
            </Badge>
            <Badge variant="amethyst" size="sm">
              Non-Guessing Strict Parser
            </Badge>
          </div>
          <p className="text-xs text-silver-muted">
            {statusInfo
              ? statusInfo.status_message
              : 'Modular OCR extraction with strict date validation and raw text preservation.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Languages className="w-4 h-4 text-cyan" aria-hidden="true" />
          <div
            role="group"
            aria-label="Spoken summary language"
            className="flex items-center gap-1 p-1 rounded-lg bg-jet border border-aubergine-border"
          >
            <button
              type="button"
              onClick={() => {
                setLanguage('en-US');
                announce('Label reading language set to English', 'polite');
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                language === 'en-US'
                  ? 'bg-amethyst text-white'
                  : 'text-silver-muted hover:text-white'
              }`}
              aria-pressed={language === 'en-US'}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                setLanguage('hi-IN');
                announce('लेबल पढ़ने की भाषा हिंदी चुनी गई है', 'polite');
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                language === 'hi-IN'
                  ? 'bg-amethyst text-white'
                  : 'text-silver-muted hover:text-white'
              }`}
              aria-pressed={language === 'hi-IN'}
            >
              हिन्दी
            </button>
          </div>
        </div>
      </div>

      {/* Transparent Demo Mode Notice & Scenario Selector */}
      {isDemoActive && (
        <div
          role="note"
          className="p-4 rounded-xl bg-marigold-soft border border-marigold/50 text-silver text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-2.5">
            <Info className="w-5 h-5 text-marigold shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-bold text-marigold block">
                Demo OCR Mode Active
              </span>
              <span className="text-xs text-silver-muted">
                No local Tesseract binary or cloud OCR_API_KEY is configured. Sample OCR text is parsed strictly without guessing missing fields.
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <label htmlFor="ocr-demo-scenario" className="sr-only">
              OCR Demo Test Scenario
            </label>
            <select
              id="ocr-demo-scenario"
              value={demoScenario}
              onChange={(e) => setDemoScenario(e.target.value)}
              className="bg-jet border border-aubergine-border rounded-lg px-3 py-2 text-xs text-silver focus:ring-2 focus:ring-cyan focus:outline-none"
            >
              <option value="">Demo: Auto-select Sample Label</option>
              <option value="full_label">Demo: Complete Product Label</option>
              <option value="expired_product">Demo: Expired Product Warning</option>
              <option value="near_expiry">Demo: Expiring Soon Warning</option>
              <option value="missing_fields">Demo: Partial / Missing Fields</option>
              <option value="poor_quality">Demo: Poor Image Quality</option>
              <option value="service_failure">Demo: Simulate OCR Failure</option>
            </select>
          </div>
        </div>
      )}

      <Card className="border-cyan/60 p-4 sm:p-6 space-y-3 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan" aria-hidden="true" />
              Hands-Free Auto Read
            </h2>
            <p className="text-sm text-silver-muted">
              Say &ldquo;read label&rdquo; or press <strong className="text-white">Alt + A</strong>, then hold the
              package in front of the camera and move it as prompted. It is read automatically and the result is
              spoken.
            </p>
          </div>
          <Button
            variant={guidedActive ? 'warning' : 'accent'}
            size="lg"
            onClick={() => {
              if (guidedActive) guidedStop();
              else void startGuided();
            }}
            disabled={isReading && !guidedActive}
            leftIcon={<Sparkles className="w-5 h-5" aria-hidden="true" />}
            className="font-bold justify-center"
          >
            {guidedActive ? 'Stop Auto Read' : 'Start Auto Read'}
          </Button>
        </div>
        <p role="status" aria-live="polite" className="text-sm font-semibold text-cyan">
          {guidedActive ? 'Reading... move the package slowly in front of the camera.' : 'Auto read is off.'}
        </p>
      </Card>

      {/* 2. Camera Capture & Image Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 border-amethyst/60 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScanText className="w-5 h-5 text-cyan" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">Capture Label Photo</h2>
            </div>
            <Badge
              variant={
                permissionState === 'granted'
                  ? 'cyan'
                  : permissionState === 'denied' || permissionState === 'unavailable'
                  ? 'warning'
                  : 'outline'
              }
              size="sm"
            >
              {isStreaming
                ? `Streaming (${facingMode === 'environment' ? 'Rear' : 'Front'})`
                : permissionState === 'denied'
                ? 'Permission Denied'
                : permissionState === 'unavailable'
                ? 'Camera Unavailable'
                : 'Standby'}
            </Badge>
          </div>

          <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-xl bg-jet border-2 border-aubergine-border overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${isStreaming ? 'block' : 'hidden'}`}
              aria-label="Live camera viewfinder for package label OCR"
            />

            {!isStreaming && previewUrl && (
              <img
                src={previewUrl}
                alt="Captured or uploaded product label preview"
                className="w-full h-full object-contain bg-jet"
              />
            )}

            {!isStreaming && !previewUrl && (
              <div className="p-6 text-center space-y-3 max-w-sm">
                <div className="w-16 h-16 rounded-2xl bg-aubergine/80 border border-aubergine-border flex items-center justify-center mx-auto text-cyan">
                  {permissionState === 'denied' || !cameraSupported ? (
                    <CameraOff className="w-8 h-8 text-marigold" aria-hidden="true" />
                  ) : (
                    <ScanText className="w-8 h-8 text-cyan" aria-hidden="true" />
                  )}
                </div>
                <p className="text-sm text-silver-muted">
                  Focus the back or nutrition panel of the package in good lighting, or upload a label photo.
                </p>
              </div>
            )}

            {isReading && (
              <div
                aria-live="polite"
                className="absolute inset-0 bg-jet/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-cyan"
              >
                <Loader2 className="w-10 h-10 animate-spin" aria-hidden="true" />
                <span className="text-sm font-bold tracking-wide">
                  Extracting &amp; Validating Label Text...
                </span>
              </div>
            )}
          </div>

          {activeCameraAlert && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-marigold-soft border border-marigold/60 text-marigold text-xs font-medium flex items-start gap-2 text-left"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{activeCameraAlert}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            {!isStreaming ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleStartCamera}
                disabled={isReading}
                leftIcon={<Camera className="w-5 h-5 text-cyan" aria-hidden="true" />}
                className="flex-1 justify-center"
              >
                {permissionState === 'denied' ? 'Retry Camera Permission' : 'Start Camera'}
              </Button>
            ) : (
              <>
                <Button
                  variant="accent"
                  size="lg"
                  onClick={handleCaptureAndRead}
                  disabled={isReading}
                  leftIcon={<Sparkles className="w-5 h-5 text-jet" aria-hidden="true" />}
                  className="flex-1 justify-center font-bold"
                >
                  Detect Label
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={switchCamera}
                  aria-label="Flip front and rear camera"
                  leftIcon={<SwitchCamera className="w-5 h-5 text-cyan" aria-hidden="true" />}
                >
                  Flip
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={stopCamera}
                  aria-label="Stop camera"
                >
                  Stop
                </Button>
              </>
            )}
          </div>
        </Card>

        {/* Image Upload Fallback */}
        <Card className="lg:col-span-5 border-aubergine-border p-4 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-cyan" aria-hidden="true" />
                <h2 className="text-lg font-bold text-white">Upload Label Image</h2>
              </div>
              <Badge variant="outline" size="sm">
                JPEG, PNG, WebP
              </Badge>
            </div>
            <p className="text-sm text-silver-muted leading-relaxed">
              Upload a clear photo of ingredients, expiry dates, MRP tag, or nutrition panel for strict text extraction.
            </p>
          </div>

          <div
            className="border-2 border-dashed border-aubergine-border hover:border-cyan rounded-xl p-6 text-center space-y-3 bg-jet/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Upload product label image file. Supports JPEG, PNG, and WebP."
          >
            <ImageIcon className="w-10 h-10 text-cyan mx-auto" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">Select Label Photo</p>
              <p className="text-xs text-silver-muted mt-1">
                Max {statusInfo?.max_image_size_mb || 10} MB &bull; Preserves original OCR text
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="sr-only"
            aria-label="Choose product label image file"
          />

          <Button
            variant="secondary"
            size="lg"
            onClick={() => fileInputRef.current?.click()}
            disabled={isReading}
            leftIcon={<Upload className="w-5 h-5 text-cyan" aria-hidden="true" />}
            className="w-full justify-center"
          >
            Choose Label Image
          </Button>
        </Card>
      </div>

      {/* 3. OCR Error Banner */}
      {errorMsg && (
        <Card
          role="alert"
          className="border-marigold/70 bg-marigold-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-marigold shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-marigold">OCR Service Error</h3>
              <p className="text-sm text-silver mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <Button variant="warning" size="md" onClick={handleScanAgain} leftIcon={<RotateCcw className="w-4 h-4" />}>
            Scan Again
          </Button>
        </Card>
      )}

      {/* 4. Extracted Label Results */}
      {result && (
        <div aria-live="polite" className="space-y-6">
          {/* Demo Disclosure / Poor Quality Banner */}
          {result.disclaimer && (
            <div className="p-3.5 rounded-xl bg-jet border border-marigold/50 text-xs text-marigold flex items-center gap-2 text-left">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{result.disclaimer}</span>
            </div>
          )}

          {result.poor_image_quality && (
            <Card role="alert" className="border-marigold bg-marigold-soft p-5 text-left space-y-2">
              <div className="flex items-center gap-2 text-marigold font-bold text-base">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                <span>Poor Image Quality Detected</span>
              </div>
              <p className="text-sm text-silver">
                {result.quality_message || 'Unable to read label clearly. No fields were guessed.'}
              </p>
            </Card>
          )}

          {/* Validated Date Warnings & Allergen Highlights */}
          {(result.date_warnings.length > 0 || result.allergens.length > 0) && (
            <Card className="border-marigold/70 bg-aubergine p-5 space-y-3 text-left">
              <h3 className="text-base font-bold text-marigold flex items-center gap-2">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                Important Highlights &amp; Warnings
              </h3>

              {result.date_warnings.map((warn, idx) => (
                <div
                  key={idx}
                  role="alert"
                  className="p-3 rounded-lg bg-marigold-soft border border-marigold text-marigold text-sm font-semibold flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{warn.message}</span>
                </div>
              ))}

              {result.allergens.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-silver-muted">
                    Detected Allergens:
                  </span>
                  {result.allergens.map((alg) => (
                    <Badge key={alg} variant="warning" size="md">
                      {alg}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Main Structured Label Card */}
          <Card className="border-cyan/50 p-6 space-y-6 text-left shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-aubergine-border">
              <div>
                <span className="text-xs uppercase tracking-wider text-silver-muted font-bold block">
                  Extracted Product Name
                </span>
                <h3 className="text-2xl font-extrabold text-white mt-0.5">
                  {result.product_name || 'Not detected'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result.is_simulated && (
                  <Badge variant="warning" size="sm">
                    Demo OCR Output
                  </Badge>
                )}
                <Badge variant="cyan" size="sm">
                  Provider: {result.provider_name}
                </Badge>
              </div>
            </div>

            {/* Key Label Attributes Grid (Explicitly marking undetected fields) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Price */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-1">
                <span className="text-xs text-silver-muted flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-cyan" aria-hidden="true" />
                  Price / MRP
                </span>
                <p className={`text-lg font-bold ${result.price ? 'text-cyan' : 'text-silver-dark italic'}`}>
                  {result.price || 'Not detected'}
                </p>
              </div>

              {/* Manufacturing Date */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-1">
                <span className="text-xs text-silver-muted flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-cyan" aria-hidden="true" />
                  Manufacturing Date
                </span>
                <p
                  className={`text-base font-bold ${
                    result.manufacturing_date.detected ? 'text-white' : 'text-silver-dark italic'
                  }`}
                >
                  {result.manufacturing_date.detected
                    ? result.manufacturing_date.normalized_date || result.manufacturing_date.raw_value
                    : 'Not detected'}
                </p>
                <span className="text-[11px] text-silver-muted block">
                  {result.manufacturing_date.validation_message}
                </span>
              </div>

              {/* Expiry Date */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-1">
                <span className="text-xs text-silver-muted flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-marigold" aria-hidden="true" />
                  Expiry / Best Before
                </span>
                <p
                  className={`text-base font-bold ${
                    result.date_warnings.length > 0
                      ? 'text-marigold'
                      : result.expiry_date.detected
                      ? 'text-cyan'
                      : 'text-silver-dark italic'
                  }`}
                >
                  {result.expiry_date.detected
                    ? result.expiry_date.normalized_date || result.expiry_date.raw_value
                    : 'Not detected'}
                </p>
                <span className="text-[11px] text-silver-muted block">
                  {result.expiry_date.validation_message}
                </span>
              </div>

              {/* Barcode */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-1">
                <span className="text-xs text-silver-muted flex items-center gap-1.5">
                  <Barcode className="w-3.5 h-3.5 text-cyan" aria-hidden="true" />
                  Barcode
                </span>
                <p
                  className={`text-base font-mono font-bold ${
                    result.barcode.detected ? 'text-white' : 'text-silver-dark italic'
                  }`}
                >
                  {result.barcode.detected ? result.barcode.value : 'Not detected'}
                </p>
                {result.barcode.detected && (
                  <span className="text-[11px] text-silver-muted block">
                    {result.barcode.format_hint}
                    {result.barcode.checksum_valid !== null &&
                      (result.barcode.checksum_valid ? ' (Valid check digit)' : ' (Unverified check digit)')}
                  </span>
                )}
              </div>
            </div>

            {/* Ingredients & Nutritional Information */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Ingredients */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-3">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  Ingredients
                </h4>
                {result.ingredients.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.ingredients.map((item, idx) => (
                      <Badge key={`${item}-${idx}`} variant="default" size="sm">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-silver-dark italic">Not detected</p>
                )}
              </div>

              {/* Nutritional Information */}
              <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-3">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  Nutritional Information
                </h4>
                {result.nutritional_info ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {[
                      ['Serving', result.nutritional_info.serving_size],
                      ['Calories', result.nutritional_info.calories],
                      ['Protein', result.nutritional_info.protein],
                      ['Total Fat', result.nutritional_info.total_fat],
                      ['Carbs', result.nutritional_info.carbohydrates],
                      ['Sugar', result.nutritional_info.sugar],
                      ['Fiber', result.nutritional_info.fiber],
                      ['Sodium', result.nutritional_info.sodium],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="p-2 rounded bg-jet-surface border border-aubergine-border/70">
                        <span className="text-silver-muted block text-[11px]">{label}</span>
                        <span className={`font-semibold ${val ? 'text-white' : 'text-silver-dark italic'}`}>
                          {val || 'Not detected'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-silver-dark italic">Not detected</p>
                )}
              </div>
            </div>

            {/* Undetected Fields Transparency */}
            {result.missing_fields.length > 0 && (
              <div className="p-3 rounded-lg bg-jet-surface border border-aubergine-border text-xs text-silver-muted flex flex-wrap items-center gap-2">
                <span className="font-bold text-silver">Fields Not Detected (Not Guessed):</span>
                {result.missing_fields.map((mf) => (
                  <Badge key={mf} variant="outline" size="sm">
                    {mf.replace('_', ' ')}
                  </Badge>
                ))}
              </div>
            )}

            {/* Preserved Original OCR Text */}
            <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-silver-muted flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-cyan" aria-hidden="true" />
                  Preserved Original OCR Text
                </span>
                <CheckCircle2 className="w-4 h-4 text-cyan" aria-hidden="true" />
              </div>
              <pre className="text-xs font-mono text-silver whitespace-pre-wrap break-words max-h-48 overflow-y-auto p-3 rounded-lg bg-jet-surface border border-aubergine-border/60">
                {result.raw_ocr_text || '(Empty OCR text)'}
              </pre>
            </div>

            {/* Spoken Output & Scan Again Controls */}
            <div className="p-4 rounded-xl bg-jet-surface border border-aubergine-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  Spoken Label Summary
                </span>
                <span className="text-[11px] font-mono text-silver-muted">
                  {result.detected_language}
                </span>
              </div>
              <p className="text-sm text-silver italic">"{result.spoken_summary}"</p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => speak(result.spoken_summary, language)}
                  disabled={!ttsSupported}
                  leftIcon={<Volume2 className="w-4 h-4 text-cyan" aria-hidden="true" />}
                >
                  Read Extracted Content Aloud
                </Button>

                {isSpeaking && (
                  <Button
                    variant="warning"
                    size="md"
                    onClick={stopSpeaking}
                    leftIcon={<VolumeX className="w-4 h-4" aria-hidden="true" />}
                  >
                    Stop Speaking
                  </Button>
                )}

                <Button
                  variant="outline"
                  size="md"
                  onClick={handleScanAgain}
                  leftIcon={<RefreshCw className="w-4 h-4 text-cyan" aria-hidden="true" />}
                >
                  Scan Again
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
