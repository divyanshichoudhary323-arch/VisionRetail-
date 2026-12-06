import React from 'react';
import {
  LayoutDashboard,
  Camera,
  ScanText,
  Mic,
  Search,
  GitCompare,
  History,
  Settings,
  ChevronRight,
  Shield,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  moduleBadge: string;
  shortcut: string;
}

interface SidebarProps {
  activeTab: string;
  onSelectTab: (id: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { isAdmin } = useAuth();
  const navItems: NavItem[] = [
    {
      id: 'overview',
      label: 'Dashboard Overview',
      icon: <LayoutDashboard className="w-5 h-5" />,
      moduleBadge: 'Mod 4',
      shortcut: 'Alt+0',
    },
    {
      id: 'recognition',
      label: 'Product Recognition',
      icon: <Camera className="w-5 h-5" />,
      moduleBadge: 'Mod 6',
      shortcut: 'Alt+1',
    },
    {
      id: 'label-reader',
      label: 'Smart Label Reader',
      icon: <ScanText className="w-5 h-5" />,
      moduleBadge: 'Mod 7',
      shortcut: 'Alt+2',
    },
    {
      id: 'voice-assistant',
      label: 'AI Voice Assistant',
      icon: <Mic className="w-5 h-5" />,
      moduleBadge: 'Mod 5',
      shortcut: 'Alt+3',
    },
    {
      id: 'search',
      label: 'Product Search',
      icon: <Search className="w-5 h-5" />,
      moduleBadge: 'Mod 8',
      shortcut: 'Alt+4',
    },
    {
      id: 'compare',
      label: 'Product Comparison',
      icon: <GitCompare className="w-5 h-5" />,
      moduleBadge: 'Mod 8',
      shortcut: 'Alt+5',
    },
    {
      id: 'history',
      label: 'Scan History',
      icon: <History className="w-5 h-5" />,
      moduleBadge: 'Mod 9',
      shortcut: 'Alt+6',
    },
    {
      id: 'settings',
      label: 'Settings & Privacy',
      icon: <Settings className="w-5 h-5" />,
      moduleBadge: 'Mod 9',
      shortcut: 'Alt+7',
    },
    {
      id: 'support',
      label: 'Feedback & Support',
      icon: <Shield className="w-5 h-5" />,
      moduleBadge: 'Mod 9',
      shortcut: 'Alt+8',
    },
    ...(isAdmin ? [{
      id: 'admin',
      label: 'Admin Dashboard',
      icon: <Shield className="w-5 h-5" />,
      moduleBadge: 'Admin',
      shortcut: 'Alt+9',
    }] : []),
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-jet/80 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard Navigation Sidebar"
        className={`fixed lg:sticky top-20 left-0 z-40 h-[calc(100vh-5rem)] w-72 bg-jet-surface border-r border-aubergine-border flex flex-col justify-between p-4 transition-transform duration-300 ease-in-out shrink-0 overflow-y-auto ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Mobile Header with Close Button */}
          <div className="flex items-center justify-between lg:hidden pb-3 border-b border-aubergine-border">
            <span className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan" /> Navigation
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="p-1 text-silver hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Section List */}
          <nav aria-label="Dashboard Sections" className="space-y-1">
            <div className="px-3 pb-2 text-xs font-bold text-silver-muted uppercase tracking-wider">
              Core Modules
            </div>

            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
                    isActive
                      ? 'bg-amethyst text-white shadow-md shadow-amethyst/30 border border-amethyst-light'
                      : 'text-silver hover:bg-aubergine/70 hover:text-white'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-cyan' : 'text-silver-muted'}>
                      {item.icon}
                    </span>
                    <span className="font-semibold">{item.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-silver-dark hidden xl:inline">
                      {item.shortcut}
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 transition-transform ${
                        isActive ? 'text-cyan translate-x-0.5' : 'text-silver-muted/50'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Accessibility & Status Footer */}
        <div className="pt-4 border-t border-aubergine-border/80 space-y-2">
          <div className="p-3 rounded-xl bg-aubergine/40 border border-aubergine-border text-xs text-silver-muted flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan animate-pulse" aria-hidden="true" />
              <span className="font-medium text-silver">Audio Engine Active</span>
            </div>
            <Badge variant="cyan" size="sm">Ready</Badge>
          </div>
          <p className="text-[11px] text-silver-dark px-1">
            Press <kbd className="px-1 py-0.5 rounded bg-jet text-cyan font-mono text-[10px]">Alt+Key</kbd> to jump between sections.
          </p>
        </div>
      </aside>
    </>
  );
};
