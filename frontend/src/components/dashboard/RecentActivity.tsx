import React, { useState } from 'react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RecentActivityItem } from '@/services/dashboardApi';
import {
  History,
  Calendar,
  ShieldAlert,
  CheckCircle2,
  Trash2,
  Camera,
  RotateCcw,
} from 'lucide-react';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

interface RecentActivityProps {
  initialActivities: RecentActivityItem[];
  onTriggerScan: () => void;
}

export const RecentActivity: React.FC<RecentActivityProps> = ({
  initialActivities,
  onTriggerScan,
}) => {
  const [activities, setActivities] = useState<RecentActivityItem[]>(initialActivities);
  const { announce } = useLiveAnnouncer();

  const handleClearHistory = () => {
    setActivities([]);
    announce('Scan history cleared. Empty state active.', 'polite');
  };

  const handleRestoreSampleHistory = () => {
    setActivities(initialActivities);
    announce('Sample scan history restored.', 'polite');
  };

  return (
    <section aria-labelledby="recent-activity-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 id="recent-activity-heading" className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-cyan" />
            Recent Scan Activity
          </h2>
          <p className="text-xs text-silver-muted mt-0.5">
            Past identified products, detected expiration dates, and dietary allergen flags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activities.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearHistory}
              leftIcon={<Trash2 className="w-4 h-4 text-marigold" />}
              className="text-xs text-silver hover:text-marigold"
              aria-label="Clear scan history to test empty state"
            >
              Clear History (Test Empty State)
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRestoreSampleHistory}
              leftIcon={<RotateCcw className="w-4 h-4 text-cyan" />}
              className="text-xs"
              aria-label="Restore sample scan history"
            >
              Restore Sample Scans
            </Button>
          )}
        </div>
      </div>

      {activities.length === 0 ? (
        /* Accessible Empty State */
        <Card className="border-dashed border-2 border-aubergine-border py-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-aubergine mx-auto flex items-center justify-center text-silver-muted border border-aubergine-border">
            <Camera className="w-8 h-8 text-cyan" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <CardTitle className="text-xl text-white">No Products Scanned Yet</CardTitle>
            <CardDescription className="text-silver-muted text-sm">
              Your recent aisle detections will appear here automatically. Point your camera at a shelf or speak a command to start.
            </CardDescription>
          </div>
          <div className="pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={onTriggerScan}
              leftIcon={<Camera className="w-4 h-4 text-cyan" />}
              aria-label="Scan your first product"
            >
              Scan Your First Product
            </Button>
          </div>
        </Card>
      ) : (
        /* Scanned Products List */
        <div className="space-y-3">
          {activities.map((item) => (
            <Card
              key={item.id}
              className="p-4 border-aubergine-border hover:border-amethyst transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white text-base">{item.product_name}</span>
                  <Badge variant="default" size="sm">
                    {item.category}
                  </Badge>
                  {item.price && (
                    <Badge variant="cyan" size="sm">
                      {item.price}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-silver-muted">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-silver-dark" />
                    <span>Scanned: {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </span>

                  {item.expiry_date && (
                    <span className="flex items-center gap-1 text-silver">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan" />
                      <span>Expiry: {item.expiry_date}</span>
                    </span>
                  )}

                  {item.confidence && (
                    <span className="font-mono text-[11px] text-cyan">
                      {(item.confidence * 100).toFixed(0)}% AI Confidence
                    </span>
                  )}
                </div>

                {item.allergens.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-marigold" />
                    <span className="text-xs text-marigold font-medium">
                      Allergens: {item.allergens.join(', ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <Badge variant={item.status === 'warning' ? 'warning' : 'amethyst'} size="sm">
                  {item.status === 'warning' ? 'Warning Flagged' : 'Verified'}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
};
