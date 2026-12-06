import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, Menu, X, ArrowRight, User as UserIcon, LogOut, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useLiveAnnouncer } from './LiveAnnouncer';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isGuest, logout, loginAsGuest } = useAuth();
  const { announce } = useLiveAnnouncer();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    const nextState = !mobileMenuOpen;
    setMobileMenuOpen(nextState);
    announce(nextState ? 'Mobile navigation menu opened' : 'Mobile navigation menu closed', 'polite');
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  };

  const handleGuestQuickStart = async () => {
    setMobileMenuOpen(false);
    await loginAsGuest();
    navigate('/profile');
  };

  const navLinks = [
    { label: 'Features', href: '/#features', isAnchor: true },
    { label: 'How It Works', href: '/#how-it-works', isAnchor: true },
    { label: 'Accessibility', href: '/#accessibility', isAnchor: true },
    { label: 'Design System', href: '/design-system', isAnchor: false },
    { label: 'Diagnostics', href: '/health', isAnchor: false },
  ];

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (location.pathname !== '/') {
      return;
    }
    const hash = href.replace('/', '');
    if (hash.startsWith('#')) {
      e.preventDefault();
      setMobileMenuOpen(false);
      const targetElement = document.querySelector(hash);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth' });
        targetElement.setAttribute('tabindex', '-1');
        (targetElement as HTMLElement).focus();
      }
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-200 border-b ${
        scrolled
          ? 'bg-jet/95 backdrop-blur-md border-aubergine-border shadow-lg shadow-jet/50'
          : 'bg-jet/80 backdrop-blur-sm border-aubergine-border/60'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <Link
          to="/"
          className="flex items-center gap-3.5 focus-visible:ring-3 focus-visible:ring-cyan rounded-xl p-1.5 transition-transform hover:scale-[1.02]"
          aria-label="VisionRetail Home - AI Shopping Assistant"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amethyst via-amethyst-light to-cyan flex items-center justify-center shadow-md shadow-amethyst/30 ring-1 ring-cyan/40">
            <Eye className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight text-white">
                Vision<span className="text-cyan">Retail</span>
              </span>
              <Badge variant="cyan" size="sm" className="hidden sm:inline-flex">
                AI Vision
              </Badge>
            </div>
            <p className="text-xs text-silver-muted hidden md:block">
              Visual Assistant for Independent Shopping
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            if (link.isAnchor) {
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-silver hover:text-white hover:bg-aubergine/70 transition-all focus-visible:ring-2 focus-visible:ring-cyan"
                >
                  {link.label}
                </a>
              );
            }
            const isActive = location.pathname === link.href;
            return (
              <Link
                key={link.label}
                to={link.href}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-cyan ${
                  isActive
                    ? 'bg-aubergine text-cyan border border-amethyst/40'
                    : 'text-silver hover:text-white hover:bg-aubergine/70'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Auth / Action Area */}
        <div className="hidden sm:flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <Link to="/dashboard">
                <Button variant="primary" size="sm" className="font-bold">
                  Dashboard
                </Button>
              </Link>
              <Link to="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-aubergine/80 border border-aubergine-border hover:border-cyan transition">
                <UserIcon className="w-4 h-4 text-cyan" />
                <span className="text-sm font-semibold text-white truncate max-w-[120px]">{user.full_name}</span>
                <Badge variant={isGuest ? 'warning' : 'amethyst'} size="sm" className="text-xs capitalize">
                  {user.role}
                </Badge>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                aria-label="Sign Out"
                className="text-xs text-silver hover:text-marigold"
              >
                <LogOut className="w-4 h-4 mr-1" />
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGuestQuickStart}
                className="text-cyan hover:bg-cyan/10"
                leftIcon={<UserCheck className="w-4 h-4" />}
                aria-label="Continue in Guest Shopping mode"
              >
                Guest Demo
              </Button>
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex lg:hidden items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="p-2 text-silver hover:text-white focus-visible:ring-2 focus-visible:ring-cyan"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-cyan" aria-hidden="true" />
            ) : (
              <Menu className="w-6 h-6 text-silver" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden border-t border-aubergine-border bg-jet/98 backdrop-blur-xl px-4 pt-3 pb-6 space-y-3 animate-fade-in"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              if (link.isAnchor) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link.href)}
                    className="px-4 py-3 rounded-lg text-base font-medium text-silver hover:text-white hover:bg-aubergine transition-colors flex items-center justify-between"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 text-silver-muted" aria-hidden="true" />
                  </a>
                );
              }
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-lg text-base font-medium transition-colors flex items-center justify-between ${
                    isActive
                      ? 'bg-aubergine text-cyan font-bold border border-amethyst/40'
                      : 'text-silver hover:text-white hover:bg-aubergine'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-4 h-4 text-silver-muted" aria-hidden="true" />
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-aubergine-border flex flex-col gap-2.5">
            {isAuthenticated && user ? (
              <>
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="secondary" size="md" className="w-full justify-center">
                    <UserIcon className="w-4 h-4 mr-2 text-cyan" />
                    My Profile ({user.role})
                  </Button>
                </Link>
                <Button variant="ghost" size="md" onClick={handleLogout} className="w-full justify-center text-marigold">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" size="md" onClick={handleGuestQuickStart} className="w-full justify-center text-cyan">
                  <UserCheck className="w-4 h-4 mr-2" />
                  Continue as Guest
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" size="md" className="w-full justify-center">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" size="md" className="w-full justify-center">
                      Register
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
