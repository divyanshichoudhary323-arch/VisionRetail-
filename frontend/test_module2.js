import fs from 'fs';
import path from 'path';

function runModule2Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 2: LANDING PAGE & BRANDING ===");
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

  // Check 1: Hero Section heading
  const heroContent = fs.readFileSync(path.join(srcDir, 'components/landing/HeroSection.tsx'), 'utf-8');
  assert(
    heroContent.includes("Shop Independently.") && heroContent.includes("Experience Freedom."),
    "HeroSection contains exact heading: 'Shop Independently. Experience Freedom.'"
  );

  // Check 2: Action buttons in HeroSection
  assert(
    heroContent.includes("Get Started") && heroContent.includes("Explore Features"),
    "HeroSection contains 'Get Started' and 'Explore Features' action buttons"
  );

  // Check 3: Short project description
  assert(
    heroContent.includes("VisionRetail empowers blind and visually impaired shoppers"),
    "HeroSection contains short project description focused on accessibility"
  );

  // Check 4: Interactive audio preview in Hero
  assert(
    heroContent.includes("speechSynthesis") && heroContent.includes("sampleAudioAnnouncement"),
    "HeroSection contains accessible spoken audio preview demonstration"
  );

  // Check 5: Feature Cards
  const featuresContent = fs.readFileSync(path.join(srcDir, 'components/landing/FeatureCards.tsx'), 'utf-8');
  assert(
    featuresContent.includes("Real-Time Product Recognition") &&
    featuresContent.includes("Smart OCR Label Reader") &&
    featuresContent.includes("Conversational Voice Assistant") &&
    featuresContent.includes("Intelligent Product Comparison"),
    "FeatureCards includes all major core product capabilities"
  );

  // Check 6: How It Works section
  const howContent = fs.readFileSync(path.join(srcDir, 'components/landing/HowItWorks.tsx'), 'utf-8');
  assert(
    howContent.includes("Point Your Camera or Speak") &&
    howContent.includes("Multimodal AI Analysis") &&
    howContent.includes("Spoken Auditory Guidance") &&
    howContent.includes("Ask Follow-Ups & Compare"),
    "HowItWorks contains the complete 4-step auditory-assisted flow"
  );

  // Check 7: Accessibility Section
  const a11yContent = fs.readFileSync(path.join(srcDir, 'components/landing/AccessibilitySection.tsx'), 'utf-8');
  assert(
    a11yContent.includes("WCAG 2.1 AAA Contrast") &&
    a11yContent.includes("Full Keyboard Navigability") &&
    a11yContent.includes("Screen Reader ARIA Live") &&
    a11yContent.includes("44px+ Minimum Touch Targets"),
    "AccessibilitySection highlights WCAG AAA, keyboard navigation, and ARIA live regions"
  );

  // Check 8: Navigation bar branding and links
  const navContent = fs.readFileSync(path.join(srcDir, 'components/common/Navbar.tsx'), 'utf-8');
  assert(
    navContent.includes("VisionRetail") &&
    navContent.includes("aria-label=\"VisionRetail Home") &&
    navContent.includes("#features") &&
    navContent.includes("#how-it-works") &&
    navContent.includes("#accessibility") &&
    navContent.includes("mobileMenuOpen"),
    "Navbar includes VisionRetail logo branding, accessible labels, smooth scroll anchor links, and mobile drawer"
  );

  // Check 9: Footer branding & back to top
  const footerContent = fs.readFileSync(path.join(srcDir, 'components/common/Footer.tsx'), 'utf-8');
  assert(
    footerContent.includes("scrollToTop") &&
    footerContent.includes("VisionRetail") &&
    footerContent.includes("WCAG 2.1 AAA"),
    "Footer contains brand summary, quick navigation, accessibility badge, and back-to-top button"
  );

  // Check 10: Router Integration
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    appContent.includes("<Route path=\"/\" element={<LandingPage />} />") &&
    appContent.includes("<SkipLink />") &&
    appContent.includes("<LiveAnnouncerProvider>"),
    "App.tsx properly routes root path to LandingPage with SkipLink and LiveAnnouncer"
  );

  // Check 11: Production build output
  const distHtmlPath = path.resolve('./frontend/dist/index.html');
  assert(
    fs.existsSync(distHtmlPath),
    "Production build dist/index.html exists and is generated"
  );

  console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runModule2Checks();
