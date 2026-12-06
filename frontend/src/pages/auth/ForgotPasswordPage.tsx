import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { forgotPassword } = useAuth();
  const { announce } = useLiveAnnouncer();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError('Please enter your account email address.');
      announce('Please enter your account email address.', 'assertive');
      return;
    }

    setLoading(true);
    try {
      const resetToken = await forgotPassword(email);
      setGeneratedToken(resetToken);
      setSubmitted(true);
      announce('Password reset instructions generated.', 'polite');
    } catch (err: any) {
      setError(err?.message || 'Failed to process request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <Card className="border-amethyst/60 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <Badge variant="cyan" size="sm" className="mx-auto">
            Account Recovery
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl font-extrabold text-white">
            Reset Password
          </CardTitle>
          <CardDescription>
            Enter your email to receive recovery instructions and a secure reset token.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div role="alert" className="p-3.5 rounded-lg bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium">
              {error}
            </div>
          )}

          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="forgot-email"
                type="email"
                label="Registered Email Address"
                placeholder="shopper@example.com"
                leftIcon={<Mail className="w-5 h-5" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full justify-center mt-2"
                isLoading={loading}
                rightIcon={<ArrowRight className="w-4 h-4 text-cyan" />}
              >
                Send Reset Instructions
              </Button>
            </form>
          ) : (
            <div className="space-y-5 text-center">
              <div className="w-12 h-12 rounded-full bg-cyan/15 text-cyan mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Reset Instructions Ready</h3>
                <p className="text-xs text-silver-muted mt-1">
                  We've generated a secure token for <span className="text-silver font-medium">{email}</span>.
                </p>
              </div>

              {generatedToken && (
                <div className="p-4 rounded-xl bg-jet border border-amethyst text-left space-y-2">
                  <span className="text-xs font-semibold text-silver-muted flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-cyan" /> Generated Reset Token:
                  </span>
                  <div className="p-2 rounded bg-jet-surface border border-aubergine-border font-mono text-xs text-cyan break-all select-all">
                    {generatedToken}
                  </div>
                  <p className="text-[11px] text-silver-dark">
                    (In development/demo mode, token is surfaced directly for quick verification).
                  </p>
                </div>
              )}

              <Link to={`/reset-password?token=${generatedToken || ''}`}>
                <Button variant="accent" size="md" className="w-full justify-center">
                  Proceed to Reset Password Screen
                </Button>
              </Link>
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-center text-sm text-silver-muted">
          <Link
            to="/login"
            className="flex items-center gap-1.5 text-silver hover:text-cyan focus-visible:ring-1 focus-visible:ring-cyan rounded p-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sign In</span>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};
