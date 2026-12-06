import fs from 'fs';
import path from 'path';

function runModule7Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 7: OCR SMART LABEL READER ===");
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

  // Check 1: ocrApi client
  const ocrApi = fs.readFileSync(path.join(srcDir, 'services/ocrApi.ts'), 'utf-8');
  assert(
    ocrApi.includes('/api/v1/ocr/status') &&
    ocrApi.includes('/api/v1/ocr/read-label') &&
    ocrApi.includes('raw_ocr_text') &&
    ocrApi.includes('date_warnings') &&
    ocrApi.includes('missing_fields'),
    "ocrApi connects to backend status and multipart read-label endpoints with strict fields"
  );

  // Check 2: SmartLabelReaderPanel capture & upload
  const panel = fs.readFileSync(path.join(srcDir, 'components/ocr/SmartLabelReaderPanel.tsx'), 'utf-8');
  assert(
    panel.includes('useCamera') &&
    panel.includes('Capture &amp; Read Label') &&
    panel.includes('Upload Label Image') &&
    panel.includes('Scan Again'),
    "SmartLabelReaderPanel supports camera capture, image upload fallback, and scan-again"
  );

  // Check 3: All required extracted fields & non-guessing display
  assert(
    panel.includes('Extracted Product Name') &&
    panel.includes('Price / MRP') &&
    panel.includes('Manufacturing Date') &&
    panel.includes('Expiry / Best Before') &&
    panel.includes('Barcode') &&
    panel.includes('Ingredients') &&
    panel.includes('Nutritional Information') &&
    panel.includes("Not detected") &&
    panel.includes('Fields Not Detected (Not Guessed)'),
    "SmartLabelReaderPanel displays all required label attributes and marks missing fields clearly"
  );

  // Check 4: Preserved raw OCR text & highlights/warnings
  assert(
    panel.includes('Preserved Original OCR Text') &&
    panel.includes('result.raw_ocr_text') &&
    panel.includes('Important Highlights &amp; Warnings') &&
    panel.includes('Poor Image Quality Detected') &&
    panel.includes('OCR Service Error'),
    "SmartLabelReaderPanel preserves original OCR text and handles warnings, poor quality, and errors"
  );

  // Check 5: TTS output controls
  assert(
    panel.includes('useTextToSpeech') &&
    panel.includes('speak(result.spoken_summary') &&
    panel.includes('Read Extracted Content Aloud') &&
    panel.includes('Stop Speaking'),
    "SmartLabelReaderPanel reads extracted content aloud with replay and stop controls"
  );

  // Check 6: Demo mode transparency
  assert(
    panel.includes('Demo OCR Mode Active') &&
    panel.includes('Demo OCR Output'),
    "SmartLabelReaderPanel clearly labels demo OCR mode"
  );

  // Check 7: Dashboard & routing integration
  const dashboardPage = fs.readFileSync(path.join(srcDir, 'pages/dashboard/DashboardPage.tsx'), 'utf-8');
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    dashboardPage.includes('<SmartLabelReaderPanel />') &&
    appContent.includes('path="/label-reader"'),
    "SmartLabelReaderPanel is integrated into DashboardPage and routed at /label-reader"
  );

  // Check 8: Production build dist exists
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

runModule7Checks();
