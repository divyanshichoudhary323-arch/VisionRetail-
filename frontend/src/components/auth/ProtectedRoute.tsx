import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowGuest?: boolean;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowGuest = true,
  requireAdmin = false,
}) => {
  const { user, isAuthenticated, isGuest, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-silver">
          <Loader2 className="w-8 h-8 animate-spin text-cyan" aria-hidden="true" />
          <span className="text-sm font-medium">Verifying security session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="border-marigold/60 bg-marigold-soft text-center p-6">
          <CardHeader>
            <ShieldAlert className="w-12 h-12 text-marigold mx-auto mb-2" />
            <CardTitle className="text-marigold">Administrator Access Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-silver">
              Your account ({user?.email}) has role <code className="text-xs bg-jet px-1.5 py-0.5 rounded text-cyan">{user?.role}</code>, which does not have permission for this section.
            </p>
            <Button variant="primary" onClick={() => window.history.back()}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!allowGuest && isGuest) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="border-amethyst text-center p-6">
          <CardHeader>
            <CardTitle className="text-white">Account Registration Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-silver-muted">
              You are currently using VisionRetail in Guest Mode. To save scan history and manage custom settings, please create a free account.
            </p>
            <Navigate to="/register" state={{ from: location }} replace />
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};
