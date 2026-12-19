import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useCamera } from '@/hooks/useCamera';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useAutoCapture } from '@/hooks/useAutoCapture';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { useAuth } from '@/context/AuthContext';
import { saveHistoryItem } from '@/services/module9Api';
import { getLocalPreferences } from '@/services/userPreferences';
import {
  fetchRecognitionStatus,
  analyzeProductImage,
  RecognitionStatusResponse,
  ProductRecognitionResponse,
} from '@/services/recognitionApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Upload,
  Volume2,
  VolumeX,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  SwitchCamera,
  RotateCcw,
  Loader2,
  Image as ImageIcon,
  Languages,
  Info,
  Mic,
} from 'lucide-react';

const ALLOWED_EXTENSIONS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const ProductRecognitionPanel: React.FC = () => {
  const [statusInfo, setStatusInfo] = useState<RecognitionStatusResponse | null>(null);
  const [language, setLanguage] = useState<'en-US' | 'hi-IN'>(() => getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US');
  const [demoScenario, setDemoScenario] = useState<string>('');
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [result, setResult] = useState<ProductRecognitionResponse | null>(null);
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
    autoSpeak,
    speak,
    stopSpeaking,
  } = useTextToSpeech();

  // Fetch backend AI adapter readiness on mount
  useEffect(() => {
    fetchRecognitionStatus()
      .then((data) => setStatusInfo(data))
      .catch(() => {
        // Non-fatal if backend offline during initial render; analyze call will report details
      });
  }, []);

  // Cleanup preview object URL on unmount or change
  useEffect(() => {
    return () => {
      if (capturedPreviewUrl) {
        URL.revokeObjectURL(capturedPreviewUrl);
      }
    };
  }, [capturedPreviewUrl]);

  const runAnalysis = useCallback(
    async (file: File, source: 'camera' | 'upload') => {
      setErrorMsg(null);
      setResult(null);
      setIsAnalyzing(true);
      stopSpeaking();

      const previewUrl = URL.createObjectURL(file);
      setCapturedPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return previewUrl;
      });

      announce(
        isHindi
          ? 'उत्पाद की छवि का विश्लेषण किया जा रहा है...'
          : 'Analyzing product image. Please wait...',
        'polite'
      );

      try {
        const res = await analyzeProductImage(file, {
          language,
          source,
          demoScenario: demoScenario || undefined,
        });
        setResult(res);
        if (token) {
          void saveHistoryItem(token, {
            scan_type: 'recognition',
            product_name: res.product_name || 'Unidentified product',
            category: res.category || undefined,
            summary: res.description,
            details: { confidence: res.confidence, status: res.status, bounding_boxes: res.bounding_boxes, provider_info: res.provider_info },
            is_simulated: res.is_simulated,
          }).catch(() => announce('The scan completed, but it could not be saved to scan history.', 'polite'));
        }
        setIsAnalyzing(false);

        if (ttsSupported && autoSpeak) {
          speak(res.spoken_announcement, language);
        }
        announce(res.spoken_announcement, 'assertive');
      } catch (err: any) {
        setIsAnalyzing(false);
        const msg =
          err?.message ||
          'Product recognition service failed. Please check backend connectivity and try again.';
        setErrorMsg(msg);
        announce(msg, 'assertive');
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
          ? 'कैमरा सक्रिय है। उत्पाद को सामने रखें और कैप्चर बटन दबाएं।'
          : 'Camera active. Point at the product and press Capture and Identify.',
        'assertive'
      );
    } else if (cameraError) {
      announce(cameraError, 'assertive');
    }
  };

  const handleCaptureAndIdentify = async () => {
    const file = await captureFrame();
    if (!file) {
      announce('Could not capture frame from camera.', 'assertive');
      return;
    }
    stopCamera();
    await runAnalysis(file, 'camera');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be re-uploaded later
    e.target.value = '';

    if (file.type && !ALLOWED_EXTENSIONS.includes(file.type.toLowerCase())) {
      const msg = `Unsupported file format '${file.type}'. Please upload a JPEG, PNG, or WebP image.`;
      setErrorMsg(msg);
      announce(msg, 'assertive');
      return;
    }

    if (isStreaming) {
      stopCamera();
    }
    await runAnalysis(file, 'upload');
  };

  const handleScanAgain = () => {
    stopSpeaking();
    setResult(null);
    setErrorMsg(null);
    setCapturedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    announce('Ready for a new scan. Start camera or upload another image.', 'polite');
  };

  // ---- Hands-free auto scan: hold the product still and it is scanned automatically ----
  const speakingRef = useRef(false);
  const quietUntilRef = useRef(0);
  useEffect(() => {
    speakingRef.current = isSpeaking;
  }, [isSpeaking]);

  const hindiHints: Record<string, string> = {
    'It is too dark. Move to a brighter place.': 'रोशनी कम है। कृपया तेज़ रोशनी में जाएं।',
    'Hold the product still.': 'उत्पाद को स्थिर पकड़ें।',
    'Move the product a little closer to the camera.': 'उत्पाद को कैमरे के थोड़ा और करीब लाएं।',
    'Hold still. Scanning.': 'स्थिर रहें। स्कैन हो रहा है।',
    'Could not take the picture. Please try again.': 'तस्वीर नहीं ली जा सकी। कृपया फिर कोशिश करें।',
    'The scan failed. Please try again.': 'स्कैन विफल हुआ। कृपया फिर कोशिश करें।',
    'The camera could not start.': 'कैमरा शुरू नहीं हो सका।',
    'Auto scan is on. Hold the product in front of the camera and keep it still.':
      'ऑटो स्कैन चालू है। उत्पाद को कैमरे के सामने स्थिर पकड़ें।',
    'Auto scan stopped.': 'ऑटो स्कैन बंद हुआ।',
    'I did not catch that. Say scan to start, or stop to stop.':
      'मैं समझ नहीं पाया। शुरू करने के लिए स्कैन कहें, या रुकने के लिए रुको कहें।',
  };

  const announceHint = (message: string) => {
    const text = isHindi ? hindiHints[message] ?? message : message;
    announce(text, 'polite');
    // do not talk over a result that is still being read out
    if (ttsSupported && !speakingRef.current && Date.now() > quietUntilRef.current) {
      speak(text, language);
    }
  };

  const autoScan = useAutoCapture({
    videoRef,
    isStreaming,
    startCamera,
    captureFrame,
    onCapture: async (file) => {
      await runAnalysis(file, 'camera');
      quietUntilRef.current = Date.now() + 8000;
    },
    announce: announceHint,
    debug: true,
  });

  // Started by the voice assistant (or the simple home): begin auto scan by itself.
  const location = useLocation();
  const autostartStamp = (location.state as { autostart?: number | boolean } | null)?.autostart;
  const lastAutostart = useRef<unknown>(null);
  useEffect(() => {
    if (autostartStamp && lastAutostart.current !== autostartStamp) {
      lastAutostart.current = autostartStamp;
      void autoScan.start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autostartStamp]);

  // The voice assistant says "stop": stop auto scan.
  useEffect(() => {
    const onStop = () => autoScan.stop();
    window.addEventListener('vr:stop', onStop);
    return () => window.removeEventListener('vr:stop', onStop);
  });

  const {
    isSupported: voiceSupported,
    isListening,
    startListening,
  } = useSpeechRecognition({
    language,
    onResult: (transcript) => {
      const t = transcript.toLowerCase();
      if (/\b(stop|cancel)\b|रुको|बंद|रुक/.test(t)) {
        autoScan.stop();
      } else if (/\bscan\b|स्कैन|पहचान/.test(t)) {
        void autoScan.start();
      } else {
        announceHint('I did not catch that. Say scan to start, or stop to stop.');
      }
    },
  });

  // Alt+A starts or stops auto scan, Alt+M listens for the words "scan" or "stop"
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === 'KeyA') {
        e.preventDefault();
        if (autoScan.active) autoScan.stop();
        else void autoScan.start();
      } else if (e.code === 'KeyM' && voiceSupported) {
        e.preventDefault();
        startListening();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isDemoActive = statusInfo ? !statusInfo.yolo_configured && !statusInfo.vlm_configured : true;
  const activeCameraAlert = cameraError || (!cameraSupported ? 'Camera API is unavailable in this browser. Use Image Upload Fallback below.' : null);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* 1. AI Model Status & Language Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-jet-surface border border-aubergine-border">
        <div className="space-y-1 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusInfo?.yolo_configured ? 'cyan' : 'default'} size="sm">
              YOLO: {statusInfo?.yolo_configured ? 'Trained Model Active' : 'Placeholder (No Weights)'}
            </Badge>
            <Badge variant={statusInfo?.vlm_configured ? 'cyan' : 'warning'} size="sm">
              VLM: {statusInfo?.vlm_configured ? 'Live Vision API' : 'Demo Placeholder Mode'}
            </Badge>
          </div>
          <p className="text-xs text-silver-muted">
            {statusInfo
              ? `${statusInfo.yolo_status} ${statusInfo.vlm_status}`
              : 'Modular YOLO & Vision Language Model pipeline ready.'}
          </p>
        </div>

        {/* Spoken Announcement Language Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <Languages className="w-4 h-4 text-cyan" aria-hidden="true" />
          <div
            role="group"
            aria-label="Announcement language"
            className="flex items-center gap-1 p-1 rounded-lg bg-jet border border-aubergine-border"
          >
            <button
              type="button"
              onClick={() => {
                setLanguage('en-US');
                announce('Announcement language set to English', 'polite');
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
                announce('घोषणा भाषा हिंदी चुनी गई है', 'polite');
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

      {/* Transparent Demo Mode Notice */}
      {isDemoActive && (
        <div
          role="note"
          className="p-4 rounded-xl bg-marigold-soft border border-marigold/50 text-silver text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-2.5">
            <Info className="w-5 h-5 text-marigold shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-bold text-marigold block">
                Demo / Placeholder Mode Active
              </span>
              <span className="text-xs text-silver-muted">
                No custom retail YOLO weights or live VLM API key is configured on the backend. Uploaded or captured images return clearly labeled demo samples instead of genuine AI recognition.
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <label htmlFor="demo-scenario-select" className="sr-only">
              Demo test scenario
            </label>
            <select
              id="demo-scenario-select"
              value={demoScenario}
              onChange={(e) => setDemoScenario(e.target.value)}
              className="bg-jet border border-aubergine-border rounded-lg px-3 py-2 text-xs text-silver focus:ring-2 focus:ring-cyan focus:outline-none"
            >
              <option value="">Demo: Normal Product Sample</option>
              <option value="low_confidence">Demo: Low Confidence Result</option>
              <option value="unsupported">Demo: Unsupported Item</option>
              <option value="service_failure">Demo: Simulate AI Failure</option>
            </select>
          </div>
        </div>
      )}

      <Card className="border-cyan/60 p-4 sm:p-6 space-y-3 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan" aria-hidden="true" />
              Hands-Free Auto Scan
            </h2>
            <p className="text-sm text-silver-muted">
              Press <strong className="text-white">Alt + A</strong>
              {voiceSupported ? (
                <>
                  , or press <strong className="text-white">Alt + M</strong> and say &ldquo;scan&rdquo;,
                </>
              ) : null}{' '}
              then hold the product in front of the camera and keep it still for about two seconds. It is
              scanned automatically and the result is spoken.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={autoScan.active ? 'warning' : 'accent'}
              size="lg"
              onClick={() => {
                if (autoScan.active) autoScan.stop();
                else void autoScan.start();
              }}
              disabled={isAnalyzing && !autoScan.active}
              leftIcon={<Sparkles className="w-5 h-5" aria-hidden="true" />}
              className="font-bold justify-center"
            >
              {autoScan.active ? 'Stop Auto Scan' : 'Start Auto Scan'}
            </Button>
            {voiceSupported && (
              <Button
                variant="secondary"
                size="lg"
                onClick={startListening}
                leftIcon={<Mic className="w-5 h-5 text-cyan" aria-hidden="true" />}
                className="justify-center"
              >
                {isListening ? 'Listening...' : 'Say "scan"'}
              </Button>
            )}
          </div>
        </div>
        <p role="status" aria-live="polite" className="text-sm font-semibold text-cyan">
          {autoScan.status}
        </p>
      </Card>

      {/* 2. Camera Capture & Image Upload Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Top: Mobile-Responsive Camera Viewfinder */}
        <Card className="lg:col-span-7 border-amethyst/60 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-cyan" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">Live Camera Scanner</h2>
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

          {/* Responsive Video / Captured Frame Container */}
          <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-xl bg-jet border-2 border-aubergine-border overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${isStreaming ? 'block' : 'hidden'}`}
              aria-label="Live camera viewfinder for product scanning"
            />

            {!isStreaming && capturedPreviewUrl && (
              <img
                src={capturedPreviewUrl}
                alt="Captured or uploaded product preview"
                className="w-full h-full object-contain bg-jet"
              />
            )}

            {!isStreaming && !capturedPreviewUrl && (
              <div className="p-6 text-center space-y-3 max-w-sm">
                <div className="w-16 h-16 rounded-2xl bg-aubergine/80 border border-aubergine-border flex items-center justify-center mx-auto text-cyan">
                  {permissionState === 'denied' || !cameraSupported ? (
                    <CameraOff className="w-8 h-8 text-marigold" aria-hidden="true" />
                  ) : (
                    <Camera className="w-8 h-8 text-cyan" aria-hidden="true" />
                  )}
                </div>
                <p className="text-sm text-silver-muted">
                  Tap <strong className="text-white">Start Camera</strong> to aim at a product on the shelf, or upload an image using the fallback panel.
                </p>
              </div>
            )}

            {isAnalyzing && (
              <div
                aria-live="polite"
                className="absolute inset-0 bg-jet/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-cyan"
              >
                <Loader2 className="w-10 h-10 animate-spin" aria-hidden="true" />
                <span className="text-sm font-bold tracking-wide">
                  Identifying Product...
                </span>
              </div>
            )}
          </div>

          {/* Camera Permission / Hardware Alert */}
          {activeCameraAlert && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-marigold-soft border border-marigold/60 text-marigold text-xs font-medium flex items-start gap-2 text-left"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{activeCameraAlert}</span>
            </div>
          )}

          {/* Camera Action Controls (Large Mobile Touch Targets) */}
          <div className="flex flex-col sm:flex-row gap-3">
            {!isStreaming ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleStartCamera}
                disabled={isAnalyzing}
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
                  onClick={handleCaptureAndIdentify}
                  disabled={isAnalyzing}
                  leftIcon={<Sparkles className="w-5 h-5 text-jet" aria-hidden="true" />}
                  className="flex-1 justify-center font-bold"
                >
                  Capture &amp; Identify Product
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={switchCamera}
                  aria-label="Switch between front and rear camera"
                  leftIcon={<SwitchCamera className="w-5 h-5 text-cyan" aria-hidden="true" />}
                >
                  Flip
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={stopCamera}
                  aria-label="Stop camera stream"
                >
                  Stop
                </Button>
              </>
            )}
          </div>
        </Card>

        {/* Right/Bottom: Accessible Image Upload Fallback */}
        <Card className="lg:col-span-5 border-aubergine-border p-4 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-cyan" aria-hidden="true" />
                <h2 className="text-lg font-bold text-white">Image Upload Fallback</h2>
              </div>
              <Badge variant="outline" size="sm">
                JPEG, PNG, WebP
              </Badge>
            </div>
            <p className="text-sm text-silver-muted leading-relaxed">
              Prefer choosing an existing photo or running without camera permissions? Upload a product image directly for detection.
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
            aria-label="Upload product image file. Supports JPEG, PNG, and WebP up to 10 megabytes."
          >
            <ImageIcon className="w-10 h-10 text-cyan mx-auto" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-white">
                Select or Drop Product Image
              </p>
              <p className="text-xs text-silver-muted mt-1">
                Max {statusInfo?.max_image_size_mb || 10} MB &bull; JPEG, PNG, or WebP
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="sr-only"
            aria-label="Choose product image file"
          />

          <Button
            variant="secondary"
            size="lg"
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzing}
            leftIcon={<Upload className="w-5 h-5 text-cyan" aria-hidden="true" />}
            className="w-full justify-center"
          >
            Choose Image File
          </Button>
        </Card>
      </div>

      {/* 3. Service / Upload Error Banner */}
      {errorMsg && (
        <Card
          role="alert"
          className="border-marigold/70 bg-marigold-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-marigold shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-marigold">Recognition Error</h3>
              <p className="text-sm text-silver mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <Button variant="warning" size="md" onClick={handleScanAgain} leftIcon={<RotateCcw className="w-4 h-4" />}>
            Try Again
          </Button>
        </Card>
      )}

      {/* 4. Recognition Result Card */}
      {result && (
        <Card
          aria-live="polite"
          className={`p-6 space-y-5 text-left shadow-2xl ${
            result.status === 'unsupported_product' || result.low_confidence_warning
              ? 'border-marigold/70'
              : 'border-cyan/60'
          }`}
        >
          {/* Result Header & Status Badges */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-aubergine-border">
            <div className="flex flex-wrap items-center gap-2">
              {result.status === 'unsupported_product' ? (
                <Badge variant="warning" size="md" className="gap-1.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  Unsupported / Unrecognized Item
                </Badge>
              ) : result.low_confidence_warning ? (
                <Badge variant="warning" size="md" className="gap-1.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  Low Confidence Warning
                </Badge>
              ) : (
                <Badge variant="cyan" size="md" className="gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Product Identified
                </Badge>
              )}

              {result.is_simulated && (
                <Badge variant="warning" size="md">
                  Simulated Demo Output
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="amethyst" size="sm">
                Provider: {result.provider_info.active_provider}
              </Badge>
              <Badge variant="outline" size="sm">
                {result.image_metadata.detected_format} &bull;{' '}
                {(result.image_metadata.size_bytes / 1024).toFixed(1)} KB
              </Badge>
            </div>
          </div>

          {/* Demo Disclaimer Inside Result */}
          {result.disclaimer && (
            <div className="p-3 rounded-lg bg-jet border border-marigold/40 text-xs text-marigold flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{result.disclaimer}</span>
            </div>
          )}

          {/* Product Name, Category & Confidence */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            <div className="md:col-span-2 space-y-3">
              <div>
                <span className="text-xs uppercase tracking-wider text-silver-muted font-bold block">
                  Product Name
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                  {result.product_name || 'Unrecognized Retail Product'}
                </h3>
              </div>

              {result.category && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-silver-muted">Category:</span>
                  <Badge variant="amethyst" size="md">
                    {result.category}
                  </Badge>
                </div>
              )}

              <div className="pt-1">
                <span className="text-xs uppercase tracking-wider text-silver-muted font-bold block mb-1">
                  Description
                </span>
                <p className="text-base text-silver leading-relaxed">{result.description}</p>
              </div>
            </div>

            {/* Confidence Meter */}
            <div className="p-4 rounded-xl bg-jet border border-aubergine-border space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-silver-muted uppercase">Confidence Score</span>
                <span className={result.low_confidence_warning ? 'text-marigold' : 'text-cyan'}>
                  {result.confidence !== null && result.confidence !== undefined
                    ? `${Math.round(result.confidence * 100)}%`
                    : 'Not Provided'}
                </span>
              </div>
              {result.confidence !== null && result.confidence !== undefined && (
                <div
                  className="w-full h-3 rounded-full bg-jet-surface overflow-hidden border border-aubergine-border"
                  role="progressbar"
                  aria-valuenow={Math.round(result.confidence * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Product identification confidence percentage"
                >
                  <div
                    className={`h-full transition-all duration-500 ${
                      result.low_confidence_warning ? 'bg-marigold' : 'bg-cyan'
                    }`}
                    style={{ width: `${Math.round(result.confidence * 100)}%` }}
                  />
                </div>
              )}
              <p className="text-[11px] text-silver-muted">
                {result.low_confidence_warning
                  ? 'Confidence is below threshold. Move closer or improve lighting and scan again.'
                  : 'Confidence meets reliability threshold.'}
              </p>
            </div>
          </div>

          {/* Spoken Announcement Box & Actions */}
          <div className="p-4 rounded-xl bg-jet-surface border border-aubergine-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                Spoken Product Announcement
              </span>
              <span className="text-[11px] text-silver-muted font-mono">
                {result.detected_language}
              </span>
            </div>
            <p className="text-sm text-silver italic">"{result.spoken_announcement}"</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                size="md"
                onClick={() => speak(result.spoken_announcement, language)}
                disabled={!ttsSupported}
                leftIcon={<Volume2 className="w-4 h-4 text-cyan" aria-hidden="true" />}
              >
                Replay Spoken Announcement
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
      )}
    </div>
  );
};
