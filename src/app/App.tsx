import { useState, useEffect, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { getToken } from 'firebase/messaging';
import { ref as databaseRef, onValue, set, onDisconnect, serverTimestamp, off } from 'firebase/database';
import { BrowserRouter, Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { auth, db, rtdb, messaging } from '../utils/firebase';
import SplashScreen from './components/SplashScreen';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import AuthPage from './components/AuthPage';
import ChoicePage from './components/ChoicePage';
import RegisterContestantPage from './components/RegisterContestantPage';
import MainApp from './components/MainApp';
import WheelPage from './components/WheelPage';
import LandingPage from './components/LandingPage';
import PartnerPage from './components/PartnerPage';
import CompetitionsPage from './components/CompetitionsPage';
import RegisterStudentPage from './components/RegisterStudentPage';

// Component to protect app routes
function ProtectedRoute({ user, children }: { user: any; children: React.ReactNode }) {
  const location = useLocation();

  if (!user) {
    // Save the attempted path for post-login redirect
    localStorage.setItem('redirectAfterLogin', location.pathname);
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Component to ensure pages start at the top on navigation
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<any>(null);
  const unsubUserRef = useRef<any>(null);
  const conListenerRef = useRef<any>(null);
  const heartbeatRef = useRef<any>(null);

  useEffect(() => {
    // Check for referral or shared post link
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem('contestantRef', ref);
      localStorage.setItem('referralCode', ref); // Generic referral code for registration bonus
    }
    
    const sharedPostId = params.get('post');
    if (sharedPostId) {
        localStorage.setItem('targetPostId', sharedPostId);
        // If not logged in, we'll handle this after login. 
        // If logged in, we need to navigate.
    }

    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      // Clear previous listeners if any
      if (unsubUserRef.current) { unsubUserRef.current(); unsubUserRef.current = null; }
      if (conListenerRef.current) { off(databaseRef(rtdb, '.info/connected'), 'value', conListenerRef.current); conListenerRef.current = null; }
      if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }

      if (authUser) {
        const userDocRef = doc(db, "users", authUser.uid);
        unsubUserRef.current = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data();
            
            if (!userData.role && localStorage.getItem('contestantRef')) {
               await setDoc(userDocRef, { role: 'voter' }, { merge: true });
            } else {
               setUser({ ...userData, uid: authUser.uid, email: authUser.email || userData.email });
            }
          } else {
            // Self-healing: Create profile if authenticated but missing doc
            console.log("Profile missing, creating self-healing profile...");
            const newProfile = {
                uid: authUser.uid,
                name: authUser.displayName || 'User',
                email: authUser.email,
                role: 'student',
                isVerified: false,
                spTokens: 0,
                createdAt: new Date().toISOString(),
                isOnline: true,
                lastSeen: new Date().toISOString()
            };
            await setDoc(userDocRef, newProfile);
            setUser(newProfile);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user data:", error);
          setLoading(false);
        });

        const userStatusDatabaseRef = databaseRef(rtdb, '/status/' + authUser.uid);
        const conRef = databaseRef(rtdb, '.info/connected');
        
        conListenerRef.current = onValue(conRef, (snapshot) => {
            if (snapshot.val() === false) {
                if (auth.currentUser) {
                    updateDoc(userDocRef, { isOnline: false, lastSeen: new Date().toISOString() }).catch(() => {});
                }
                if (heartbeatRef.current) clearInterval(heartbeatRef.current);
                return;
            }

            onDisconnect(userStatusDatabaseRef).set({ isOnline: false, lastSeen: serverTimestamp() }).then(() => {
                const updateStatus = () => {
                    if (!auth.currentUser) return;
                    set(userStatusDatabaseRef, { isOnline: true, lastSeen: serverTimestamp() });
                    updateDoc(userDocRef, { isOnline: true, lastSeen: new Date().toISOString() }).catch(() => {});
                };
                
                updateStatus();
                if (heartbeatRef.current) clearInterval(heartbeatRef.current);
                heartbeatRef.current = setInterval(updateStatus, 60000);
            });
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    setTimeout(() => setShowSplash(false), 2000);
    const timer = setTimeout(() => setLoading(false), 10000);

    return () => {
        unsubscribe();
        if (unsubUserRef.current) { unsubUserRef.current(); unsubUserRef.current = null; }
        if (conListenerRef.current) { off(databaseRef(rtdb, '.info/connected'), 'value', conListenerRef.current); conListenerRef.current = null; }
        if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
        clearTimeout(timer);
    };
  }, []);

  const handleSignOut = async () => {
    try {
      if (user) {
          const userStatusDatabaseRef = databaseRef(rtdb, '/status/' + user.uid);
          await set(userStatusDatabaseRef, { isOnline: false, lastSeen: serverTimestamp() });
          await updateDoc(doc(db, "users", user.uid), { isOnline: false, lastSeen: new Date().toISOString() }).catch(() => {});
      }
      await signOut(auth);
      setUser(null);
      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error('Error signing out');
    }
  };

  if (showSplash) return <SplashScreen />;

  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-black gap-4 z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-pink-500"></div>
        <button 
            onClick={() => { localStorage.clear(); window.location.reload(); }} 
            className="text-xs text-gray-500 hover:text-white underline transition-colors"
        >
            Reset App
        </button>
      </div>
    );
  }
  
  return (
    <BrowserRouter>
      <ScrollToTop />
      <PWAInstallPrompt />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/partner" element={<PartnerPage />} />
        <Route path="/competitions" element={<CompetitionsPage />} />
        <Route path="/register" element={user ? <Navigate to="/app/feed" /> : <RegisterStudentPage />} />
        <Route path="/login" element={user ? <Navigate to="/app/feed" /> : <AuthPage />} />
        
        {/* Protected App Routes */}
        <Route path="/app/*" element={
          <ProtectedRoute user={user}>
            <MainApp user={user} onSignOut={handleSignOut} />
          </ProtectedRoute>
        } />

        {/* Legacy / Special Routes */}
        <Route path="/wheel/:wheelId" element={<WheelPage user={user} onSignOut={handleSignOut} />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-center" richColors />
    </BrowserRouter>
  );
}