import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  Camera,
  ScanText,
  Mic,
  GitCompare,
  Barcode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const FeatureCards: React.FC = () => {
  const features = [
    {
      icon: <Camera className="w-7 h-7 text-cyan" aria-hidden="true" />,
      badge: 'Module 6',
      title: 'Real-Time Product Recognition',
      description:
        'Point your camera at any supermarket shelf. VisionRetail instantly identifies products, categories, and brands using trained vision models, announcing them over audio.',
      highlights: ['Instant item classification', 'Low-light camera adaptation', 'Confidence score indicator'],
      accentColor: 'border-cyan/40',
    },
    {
      icon: <ScanText className="w-7 h-7 text-amethyst-light" aria-hidden="true" />,
      badge: 'Module 7',
      title: 'Smart OCR Label Reader',
      description:
        'Extracts fine print on food packages: ingredient lists, allergen warnings, nutritional panels, and manufacturing and expiry dates, spoken clearly.',
      highlights: ['Verified expiry date validation', 'Allergen detection warnings', 'Nutritional value extraction'],
      accentColor: 'border-amethyst/60',
    },
    {
      icon: <Mic className="w-7 h-7 text-cyan" aria-hidden="true" />,
      badge: 'Module 5',
      title: 'Conversational Voice Assistant',
      description:
        'Complete hands-free operation in English and Hindi. Ask questions like "Does this contain gluten?", "When does this expire?", or "Find low-fat milk".',
      highlights: ['Dual English & Hindi support', 'Adjustable speech rate', 'Instant stop-speaking control'],
      accentColor: 'border-cyan/40',
    },
    {
      icon: <GitCompare className="w-7 h-7 text-marigold" aria-hidden="true" />,
      badge: 'Module 8',
      title: 'Intelligent Product Comparison',
      description:
        'Compare two products side-by-side to make informed decisions. Evaluates price per unit, protein, sugar content, and dietary suitability.',
      highlights: ['Nutritional difference breakdown', 'Ingredient safety checks', 'Spoken summary comparison'],
      accentColor: 'border-marigold/40',
    },
    {
      icon: <Barcode className="w-7 h-7 text-amethyst-light" aria-hidden="true" />,
      badge: 'Core Feature',
      title: 'Price & Barcode Decoding',
      description:
        'Never struggle to locate price tags. VisionRetail reads shelf tags and scans standard barcodes to confirm pricing before you reach the checkout.',
      highlights: ['Accurate shelf tag reading', 'Currency recognition', 'Catalogue lookup fallback'],
      accentColor: 'border-amethyst/60',
    },
    {
      icon: <ShieldCheck className="w-7 h-7 text-cyan" aria-hidden="true" />,
      badge: 'Privacy Core',
      title: 'Privacy & Offline Resilience',
      description:
        'Designed from the ground up for personal privacy. Image data is processed securely without tracking or data monetization, respecting user autonomy.',
      highlights: ['Zero telemetry tracking', 'Secure session storage', 'High-contrast accessible theme'],
      accentColor: 'border-cyan/40',
    },
  ];

  return (
    <section id="features" aria-labelledby="features-heading" className="py-16 sm:py-24 border-t border-aubergine-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <Badge variant="cyan" size="md" className="gap-2">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Complete Independence</span>
          </Badge>
          <h2
            id="features-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
          >
            Built Specifically for Visually Impaired Shoppers
          </h2>
          <p className="text-base sm:text-lg text-silver-muted leading-relaxed">
            Every feature is engineered to eliminate barriers, reduce dependency on store assistants,
            and deliver effortless, accessible auditory feedback.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className={`flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${feature.accentColor}`}
            >
              <div>
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-xl bg-jet border border-aubergine-border flex items-center justify-center shadow-inner">
                      {feature.icon}
                    </div>
                    <Badge variant="default" size="sm">
                      {feature.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-bold text-white pt-2">
                    {feature.title}
                  </CardTitle>
                  <CardDescription className="text-sm text-silver-muted leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </div>

              <CardContent className="pt-4 border-t border-aubergine-border/60 mt-4">
                <ul className="space-y-2 text-xs text-silver">
                  {feature.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan shrink-0" aria-hidden="true" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
