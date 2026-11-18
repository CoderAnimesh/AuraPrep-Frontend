import React, { useRef, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';
import { StudyPlans } from './pages/StudyPlans';
import { VocabHub } from './pages/VocabHub';
import { PracticeArea } from './pages/PracticeArea';
import { Settings } from './pages/Settings';
import { MainUserAdmin } from './pages/MainUserAdmin';
import { Onboarding } from './components/Onboarding';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { useCanvasBackground } from './hooks/useCanvasBackground';
import Loader from './components/Loader';
import { Navbar } from './components/Navbar';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loader fullScreen message="Verifying Session..." />;
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

export default function App() {
  const { theme } = useTheme();
  const { loading, isAuthenticated, user } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isLanding = location.pathname === '/' || location.pathname === '/summit';

  useCanvasBackground(canvasRef, theme);

  if (loading && !isLanding) {
    return <Loader fullScreen message="Preparing AuraPrep..." />;
  }

  // Standalone edge-to-edge layout for Summit Landing Page
  if (isLanding) {
    return (
      <div className="landing-standalone-root" style={{ width: '100%', minHeight: '100vh', background: '#f8fafc' }}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/summit" element={<LandingPage />} />
        </Routes>
      </div>
    );
  }

  // Force onboarding profile setup if incomplete
  if (isAuthenticated && user && user.profileCompleted === 0) {
    return (
      <div className="app-container">
        <canvas className="canvas-bg" ref={canvasRef} />
        <Onboarding />
      </div>
    );
  }

  return (
    <div className="app-container">
      <canvas className="canvas-bg" ref={canvasRef} />

      <div className="sidebar-layout desktop-sidebar-container">
        <Sidebar />
      </div>

      {/* Mobile Drawer Overlay */}
      <div
        className={`mobile-drawer-backdrop ${isMobileMenuOpen ? 'open' : ''}`}
        onClick={() => setIsMobileMenuOpen(false)}
      >
        <div className="mobile-drawer-content" onClick={(e) => e.stopPropagation()}>
          <Sidebar onClose={() => setIsMobileMenuOpen(false)} />
        </div>
      </div>

      <main className="main-content">
        <Navbar
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          isMobileMenuOpen={isMobileMenuOpen}
        />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/plans"
            element={
              <PrivateRoute>
                <StudyPlans />
              </PrivateRoute>
            }
          />
          <Route
            path="/vocab"
            element={
              <PrivateRoute>
                <VocabHub />
              </PrivateRoute>
            }
          />
          <Route path="/practice" element={<PracticeArea />} />
          <Route
            path="/settings"
            element={
              <PrivateRoute>
                <Settings />
              </PrivateRoute>
            }
          />
          <Route path="/mainuser" element={<MainUserAdmin />} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
