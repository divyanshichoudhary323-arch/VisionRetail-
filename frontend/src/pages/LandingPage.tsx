import React from 'react';
import { HeroSection } from '@/components/landing/HeroSection';
import { FeatureCards } from '@/components/landing/FeatureCards';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { AccessibilitySection } from '@/components/landing/AccessibilitySection';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Activity, Layers } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* 1. Hero Section */}
      <HeroSection />

      {/* 2. Feature Cards Section */}
      <FeatureCards />

      {/* 3. How It Works Section */}
      <HowItWorks />

      {/* 4. Accessibility Section */}
      <AccessibilitySection />

      {/* 5. Quick Explore Banner for System Verification */}
      <section aria-labelledby="explore-heading" className="py-12">
        <Card className="border-amethyst bg-gradient-to-r from-aubergine via-aubergine to-jet p-8 sm:p-10 relative overflow-hidden">
          <div className="max-w-2xl space-y-4 text-left">
            <Badge variant="cyan" size="md" className="gap-1.5">
              <Sparkles className="w-4 h-4" /> System Readiness
            </Badge>
            <h2 id="explore-heading" className="text-2xl sm:text-3xl font-extrabold text-white">
              Experience the Design System & Live Backend
            </h2>
            <p className="text-silver-muted text-sm sm:text-base leading-relaxed">
              Verify our WCAG 2.1 AAA design tokens, inspect reusable accessible components, or check live FastAPI health diagnostics.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/design-system">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  View 6-Color Tokens
                </Button>
              </Link>
              <Link to="/components">
                <Button variant="secondary" size="md" leftIcon={<Layers className="w-4 h-4 text-cyan" />}>
                  Component Suite
                </Button>
              </Link>
              <Link to="/health">
                <Button variant="outline" size="md" leftIcon={<Activity className="w-4 h-4 text-cyan" />}>
                  Live Health Check
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
};
