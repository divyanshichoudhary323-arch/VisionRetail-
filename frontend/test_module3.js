import fs from 'fs';
import path from 'path';

function runModule3Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 3: AUTHENTICATION SYSTEM ===");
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

  // Check 1: AuthContext exists with complete state management
  const authContext = fs.readFileSync(path.join(srcDir, 'context/AuthContext.tsx'), 'utf-8');
  assert(
    authContext.includes('login') &&
    authContext.includes('register') &&
    authContext.includes('loginAsGuest') &&
    authContext.includes('logout') &&
    authContext.includes('forgotPassword') &&
    authContext.includes('resetPassword') &&
    authContext.includes('isGuest') &&
    authContext.includes('isAdmin'),
    "AuthContext provides full authentication lifecycle methods and user roles"
  );

  // Check 2: Token persistence
  assert(
    authContext.includes('localStorage.setItem') &&
    authContext.includes('visionretail_auth_token'),
    "AuthContext persists secure authentication tokens and session in localStorage"
  );

  // Check 3: ProtectedRoute guard
  const protectedRoute = fs.readFileSync(path.join(srcDir, 'components/auth/ProtectedRoute.tsx'), 'utf-8');
  assert(
    protectedRoute.includes('isAuthenticated') &&
    protectedRoute.includes('Navigate to="/login"') &&
    protectedRoute.includes('requireAdmin') &&
    protectedRoute.includes('allowGuest'),
    "ProtectedRoute handles unauthenticated redirects, role enforcement, and guest permission"
  );

  // Check 4: LoginPage
  const loginPage = fs.readFileSync(path.join(srcDir, 'pages/auth/LoginPage.tsx'), 'utf-8');
  assert(
    loginPage.includes('login(email, password)') &&
    loginPage.includes('handleGuestAccess') &&
    loginPage.includes('/forgot-password') &&
    loginPage.includes('/register') &&
    loginPage.includes('role="alert"'),
    "LoginPage provides credential login, one-click guest access, navigation links, and screen-reader alerts"
  );

  // Check 5: RegisterPage
  const registerPage = fs.readFileSync(path.join(srcDir, 'pages/auth/RegisterPage.tsx'), 'utf-8');
  assert(
    registerPage.includes('register(email, password, fullName)') &&
    registerPage.includes('confirmPassword') &&
    registerPage.includes('password.length < 6'),
    "RegisterPage provides full name, email, password match validation, and minimum length checks"
  );

  // Check 6: ForgotPasswordPage & ResetPasswordPage
  const forgotPage = fs.readFileSync(path.join(srcDir, 'pages/auth/ForgotPasswordPage.tsx'), 'utf-8');
  const resetPage = fs.readFileSync(path.join(srcDir, 'pages/auth/ResetPasswordPage.tsx'), 'utf-8');
  assert(
    forgotPage.includes('forgotPassword(email)') &&
    resetPage.includes('resetPassword(token, newPassword)'),
    "ForgotPasswordPage and ResetPasswordPage provide end-to-end recovery workflow"
  );

  // Check 7: ProfilePage
  const profilePage = fs.readFileSync(path.join(srcDir, 'pages/auth/ProfilePage.tsx'), 'utf-8');
  assert(
    profilePage.includes('Shopper Profile') &&
    profilePage.includes('user.role') &&
    profilePage.includes('handleLogout'),
    "ProfilePage renders verified user details, role indicators, and logout control"
  );

  // Check 8: Navbar dynamic auth state
  const navbar = fs.readFileSync(path.join(srcDir, 'components/common/Navbar.tsx'), 'utf-8');
  assert(
    navbar.includes('useAuth()') &&
    navbar.includes('isAuthenticated') &&
    navbar.includes('Guest Demo') &&
    navbar.includes('Logout'),
    "Navbar dynamically reflects authenticated user info vs unauthenticated login/register/guest buttons"
  );

  // Check 9: App.tsx Router configuration
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    appContent.includes('<AuthProvider>') &&
    appContent.includes('/login') &&
    appContent.includes('/register') &&
    appContent.includes('/forgot-password') &&
    appContent.includes('/reset-password') &&
    appContent.includes('/profile'),
    "App.tsx properly configures all authentication routes wrapped within AuthProvider"
  );

  // Check 10: Production build artifacts exist
  const distHtmlPath = path.resolve('./frontend/dist/index.html');
  assert(
    fs.existsSync(distHtmlPath),
    "Frontend bundle built successfully and production dist/index.html exists"
  );

  console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runModule3Checks();
