import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { User, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const { announce } = useLiveAnnouncer();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName || !email || !password || !confirmPassword) {
      const msg = 'Please fill out all registration fields.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Passwords do not match. Please re-enter your password.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    setLoading(true);
    try {
      await register(email, password, fullName);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const errMsg = err?.message || 'Registration failed. Please try again.';
      setError(errMsg);
      announce(errMsg, 'assertive');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <Card className="border-amethyst/60 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <Badge variant="cyan" size="sm" className="mx-auto">
            Free Account
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl font-extrabold text-white">
            Create Your Account
          </CardTitle>
          <CardDescription>
            Join VisionRetail to save dietary allergens, favorite products, and scan histories.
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
              id="register-fullname"
              type="text"
              label="Full Name"
              placeholder="e.g. Priya Patel"
              leftIcon={<User className="w-5 h-5" />}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />

            <Input
              id="register-email"
              type="email"
              label="Email Address"
              placeholder="priya@example.com"
              leftIcon={<Mail className="w-5 h-5" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            <Input
              id="register-password"
              type="password"
              label="Password (min. 6 characters)"
              placeholder="••••••••"
              leftIcon={<Lock className="w-5 h-5" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />

            <Input
              id="register-confirm-password"
              type="password"
              label="Confirm Password"
              placeholder="••••••••"
              leftIcon={<Lock className="w-5 h-5" />}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full justify-center"
                isLoading={loading}
                rightIcon={<ArrowRight className="w-4 h-4 text-cyan" />}
              >
                Create Account
              </Button>
            </div>
          </form>

          <div className="p-3 rounded-lg bg-jet/60 border border-aubergine-border text-xs text-silver-muted space-y-1">
            <div className="flex items-center gap-1.5 text-silver">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan" />
              <span>Zero-knowledge password hashing (PBKDF2-SHA256)</span>
            </div>
            <p>Your shopping data is private and encrypted for your autonomy.</p>
          </div>
        </CardContent>

        <CardFooter className="justify-center text-sm text-silver-muted">
          <span>Already have an account?</span>{' '}
          <Link
            to="/login"
            className="font-bold text-cyan hover:underline ml-1.5 focus-visible:ring-1 focus-visible:ring-cyan rounded"
          >
            Sign In Instead
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};
