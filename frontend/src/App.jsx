import { useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { auth } from './firebase';
import { ToastHost } from './components/ui';
import LandingPage from './components/LandingPage';

const DashboardApp = lazy(() => import('./components/DashboardApp'));

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userSession, setUserSession] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const stored = localStorage.getItem('hc_theme');
      if (stored === 'light') return false;
      if (stored === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [isAuthReady, setIsAuthReady] = useState(() => !auth);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const handleToggleTheme = (val) => {
    setIsDarkMode(val);
    try {
      localStorage.setItem('hc_theme', val ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!auth) return undefined;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserSession((prev) => ({
          uid: user.uid,
          displayName: user.displayName || prev?.displayName,
          email: user.email || prev?.email,
          photoURL: user.photoURL || prev?.photoURL,
          dob: prev?.dob,
          gender: prev?.gender,
        }));
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
        setUserSession(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  if (!isAuthReady) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg-page)',
          color: 'var(--accent)',
        }}
      >
        <Loader2 size={28} strokeWidth={1.5} className="hc-spin" />
      </div>
    );
  }

  return (
    <>
      <Analytics />
      <ToastHost />
      <AnimatePresence mode="wait">
        {!isLoggedIn ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <LandingPage
              onLogin={(session) => {
                if (session) setUserSession(session);
                setIsLoggedIn(true);
              }}
              onGuestLogin={() => {
                setUserSession({ displayName: 'Alex Morgan', email: 'guest@healthcatch.ai' });
                setIsLoggedIn(true);
              }}
              isDarkMode={isDarkMode}
              setIsDarkMode={handleToggleTheme}
            />
          </motion.div>
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense
              fallback={
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'var(--bg-page)',
                    color: 'var(--accent)',
                  }}
                >
                  <Loader2 size={28} strokeWidth={1.5} className="hc-spin" />
                </div>
              }
            >
              <DashboardApp
                userSession={userSession}
                onLogout={() => {
                  setIsLoggedIn(false);
                  setUserSession(null);
                }}
                isDarkMode={isDarkMode}
                setIsDarkMode={handleToggleTheme}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default App;
