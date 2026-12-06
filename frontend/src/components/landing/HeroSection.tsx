import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  Sparkles,
  ArrowRight,
  Volume2,
  VolumeX,
  Camera,
  CheckCircle,
  ScanText,
  ShieldAlert,
} from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

export const HeroSection: React.FC = () => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const { announce } = useLiveAnnouncer();

  const sampleAudioAnnouncement =
    "Organic Almond Milk, unsweetened, 1 liter. Detected expiry date: December 14, 2026. Price: $3.49. No added sugar. Warning: contains tree nuts.";

  const handleToggleAudio = () => {
    if ('speechSynthesis' in window) {
      if (isPlayingAudio) {
        window.speechSynthesis.cancel();
        setIsPlayingAudio(false);
        announce('Audio preview stopped.', 'polite');
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(sampleAudioAnnouncement);
        utterance.rate = 1.0;
        utterance.onend = () => setIsPlayingAudio(false);
        utterance.onerror = () => setIsPlayingAudio(false);
        window.speechSynthesis.speak(utterance);
        setIsPlayingAudio(true);
        announce(`Playing sample announcement: ${sampleAudioAnnouncement}`, 'assertive');
      }
    } else {
      announce('Speech synthesis is not supported in this browser.', 'assertive');
    }
  };

  const scrollToFeatures = (e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById('features');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
      elem.focus();
    }
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative pt-6 pb-16 sm:pb-24 overflow-hidden"
    >
      {/* Subtle background ambient gradients */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amethyst/15 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/3 right-10 w-[300px] h-[300px] bg-cyan/10 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Heading & Value Proposition */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="cyan" size="md" className="gap-2">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Next-Gen Visual AI Assistant</span>
              </Badge>
              <Badge variant="amethyst" size="md">
                Voice & Vision Guided
              </Badge>
            </div>

            {/* Exact Required Heading */}
            <h1
              id="hero-heading"
              className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight text-white leading-[1.12]"
            >
              Shop Independently.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan via-silver to-amethyst-light">
                Experience Freedom.
              </span>
            </h1>

            {/* Short Project Description */}
            <p className="text-lg sm:text-xl text-silver-muted leading-relaxed max-w-2xl">
              VisionRetail empowers blind and visually impaired shoppers to navigate grocery aisles with total confidence.
              Using real-time AI computer vision and OCR, it reads product labels, verifies expiry dates, detects allergens,
              and announces prices instantly through conversational audio.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <a href="#features" onClick={scrollToFeatures}>
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={<ArrowRight className="w-5 h-5 text-jet" />}
                  className="w-full sm:w-auto font-bold"
                  aria-label="Get Started with VisionRetail"
                >
                  Get Started
                </Button>
              </a>
              <a href="#features" onClick={scrollToFeatures}>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  aria-label="Explore VisionRetail Features"
                >
                  Explore Features
                </Button>
              </a>
            </div>

            {/* Accessibility Quick Guarantees */}
            <div className="pt-6 border-t border-aubergine-border/80 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-silver-muted">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan shrink-0" aria-hidden="true" />
                <span>WCAG 2.1 AAA Compliant</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan shrink-0" aria-hidden="true" />
                <span>English & Hindi Spoken Audio</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan shrink-0" aria-hidden="true" />
                <span>Zero Privacy Data Selling</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Visual Assistant Simulator Card */}
          <div className="lg:col-span-5">
            <Card className="border-amethyst/60 shadow-2xl relative overflow-hidden group">
              <div className="flex items-center justify-between pb-4 border-b border-aubergine-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full bg-cyan animate-pulse" aria-hidden="true" />
                  <span className="text-sm font-bold text-white tracking-wide uppercase">
                    Live Vision Demo
                  </span>
                </div>
                <Badge variant="cyan" size="sm">
                  Active Feed
                </Badge>
              </div>

              {/* Simulated Camera Target Area */}
              <div className="my-4 relative rounded-xl bg-jet border-2 border-dashed border-amethyst/50 p-6 flex flex-col items-center justify-center text-center space-y-3 min-h-[220px]">
                <div className="w-16 h-16 rounded-2xl bg-aubergine/90 border border-cyan/40 flex items-center justify-center text-cyan shadow-lg shadow-cyan/15">
                  <Camera className="w-8 h-8" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Organic Almond Milk
                  </h2>
                  <p className="text-xs text-silver-muted">
                    Beverage &bull; Plant-Based &bull; 1 Liter
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Badge variant="cyan" size="sm" className="gap-1">
                    <ScanText className="w-3 h-3" /> Expiry: Dec 14, 2026
                  </Badge>
                  <Badge variant="warning" size="sm" className="gap-1">
                    <ShieldAlert className="w-3 h-3" /> Tree Nuts
                  </Badge>
                  <Badge variant="default" size="sm">
                    $3.49
                  </Badge>
                </div>
              </div>

              {/* Spoken Output Simulation Bar */}
              <div className="p-3.5 rounded-lg bg-jet-surface border border-aubergine-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <Volume2
                    className={`w-5 h-5 shrink-0 ${
                      isPlayingAudio ? 'text-cyan animate-bounce' : 'text-silver-muted'
                    }`}
                    aria-hidden="true"
                  />
                  <p className="text-xs text-silver truncate">
                    {isPlayingAudio
                      ? 'Speaking: "Organic Almond Milk... Expiry Dec 14..."'
                      : 'Sample Audio Announcement Ready'}
                  </p>
                </div>
                <Button
                  variant={isPlayingAudio ? 'warning' : 'primary'}
                  size="sm"
                  onClick={handleToggleAudio}
                  aria-label={
                    isPlayingAudio
                      ? 'Stop spoken audio announcement'
                      : 'Listen to sample spoken audio announcement'
                  }
                  className="shrink-0"
                >
                  {isPlayingAudio ? (
                    <>
                      <VolumeX className="w-4 h-4 mr-1" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 mr-1" aria-hidden="true" />
                      <span>Hear Audio</span>
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
