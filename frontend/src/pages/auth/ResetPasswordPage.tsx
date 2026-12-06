import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Lock, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const { announce } = useLiveAnnouncer();

  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (urlToken) {
      setToken(urlToken);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token || !newPassword || !confirmPassword) {
      const msg = 'Please enter your reset token and new password.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    if (newPassword.length < 6) {
      const msg = 'New password must be at least 6 characters.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setError(msg);
      announce(msg, 'assertive');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2500);
    } catch (err: any) {
      setError(err?.message || 'Password reset failed. Token may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <Card className="border-amethyst/60 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <Badge variant="cyan" size="sm" className="mx-auto">
            Security Update
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl font-extrabold text-white">
            Set New Password
          </CardTitle>
          <CardDescription>
            Enter your verification token and your new chosen password.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div role="alert" className="p-3.5 rounded-lg bg-marigold-soft border border-marigold/60 text-marigold text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="p-6 rounded-xl bg-jet text-center space-y-3 border border-cyan/40">
              <CheckCircle2 className="w-12 h-12 text-cyan mx-auto" />
              <h3 className="text-xl font-bold text-white">Password Updated!</h3>
              <p className="text-sm text-silver-muted">
                Your password has been securely updated. Redirecting you to sign in...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="reset-token"
                type="text"
                label="Reset Token"
                placeholder="Paste your reset token"
                leftIcon={<KeyRound className="w-5 h-5" />}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />

              <Input
                id="reset-new-password"
                type="password"
                label="New Password"
                placeholder="••••••••"
                leftIcon={<Lock className="w-5 h-5" />}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <Input
                id="reset-confirm-password"
                type="password"
                label="Confirm New Password"
                placeholder="••••••••"
                leftIcon={<Lock className="w-5 h-5" />}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full justify-center mt-2"
                isLoading={loading}
              >
                Save New Password
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center text-sm text-silver-muted">
          <Link to="/login" className="text-silver hover:text-cyan focus-visible:ring-1 focus-visible:ring-cyan rounded p-1">
            Return to Login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};
