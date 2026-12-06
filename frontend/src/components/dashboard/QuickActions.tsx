import React from 'react';
import { Button } from '@/components/ui/Button';
import { Camera, ScanText, Mic, GitCompare, Zap } from 'lucide-react';

interface QuickActionsProps {
  onQuickAction: (actionId: string, label: string) => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({ onQuickAction }) => {
  const actions = [
    {
      id: 'quick-camera',
      label: 'Instant Camera Scan',
      sublabel: 'Identify item in front of you',
      icon: <Camera className="w-5 h-5 text-jet" />,
      variant: 'accent' as const,
      hotkey: 'Alt+S',
    },
    {
      id: 'quick-label',
      label: 'Read Package Label',
      sublabel: 'Extract ingredients & expiry',
      icon: <ScanText className="w-5 h-5 text-silver" />,
      variant: 'primary' as const,
      hotkey: 'Alt+L',
    },
    {
      id: 'quick-voice',
      label: 'Voice Assistant',
      sublabel: 'Speak query in English or Hindi',
      icon: <Mic className="w-5 h-5 text-silver" />,
      variant: 'secondary' as const,
      hotkey: 'Alt+V',
    },
    {
      id: 'quick-compare',
      label: 'Quick Compare',
      sublabel: 'Compare 2 shelf items',
      icon: <GitCompare className="w-5 h-5 text-silver" />,
      variant: 'outline' as const,
      hotkey: 'Alt+C',
    },
  ];

  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-cyan" aria-hidden="true" />
        <h2 id="quick-actions-heading" className="text-xl font-bold text-white">
          Quick Actions
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {actions.map((act) => (
          <Button
            key={act.id}
            variant={act.variant}
            size="lg"
            onClick={() => onQuickAction(act.id, act.label)}
            className="flex-col items-start text-left p-4 min-h-[72px] justify-between group"
            aria-label={`${act.label}: ${act.sublabel}. Keyboard shortcut: ${act.hotkey}`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="p-1.5 rounded-lg bg-jet/20">{act.icon}</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-jet/30 text-silver-muted border border-white/10">
                {act.hotkey}
              </kbd>
            </div>
            <div className="mt-2">
              <span className="block font-bold text-sm tracking-tight leading-tight">
                {act.label}
              </span>
              <span className="block text-xs opacity-80 font-normal leading-tight mt-0.5">
                {act.sublabel}
              </span>
            </div>
          </Button>
        ))}
      </div>
    </section>
  );
};
