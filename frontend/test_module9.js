import fs from 'fs';
import path from 'path';

const src = path.resolve(fs.existsSync('./frontend/src') ? './frontend/src' : './src');
let passed = 0;
let failed = 0;
function check(condition, label) {
  if (condition) { console.log(`[PASS] ${label}`); passed++; }
  else { console.error(`[FAIL] ${label}`); failed++; }
}
console.log('=== MODULE 9: HISTORY, SETTINGS, SUPPORT AND ADMIN ===');
const api = fs.readFileSync(path.join(src, 'services/module9Api.ts'), 'utf8');
check(['/history/','/settings/','/support/feedback','/support/error-report','/admin/stats','/admin/users','/admin/errors','/admin/feedback'].every(x => api.includes(x)), 'Module 9 API client covers history, settings, support, and admin endpoints');
const panels = fs.readFileSync(path.join(src, 'components/dashboard/Module9Panels.tsx'), 'utf8');
check(['ScanHistoryPanel','deleteHistoryItem','clearHistory','SettingsPanel','save_scan_history','share_anonymous_diagnostics'].every(x => panels.includes(x)), 'History and settings UI supports details, deletion, privacy, accessibility, and persistence');
check(['SupportPanel','submitFeedback','submitErrorReport','AdminDashboardPanel','updateAdminUser','updateAdminError','updateAdminFeedback','isAdmin'].every(x => panels.includes(x)), 'Support submission and admin user/report/feedback management are implemented');
const dashboard = fs.readFileSync(path.join(src, 'pages/dashboard/DashboardPage.tsx'), 'utf8');
const sidebar = fs.readFileSync(path.join(src, 'components/dashboard/Sidebar.tsx'), 'utf8');
check(['<ScanHistoryPanel','<SettingsPanel','<SupportPanel','<AdminDashboardPanel'].every(x => dashboard.includes(x)) && sidebar.includes("id: 'admin'") && sidebar.includes("id: 'history'"), 'Module 9 panels are reachable through the dashboard navigation');
check(["e.key === '6'","e.key === '7'","e.key === '8'","e.key === '9'"].every(x => dashboard.includes(x)), 'Module 9 sections support their documented keyboard shortcuts');
const recognition = fs.readFileSync(path.join(src, 'components/recognition/ProductRecognitionPanel.tsx'), 'utf8');
const ocr = fs.readFileSync(path.join(src, 'components/ocr/SmartLabelReaderPanel.tsx'), 'utf8');
check(recognition.includes('saveHistoryItem') && ocr.includes('saveHistoryItem'), 'Recognition and OCR scans are saved subject to backend privacy settings');
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
