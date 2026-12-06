import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardTitle } from '@/components/ui/Card';
import { Camera, Cpu, Volume2, Sparkles, CheckCircle2 } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      stepNumber: '01',
      icon: <Camera className="w-8 h-8 text-cyan" aria-hidden="true" />,
      title: 'Point Your Camera or Speak',
      description:
        'Aim your smartphone camera towards a shelf item or trigger hands-free with a voice command: "What product is in front of me?"',
      badge: 'Step 1 &bull; Input',
    },
    {
      stepNumber: '02',
      icon: <Cpu className="w-8 h-8 text-amethyst-light" aria-hidden="true" />,
      title: 'Multimodal AI Analysis',
      description:
        'VisionRetail runs localized visual classification and high-resolution OCR in fractions of a second, reading text and validating packaging.',
      badge: 'Step 2 &bull; Vision & OCR',
    },
    {
      stepNumber: '03',
      icon: <Volume2 className="w-8 h-8 text-cyan" aria-hidden="true" />,
      title: 'Spoken Auditory Guidance',
      description:
        'Hear the product name, volume, and primary category immediately spoken through your earphones or phone speaker in your chosen language.',
      badge: 'Step 3 &bull; Spoken Audio',
    },
    {
      stepNumber: '04',
      icon: <Sparkles className="w-8 h-8 text-marigold" aria-hidden="true" />,
      title: 'Ask Follow-Ups & Compare',
      description:
        'Ask specific follow-up questions: "Does this contain dairy?", "What is the expiry date?", or "Compare this with the oat milk on my left".',
      badge: 'Step 4 &bull; Smart Queries',
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="py-16 sm:py-24 border-t border-aubergine-border bg-jet-surface/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <Badge variant="amethyst" size="md">
            Streamlined Experience
          </Badge>
          <h2
            id="how-it-works-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
          >
            How VisionRetail Works in the Aisle
          </h2>
          <p className="text-base sm:text-lg text-silver-muted leading-relaxed">
            Designed for instant responsiveness with no complex menus, minimal taps, and continuous voice guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <Card
              key={step.stepNumber}
              className="relative border-aubergine-border hover:border-amethyst transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3">
                  <span className="text-3xl font-black text-cyan/30 font-mono">
                    {step.stepNumber}
                  </span>
                  <Badge variant="default" size="sm">
                    {step.badge}
                  </Badge>
                </div>

                <div className="w-14 h-14 rounded-xl bg-jet border border-aubergine-border flex items-center justify-center my-4 shadow-sm">
                  {step.icon}
                </div>

                <CardTitle className="text-lg font-bold text-white mb-2">
                  {step.title}
                </CardTitle>
                <p className="text-sm text-silver-muted leading-relaxed">
                  {step.description}
                </p>
              </div>

              <div className="pt-4 mt-6 border-t border-aubergine-border/60 flex items-center gap-1.5 text-xs text-silver">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan" aria-hidden="true" />
                <span>Audio Verified</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
