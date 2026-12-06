import { useState, useEffect, useRef, useCallback } from 'react';

// TypeScript declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

export type MicPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

interface UseSpeechRecognitionOptions {
  language?: string;
  onResult?: (transcript: string) => void;
  onError?: (error: string) => void;
}

export function useSpeechRecognition({
  language = 'en-US',
  onResult,
  onError,
}: UseSpeechRecognitionOptions = {}) {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('prompt');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current = onError;
  }, [onResult, onError]);

  useEffect(() => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setIsSupported(false);
      setPermissionState('unsupported');
      return;
    }

    // Check browser microphone permission status if Permissions API is available
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setPermissionState(status.state as MicPermissionState);
          status.onchange = () => {
            setPermissionState(status.state as MicPermissionState);
          };
        })
        .catch(() => {
          // Ignore if browser restricts querying microphone permission
        });
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language;

      recognition.onstart = () => {
        setIsListening(true);
        setPermissionState('granted');
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);

        const lastResult = event.results[event.results.length - 1];
        if (lastResult && lastResult.isFinal) {
          if (onResultRef.current) {
            onResultRef.current(currentTranscript.trim());
          }
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        let errorMsg = 'Speech recognition error.';
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionState('denied');
          errorMsg = 'Microphone access denied. Please grant permission in your browser or use the text command fallback below.';
        } else if (event.error === 'no-speech') {
          errorMsg = 'No speech detected. Please speak closer to your microphone or type your command below.';
        } else if (event.error === 'network') {
          errorMsg = 'Network error during browser speech recognition. Use text command fallback if offline.';
        } else if (event.error === 'audio-capture') {
          errorMsg = 'No microphone hardware found. Please connect a microphone or use the text fallback.';
        }
        setError(errorMsg);
        if (onErrorRef.current) onErrorRef.current(errorMsg);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch {
      setIsSupported(false);
      setPermissionState('unsupported');
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
      }
    };
  }, [language]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      const msg = 'Speech recognition is not supported in this browser environment. Please use the text fallback below.';
      setError(msg);
      if (onErrorRef.current) onErrorRef.current(msg);
      return;
    }
    setError(null);
    setTranscript('');
    try {
      recognitionRef.current.lang = language;
      recognitionRef.current.start();
    } catch {
      try {
        recognitionRef.current.abort();
        recognitionRef.current.start();
      } catch (err: any) {
        const msg = err?.message || 'Failed to start microphone listener.';
        setError(msg);
        if (onErrorRef.current) onErrorRef.current(msg);
      }
    }
  }, [language]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  return {
    isSupported,
    permissionState,
    isListening,
    transcript,
    startListening,
    stopListening,
    error,
  };
}
