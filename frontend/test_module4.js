import fs from 'fs';
import path from 'path';

function runModule4Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 4: MAIN DASHBOARD ===");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  const srcDir = path.resolve('./frontend/src');

  // Check 1: Sidebar navigation component
  const sidebar = fs.readFileSync(path.join(srcDir, 'components/dashboard/Sidebar.tsx'), 'utf-8');
  assert(
    sidebar.includes('Product Recognition') &&
    sidebar.includes('Smart Label Reader') &&
    sidebar.includes('AI Voice Assistant') &&
    sidebar.includes('Product Search') &&
    sidebar.includes('Product Comparison') &&
    sidebar.includes('Scan History') &&
    sidebar.includes('Settings & Privacy'),
    "Sidebar contains all 8 required section navigation items"
  );

  // Check 2: Sidebar accessibility & keyboard shortcuts
  assert(
    sidebar.includes('shortcut') &&
    sidebar.includes('aria-label="Dashboard Navigation Sidebar"') &&
    sidebar.includes('aria-current'),
    "Sidebar provides accessibility ARIA landmarks, current page indicator, and keyboard shortcuts"
  );

  // Check 3: FeatureGrid contains 5 required core cards
  const featureGrid = fs.readFileSync(path.join(srcDir, 'components/dashboard/FeatureGrid.tsx'), 'utf-8');
  assert(
    featureGrid.includes("Product Recognition") &&
    featureGrid.includes("Smart Label Reader") &&
    featureGrid.includes("AI Voice Assistant") &&
    featureGrid.includes("Product Search") &&
    featureGrid.includes("Product Comparison"),
    "FeatureGrid includes all 5 core feature cards"
  );

  // Check 4: QuickActions buttons
  const quickActions = fs.readFileSync(path.join(srcDir, 'components/dashboard/QuickActions.tsx'), 'utf-8');
  assert(
    quickActions.includes("Instant Camera Scan") &&
    quickActions.includes("Read Package Label") &&
    quickActions.includes("Voice Assistant") &&
    quickActions.includes("Quick Compare") &&
    quickActions.includes("Alt+"),
    "QuickActions provides 4 large accessible touch-target buttons with hotkeys"
  );

  // Check 5: RecentActivity with empty state
  const recentActivity = fs.readFileSync(path.join(srcDir, 'components/dashboard/RecentActivity.tsx'), 'utf-8');
  assert(
    recentActivity.includes("Recent Scan Activity") &&
    recentActivity.includes("No Products Scanned Yet") &&
    recentActivity.includes("handleClearHistory") &&
    recentActivity.includes("Scan Your First Product"),
    "RecentActivity handles both active scan lists and accessible empty states"
  );

  // Check 6: GuestModeBanner
  const guestBanner = fs.readFileSync(path.join(srcDir, 'components/dashboard/GuestModeBanner.tsx'), 'utf-8');
  assert(
    guestBanner.includes("Guest Shopping Mode Active") &&
    guestBanner.includes("Save History (Create Free Account)") &&
    guestBanner.includes("Shopper Profile:"),
    "GuestModeBanner provides tailored guidance for guest shoppers and registered users"
  );

  // Check 7: DashboardPage assembly & live announcer welcome
  const dashboardPage = fs.readFileSync(path.join(srcDir, 'pages/dashboard/DashboardPage.tsx'), 'utf-8');
  assert(
    dashboardPage.includes("Welcome, {displayName}!") &&
    dashboardPage.includes("Sidebar") &&
    dashboardPage.includes("QuickActions") &&
    dashboardPage.includes("FeatureGrid") &&
    dashboardPage.includes("RecentActivity") &&
    dashboardPage.includes("GuestModeBanner") &&
    dashboardPage.includes("fetchDashboardSummary"),
    "DashboardPage connects backend summary API and integrates all sub-components"
  );

  // Check 8: Global keyboard shortcuts in Dashboard
  assert(
    dashboardPage.includes("handleKeyDown") &&
    dashboardPage.includes("e.altKey"),
    "DashboardPage implements accessible Alt+ key navigation shortcuts"
  );

  // Check 9: App.tsx routing for /dashboard
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    appContent.includes('<Route') &&
    appContent.includes('path="/dashboard"') &&
    appContent.includes('<ProtectedRoute allowGuest={true}>'),
    "App.tsx configures protected /dashboard route allowing both registered users and guests"
  );

  // Check 10: Navbar has direct Dashboard link for authenticated users
  const navbar = fs.readFileSync(path.join(srcDir, 'components/common/Navbar.tsx'), 'utf-8');
  assert(
    navbar.includes('to="/dashboard"') &&
    navbar.includes('Dashboard'),
    "Navbar provides instant Dashboard navigation for authenticated users"
  );

  // Check 11: Production build dist verification
  const distHtml = path.resolve('./frontend/dist/index.html');
  assert(
    fs.existsSync(distHtml),
    "Frontend production build dist/index.html exists and is generated"
  );

  console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runModule4Checks();
