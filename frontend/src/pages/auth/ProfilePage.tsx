import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { User, Mail, Shield, Clock, LogOut, CheckCircle2, UserCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { user, logout, isGuest, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-12 space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-extrabold text-white">Shopper Profile</h1>
            <Badge
              variant={isAdmin ? 'cyan' : isGuest ? 'warning' : 'amethyst'}
              size="md"
              className="capitalize"
            >
              {user.role} Mode
            </Badge>
          </div>
          <p className="text-silver-muted text-sm mt-1">
            Authenticated via secure JWT bearer tokens. Protected route <code className="bg-jet px-1 py-0.5 rounded text-cyan text-xs">/api/v1/auth/me</code> verified.
          </p>
        </div>

        <Button
          variant="secondary"
          size="md"
          leftIcon={<LogOut className="w-4 h-4 text-marigold" />}
          onClick={handleLogout}
          aria-label="Log out of VisionRetail"
        >
          Sign Out
        </Button>
      </div>

      {isGuest && (
        <Card className="border-cyan/40 bg-cyan-glow/20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-cyan" />
              <CardTitle className="text-base text-white">Active as Guest Shopper</CardTitle>
            </div>
            <CardDescription className="text-silver-muted text-xs">
              You have instant full access to AI vision and voice tools. To persist your scan history across devices, consider creating a free account.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link to="/register">
              <Button variant="accent" size="sm">
                Upgrade to Registered Account
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl text-white">Account Details</CardTitle>
          <CardDescription>Verified information stored in database</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-jet/60 border border-aubergine-border space-y-1">
              <span className="text-xs text-silver-muted flex items-center gap-1.5">
                <User className="w-4 h-4 text-cyan" /> Full Name
              </span>
              <p className="text-base font-bold text-white">{user.full_name}</p>
            </div>

            <div className="p-4 rounded-lg bg-jet/60 border border-aubergine-border space-y-1">
              <span className="text-xs text-silver-muted flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-cyan" /> Email Address
              </span>
              <p className="text-base font-semibold text-white break-all">{user.email}</p>
            </div>

            <div className="p-4 rounded-lg bg-jet/60 border border-aubergine-border space-y-1">
              <span className="text-xs text-silver-muted flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan" /> Security Role
              </span>
              <div className="flex items-center gap-2 pt-0.5">
                <Badge variant={isAdmin ? 'cyan' : 'default'} size="sm" className="uppercase font-mono">
                  {user.role}
                </Badge>
                <span className="text-xs text-silver-muted">
                  {isAdmin ? 'System Admin' : isGuest ? 'Instant Access' : 'Standard Shopper'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-jet/60 border border-aubergine-border space-y-1">
              <span className="text-xs text-silver-muted flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-cyan" /> Account Status
              </span>
              <div className="flex items-center gap-1.5 pt-0.5 text-sm font-semibold text-cyan">
                <CheckCircle2 className="w-4 h-4 text-cyan" />
                <span>Active & Verified</span>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-between text-xs text-silver-muted">
          <span>VisionRetail User ID: <span className="font-mono text-cyan">#{user.id}</span></span>
          <span className="flex items-center gap-1 text-silver">
            <Sparkles className="w-3.5 h-3.5 text-amethyst-light" />
            Module 3: Authentication Verified
          </span>
        </CardFooter>
      </Card>
    </div>
  );
};
