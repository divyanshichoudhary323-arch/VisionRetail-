import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { fetchDashboardSummary, DashboardSummary } from '@/services/dashboardApi';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { FeatureGrid } from '@/components/dashboard/FeatureGrid';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { GuestModeBanner } from '@/components/dashboard/GuestModeBanner';
import { VoiceAssistantPanel } from '@/components/voice/VoiceAssistantPanel';
import { ProductRecognitionPanel } from '@/components/recognition/ProductRecognitionPanel';
import { SmartLabelReaderPanel } from '@/components/ocr/SmartLabelReaderPanel';
import { ProductSearchPanel } from '@/components/products/ProductSearchPanel';
import { ProductComparisonPanel } from '@/components/products/ProductComparisonPanel';
import { ProductDetail } from '@/services/productsApi';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AdminDashboardPanel, ScanHistoryPanel, SettingsPanel, SupportPanel } from '@/components/dashboard/Module9Panels';
import {
  Menu,
  Sparkles,
  Camera,
  ScanText,
  Mic,
  Search,
  GitCompare,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, token } = useAuth();
  const { announce } = useLiveAnnouncer();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalNotice, setModalNotice] = useState<string | null>(null);
  const [compareProductA, setCompareProductA] = useState<ProductDetail | null>(null);
  const [compareProductB, setCompareProductB] = useState<ProductDetail | null>(null);

  // Load live dashboard summary from FastAPI backend
  useEffect(() => {
    const loadSummary = async () => {
      if (token) {
        try {
          const data = await fetchDashboardSummary(token);
          setDashboardData(data);
          announce(`Welcome to VisionRetail Dashboard, ${data.user_name}. All vision modules are ready.`, 'polite');
        } catch {
          // Fallback if network issue
          const fallbackData: DashboardSummary = {
            user_name: user?.full_name || 'Shopper',
            role: user?.role || 'user',
            email: user?.email || '',
            total_scans: 0,
            saved_favorites: 0,
            dietary_alerts_active: 0,
            system_status: {
              ai_vision: 'ready',
              ocr_engine: 'ready',
              voice_assistant: 'ready',
              database: 'connected',
            },
            recent_activities: [],
          };
          setDashboardData(fallbackData);
        } finally {
          setLoading(false);
        }
      }
    };
    loadSummary();
  }, [token, user, announce]);

  // Handle global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        if (e.key === '0') setActiveTab('overview');
        if (e.key === '1' || e.key === 's' || e.key === 'S') handleActionClick('recognition');
        if (e.key === '2' || e.key === 'l' || e.key === 'L') handleActionClick('label-reader');
        if (e.key === '3' || e.key === 'v' || e.key === 'V') handleActionClick('voice-assistant');
        if (e.key === '4') handleActionClick('search');
        if (e.key === '5' || e.key === 'c' || e.key === 'C') handleActionClick('compare');
        if (e.key === '6') handleActionClick('history');
        if (e.key === '7') handleActionClick('settings');
        if (e.key === '8') handleActionClick('support');
        if (e.key === '9' && user?.role === 'admin') handleActionClick('admin');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user?.role]);

  const handleActionClick = (moduleId: string) => {
    setActiveTab(moduleId);
    const messages: Record<string, string> = {
      'recognition': 'Real-Time Product Recognition activated. Start camera or upload a product image.',
      'label-reader': 'OCR Smart Label Reader activated. Capture or upload a package label.',
      'voice-assistant': 'AI Voice Assistant activated. Tap the microphone or type a command.',
      'search': 'Product Search activated. Search scanned products by text or voice.',
      'compare': 'Product Comparison activated. Select two products to compare.',
      'history': 'Scan history section selected.',
      'settings': 'Settings and preferences section selected.',
    };
    const message = messages[moduleId] || `Switched to ${moduleId}`;
    announce(message, 'assertive');
    setModalNotice(message);
    setTimeout(() => setModalNotice(null), 3000);
  };

  const handleQuickAction = (actionId: string, label: string) => {
    announce(`Triggered quick action: ${label}`, 'assertive');
    if (actionId === 'quick-camera') handleActionClick('recognition');
    else if (actionId === 'quick-label') handleActionClick('label-reader');
    else if (actionId === 'quick-voice') handleActionClick('voice-assistant');
    else if (actionId === 'quick-compare') handleActionClick('compare');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-silver">
          <Loader2 className="w-8 h-8 animate-spin text-cyan" aria-hidden="true" />
          <span className="text-base font-semibold">Loading VisionRetail Dashboard...</span>
        </div>
      </div>
    );
  }

  const displayName = dashboardData?.user_name || user?.full_name || 'Shopper';
  const role = dashboardData?.role || user?.role || 'user';
  const email = dashboardData?.email || user?.email || '';

  return (
    <div className="flex flex-col lg:flex-row -mx-4 sm:-mx-6 lg:-mx-8 min-h-[calc(100vh-5rem)]">
      {/* 1. Accessible Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* 2. Main Dashboard Content Area */}
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-8 overflow-x-hidden">
        {/* Header / Mobile Toggle Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-aubergine-border">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 text-silver hover:text-white"
              aria-label="Open sidebar menu"
            >
              <Menu className="w-6 h-6 text-cyan" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Welcome, {displayName}!
                </h1>
                <Badge variant={role === 'guest' ? 'warning' : 'cyan'} size="sm" className="capitalize">
                  {role} Mode
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-silver-muted mt-0.5">
                AI visual assistance is online. Ready to identify products, labels, and prices.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="amethyst" size="md" className="gap-1.5 py-1.5">
              <ShieldCheck className="w-4 h-4 text-cyan" />
              <span>WCAG 2.1 AAA</span>
            </Badge>
          </div>
        </div>

        {/* Dynamic Action Notification Toast / Banner */}
        {modalNotice && (
          <div
            role="status"
            aria-live="assertive"
            className="p-3.5 rounded-xl bg-cyan/15 border border-cyan/40 text-cyan text-sm font-semibold flex items-center justify-between animate-fade-in shadow-lg"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-cyan" />
              <span>{modalNotice}</span>
            </div>
            <span className="text-xs text-silver-muted font-normal">Active</span>
          </div>
        )}

        {activeTab === 'recognition' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Real-Time Product Recognition</h2>
                  <p className="text-xs text-silver-muted">
                    Live camera capture, image upload fallback, and spoken product announcements
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('overview')}>
                Return to Overview
              </Button>
            </div>
            <ProductRecognitionPanel />
          </div>
        ) : activeTab === 'label-reader' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                  <ScanText className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">OCR Smart Label Reader</h2>
                  <p className="text-xs text-silver-muted">
                    Extract ingredients, nutrition facts, validated expiry dates, prices, and barcodes
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('overview')}>
                Return to Overview
              </Button>
            </div>
            <SmartLabelReaderPanel />
          </div>
        ) : activeTab === 'search' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                  <Search className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Product Search</h2>
                  <p className="text-xs text-silver-muted">
                    Search previously scanned products by text or voice
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('overview')}>
                Return to Overview
              </Button>
            </div>
            <ProductSearchPanel
              selectedA={compareProductA}
              selectedB={compareProductB}
              onSelectForCompare={(slot, product) => {
                if (slot === 'A') setCompareProductA(product);
                else setCompareProductB(product);
              }}
              onGoToCompare={() => setActiveTab('compare')}
            />
          </div>
        ) : activeTab === 'compare' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                  <GitCompare className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Product Comparison</h2>
                  <p className="text-xs text-silver-muted">
                    Compare nutrition, ingredients, allergens, and prices side-by-side
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('overview')}>
                Return to Overview
              </Button>
            </div>
            <ProductComparisonPanel
              initialProductA={compareProductA}
              initialProductB={compareProductB}
            />
          </div>
        ) : activeTab === 'voice-assistant' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                  <Mic className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">AI Voice Assistant</h2>
                  <p className="text-xs text-silver-muted">
                    English &amp; Hindi speech recognition, spoken responses, and text fallback
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setActiveTab('overview')}>
                Return to Overview
              </Button>
            </div>
            <VoiceAssistantPanel />
          </div>
        ) : activeTab === 'history' ? (
          <ScanHistoryPanel />
        ) : activeTab === 'settings' ? (
          <SettingsPanel />
        ) : activeTab === 'support' ? (
          <SupportPanel />
        ) : activeTab === 'admin' ? (
          <AdminDashboardPanel />
        ) : (
          <>
            {/* 3. User Profile & Guest Mode Banner */}
            <GuestModeBanner
              userName={displayName}
              role={role}
              email={email}
              totalScans={dashboardData?.total_scans || 0}
            />

            {/* 4. Quick Action Buttons */}
            <QuickActions onQuickAction={handleQuickAction} />

            {/* 5. Core Feature Grid (5 Cards) */}
            <FeatureGrid onActionClick={handleActionClick} />

            {/* 6. Recent Activity Section (With Live List and Empty State Demo) */}
            <RecentActivity
              initialActivities={dashboardData?.recent_activities || []}
              onTriggerScan={() => handleActionClick('recognition')}
            />

            {/* Active Module Details / Preview Container when clicking upcoming tabs */}
            {activeTab !== 'overview' && (
              <Card className="border-amethyst bg-aubergine p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-jet flex items-center justify-center text-cyan border border-aubergine-border">
                      {activeTab === 'recognition' && <Camera className="w-5 h-5" />}
                      {activeTab === 'label-reader' && <ScanText className="w-5 h-5" />}
                      {activeTab === 'search' && <Search className="w-5 h-5" />}
                      {activeTab === 'compare' && <GitCompare className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white capitalize">
                        {activeTab.replace('-', ' ')} Selected
                      </h3>
                      <p className="text-xs text-silver-muted">
                        Connected to VisionRetail backend pipeline.
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab('overview')}>
                    Return to Overview
                  </Button>
                </div>
                <p className="text-sm text-silver">
                  This module is scheduled in our strict sequential plan. Full interactive camera capture, OCR parsing, and comparison will activate in subsequent modules.
                </p>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
};
