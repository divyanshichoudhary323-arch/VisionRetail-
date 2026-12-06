import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Mail, Lock, ArrowRight, UserCheck, AlertCircle } from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const { login, loginAsGuest } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { announce } = useLiveAnnouncer();

  const destination = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      const msg = 'Please enter both your email and password.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err: any) {
      const errMsg = err?.message || 'Login failed. Please check your credentials.';
      setError(errMsg);
      announce(errMsg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestAccess = async () => {
    setError(null);
    setGuestLoading(true);
    try {
      await loginAsGuest();
      navigate(destination, { replace: true });
    } catch (err: any) {
      const errMsg = err?.message || 'Guest access failed. Please try again.';
      setError(errMsg);
      announce(errMsg, 'assertive');
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <Card className="border-amethyst/60 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <Badge variant="cyan" size="sm" className="mx-auto">
            Secure Authentication
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl font-extrabold text-white">
            Sign In to VisionRetail
          </CardTitle>
          <CardDescription>
            Access your personalized shopping assistant, preferences, and scan history.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="login-email"
              type="email"
              label="Email Address"
              placeholder="shopper@example.com"
              leftIcon={<Mail className="w-5 h-5" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            <div className="space-y-1">
              <Input
                id="login-password"
                type="password"
                label="Password"
                placeholder="••••••••"
                leftIcon={<Lock className="w-5 h-5" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <div className="text-right pt-1">
                <Link
                  to="/forgot-password"
                  className="text-xs text-silver-muted hover:text-cyan focus-visible:ring-1 focus-visible:ring-cyan rounded"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center mt-2"
              isLoading={loading}
              rightIcon={<ArrowRight className="w-4 h-4 text-cyan" />}
            >
              Sign In
            </Button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-aubergine-border" />
            <span className="bg-aubergine px-3 text-xs uppercase tracking-wider text-silver-muted font-bold absolute">
              Or
            </span>
          </div>

          {/* Instant Guest Access Button */}
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full justify-center border-cyan/40 hover:border-cyan text-cyan"
            isLoading={guestLoading}
            onClick={handleGuestAccess}
            leftIcon={<UserCheck className="w-5 h-5" />}
            aria-label="Continue immediately in Guest Mode without creating an account"
          >
            Continue as Guest Shopper
          </Button>
        </CardContent>

        <CardFooter className="justify-center text-sm text-silver-muted">
          <span>Don't have an account yet?</span>{' '}
          <Link
            to="/register"
            className="font-bold text-cyan hover:underline ml-1.5 focus-visible:ring-1 focus-visible:ring-cyan rounded"
          >
            Create an Account
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};
