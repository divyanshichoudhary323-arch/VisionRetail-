import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Camera,
  ScanText,
  Mic,
  Search,
  GitCompare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface FeatureGridProps {
  onActionClick: (moduleId: string) => void;
}

export const FeatureGrid: React.FC<FeatureGridProps> = ({ onActionClick }) => {
  const cards = [
    {
      id: 'recognition',
      title: 'Product Recognition',
      description:
        'Point your camera at any store item to identify its brand, name, and general category via computer vision.',
      badge: 'Module 6',
      badgeVariant: 'cyan' as const,
      icon: <Camera className="w-8 h-8 text-cyan" aria-hidden="true" />,
      actionText: 'Launch Camera Scanner',
      accentBorder: 'hover:border-cyan',
      status: 'YOLO & VLM Ready',
    },
    {
      id: 'label-reader',
      title: 'Smart Label Reader',
      description:
        'Read fine packaging print aloud: exact expiry dates, manufacturing info, full ingredient list, and allergen alerts.',
      badge: 'Module 7',
      badgeVariant: 'amethyst' as const,
      icon: <ScanText className="w-8 h-8 text-amethyst-light" aria-hidden="true" />,
      actionText: 'Scan Package Label',
      accentBorder: 'hover:border-amethyst',
      status: 'OCR Text Engine Active',
    },
    {
      id: 'voice-assistant',
      title: 'AI Voice Assistant',
      description:
        'Ask questions hands-free: "Does this have nuts?", "What is the price?", or "Find low-sugar cereal" in English or Hindi.',
      badge: 'Module 5',
      badgeVariant: 'cyan' as const,
      icon: <Mic className="w-8 h-8 text-cyan" aria-hidden="true" />,
      actionText: 'Speak Voice Command',
      accentBorder: 'hover:border-cyan',
      status: 'English & Hindi Speech Ready',
    },
    {
      id: 'search',
      title: 'Product Search',
      description:
        'Search our accessible product database by name, voice, or scanned barcode with immediate spoken details.',
      badge: 'Module 8',
      badgeVariant: 'amethyst' as const,
      icon: <Search className="w-8 h-8 text-silver" aria-hidden="true" />,
      actionText: 'Search Catalog',
      accentBorder: 'hover:border-silver',
      status: 'Voice & Text Search',
    },
    {
      id: 'compare',
      title: 'Product Comparison',
      description:
        'Compare two products side-by-side to evaluate nutritional content, price per unit, and allergen safety.',
      badge: 'Module 8',
      badgeVariant: 'warning' as const,
      icon: <GitCompare className="w-8 h-8 text-marigold" aria-hidden="true" />,
      actionText: 'Compare 2 Products',
      accentBorder: 'hover:border-marigold',
      status: 'Side-by-Side Analysis',
    },
  ];

  return (
    <section aria-labelledby="core-tools-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="core-tools-heading" className="text-xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-cyan" />
          Shopping Assistant Modules
        </h2>
        <span className="text-xs text-silver-muted hidden sm:inline">
          Tap any module to activate
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => (
          <Card
            key={card.id}
            className={`border-aubergine-border transition-all duration-200 flex flex-col justify-between group ${card.accentBorder}`}
          >
            <div>
              <CardHeader className="space-y-3 pb-2">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-xl bg-jet border border-aubergine-border flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                    {card.icon}
                  </div>
                  <Badge variant={card.badgeVariant} size="sm">
                    {card.badge}
                  </Badge>
                </div>

                <CardTitle className="text-lg font-bold text-white group-hover:text-cyan transition-colors">
                  {card.title}
                </CardTitle>
                <CardDescription className="text-sm text-silver-muted leading-relaxed">
                  {card.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-2">
                <span className="inline-block text-xs font-mono text-silver-dark">
                  ● {card.status}
                </span>
              </CardContent>
            </div>

            <div className="p-6 pt-3 border-t border-aubergine-border/60">
              <Button
                variant="secondary"
                size="md"
                onClick={() => onActionClick(card.id)}
                className="w-full justify-between hover:border-cyan text-sm"
                rightIcon={<ArrowRight className="w-4 h-4 text-cyan" />}
                aria-label={`${card.actionText} for ${card.title}`}
              >
                <span>{card.actionText}</span>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
};
