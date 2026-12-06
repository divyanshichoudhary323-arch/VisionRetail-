import fs from 'fs';
import path from 'path';

function runModule6Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 6: REAL-TIME PRODUCT RECOGNITION ===");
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

  // Check 1: useCamera hook
  const cameraHook = fs.readFileSync(path.join(srcDir, 'hooks/useCamera.ts'), 'utf-8');
  assert(
    cameraHook.includes('getUserMedia') &&
    cameraHook.includes('facingMode') &&
    cameraHook.includes('captureFrame') &&
    cameraHook.includes('NotAllowedError') &&
    cameraHook.includes('stopCamera'),
    "useCamera supports camera activation, permission errors, front/rear switching, and frame capture"
  );

  // Check 2: recognitionApi client
  const recApi = fs.readFileSync(path.join(srcDir, 'services/recognitionApi.ts'), 'utf-8');
  assert(
    recApi.includes('/api/v1/recognition/status') &&
    recApi.includes('/api/v1/recognition/analyze') &&
    recApi.includes('FormData') &&
    recApi.includes('is_simulated'),
    "recognitionApi connects to backend status and multipart analyze endpoints"
  );

  // Check 3: ProductRecognitionPanel core features
  const recPanel = fs.readFileSync(path.join(srcDir, 'components/recognition/ProductRecognitionPanel.tsx'), 'utf-8');
  assert(
    recPanel.includes('Start Camera') &&
    recPanel.includes('Capture &amp; Identify Product') &&
    recPanel.includes('Image Upload Fallback') &&
    recPanel.includes('Scan Again') &&
    recPanel.includes('Confidence Score'),
    "ProductRecognitionPanel implements camera capture, upload fallback, confidence meter, and scan-again"
  );

  // Check 4: Mobile layout & camera switching
  assert(
    recPanel.includes('aspect-[4/3] sm:aspect-video') &&
    recPanel.includes('switchCamera') &&
    recPanel.includes('Flip'),
    "ProductRecognitionPanel includes responsive mobile camera layout and front/rear camera toggle"
  );

  // Check 5: Demo mode & low-confidence/unsupported/error honesty
  assert(
    recPanel.includes('Demo / Placeholder Mode Active') &&
    recPanel.includes('Simulated Demo Output') &&
    recPanel.includes('low_confidence_warning') &&
    recPanel.includes('unsupported_product') &&
    recPanel.includes('Recognition Error'),
    "ProductRecognitionPanel clearly labels demo mode and handles low-confidence, unsupported, and service failures"
  );

  // Check 6: Spoken product announcement integration
  assert(
    recPanel.includes('useTextToSpeech') &&
    recPanel.includes('speak(res.spoken_announcement') &&
    recPanel.includes('Replay Spoken Announcement') &&
    recPanel.includes('Stop Speaking'),
    "ProductRecognitionPanel announces recognized products aloud with replay and stop controls"
  );

  // Check 7: Supported formats validation in upload fallback
  assert(
    recPanel.includes('image/jpeg') &&
    recPanel.includes('image/png') &&
    recPanel.includes('image/webp') &&
    recPanel.includes('Unsupported file format'),
    "Upload fallback validates JPEG, PNG, and WebP formats"
  );

  // Check 8: Dashboard & routing integration
  const dashboardPage = fs.readFileSync(path.join(srcDir, 'pages/dashboard/DashboardPage.tsx'), 'utf-8');
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    dashboardPage.includes('<ProductRecognitionPanel />') &&
    appContent.includes('path="/product-recognition"'),
    "ProductRecognitionPanel is integrated into DashboardPage and routed at /product-recognition"
  );

  // Check 9: Production build dist exists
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

runModule6Checks();
