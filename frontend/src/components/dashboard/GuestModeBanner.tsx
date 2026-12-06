import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { UserCheck, User, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface GuestModeBannerProps {
  userName: string;
  role: 'user' | 'guest' | 'admin';
  email: string;
  totalScans: number;
}

export const GuestModeBanner: React.FC<GuestModeBannerProps> = ({
  userName,
  role,
  email,
  totalScans,
}) => {
  const isGuest = role === 'guest';
  const isAdmin = role === 'admin';

  if (isGuest) {
    return (
      <Card className="border-cyan/50 bg-gradient-to-r from-aubergine via-aubergine to-jet p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-cyan" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">
                Guest Shopping Mode Active
              </h2>
              <Badge variant="cyan" size="sm">
                Temporary Session
              </Badge>
            </div>
            <p className="text-sm text-silver-muted max-w-xl">
              You have unrestricted access to real-time AI product recognition, OCR reading, and voice assistance.
              Your data remains in this browser session only.
            </p>
          </div>

          <Link to="/register" className="shrink-0">
            <Button
              variant="accent"
              size="md"
              rightIcon={<ArrowRight className="w-4 h-4 text-jet" />}
              aria-label="Create a free permanent account to persist scan history"
            >
              Save History (Create Free Account)
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-amethyst/50 bg-gradient-to-r from-aubergine via-aubergine to-jet p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-cyan" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">
              Shopper Profile: {userName}
            </h2>
            <Badge variant={isAdmin ? 'cyan' : 'amethyst'} size="sm" className="capitalize">
              {role} Account
            </Badge>
          </div>
          <p className="text-xs text-silver-muted">
            Signed in as <span className="text-silver font-medium">{email}</span> &bull; {totalScans} verified aisle scans recorded.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/profile">
            <Button variant="secondary" size="sm">
              Manage Profile & Allergens
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
