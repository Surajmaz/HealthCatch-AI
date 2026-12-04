import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  onAuthStateChanged,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
} from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { auth } from './firebase';
import { ToastHost } from './components/ui';
import LandingPage from './components/LandingPage';
import {
  readStoredSignupProfile,
  readPendingSignup,
  readVerificationState,
  saveVerificationState,
  saveUserProfile,
  readPendingEmailLink,
  clearPendingEmailLink,
  calculateAgeFromDob,
} from './utils/storage';

const DashboardApp = lazy(() => import('./components/DashboardApp'));

function isGoogleProviderUser(user) {
  return Boolean(user?.providerData?.some((item) => item.providerId === 'google.com'));
}

function buildMemberSession(user, overrides = {}) {
  const stored = readStoredSignupProfile(user?.uid);
  const pending = readPendingSignup();
  const pendingMatches =
    pending && (!pending.email || !user?.email || pending.email.toLowerCase() === user.email.toLowerCase())
      ? pending
      : null;

  const dob = overrides.dob || stored?.dob || pendingMatches?.dob || '';
  const age =
    overrides.age ??
    stored?.age ??
    pendingMatches?.age ??
    (dob ? calculateAgeFromDob(dob) : null);

  const displayName =
    overrides.displayName ||
    stored?.fullName ||
    pendingMatches?.fullName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Member';

  return {
    uid: user?.uid || overrides.uid,
    displayName,
    email: overrides.email || user?.email || stored?.email || '',
    photoURL: overrides.photoURL || user?.photoURL || stored?.photoURL || '',
    dob,
    age,
    phone: overrides.phone || stored?.phone || pendingMatches?.phone || '',
    gender: overrides.gender || stored?.gender || pendingMatches?.gender || 'unspecified',
    bloodGroup: overrides.bloodGroup || stored?.bloodGroup || 'O Positive (O+)',
    targetSteps: overrides.targetSteps ?? stored?.targetSteps ?? 10000,
    targetWater: overrides.targetWater ?? stored?.targetWater ?? 3.0,
    isGuest: false,
  };
}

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
  const [pendingVerification, setPendingVerification] = useState(null);
  const [emailLinkNeedsEmail, setEmailLinkNeedsEmail] = useState(() => {
    if (!auth || typeof window === 'undefined') return false;
    return isSignInWithEmailLink(auth, window.location.href) && !readPendingEmailLink()?.email;
  });
  const [emailLinkError, setEmailLinkError] = useState('');

  const completeGoogleEmailLink = useCallback(async (emailOverride = '') => {
    if (!auth || !isSignInWithEmailLink(auth, window.location.href)) return false;
    const pendingLink = readPendingEmailLink();
    const targetEmail = (emailOverride || pendingLink?.email || auth.currentUser?.email || '').trim();
    if (!targetEmail) return false;

    try {
      const cred = await signInWithEmailLink(auth, targetEmail, window.location.href);
      const priorProfile = pendingLink?.uid ? readStoredSignupProfile(pendingLink.uid) : null;
      saveUserProfile(cred.user.uid, {
        ...(priorProfile || {}),
        fullName: cred.user.displayName || pendingLink?.fullName || priorProfile?.fullName,
        email: cred.user.email || targetEmail,
        photoURL: cred.user.photoURL || pendingLink?.photoURL || priorProfile?.photoURL,
      });
      saveVerificationState(cred.user.uid, {
        verified: true,
        method: 'google_link',
        email: cred.user.email || targetEmail,
        verifiedAt: Date.now(),
      });
      clearPendingEmailLink();
      window.history.replaceState({}, document.title, window.location.pathname);

      const session = buildMemberSession(cred.user, {
        displayName: cred.user.displayName || pendingLink?.fullName || priorProfile?.fullName,
        photoURL: cred.user.photoURL || pendingLink?.photoURL || priorProfile?.photoURL,
      });
      setEmailLinkNeedsEmail(false);
      setEmailLinkError('');
      setPendingVerification(null);
      setUserSession(session);
      setIsLoggedIn(true);
      return true;
    } catch (err) {
      const msg = err?.message?.replace('Firebase: ', '') || 'Verification link is invalid or expired. Request a new link.';
      setEmailLinkError(msg);
      setEmailLinkNeedsEmail(false);
      window.history.replaceState({}, document.title, window.location.pathname);
      return false;
    }
  }, []);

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

    if (isSignInWithEmailLink(auth, window.location.href)) {
      const pendingLink = readPendingEmailLink();
      if (pendingLink?.email || auth.currentUser?.email) {
        void Promise.resolve().then(() => completeGoogleEmailLink());
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const verification = readVerificationState(user.uid);
        if (verification?.verified === true) {
          setPendingVerification(null);
          setUserSession((prev) => buildMemberSession(user, prev?.uid === user.uid ? prev : {}));
          setIsLoggedIn(true);
        } else {
          const memberSummary = buildMemberSession(user);
          const mode = isGoogleProviderUser(user) ? 'google_link' : 'email_otp';
          setIsLoggedIn(false);
          setUserSession(null);
          setPendingVerification({
            uid: user.uid,
            email: user.email || memberSummary.email,
            displayName: memberSummary.displayName,
            photoURL: memberSummary.photoURL,
            dob: memberSummary.dob,
            age: memberSummary.age,
            phone: memberSummary.phone,
            gender: memberSummary.gender,
            mode,
          });
        }
      } else {
        setPendingVerification(null);
        setUserSession((prev) => {
          if (prev?.isGuest) return prev;
          setIsLoggedIn(false);
          return null;
        });
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, [completeGoogleEmailLink]);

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
              pendingVerification={pendingVerification}
              emailLinkNeedsEmail={emailLinkNeedsEmail}
              emailLinkError={emailLinkError}
              onConfirmEmailLinkEmail={completeGoogleEmailLink}
              onCancelVerification={async () => {
                clearPendingEmailLink();
                setPendingVerification(null);
                setEmailLinkNeedsEmail(false);
                setEmailLinkError('');
                if (auth) {
                  try {
                    await signOut(auth);
                  } catch {
                    // ignore sign-out error
                  }
                }
              }}
              onLogin={(session) => {
                if (!session?.uid) return;
                const verification = readVerificationState(session.uid);
                if (!verification?.verified) return;
                const hydrated = auth?.currentUser
                  ? buildMemberSession(auth.currentUser, session)
                  : session;
                setPendingVerification(null);
                setUserSession(hydrated);
                setIsLoggedIn(true);
              }}
              onGuestLogin={() => {
                setPendingVerification(null);
                setUserSession({
                  uid: null,
                  displayName: 'Alex Morgan',
                  email: 'guest@healthcatch.ai',
                  age: 28,
                  phone: '+91 98765 43210',
                  bloodGroup: 'O Positive (O+)',
                  isGuest: true,
                });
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
                key={userSession?.uid || (userSession?.isGuest ? 'guest' : 'member')}
                userSession={userSession}
                onUpdateSession={(updates) => {
                  setUserSession((prev) => (prev ? { ...prev, ...updates } : prev));
                }}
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
