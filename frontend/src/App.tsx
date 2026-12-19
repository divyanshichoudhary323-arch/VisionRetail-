import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { LiveAnnouncerProvider } from '@/components/common/LiveAnnouncer';
import { AuthProvider } from '@/context/AuthContext';
import { SkipLink } from '@/components/common/SkipLink';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { VoiceAgent } from '@/components/voice/VoiceAgent';
import { SimpleHomePage } from '@/pages/simple/SimpleHomePage';
import { SIMPLE_MODE, VOICE_AGENT } from '@/config/features';

// Pages
import { LandingPage } from '@/pages/LandingPage';
import { DesignSystemShowcase } from '@/pages/DesignSystemShowcase';
import { ComponentLibrary } from '@/pages/ComponentLibrary';
import { HealthStatusPage } from '@/pages/HealthStatusPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { ProfilePage } from '@/pages/auth/ProfilePage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { VoiceAssistantPage } from '@/pages/voice/VoiceAssistantPage';
import { ProductRecognitionPage } from '@/pages/recognition/ProductRecognitionPage';
import { SmartLabelReaderPage } from '@/pages/ocr/SmartLabelReaderPage';
import { ProductSearchComparePage } from '@/pages/products/ProductSearchComparePage';
import { NotFound } from '@/pages/NotFound';

// Hides its children on the simple home screen only.
const HideOnSimple: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const isSimple = pathname === '/simple' || (SIMPLE_MODE && pathname === '/');
  return isSimple ? null : <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <LiveAnnouncerProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-jet text-silver">
            {/* Accessibility skip link for keyboard/screen reader users */}
            <SkipLink />

            {/* Navigation Bar */}
            <HideOnSimple><Navbar /></HideOnSimple>

            {/* Main Landmark Container */}
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 focus:outline-none"
            >
              <Routes>
                {/* Landing & Public Pages */}
                <Route path="/" element={SIMPLE_MODE ? <SimpleHomePage /> : <LandingPage />} />
                <Route path="/simple" element={<SimpleHomePage />} />
                <Route path="/design-system" element={<DesignSystemShowcase />} />
                <Route path="/components" element={<ComponentLibrary />} />
                <Route path="/health" element={<HealthStatusPage />} />

                {/* Authentication Routes (Module 3) */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Main Dashboard (Module 4) - Accessible to both registered users and guests */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* AI Voice Assistant (Module 5) - Accessible to both registered users and guests */}
                <Route
                  path="/voice-assistant"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <VoiceAssistantPage />
                    </ProtectedRoute>
                  }
                />

                {/* Real-Time Product Recognition (Module 6) - Accessible to both registered users and guests */}
                <Route
                  path="/product-recognition"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <ProductRecognitionPage />
                    </ProtectedRoute>
                  }
                />

                {/* OCR Smart Label Reader (Module 7) - Accessible to both registered users and guests */}
                <Route
                  path="/label-reader"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <SmartLabelReaderPage />
                    </ProtectedRoute>
                  }
                />

                {/* Product Search & Comparison (Module 8) */}
                <Route
                  path="/search"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <ProductSearchComparePage defaultTab="search" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/compare"
                  element={
                    <ProtectedRoute allowGuest={true}>
                      <ProductSearchComparePage defaultTab="compare" />
                    </ProtectedRoute>
                  }
                />

                {/* Protected Profile Route */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Catch-all 404 Route */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>

            {/* Footer */}
            <HideOnSimple><Footer /></HideOnSimple>
            {VOICE_AGENT && <VoiceAgent />}
          </div>
        </AuthProvider>
      </LiveAnnouncerProvider>
    </BrowserRouter>
  );
};

export default App;
