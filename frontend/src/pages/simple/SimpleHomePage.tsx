import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, FileText, Play } from 'lucide-react';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { getLocalPreferences } from '@/services/userPreferences';

type Lang = 'en-US' | 'hi-IN';

// All spoken text in one place so it is easy to change later.
const TEXT: Record<Lang, { start: string; welcome: string; detect: string; label: string }> = {
  'en-US': {
    start: 'Tap anywhere, or press Space, to start.',
    welcome:
      'Welcome to VisionRetail. Press 1, or tap the top button, to identify a product. ' +
      'Press 2, or tap the bottom button, to read a label. Press H to hear this again.',
    detect: 'Product detection',
    label: 'Read label',
  },
  'hi-IN': {
    start: 'शुरू करने के लिए स्क्रीन पर कहीं भी छुएं, या स्पेस दबाएं।',
    welcome:
      'विज़न रिटेल में आपका स्वागत है। उत्पाद पहचानने के लिए 1 दबाएं, या ऊपर का बटन छुएं। ' +
      'लेबल पढ़ने के लिए 2 दबाएं, या नीचे का बटन छुएं। दोबारा सुनने के लिए H दबाएं।',
    detect: 'उत्पाद पहचानें',
    label: 'लेबल पढ़ें',
  },
};

export const SimpleHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { announce } = useLiveAnnouncer();
  const { speak, stopSpeaking, isSupported: ttsSupported } = useTextToSpeech();
  const [started, setStarted] = useState(false);
  const startRef = useRef<HTMLButtonElement | null>(null);

  const language: Lang = getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US';
  const t = TEXT[language];

  const sayWelcome = useCallback(() => {
    announce(t.welcome, 'assertive'); // screen readers
    if (ttsSupported) speak(t.welcome, language); // spoken by the app
  }, [announce, language, speak, t.welcome, ttsSupported]);

  const begin = useCallback(() => {
    setStarted(true);
    sayWelcome(); // runs inside a tap/keypress, so the browser allows audio
  }, [sayWelcome]);

  const goDetect = useCallback(() => {
    stopSpeaking();
    // "autostart" tells the product page to begin auto scan by itself
    navigate('/product-recognition', { state: { autostart: true } });
  }, [navigate, stopSpeaking]);

  const goLabel = useCallback(() => {
    stopSpeaking();
    navigate('/label-reader');
  }, [navigate, stopSpeaking]);

  // Put focus on the start button so screen reader users land on it immediately.
  useEffect(() => {
    startRef.current?.focus();
  }, []);

  // Keyboard shortcuts after the welcome: 1 = detect, 2 = read label, H = repeat help
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === '1') goDetect();
      else if (e.key === '2') goLabel();
      else if (e.key.toLowerCase() === 'h') sayWelcome();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, goDetect, goLabel, sayWelcome]);

  if (!started) {
    return (
      <button
        ref={startRef}
        type="button"
        onClick={begin}
        aria-label={`Welcome to VisionRetail. ${t.start}`}
        className="w-full min-h-[70vh] rounded-3xl border-4 border-cyan bg-jet-surface flex flex-col items-center justify-center gap-6 p-8 focus:outline-none focus:ring-4 focus:ring-cyan"
      >
        <Play className="w-24 h-24 text-cyan" aria-hidden="true" />
        <span className="text-4xl sm:text-5xl font-extrabold text-white">VisionRetail</span>
        <span className="text-2xl text-silver">{t.start}</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-6 min-h-[70vh]">
      <h1 className="sr-only">VisionRetail home</h1>
      <p role="status" aria-live="polite" className="sr-only">
        {t.welcome}
      </p>

      <button
        type="button"
        onClick={goDetect}
        autoFocus
        className="flex-1 min-h-[30vh] rounded-3xl bg-cyan text-jet flex flex-col items-center justify-center gap-4 text-4xl font-extrabold focus:outline-none focus:ring-4 focus:ring-white"
      >
        <Sparkles className="w-20 h-20" aria-hidden="true" />
        1. {t.detect}
      </button>

      <button
        type="button"
        onClick={goLabel}
        className="flex-1 min-h-[30vh] rounded-3xl bg-amethyst text-white flex flex-col items-center justify-center gap-4 text-4xl font-extrabold focus:outline-none focus:ring-4 focus:ring-white"
      >
        <FileText className="w-20 h-20" aria-hidden="true" />
        2. {t.label}
      </button>

      <button
        type="button"
        onClick={() => navigate('/dashboard')}
        className="self-center text-silver-muted underline p-3 focus:outline-none focus:ring-2 focus:ring-cyan"
      >
        More options
      </button>
    </div>
  );
};

export default SimpleHomePage;