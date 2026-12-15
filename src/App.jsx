import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useStore from './store/useStore';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './screens/Login';
import Onboarding from './screens/Onboarding';
import Dashboard from './screens/Dashboard';
import SqlWorld from './screens/SqlWorld';
import Profile from './screens/Profile';
import CertificateView from './screens/CertificateView';
import WorldFinal from './screens/WorldFinal';
import OfflineLibrary from './components/OfflineLibrary';

import PythonWorld from './screens/PythonWorld';
import JavaWorld from './screens/JavaWorld';
import FrontendWorld from './screens/FrontendWorld';
import CppWorld from './screens/CppWorld';
import BackendWorld from './screens/BackendWorld';

import { getAuthToken, getUserFromApi } from './services/apiService';
import { loadLocalAccountProgress, normalizeEmail } from './services/accountService';
import { debouncedSaveProgress, flushPendingProgressSave } from './services/userDatabase';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { user, isGuest } = useStore();
  if (!user && !isGuest) {
    return <Navigate to="/login" replace />;
  }
  return <ErrorBoundary>{children}</ErrorBoundary>;
};

function App() {
  const { login, logout, syncError, setSyncError } = useStore();

  // Startup session verification & progress restoration
  useEffect(() => {
    let disposed = false;
    let refreshing = false;

    async function restoreSession() {
      try {
        const rawSession = localStorage.getItem('codesaga_session');
        const token = getAuthToken();
        if (!rawSession || !token) return;
        const session = JSON.parse(rawSession);
        const cleanEmail = normalizeEmail(session.email);
        if (!cleanEmail) return;

        const dbRes = await getUserFromApi(cleanEmail);
        if (disposed || getAuthToken() !== token) return;

        if (dbRes.success && dbRes.user) {
          login({ email: cleanEmail, name: dbRes.user.username, id: dbRes.user.userId }, dbRes.user);
        } else if ([401, 403, 404].includes(dbRes.status)) {
          logout({ discardSession: true });
        } else {
          setSyncError('Unable to verify your session. Please try signing in again.');
        }
      } catch (err) {
        console.warn("Session restore error:", err);
      }
    }

    const syncAfterReconnect = () => {
      const state = useStore.getState();
      const email = state.user?.email;
      if (!email || state.isGuest || !loadLocalAccountProgress(email)?.pendingCloudSync) return;
      debouncedSaveProgress(email, state);
      flushPendingProgressSave(email).then(result => {
        if (getAuthToken() && useStore.getState().user?.email === email) {
          setSyncError(result?.success ? null : 'Progress is saved on this device. Cloud sync is still unavailable.');
        }
      });
    };

    async function refreshProgress() {
      const state = useStore.getState();
      const email = state.user?.email;
      const token = getAuthToken();
      if (!email || !token || state.isGuest || refreshing) return;
      const cached = loadLocalAccountProgress(email);
      if (cached?.pendingCloudSync) {
        syncAfterReconnect();
        return;
      }
      refreshing = true;
      try {
        const result = await getUserFromApi(email);
        if (disposed || getAuthToken() !== token || useStore.getState().user !== state.user) return;
        if (loadLocalAccountProgress(email)?.progressRevision !== cached?.progressRevision) return;
        if (result.success && result.user) login(state.user, result.user);
        else if ([401, 403, 404].includes(result.status)) logout({ discardSession: true });
      } finally {
        refreshing = false;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        refreshProgress();
      } else {
        const { user, isGuest } = useStore.getState();
        if (user?.email && !isGuest) flushPendingProgressSave(user.email);
      }
    }

    restoreSession();
    window.addEventListener('online', syncAfterReconnect);
    window.addEventListener('focus', refreshProgress);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      window.removeEventListener('online', syncAfterReconnect);
      window.removeEventListener('focus', refreshProgress);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div className="app-container">
      {/* Non-blocking sync warning banner */}
      {syncError && (
        <div style={{
          backgroundColor: '#92400e',
          color: '#fef3c7',
          padding: '0.5rem 1rem',
          textAlign: 'center',
          fontSize: '0.8rem',
          fontFamily: 'var(--font-pixel)',
          borderBottom: '2px solid #f59e0b',
          position: 'relative',
          zIndex: 9999,
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center'
        }}>
          <span>⚠️ {syncError}</span>
          <button 
            onClick={() => setSyncError(null)}
            style={{ background: 'none', border: 'none', color: '#fef3c7', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      <Routes>
        <Route path="/" element={<Navigate to="/worlds" replace />} />
        <Route path="/offline" element={<OfflineLibrary />} />
        
        {/* Public Route */}
        <Route path="/login" element={<Login />} />
        
        {/* Onboarding / Character Selection Flow */}
        <Route path="/onboarding" element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        } />

        {/* Protected Routes */}
        <Route path="/worlds" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />

        {/* SQL Database Detective City Main World */}
        <Route path="/sql-detective" element={
          <ProtectedRoute>
            <SqlWorld />
          </ProtectedRoute>
        } />
        <Route path="/sql-detective/chapter/:chapterId" element={
          <ProtectedRoute>
            <SqlWorld />
          </ProtectedRoute>
        } />

        {/* Python Valley Main World */}
        <Route path="/python-valley" element={
          <ProtectedRoute>
            <PythonWorld />
          </ProtectedRoute>
        } />
        <Route path="/python-valley/chapter/:chapterId" element={
          <ProtectedRoute>
            <PythonWorld />
          </ProtectedRoute>
        } />

        {/* Java Kingdom Main World */}
        <Route path="/java-kingdom" element={
          <ProtectedRoute>
            <JavaWorld />
          </ProtectedRoute>
        } />
        <Route path="/java-kingdom/chapter/:chapterId" element={
          <ProtectedRoute>
            <JavaWorld />
          </ProtectedRoute>
        } />

        {/* Web Creator City Main World */}
        <Route path="/web-creator" element={
          <ProtectedRoute>
            <FrontendWorld />
          </ProtectedRoute>
        } />
        <Route path="/web-creator/chapter/:chapterId" element={
          <ProtectedRoute>
            <FrontendWorld />
          </ProtectedRoute>
        } />

        {/* C++ Cyber Arena Main World */}
        <Route path="/cpp-arena" element={
          <ProtectedRoute>
            <CppWorld />
          </ProtectedRoute>
        } />
        <Route path="/cpp-arena/chapter/:chapterId" element={
          <ProtectedRoute>
            <CppWorld />
          </ProtectedRoute>
        } />

        {/* Server Fortress Main World */}
        <Route path="/server-fortress" element={
          <ProtectedRoute>
            <BackendWorld />
          </ProtectedRoute>
        } />
        <Route path="/server-fortress/chapter/:chapterId" element={
          <ProtectedRoute>
            <BackendWorld />
          </ProtectedRoute>
        } />

        {/* Profile Character Sheet Route */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        } />

        {/* Certificate View Route */}
        <Route path="/certificate" element={
          <ProtectedRoute>
            <CertificateView />
          </ProtectedRoute>
        } />

        {/* World & Mission Routes */}
        <Route path="/final/:world" element={<ProtectedRoute><WorldFinal /></ProtectedRoute>} />
        <Route path="/world/:worldId" element={<ProtectedRoute><SqlWorld /></ProtectedRoute>} />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/worlds" replace />} />
      </Routes>
    </div>
  );
}

export default App;



