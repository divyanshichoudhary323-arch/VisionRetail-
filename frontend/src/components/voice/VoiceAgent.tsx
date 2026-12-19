import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff } from 'lucide-react';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { getLocalPreferences, setLocalLanguage } from '@/services/userPreferences';

type Lang = 'en-US' | 'hi-IN';

const TEXT: Record<
  Lang,
  { welcome: string; hint: string; unknown: string; label: string; compare: string; home: string; micBlocked: string; langSet: string }
> = {
  'en-US': {
    welcome:
      'The app has started. Please tell me what you would like to scan. ' +
      'Say start detection to identify a product, or read label to read its text. You can say Hindi to change the language.',
    hint: 'Say: "start detection", "read label", "compare", "home", "stop" or "help". Say "Hindi" to change language.',
    unknown: 'Sorry, I did not understand. Say start detection, or read label.',
    label: 'Opening the label reader.',
    compare: 'Opening product comparison.',
    home: 'Going to the home page.',
    micBlocked: 'The microphone is blocked. Please allow microphone access in the browser address bar.',
    langSet: 'Language set to English.',
  },
  'hi-IN': {
    welcome:
      'ऐप शुरू हो गया है। आप क्या स्कैन करना चाहते हैं? ' +
      'उत्पाद पहचानने के लिए स्कैन कहें, या लेबल पढ़ने के लिए लेबल पढ़ो कहें। अंग्रेज़ी कहें तो भाषा अंग्रेज़ी हो जाएगी।',
    hint: 'बोलें: "स्कैन", "लेबल पढ़ो", "तुलना", "होम", "रुको" या "मदद"। भाषा बदलने के लिए "English" कहें।',
    unknown: 'माफ़ कीजिए, मैं समझ नहीं पाया। स्कैन कहें, या लेबल पढ़ो कहें।',
    label: 'लेबल रीडर खोल रहा हूँ।',
    compare: 'उत्पाद तुलना खोल रहा हूँ।',
    home: 'होम पेज पर जा रहा हूँ।',
    micBlocked: 'माइक्रोफ़ोन बंद है। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।',
    langSet: 'भाषा हिंदी कर दी गई है।',
  },
};

// The welcome plays once per page load, even if this component re-mounts.
let welcomedThisLoad = false;

const SpeechRecognitionCtor: any =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;

export const VoiceAgent: React.FC = () => {
  const navigate = useNavigate();
  const { announce } = useLiveAnnouncer();
  const { speak, stopSpeaking, isSupported: ttsSupported } = useTextToSpeech();

  const [language, setLanguage] = useState<Lang>(() =>
    getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US'
  );
  const t = TEXT[language];

  const [started, setStarted] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [anySpeaking, setAnySpeaking] = useState(false);

  const recRef = useRef<any>(null);
  const enabledRef = useRef(true);
  const startedRef = useRef(false);
  const speakingRef = useRef(false);
  const langRef = useRef<Lang>(language);
  langRef.current = language;

  useEffect(() => {
    const onPreferencesUpdated = () => {
      const newLanguage: Lang = getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US';
      langRef.current = newLanguage;
      setLanguage(newLanguage);
    };
    window.addEventListener('visionretail:preferences-updated', onPreferencesUpdated);
    return () => window.removeEventListener('visionretail:preferences-updated', onPreferencesUpdated);
  }, []);

  const say = useCallback(
    (text: string) => {
      announce(text, 'polite');
      if (ttsSupported) speak(text, language);
    },
    [announce, language, speak, ttsSupported]
  );
  const sayRef = useRef(say);
  sayRef.current = say;

  // ---- what each spoken command does ----
  const handleCommand = (raw: string) => {
    const text = raw.toLowerCase().trim();
    setHeard(raw.trim());
    const words = text.split(/\s+/).filter(Boolean).length;
    // Long sentences are most likely the app's own voice (or background talk), not a command.
    if (words === 0 || words > 6) return;

    if (/\b(stop|cancel|pause)\b|रुको|रुक|बंद/.test(text)) {
      stopSpeaking();
      window.dispatchEvent(new Event('vr:stop'));
    } else if (/\b(hindi)\b|हिंदी|हिन्दी/.test(text)) {
      const newLang: Lang = 'hi-IN';
      setLocalLanguage(newLang);
      setLanguage(newLang);
      langRef.current = newLang;
      window.dispatchEvent(new CustomEvent('vr:language', { detail: newLang }));
      recRef.current?.abort();
      const confirmation = TEXT[newLang].langSet;
      announce(confirmation, 'polite');
      if (ttsSupported) speak(confirmation, newLang);
    } else if (/\b(english)\b|अंग्रेज़ी|अंग्रेजी|इंग्लिश/.test(text)) {
      const newLang: Lang = 'en-US';
      setLocalLanguage(newLang);
      setLanguage(newLang);
      langRef.current = newLang;
      window.dispatchEvent(new CustomEvent('vr:language', { detail: newLang }));
      recRef.current?.abort();
      const confirmation = TEXT[newLang].langSet;
      announce(confirmation, 'polite');
      if (ttsSupported) speak(confirmation, newLang);
    } else if (/\b(label|read|text|ocr)\b|लेबल|पढ़|पढ/.test(text)) {
      stopSpeaking();
      navigate('/label-reader', { state: { autostart: Date.now() } });
    } else if (/\b(compare|comparison)\b|तुलना/.test(text)) {
      stopSpeaking();
      sayRef.current(t.compare);
      navigate('/compare');
    } else if (/\b(detect|detection|scan|identify|recogni[sz]e|product)\b|पहचान|स्कैन|उत्पाद/.test(text)) {
      stopSpeaking();
      // The product page announces "Auto scan is on..." by itself.
      navigate('/product-recognition', { state: { autostart: Date.now() } });
    } else if (/\b(home|back|menu)\b|होम|वापस|पीछे/.test(text)) {
      stopSpeaking();
      sayRef.current(t.home);
      navigate('/');
    } else if (/\b(help|repeat|options)\b|मदद|दोहराओ|फिर से/.test(text)) {
      sayRef.current(t.welcome);
    } else if (words <= 4) {
      sayRef.current(t.unknown);
    }
  };
  const handleCommandRef = useRef(handleCommand);
  handleCommandRef.current = handleCommand;

  // ---- always-on microphone ----
  const startRec = useCallback(() => {
    if (!SpeechRecognitionCtor) return;
    if (!enabledRef.current || !startedRef.current || speakingRef.current || recRef.current) return;

    const rec = new SpeechRecognitionCtor();
    rec.lang = langRef.current === 'hi-IN' ? 'hi-IN' : 'en-IN';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onstart = () => setListening(true);
    rec.onresult = (e: any) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) handleCommandRef.current(e.results[i][0].transcript);
      }
    };
    rec.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        enabledRef.current = false;
        setEnabled(false);
        sayRef.current(TEXT[langRef.current].micBlocked);
      }
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      // The browser ends recognition now and then: quietly start it again.
      if (enabledRef.current && startedRef.current && !speakingRef.current) {
        setTimeout(startRec, 400);
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      recRef.current = null;
    }
  }, []);

  // Any speech in the whole app (this component or any page) pauses the microphone.
  useEffect(() => {
    let count = 0;
    const onTts = (e: Event) => {
      count = Math.max(0, count + ((e as CustomEvent<boolean>).detail ? 1 : -1));
      setAnySpeaking(count > 0);
    };
    window.addEventListener('vr:tts', onTts);
    return () => window.removeEventListener('vr:tts', onTts);
  }, []);

  // Do not listen while the app is talking (so it never hears itself).
  useEffect(() => {
    speakingRef.current = anySpeaking;
    if (anySpeaking) {
      recRef.current?.abort();
      return;
    }
    if (!startedRef.current) return;
    const id = setTimeout(startRec, 500);
    return () => clearTimeout(id);
  }, [anySpeaking, startRec]);

  // ---- welcome: runs on the very first touch or key press anywhere ----
  useEffect(() => {
    if (welcomedThisLoad) return;

    const begin = () => {
      if (welcomedThisLoad) return;
      welcomedThisLoad = true;
      startedRef.current = true;
      setStarted(true);
      sayRef.current(TEXT[langRef.current].welcome);
      // Safety net: if speech never reports back, still open the microphone.
      setTimeout(startRec, 15000);
    };

    // If the browser already counts the page as "touched", speak right away.
    if ((navigator as any).userActivation?.hasBeenActive) {
      begin();
      return;
    }
    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, begin));
    return () => events.forEach((ev) => window.removeEventListener(ev, begin));
  }, [startRec]);

  // Stop the microphone when the component goes away.
  useEffect(
    () => () => {
      enabledRef.current = false;
      recRef.current?.abort();
    },
    []
  );

  const toggleMic = () => {
    const next = !enabled;
    setEnabled(next);
    enabledRef.current = next;
    if (next) startRec();
    else recRef.current?.abort();
  };

  const status = !SpeechRecognitionCtor
    ? 'Voice commands need Chrome or Edge'
    : !started
    ? 'Voice assistant ready. Touch the screen or press any key to begin.'
    : anySpeaking
    ? 'Speaking…'
    : listening
    ? 'Listening…'
    : enabled
    ? 'Starting microphone…'
    : 'Microphone is off';

  return (
    <div
      role="region"
      aria-label="Voice assistant"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:w-80 z-50 rounded-xl border border-aubergine-border bg-jet-surface/95 backdrop-blur p-3 text-left shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          {listening ? (
            <Mic className="w-4 h-4 text-cyan animate-pulse" aria-hidden="true" />
          ) : (
            <MicOff className="w-4 h-4 text-silver-muted" aria-hidden="true" />
          )}
          {status}
        </span>
        {SpeechRecognitionCtor && started && (
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={enabled}
            className="px-2 py-1 text-xs font-semibold rounded-md border border-aubergine-border text-silver hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan"
          >
            {enabled ? 'Mute mic' : 'Turn on mic'}
          </button>
        )}
      </div>
      <p className="text-xs text-silver-muted mt-1">{t.hint}</p>
      {heard && <p className="text-xs text-silver mt-1">Heard: &ldquo;{heard}&rdquo;</p>}
    </div>
  );
};

export default VoiceAgent;