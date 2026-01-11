import { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { getToken } from 'firebase/messaging';
import { ref as databaseRef, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'; // Import router components
import { auth, db, rtdb, messaging } from '../utils/firebase';
import SplashScreen from './components/SplashScreen';
import AuthPage from './components/AuthPage';
import ChoicePage from './components/ChoicePage';
import RegisterContestantPage from './components/RegisterContestantPage';
import MainApp from './components/MainApp';
import WheelPage from './components/WheelPage'; // Import the new WheelPage component

// Wrapper component to pass user and onSignOut to MainApp within Router
function AppContent({ user, onSignOut }: { user: any; onSignOut: () => void }) {
  const [showChoiceOverride, setShowChoiceOverride] = useState(false);
  const navigate = useNavigate(); // Hook for navigation

  useEffect(() => {
    // Check for referral link
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem('contestantRef', ref);
    }

    // Deep linking: Handle redirection after login
    if (user && localStorage.getItem('redirectAfterLogin')) {
        const target = localStorage.getItem('redirectAfterLogin');
        localStorage.removeItem('redirectAfterLogin');
        if (target !== window.location.pathname) {
            navigate(target as string);
        }
    }
  }, [user, navigate]);

  // Auth / Role based routing logic moved here for clarity and Router compatibility
  if (!user) {
    return (
      <>
        <AuthPage />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  if ((!user.role || showChoiceOverride) && !localStorage.getItem('contestantRef')) {
    return (
      <>
        <ChoicePage 
          user={user} 
          onChoiceMade={() => setShowChoiceOverride(false)} 
        />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  if (user.role === 'contestant_pending') {
    return (
      <>
        <RegisterContestantPage 
          user={user} 
          onBack={() => setShowChoiceOverride(true)}
        />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  return (
    <>
      <MainApp 
        user={user}
        onSignOut={onSignOut}
      />
      <Toaster position="top-center" richColors />
    </>
  );
}


export default function App() {
  const [loading, setLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      if (authUser) {
        // Firestore user data
        const userDocRef = doc(db, "users", authUser.uid);
        const unsubUser = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data();
            
            // Auto-assign voter role if referred and no role set
            if (!userData.role && localStorage.getItem('contestantRef')) {
               await setDoc(userDocRef, { role: 'voter' }, { merge: true });
            } else {
               setUser({ ...userData, uid: authUser.uid, email: authUser.email || userData.email });
            }

            // Request Notification Permission & Get Token
            if (messaging) {
                try {
                    const permission = await Notification.requestPermission();
                    if (permission === 'granted') {
                        const currentToken = await getToken(messaging, { 
                            vapidKey: 'BO39nU3nO1tJo_4MK4qDArxtCJpt_GKhNVSWbIsotN1360a6WJNqprLIqhn-0GGnaz6n4eISl0ZL-8FGFQ_2bHw' 
                        });
                        
                        if (currentToken) {
                            await updateDoc(userDocRef, { 
                                fcmToken: currentToken,
                                notificationsEnabled: true
                            });
                        }
                    }
                } catch (err) {
                    console.log('An error occurred while retrieving token. ', err);
                }
            }

          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user data:", error);
          setLoading(false);
          setUser(null);
        });

        // Realtime Database Presence
        const userStatusDatabaseRef = databaseRef(rtdb, '/status/' + authUser.uid);
        const isOfflineForDatabase = {
            isOnline: false,
            lastSeen: serverTimestamp(),
        };
        const isOnlineForDatabase = {
            isOnline: true,
            lastSeen: serverTimestamp(),
        };

        const conRef = databaseRef(rtdb, '.info/connected');
        onValue(conRef, (snapshot) => {
            if (snapshot.val() === false) {
                // If not connected, set status to offline in Firestore as a fallback
                updateDoc(userDocRef, { isOnline: false, lastSeen: new Date().toISOString() });
                return;
            }

            onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                set(userStatusDatabaseRef, isOnlineForDatabase);
                // Also update Firestore
                updateDoc(userDocRef, { isOnline: true, lastSeen: new Date().toISOString() });
            });
        });

        return () => unsubUser();
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    // Hide splash after 2 seconds
    setTimeout(() => setShowSplash(false), 2000);

    // Safety timeout for auth loading
    const timer = setTimeout(() => {
        setLoading((prev) => {
            if (prev) {
                console.warn("Auth loading timed out");
                return false;
            }
            return prev;
        });
    }, 10000);

    return () => {
        unsubscribe();
        clearTimeout(timer);
    };
  }, []);

  const handleSignOut = async () => {
    try {
      if (user) {
          // Set offline status before signing out
          const userStatusDatabaseRef = databaseRef(rtdb, '/status/' + user.uid);
          await set(userStatusDatabaseRef, { isOnline: false, lastSeen: serverTimestamp() });
          await updateDoc(doc(db, "users", user.uid), { isOnline: false, lastSeen: new Date().toISOString() });
      }
      await signOut(auth);
      setUser(null);
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Error signing out');
    }
  };

  if (showSplash) {
    return <SplashScreen />;
  }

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
      <Routes>
        <Route path="/wheel/:wheelId" element={<WheelPage user={user} onSignOut={handleSignOut} />} />
        <Route path="*" element={<AppContent user={user} onSignOut={handleSignOut} />} />
      </Routes>
    </BrowserRouter>
  );
}