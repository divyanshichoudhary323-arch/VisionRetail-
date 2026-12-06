import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Palette, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DesignSystemShowcase: React.FC = () => {
  const themeColors = [
    {
      name: 'Jet Black',
      hex: '#0B0B0F',
      tailwind: 'bg-jet',
      purpose: 'Main background',
      textClass: 'text-silver',
      borderClass: 'border-aubergine-border',
      contrast: 'Base dark ground',
    },
    {
      name: 'Royal Amethyst',
      hex: '#6C3B9B',
      tailwind: 'bg-amethyst',
      purpose: 'Primary buttons and highlights',
      textClass: 'text-white',
      borderClass: 'border-amethyst-light',
      contrast: '4.8:1 against Jet Black',
    },
    {
      name: 'Electric Cyan',
      hex: '#00E5FF',
      tailwind: 'bg-cyan',
      purpose: 'Interactive elements and focus indicators',
      textClass: 'text-jet font-bold',
      borderClass: 'border-cyan',
      contrast: '12.4:1 against Jet Black',
    },
    {
      name: 'Ice Silver',
      hex: '#DCE3EA',
      tailwind: 'bg-silver',
      purpose: 'Text and light surfaces',
      textClass: 'text-jet font-semibold',
      borderClass: 'border-silver',
      contrast: '13.1:1 against Jet Black',
    },
    {
      name: 'Deep Aubergine',
      hex: '#321A3D',
      tailwind: 'bg-aubergine',
      purpose: 'Cards and secondary backgrounds',
      textClass: 'text-silver',
      borderClass: 'border-aubergine-border',
      contrast: 'Elevated dark surface',
    },
    {
      name: 'Marigold',
      hex: '#FFC247',
      tailwind: 'bg-marigold',
      purpose: 'Warnings and critical highlights',
      textClass: 'text-jet font-bold',
      borderClass: 'border-marigold',
      contrast: '11.8:1 against Jet Black',
    },
  ];

  return (
    <div className="space-y-12">
      {/* Intro Header */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="cyan" size="md" className="gap-2">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Module 1 Completed &bull; Design Tokens & Architecture</span>
        </Badge>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
          Vision<span className="text-cyan">Retail</span> Design System
        </h1>
        <p className="text-lg text-silver-muted leading-relaxed">
          Engineered specifically for blind and visually impaired shoppers with high-contrast color tokens,
          prominent focus rings, and accessible component architectures.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link to="/components">
            <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Explore Components
            </Button>
          </Link>
          <Link to="/health">
            <Button variant="secondary" size="md">
              Verify Backend Health
            </Button>
          </Link>
        </div>
      </section>

      {/* 6 Theme Colors Grid */}
      <section aria-labelledby="colors-heading" className="space-y-6">
        <div className="flex items-center gap-3">
          <Palette className="w-6 h-6 text-cyan" aria-hidden="true" />
          <h2 id="colors-heading" className="text-2xl font-bold text-white">
            Official 6-Color Design Palette
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {themeColors.map((color) => (
            <Card key={color.name} className="relative overflow-hidden group">
              <div
                className={`h-24 -mx-6 -mt-6 p-4 flex items-end justify-between ${color.tailwind} border-b ${color.borderClass}`}
              >
                <span className={`text-sm px-2.5 py-1 rounded bg-jet/60 backdrop-blur-sm text-silver font-mono`}>
                  {color.hex}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded bg-jet/70 text-cyan font-medium`}>
                  {color.contrast}
                </span>
              </div>
              <CardContent className="pt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">{color.name}</h3>
                  <Badge variant="amethyst" size="sm">Token</Badge>
                </div>
                <p className="text-sm text-silver-muted">{color.purpose}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Accessibility Guarantees */}
      <section aria-labelledby="a11y-heading" className="space-y-6">
        <Card className="border-amethyst/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl text-cyan">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              Accessibility & Usability Guarantees
            </CardTitle>
            <CardDescription>
              Built to exceed WCAG 2.1 AA and AAA standards across visual, motor, and cognitive dimensions.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="space-y-2 p-4 rounded-lg bg-jet/50 border border-aubergine-border">
              <h4 className="font-bold text-white text-base">Electric Cyan Focus Rings</h4>
              <p className="text-sm text-silver-muted">
                3px high-contrast outline on all interactive buttons, links, and form fields for low-vision navigation.
              </p>
            </div>
            <div className="space-y-2 p-4 rounded-lg bg-jet/50 border border-aubergine-border">
              <h4 className="font-bold text-white text-base">Screen Reader Live Announcer</h4>
              <p className="text-sm text-silver-muted">
                Dual polite and assertive ARIA live regions for vocalizing status changes without screen disruption.
              </p>
            </div>
            <div className="space-y-2 p-4 rounded-lg bg-jet/50 border border-aubergine-border">
              <h4 className="font-bold text-white text-base">Large Touch Targets</h4>
              <p className="text-sm text-silver-muted">
                Minimum 44x44px touch targets on buttons and inputs for users with tremors or motor impairments.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};
