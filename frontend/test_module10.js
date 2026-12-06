import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;
function check(condition, label) {
  if (condition) { console.log(`[PASS] ${label}`); passed++; }
  else { console.error(`[FAIL] ${label}`); failed++; }
}
console.log('=== MODULE 10: FINAL INTEGRATION AND DEPLOYMENT ===');
const frontendRoot = path.resolve(fs.existsSync('./frontend/src') ? './frontend' : '.');
const repoRoot = path.resolve(frontendRoot, '..');
const backend = fs.readFileSync(path.join(repoRoot, 'backend/app/main.py'), 'utf8');
const prodEnv = fs.readFileSync(path.join(frontendRoot, '.env.production'), 'utf8');
const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
const dockerfile = fs.readFileSync(path.join(repoRoot, 'Dockerfile'), 'utf8');
check(backend.includes('FRONTEND_DIST') && backend.includes('serve_frontend') && backend.includes('app.include_router(api_router'), 'FastAPI serves the built SPA while retaining API routes');
check(prodEnv.includes('VITE_API_URL=') && !prodEnv.includes('localhost:8000'), 'Production frontend uses same-origin API requests');
check(readme.includes('Local deployment notes') && readme.includes('api/v1/docs'), 'Run and deployment instructions include browser and API URLs');
check(dockerfile.includes('frontend-build') && dockerfile.includes('uvicorn backend.app.main:app') && readme.includes('Single-service Docker deployment'), 'Single-service Docker deployment is documented and configured');
check(fs.existsSync(path.join(frontendRoot, 'dist/index.html')), 'Production frontend bundle exists');
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
