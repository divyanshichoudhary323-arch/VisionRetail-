import { useState, useEffect, useCallback, useRef } from 'react';
import { getLocalPreferences } from '@/services/userPreferences';
import { getPreparedHindiAudio, prepareHindiAudio } from '@/services/localHindiSpeech';
import { fetchServerHindiAudio } from '@/services/serverHindiSpeech';

export function useTextToSpeech() {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPreparingSpeech, setIsPreparingSpeech] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [rate, setRate] = useState<number>(() => getLocalPreferences().speech_speed ?? 1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>(() => getLocalPreferences().voice_name ?? '');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => getLocalPreferences().auto_speak ?? true);

  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const speakRequestRef = useRef(0);

  // Load available system voices
  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setIsSupported(false);
      return;
    }

    const updateVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0 && !selectedVoice) {
        // Prefer default or English voice
        const defaultVoice =
          available.find((v) => v.lang.startsWith('en')) || available[0];
        if (defaultVoice) setSelectedVoice(defaultVoice.name);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    // Keyboard shortcut Escape or Space to stop speech immediately
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.speechSynthesis.cancel();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedVoice]);

  useEffect(() => {
    const syncPreferences = (event?: Event) => {
      const preferences = (event as CustomEvent | undefined)?.detail || getLocalPreferences();
      if (typeof preferences.speech_speed === 'number') setRate(preferences.speech_speed);
      if (typeof preferences.voice_name === 'string') setSelectedVoice(preferences.voice_name);
      if (typeof preferences.auto_speak === 'boolean') setAutoSpeak(preferences.auto_speak);
    };
    window.addEventListener('visionretail:preferences-updated', syncPreferences);
    window.addEventListener('storage', syncPreferences);
    return () => {
      window.removeEventListener('visionretail:preferences-updated', syncPreferences);
      window.removeEventListener('storage', syncPreferences);
    };
  }, []);

  const stopSpeaking = useCallback(() => {
        speakRequestRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    currentAudioRef.current?.pause();
    if (currentAudioRef.current) currentAudioRef.current.currentTime = 0;
    currentAudioRef.current = null;
    setIsSpeaking(false);
  }, []);

  const prepareHindi = useCallback(async (text: string) => {
    setIsPreparingSpeech(true);
    setSpeechError(null);
    try {
            await fetchServerHindiAudio(text).catch(() => prepareHindiAudio(text));
    } catch {
      setSpeechError('Could not prepare Hindi speech. Check your connection and try again.');
    } finally {
      setIsPreparingSpeech(false);
    }
  }, []);

  const speakLocal = useCallback(

    (text: string, lang: string = 'en-US') => {
      const languagePrefix = lang.slice(0, 2).toLowerCase();
      const nativeSpeechSupported =
        typeof window !== 'undefined' && 'speechSynthesis' in window;
      if (nativeSpeechSupported) window.speechSynthesis.cancel();
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
      setSpeechError(null);

      const availableVoices = nativeSpeechSupported
        ? window.speechSynthesis.getVoices()
        : voices;
      const voicesToSearch = availableVoices.length > 0 ? availableVoices : voices;
      const languageVoices = voicesToSearch.filter((voice) =>
        voice.lang.toLowerCase().replace('_', '-').startsWith(languagePrefix)
      );
      const preferredLanguageVoice = selectedVoice
        ? languageVoices.find((voice) => voice.name === selectedVoice)
        : undefined;
      const matchingVoice = preferredLanguageVoice || languageVoices[0];

      if (languagePrefix === 'hi' && !matchingVoice) {
        const playAudio = (url: string) => {
          const audio = new Audio(url);
          audio.playbackRate = Math.min(2, Math.max(0.5, rate));
          currentAudioRef.current = audio;
          audio.onplay = () => setIsSpeaking(true);
          audio.onended = () => {
            setIsSpeaking(false);
            currentAudioRef.current = null;
          };
          audio.onerror = () => {
            setIsSpeaking(false);
            setSpeechError('Hindi audio playback failed in this browser.');
          };
          void audio.play().catch(() => {
            setIsSpeaking(false);
            setSpeechError('Hindi audio is ready. Press Speak Comparison Summary to play it.');
          });
        };

        const preparedUrl = getPreparedHindiAudio(text);
        if (preparedUrl) {
          playAudio(preparedUrl);
        } else {
          setIsPreparingSpeech(true);
          void prepareHindiAudio(text)
            .then(playAudio)
            .catch(() => {
              setSpeechError('Could not prepare Hindi speech. Check your connection and try again.');
            })
            .finally(() => setIsPreparingSpeech(false));
        }
        return;
      }

      if (!nativeSpeechSupported) {
        setIsSupported(false);
        setSpeechError('Text-to-speech is not supported in this browser.');
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.lang = lang;
      if (matchingVoice) utterance.voice = matchingVoice;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (event) => {
        setIsSpeaking(false);
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          setSpeechError(
            languagePrefix === 'hi'
              ? 'Hindi audio could not be played. Check that a Hindi speech voice is installed and enabled on this device.'
              : 'Audio could not be played. Check your browser and device speech settings.'
          );
        }
      };

      currentUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [rate, selectedVoice, voices]
  );
  const speak = useCallback(
    (text: string, lang: string = 'en-US') => {
      if (lang.slice(0, 2).toLowerCase() !== 'hi') {
        speakRequestRef.current += 1;
        speakLocal(text, lang);
        return;
      }
      const requestId = ++speakRequestRef.current;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
      setSpeechError(null);
      setIsPreparingSpeech(true);

      fetchServerHindiAudio(text)
        .then((url) => {
          if (requestId !== speakRequestRef.current) return;
          const audio = new Audio(url);
          audio.playbackRate = Math.min(2, Math.max(0.5, rate));
          currentAudioRef.current = audio;
          audio.onplay = () => setIsSpeaking(true);
          audio.onended = () => {
            setIsSpeaking(false);
            currentAudioRef.current = null;
          };
          audio.onerror = () => {
            setIsSpeaking(false);
            if (requestId === speakRequestRef.current) speakLocal(text, lang);
          };
          void audio.play().catch(() => {
            setIsSpeaking(false);
            setSpeechError('Hindi audio is ready. Press Speak Comparison Summary to play it.');
          });
        })
        .catch(() => {
          if (requestId === speakRequestRef.current) speakLocal(text, lang);
        })
        .finally(() => {
          if (requestId === speakRequestRef.current) setIsPreparingSpeech(false);
        });
    },
    [rate, speakLocal]
    );

  // Tell the rest of the app when any speech starts or stops (used by the voice assistant).
  const lastBroadcastRef = useRef(false);
  useEffect(() => {
    if (lastBroadcastRef.current === isSpeaking) return;
    lastBroadcastRef.current = isSpeaking;
    window.dispatchEvent(new CustomEvent('vr:tts', { detail: isSpeaking }));
  }, [isSpeaking]);
  useEffect(
    () => () => {
      if (lastBroadcastRef.current) {
        lastBroadcastRef.current = false;
        window.dispatchEvent(new CustomEvent('vr:tts', { detail: false }));
      }
    },
    []
  );

  return {

    isSupported,
    isSpeaking,
    isPreparingSpeech,
    speechError,
    rate,
    setRate,
    voices,
    selectedVoice,
    autoSpeak,
    setSelectedVoice,
    speak,
    stopSpeaking,
    prepareHindi,
  };
}
