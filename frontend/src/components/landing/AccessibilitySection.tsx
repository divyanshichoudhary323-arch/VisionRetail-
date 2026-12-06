import React from 'react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  Eye,
  Keyboard,
  Ear,
  Languages,
  ShieldCheck,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';

export const AccessibilitySection: React.FC = () => {
  const commitments = [
    {
      icon: <Eye className="w-6 h-6 text-cyan" aria-hidden="true" />,
      title: 'WCAG 2.1 AAA Contrast',
      description:
        'All colors and text meet or exceed 7:1 contrast ratios. Vibrant Electric Cyan outlines guarantee clear visual focus for low-vision individuals.',
    },
    {
      icon: <Keyboard className="w-6 h-6 text-amethyst-light" aria-hidden="true" />,
      title: 'Full Keyboard Navigability',
      description:
        'Every single action, modal, card, and button can be navigated solely with Tab, Enter, Space, and Escape without any mouse trap.',
    },
    {
      icon: <Ear className="w-6 h-6 text-cyan" aria-hidden="true" />,
      title: 'Screen Reader ARIA Live',
      description:
        'Integrated with dual polite and assertive live regions so changes and scanning results are announced automatically without disrupting user focus.',
    },
    {
      icon: <Languages className="w-6 h-6 text-marigold" aria-hidden="true" />,
      title: 'Bilingual Voice Support',
      description:
        'Complete voice control and spoken responses available in English and Hindi, supporting diverse linguistic communities.',
    },
    {
      icon: <MousePointerClick className="w-6 h-6 text-amethyst-light" aria-hidden="true" />,
      title: '44px+ Minimum Touch Targets',
      description:
        'All interactive touch points are designed with generous physical clearance for users with motor challenges or hand tremors.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-cyan" aria-hidden="true" />,
      title: 'Private & Secure Sessions',
      description:
        'Never monetizes user scans, shopping lists, or location telemetry. Respects the absolute privacy of every shopper.',
    },
  ];

  return (
    <section
      id="accessibility"
      aria-labelledby="accessibility-heading"
      className="py-16 sm:py-24 border-t border-aubergine-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <Badge variant="cyan" size="md" className="gap-2">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Inclusive Design Manifesto</span>
          </Badge>
          <h2
            id="accessibility-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
          >
            Accessibility is Our Foundation, Not an Add-On
          </h2>
          <p className="text-base sm:text-lg text-silver-muted leading-relaxed">
            We adhere to strict accessible computing principles to ensure VisionRetail is genuinely
            usable, delightful, and empowering for people with varying visual impairments.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {commitments.map((item) => (
            <Card
              key={item.title}
              className="border-aubergine-border/80 hover:border-cyan/50 transition-colors"
            >
              <CardHeader className="space-y-3">
                <div className="w-12 h-12 rounded-lg bg-jet border border-aubergine-border flex items-center justify-center">
                  {item.icon}
                </div>
                <CardTitle className="text-lg font-bold text-white">
                  {item.title}
                </CardTitle>
                <p className="text-sm text-silver-muted leading-relaxed">
                  {item.description}
                </p>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
