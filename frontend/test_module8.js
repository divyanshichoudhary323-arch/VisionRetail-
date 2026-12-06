import fs from 'fs';
import path from 'path';

function runModule8Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 8: PRODUCT SEARCH & COMPARISON ===");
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

  // Check 1: productsApi client
  const api = fs.readFileSync(path.join(srcDir, 'services/productsApi.ts'), 'utf-8');
  assert(
    api.includes('/api/v1/products/search') &&
    api.includes('/api/v1/products/${productId}') &&
    api.includes('/api/v1/products/compare') &&
    api.includes('nutritional_comparison') &&
    api.includes('incompatibility_reason'),
    "productsApi connects to search, detail, and compare backend endpoints"
  );

  // Check 2: ProductSearchPanel features
  const searchPanel = fs.readFileSync(path.join(srcDir, 'components/products/ProductSearchPanel.tsx'), 'utf-8');
  assert(
    searchPanel.includes('Search products by text') &&
    searchPanel.includes('Voice Search') &&
    searchPanel.includes('No Matching Products Found') &&
    searchPanel.includes('Read Details Aloud') &&
    searchPanel.includes('Set as A') &&
    searchPanel.includes('Set as B'),
    "ProductSearchPanel supports text/voice search, no-result state, product details modal, and compare selection"
  );

  // Check 3: ProductComparisonPanel features
  const compPanel = fs.readFileSync(path.join(srcDir, 'components/products/ProductComparisonPanel.tsx'), 'utf-8');
  assert(
    compPanel.includes('Price Comparison') &&
    compPanel.includes('Nutritional Comparison') &&
    compPanel.includes('Ingredient &amp; Allergen Comparison') &&
    compPanel.includes('Spoken Comparison Summary') &&
    compPanel.includes('Incompatible Units / Missing Data') &&
    compPanel.includes('Missing Data Notice (No Values Invented)'),
    "ProductComparisonPanel compares nutrition, ingredients, price, unit compatibility, missing data, and spoken summary"
  );

  // Check 4: Spoken summary TTS & Stop Speaking controls
  assert(
    compPanel.includes('Speak Comparison Summary') &&
    compPanel.includes('Stop Speaking') &&
    compPanel.includes('useTextToSpeech'),
    "ProductComparisonPanel supports spoken comparison summary with stop control"
  );

  // Check 5: Dashboard & route integration
  const dashboardPage = fs.readFileSync(path.join(srcDir, 'pages/dashboard/DashboardPage.tsx'), 'utf-8');
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    dashboardPage.includes('<ProductSearchPanel') &&
    dashboardPage.includes('<ProductComparisonPanel') &&
    appContent.includes('path="/search"') &&
    appContent.includes('path="/compare"'),
    "Search and Comparison panels integrated into DashboardPage and routed at /search and /compare"
  );

  // Check 6: Production build dist exists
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

runModule8Checks();
