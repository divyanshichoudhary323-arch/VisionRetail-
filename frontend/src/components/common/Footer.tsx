import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ArrowUp } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const mainHeading = document.getElementById('hero-heading');
    if (mainHeading) {
      mainHeading.focus();
    }
  };

  return (
    <footer className="w-full border-t border-aubergine-border bg-jet py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Column 1: Brand & Purpose */}
          <div className="md:col-span-2 space-y-4">
            <Link
              to="/"
              className="flex items-center gap-3 focus-visible:ring-2 focus-visible:ring-cyan rounded-lg p-1 w-fit"
              aria-label="VisionRetail Home"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amethyst to-cyan flex items-center justify-center shadow-md shadow-amethyst/30">
                <Eye className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Vision<span className="text-cyan">Retail</span>
              </span>
            </Link>
            <p className="text-sm text-silver-muted leading-relaxed max-w-sm">
              Empowering blind and visually impaired individuals to independently identify products,
              read fine-print labels, compare items, and shop with dignity and freedom.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="cyan" size="sm">
                WCAG 2.1 AAA
              </Badge>
              <Badge variant="amethyst" size="sm">
                Module 2 Complete
              </Badge>
            </div>
          </div>

          {/* Column 2: Navigation Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm text-silver-muted">
              <li>
                <a
                  href="#features"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  Key Features
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#accessibility"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  Accessibility Standard
                </a>
              </li>
              <li>
                <Link
                  to="/design-system"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  Design System Tokens
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Tools & Diagnostics */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Diagnostics
            </h3>
            <ul className="space-y-2 text-sm text-silver-muted">
              <li>
                <Link
                  to="/health"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  FastAPI Health Status
                </Link>
              </li>
              <li>
                <Link
                  to="/components"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  UI Component Suite
                </Link>
              </li>
              <li>
                <a
                  href="#main-content"
                  className="hover:text-cyan transition-colors focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  Skip to Content
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-aubergine-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-silver-muted">
          <p className="flex items-center gap-1.5">
            VisionRetail &copy; {new Date().getFullYear()} &bull; Built with
            <Heart className="w-3.5 h-3.5 text-amethyst-light" aria-hidden="true" />
            for accessibility and independence.
          </p>

          <Button
            variant="ghost"
            size="sm"
            onClick={scrollToTop}
            leftIcon={<ArrowUp className="w-4 h-4 text-cyan" />}
            aria-label="Back to top of page"
            className="text-xs text-silver hover:text-white"
          >
            Back to Top
          </Button>
        </div>
      </div>
    </footer>
  );
};
