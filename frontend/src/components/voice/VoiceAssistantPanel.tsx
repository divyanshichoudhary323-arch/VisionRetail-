import React, { useState, useCallback, useEffect } from 'react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { sendVoiceCommand, VoiceCommandResponse } from '@/services/voiceApi';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { getLocalPreferences } from '@/services/userPreferences';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Languages,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Gauge,
  Loader2,
  ArrowRight,
  Sliders,
} from 'lucide-react';

export const VoiceAssistantPanel: React.FC = () => {
  const [selectedLanguage, setSelectedLanguage] = useState<'en-US' | 'hi-IN'>(() => getLocalPreferences().language === 'hi-IN' ? 'hi-IN' : 'en-US');
  const [manualText, setManualText] = useState('');
  const [assistantResponse, setAssistantResponse] = useState<VoiceCommandResponse | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  const { announce } = useLiveAnnouncer();

  const isHindi = selectedLanguage === 'hi-IN';

  useEffect(() => {
    const onLang = (e: Event) => setSelectedLanguage((e as CustomEvent<'en-US' | 'hi-IN'>).detail);
    window.addEventListener('vr:language', onLang);
    return () => window.removeEventListener('vr:language', onLang);
  }, []);

  // Text-To-Speech hook
  const {
    isSupported: ttsSupported,
    isSpeaking,
    autoSpeak,
    rate,
    setRate,
    voices,
    selectedVoice,
    setSelectedVoice,
    speak,
    stopSpeaking,
  } = useTextToSpeech();

  // Execute command (from voice speech or typed input)
  const executeCommand = useCallback(
    async (commandText: string) => {
      if (!commandText.trim()) return;

      setIsProcessing(true);
      setErrorNotice(null);

      announce(
        isHindi ? `कमांड संसाधित हो रही है: ${commandText}` : `Processing command: ${commandText}`,
        'polite'
      );

      try {
        const response = await sendVoiceCommand(commandText, selectedLanguage);
        setAssistantResponse(response);
        setIsProcessing(false);

        // Vocalize response automatically via TTS if supported
        if (ttsSupported && autoSpeak) {
          speak(response.spoken_response, selectedLanguage);
        }
        announce(response.spoken_response, 'assertive');
      } catch (err: any) {
        setIsProcessing(false);
        const msg =
          err?.message ||
          'Failed to process voice command. Backend service may be unavailable.';
        setErrorNotice(msg);
        announce(msg, 'assertive');
      }
    },
    [announce, autoSpeak, isHindi, selectedLanguage, speak, ttsSupported]
  );

  // Speech-To-Text callbacks
  const handleFinalSpeechResult = useCallback(
    (finalTranscript: string) => {
      if (finalTranscript.trim()) {
        executeCommand(finalTranscript);
      }
    },
    [executeCommand]
  );

  const handleSpeechError = useCallback(
    (errMsg: string) => {
      setErrorNotice(errMsg);
      announce(errMsg, 'assertive');
    },
    [announce]
  );

  const {
    isSupported: sttSupported,
    permissionState,
    isListening,
    transcript,
    startListening,
    stopListening,
    error: sttError,
  } = useSpeechRecognition({
    language: selectedLanguage,
    onResult: handleFinalSpeechResult,
    onError: handleSpeechError,
  });

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualText.trim()) {
      if (isListening) stopListening();
      executeCommand(manualText);
      setManualText('');
    }
  };

  const handleToggleListening = () => {
    if (isSpeaking) {
      stopSpeaking();
    }
    if (isListening) {
      stopListening();
      announce('Microphone stopped.', 'polite');
    } else {
      setErrorNotice(null);
      startListening();
      if (sttSupported) {
        announce(
          isHindi
            ? 'माइक्रोफ़ोन सक्रिय है। बोलिए...'
            : 'Microphone listening. Speak your shopping command now.',
          'assertive'
        );
      }
    }
  };

  // Example commands in English and Hindi
  const exampleCommands = isHindi
    ? [
        { label: 'इस उत्पाद को पहचानें।', desc: 'पहचानें' },
        { label: 'सामग्री पढ़ें।', desc: 'सामग्री' },
        { label: 'समाप्ति तिथि बताएं।', desc: 'एक्सपायरी' },
        { label: 'कम वसा वाला दूध खोजें।', desc: 'खोजें' },
        { label: 'इन दो उत्पादों की तुलना करें।', desc: 'तुलना' },
      ]
    : [
        { label: 'Identify this product.', desc: 'Identify' },
        { label: 'Read the ingredients.', desc: 'Ingredients' },
        { label: 'Tell me the expiry date.', desc: 'Expiry' },
        { label: 'Find low-fat milk.', desc: 'Search' },
        { label: 'Compare these two products.', desc: 'Compare' },
      ];

  // Derive current visual and spoken state
  const currentState = isListening
    ? 'listening'
    : isProcessing
    ? 'processing'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  const activeError = errorNotice || sttError;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* 1. Header with Language and Audio Speed Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-jet-surface border border-aubergine-border">
        <div className="flex flex-wrap items-center gap-2.5">
          <Languages className="w-5 h-5 text-cyan" aria-hidden="true" />
          <span className="text-sm font-bold text-white">Voice Language:</span>
          <div
            role="group"
            aria-label="Select Voice Assistant Language"
            className="flex items-center gap-1.5 p-1 rounded-lg bg-jet border border-aubergine-border"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedLanguage('en-US');
                announce('Language set to English', 'polite');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                selectedLanguage === 'en-US'
                  ? 'bg-amethyst text-white shadow-sm'
                  : 'text-silver-muted hover:text-white'
              }`}
              aria-pressed={selectedLanguage === 'en-US'}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedLanguage('hi-IN');
                announce('भाषा हिंदी चुनी गई है', 'polite');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                selectedLanguage === 'hi-IN'
                  ? 'bg-amethyst text-white shadow-sm'
                  : 'text-silver-muted hover:text-white'
              }`}
              aria-pressed={selectedLanguage === 'hi-IN'}
            >
              हिन्दी (Hindi)
            </button>
          </div>
        </div>

        {/* Speed Controls & Voice Settings Toggle */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Speech speed control"
            className="flex items-center gap-1 text-xs text-silver-muted"
          >
            <Gauge className="w-4 h-4 text-cyan" aria-hidden="true" />
            <span className="hidden sm:inline">Speed:</span>
            {[0.8, 1.0, 1.25, 1.5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setRate(s);
                  announce(`Voice speed set to ${s}x`, 'polite');
                }}
                className={`px-2 py-1 rounded text-xs font-mono font-semibold transition ${
                  rate === s
                    ? 'bg-cyan text-jet font-bold'
                    : 'bg-jet text-silver-muted hover:text-white border border-aubergine-border'
                }`}
                aria-label={`Set speech rate to ${s} times`}
                aria-pressed={rate === s}
              >
                {s}x
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowVoiceSettings(!showVoiceSettings)}
            aria-expanded={showVoiceSettings}
            aria-label="Toggle system voice selection settings"
            className="p-1.5 text-silver hover:text-white"
          >
            <Sliders className="w-4 h-4 text-cyan" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Expandable Voice Selection */}
      {showVoiceSettings && (
        <Card className="p-4 border-cyan/40 bg-jet space-y-2">
          <label htmlFor="voice-select" className="text-xs font-bold text-silver block">
            System Speech Synthesizer Voice:
          </label>
          {voices.length > 0 ? (
            <select
              id="voice-select"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="w-full bg-jet-surface text-silver border border-aubergine-border rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-cyan focus:outline-none"
            >
              {voices.map((v) => (
                <option key={`${v.name}-${v.lang}`} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-silver-muted">
              No custom system voices exposed by this browser. Using default synthesizer or screen reader output.
            </p>
          )}
        </Card>
      )}

      {/* 2. Main Voice Interaction Stage */}
      <Card className="border-amethyst/60 shadow-2xl relative overflow-hidden text-center p-8 sm:p-12 space-y-6">
        {/* Visual Pulse Rings when Listening */}
        {isListening && (
          <div
            className="absolute inset-0 bg-cyan/5 rounded-2xl animate-pulse pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* State & Permission Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge
            variant={
              currentState === 'listening'
                ? 'cyan'
                : currentState === 'processing'
                ? 'amethyst'
                : currentState === 'speaking'
                ? 'warning'
                : 'default'
            }
            size="md"
            className="uppercase tracking-wider font-bold py-1 px-4 text-xs gap-1.5"
          >
            {currentState === 'listening' && (
              <>
                <span className="w-2 h-2 rounded-full bg-jet animate-ping" aria-hidden="true" />
                Listening for speech...
              </>
            )}
            {currentState === 'processing' && (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                AI Processing...
              </>
            )}
            {currentState === 'speaking' && (
              <>
                <Volume2 className="w-3.5 h-3.5 animate-bounce" aria-hidden="true" />
                Speaking Response...
              </>
            )}
            {currentState === 'idle' && 'Ready / Idle'}
          </Badge>

          <Badge
            variant={
              permissionState === 'granted'
                ? 'cyan'
                : permissionState === 'denied' || permissionState === 'unsupported'
                ? 'warning'
                : 'outline'
            }
            size="sm"
          >
            Mic:{' '}
            {permissionState === 'granted'
              ? 'Granted'
              : permissionState === 'denied'
              ? 'Permission Denied'
              : permissionState === 'unsupported'
              ? 'Browser Unsupported (Text Fallback)'
              : 'Ready to Request'}
          </Badge>
        </div>

        {/* Big Tactile Microphone Button */}
        <div className="flex flex-col items-center justify-center gap-4 py-4">
          <button
            type="button"
            onClick={handleToggleListening}
            aria-label={
              !sttSupported
                ? 'Browser speech recognition unavailable. Activate for instructions or use text command fallback.'
                : isListening
                ? 'Stop listening to voice command'
                : 'Start microphone to give voice command'
            }
            className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan ${
              !sttSupported || permissionState === 'denied'
                ? 'bg-aubergine text-marigold border-2 border-marigold/60 hover:border-marigold'
                : isListening
                ? 'bg-cyan text-jet shadow-2xl shadow-cyan/40 scale-105 ring-8 ring-cyan/20 animate-pulse'
                : 'bg-amethyst text-white hover:bg-amethyst-hover shadow-xl shadow-amethyst/30 hover:scale-102 border-2 border-amethyst-light'
            }`}
          >
            {!sttSupported || permissionState === 'denied' ? (
              <MicOff className="w-12 h-12 text-marigold" aria-hidden="true" />
            ) : isListening ? (
              <Mic className="w-12 h-12 text-jet animate-bounce" aria-hidden="true" />
            ) : (
              <Mic className="w-12 h-12 text-white" aria-hidden="true" />
            )}
          </button>

          <p className="text-sm text-silver-muted font-medium">
            {!sttSupported
              ? 'Voice recognition is not supported by this browser. Use text command input below.'
              : isListening
              ? isHindi
                ? 'स्पष्ट रूप से बोलें...'
                : 'Speak clearly into your microphone...'
              : isHindi
              ? 'बोलने के लिए माइक्रोफ़ोन पर टैप करें'
              : 'Tap microphone to speak command'}
          </p>
        </div>

        {/* Live Speech Recognition Transcript */}
        {transcript && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-jet border border-cyan/40 text-cyan text-base font-medium max-w-lg mx-auto"
          >
            <span className="text-xs text-silver-muted block mb-1 uppercase tracking-wider">
              Heard Speech:
            </span>
            "{transcript}"
          </div>
        )}

        {/* Browser Support, Permission, or API Failure Alert */}
        {(!sttSupported || !ttsSupported || activeError) && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium flex items-center justify-center gap-2 max-w-xl mx-auto text-left"
          >
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {activeError
                ? activeError
                : !sttSupported
                ? 'Browser Speech Recognition API is unavailable. Please use the accessible text command fallback below.'
                : 'Browser Speech Synthesis (Text-to-Speech) is unavailable. Responses will be read by your screen reader via ARIA live announcements.'}
            </span>
          </div>
        )}

        {/* 3. Stop Speaking Button (Always accessible when speaking) */}
        {isSpeaking && (
          <div className="pt-2 animate-fade-in">
            <Button
              variant="warning"
              size="lg"
              onClick={stopSpeaking}
              leftIcon={<VolumeX className="w-5 h-5" aria-hidden="true" />}
              className="font-bold shadow-lg shadow-marigold/20"
              aria-label="Stop speaking current audio response"
            >
              Stop Speaking (Esc)
            </Button>
          </div>
        )}

        {/* 4. Spoken AI Response Card */}
        {assistantResponse && (
          <Card className="border-cyan/50 bg-jet text-left p-6 space-y-4 max-w-2xl mx-auto shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-aubergine-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan" aria-hidden="true" />
                <span className="text-sm font-bold text-white uppercase tracking-wider">
                  Assistant Response
                </span>
              </div>
              <div className="flex items-center gap-2">
                {assistantResponse.is_simulated && (
                  <Badge variant="warning" size="sm">
                    Demo NLU Adapter
                  </Badge>
                )}
                <Badge variant="cyan" size="sm">
                  Intent: {assistantResponse.intent}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-base text-silver leading-relaxed font-medium">
                {assistantResponse.spoken_response}
              </p>
              <p className="text-xs text-silver-muted border-t border-aubergine-border/60 pt-2 font-mono">
                {assistantResponse.display_text}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Volume2 className="w-4 h-4 text-cyan" aria-hidden="true" />}
                  onClick={() => speak(assistantResponse.spoken_response, selectedLanguage)}
                  disabled={!ttsSupported}
                  className="text-xs text-cyan hover:bg-cyan/10"
                >
                  Replay Audio
                </Button>
                {isSpeaking && (
                  <Button
                    variant="warning"
                    size="sm"
                    leftIcon={<VolumeX className="w-4 h-4" aria-hidden="true" />}
                    onClick={stopSpeaking}
                    className="text-xs"
                  >
                    Stop
                  </Button>
                )}
              </div>

              {assistantResponse.suggested_actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {assistantResponse.suggested_actions.map((act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => executeCommand(act)}
                      className="px-2.5 py-1 rounded-full bg-aubergine hover:bg-amethyst text-xs text-silver hover:text-white transition"
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}
      </Card>

      {/* 5. Text-Based Fallback Form */}
      <Card className="p-6 border-aubergine-border">
        <CardHeader className="p-0 pb-4">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-cyan" aria-hidden="true" />
            Accessible Text Command Fallback
          </CardTitle>
          <CardDescription>
            Type a command directly if microphone permissions are restricted or speech recognition is unavailable.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-3">
            <Input
              id="voice-fallback-input"
              type="text"
              placeholder={
                isHindi
                  ? "उदा. 'इस उत्पाद को पहचानें' या 'सामग्री पढ़ें'"
                  : "e.g. 'Identify this product' or 'Read ingredients'"
              }
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              className="flex-1"
              aria-label="Type your shopping voice command"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!manualText.trim() || isProcessing}
              isLoading={isProcessing}
              leftIcon={<Send className="w-4 h-4" aria-hidden="true" />}
            >
              Send
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 6. Quick Speakable / Clickable Example Commands */}
      <section aria-labelledby="example-commands-heading" className="space-y-3">
        <h3 id="example-commands-heading" className="text-sm font-bold text-silver-muted uppercase tracking-wider">
          Suggested Commands ({isHindi ? 'हिन्दी' : 'English'}):
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {exampleCommands.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              onClick={() => executeCommand(cmd.label)}
              className="p-3.5 rounded-xl bg-aubergine/70 border border-aubergine-border hover:border-cyan text-left transition flex items-center justify-between group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
              aria-label={`Execute command: ${cmd.label}`}
            >
              <div>
                <span className="block text-xs font-mono text-cyan mb-0.5">
                  {cmd.desc}
                </span>
                <span className="text-sm font-medium text-silver group-hover:text-white">
                  "{cmd.label}"
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-silver-muted group-hover:text-cyan transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
