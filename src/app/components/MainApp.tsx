import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Tabs, TabsContent } from './ui/tabs';
import { SidebarContent } from './Sidebar';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';
import { Button } from './ui/button';
import { Menu, Bell, Store } from 'lucide-react';
import ChoiceComponent from './ChoicePage';
import RegisterContestantComponent from './RegisterContestantPage';
import SocialFeed from './SocialFeed';
import ContestantsView from './ContestantsView';
import LiveArena from './LiveArena';
import ChatView from './ChatView';
import AdminDashboard from './AdminDashboard';
import NotificationsPanel from './NotificationsPanel';
import SpinToWin from './SpinToWin';
import Wallet from './Wallet';
import WheelCreator from './WheelCreator';
import CreatorWheelDashboard from './CreatorWheelDashboard';
import UserProfilePage from './UserProfilePage';
import ResourcesStore from './ResourcesStore';
import LandingPage from './LandingPage';
import VerificationPage from './VerificationPage';
import Leaderboard from './Leaderboard';
import NotificationsPage from './NotificationsPage';
import PublicProfile from './PublicProfile';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import BroadcastPopup from './BroadcastPopup';
import Footer from './Footer';
import { useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';

interface MainAppProps {
  user: any;
  onSignOut: () => void;
  initialTab?: string;
  session?: any;
  serverUrl?: any;
}

export default function MainApp({ user, onSignOut, initialTab }: MainAppProps) {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(initialTab || 'feed');
  const [previousTab, setPreviousTab] = useState<string>('feed');
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [preSelectedChatUserId, setPreSelectedChatUserId] = useState<string | null>(null);
  const [preSelectedNotificationId, setPreSelectedNotificationId] = useState<string | null>(null);
  const [highlightPostId, setHighlightPostId] = useState<string | null>(null);
  const [highlightCommentId, setHighlightCommentId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [siteContent, setSiteContent] = useState<any>({});
  const [creatorWheels, setCreatorWheels] = useState<any[]>([]);

  const handleTabChange = (newTab: string) => {
    if (newTab !== activeTab) {
        setPreviousTab(activeTab);
        setActiveTab(newTab);
    }
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (location.state && (location.state as any).activeTab) {
      setActiveTab((location.state as any).activeTab);
    }
  }, [initialTab, location.state]);

  useEffect(() => {
    const unsubContent = onSnapshot(doc(db, "site_content", "main"), (doc) => {
        if (doc.exists()) setSiteContent(doc.data());
    });
    return () => unsubContent();
  }, []);

  useEffect(() => {
    if (user?.uid) {
        const q = query(collection(db, "wheels"), where("creatorId", "==", user.uid));
        const unsub = onSnapshot(q, (snapshot) => {
            setCreatorWheels(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });
        return () => unsub();
    }
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    const qPersonal = query(collection(db, "notifications"), where("userId", "==", user.uid));
    const qAnnouncements = query(collection(db, "announcements"));
    const qReceipts = query(collection(db, "read_receipts"), where("userId", "==", user.uid));

    let personalUnread = 0;
    let announcementTotal = 0;
    let readAnnouncementIds = new Set<string>();

    const updateCount = () => {
        const announcementUnread = Math.max(0, announcementTotal - readAnnouncementIds.size);
        setUnreadCount(personalUnread + announcementUnread);
    };

    const unsubPersonal = onSnapshot(qPersonal, (snap) => {
        personalUnread = snap.docs.filter(d => !d.data().read).length;
        updateCount();
    }, (err) => console.error("Personal Notifications Error:", err));

    const unsubAnnouncements = onSnapshot(qAnnouncements, (snap) => {
        announcementTotal = snap.docs.length;
        updateCount();
    }, (err) => console.error("Announcements Error:", err));

    const unsubReceipts = onSnapshot(qReceipts, (snap) => {
        readAnnouncementIds = new Set(snap.docs.map(d => d.data().announcementId));
        updateCount();
    }, (err) => console.error("Receipts Error:", err));

    return () => { unsubPersonal(); unsubAnnouncements(); unsubReceipts(); };
  }, [user?.uid]);

  const handleWheelCreated = () => {
    toast.success("Your wheel has been submitted for approval!");
  };

  const renderVotingContent = () => {
    // 1. If user has no role or is a default student, show ChoiceComponent
    if (!user.role || user.role === 'student') {
      return <ChoiceComponent user={user} isEmbed={true} />;
    }
    
    // 2. If user is contestant_pending, show RegisterContestantComponent
    if (user.role === 'contestant_pending') {
      return (
        <RegisterContestantComponent 
          user={user} 
          isEmbed={true}
          onBack={async () => {
            // Reset role to null to go back to choice
            try {
                await updateDoc(doc(db, "users", user.uid), { role: null });
            } catch (err) {
                toast.error("Failed to go back");
            }
          }} 
        />
      );
    }
    
    // 3. Otherwise show the normal ContestantsView
    return <ContestantsView user={user} onUserClick={setViewingProfileId} />;
  };

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden">
      <BroadcastPopup currentPage={activeTab} />
      
      <div className="hidden md:flex w-64 flex-col">
         <SidebarContent 
            user={user}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            isAdmin={user.role === 'admin'}
            onSignOut={onSignOut}
            socials={siteContent}
         />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
         <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-900 to-pink-900 border-b border-gray-800 shrink-0">
            <div className="flex items-center gap-2">
               <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                 <SheetTrigger asChild>
                   <Button variant="ghost" size="icon" className="md:hidden text-white -ml-2 mr-1 hover:bg-white/10">
                     <Menu className="w-6 h-6" />
                   </Button>
                 </SheetTrigger>
                 <SheetContent side="left" className="p-0 w-72 bg-transparent border-none shadow-none text-white">
                   <SheetHeader className="sr-only">
                     <SheetTitle>Navigation Menu</SheetTitle>
                     <SheetDescription>Access all app sections and profile settings</SheetDescription>
                   </SheetHeader>
                   <SidebarContent 
                      user={user}
                      activeTab={activeTab}
                      onTabChange={handleTabChange}
                      isAdmin={user.role === 'admin'}
                      onSignOut={onSignOut}
                      onCloseMobile={() => setMobileMenuOpen(false)}
                      socials={siteContent}
                   />
                 </SheetContent>
               </Sheet>
               <div className="w-8 h-8 bg-zinc-900 border border-white/10 rounded-lg flex items-center justify-center p-1 overflow-hidden md:hidden">
                  <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
               </div>
               <h1 className="text-xl font-extrabold bg-gradient-to-r from-pink-400 to-orange-400 bg-clip-text text-transparent truncate">
                 StudentPreneur
               </h1>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-full bg-gray-800/50 hover:bg-gray-700/50 transition-colors group"
              >
                <Bell className="w-5 h-5 text-gray-300 group-hover:text-white" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-pink-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-purple-900 shadow-lg animate-in zoom-in">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2 cursor-pointer group" onClick={() => handleTabChange('profile')}>
                <div className="w-8 h-8 rounded-full border border-white/20 overflow-hidden bg-gradient-to-r from-pink-500 to-orange-500 flex items-center justify-center transition-transform group-hover:scale-105 group-active:scale-95">
                  {user.profileUrl ? (
                      <img src={user.profileUrl} className="w-full h-full object-cover" />
                  ) : (
                      <span className="text-xs font-bold text-white">{user.name?.[0]?.toUpperCase() || '?'}</span>
                  )}
                </div>
                <span className="text-sm text-gray-300 hidden sm:inline font-medium group-hover:text-white transition-colors">{user.name}</span>
              </div>
            </div>
         </div>

         <div className="flex-1 overflow-hidden relative flex flex-col">
            {showNotifications && (
               <>
                 <div className="fixed inset-0 z-40 bg-black/5" onClick={() => setShowNotifications(false)} />
                 <NotificationsPanel 
                    user={user} 
                    onClose={() => setShowNotifications(false)} 
                    onTabChange={handleTabChange} 
                    onSelectNotification={setPreSelectedNotificationId}
                 />
               </>
            )}
            
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full flex-1 flex flex-col min-h-0">
               <TabsContent value="landing" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><LandingPage isTab={true} /></div>
                  </div>
               </TabsContent>

               <TabsContent value="notifications" className="flex-1 overflow-auto m-0 outline-none">
                  <NotificationsPage 
                    user={user} 
                    onUserClick={setViewingProfileId} 
                    preSelectedId={preSelectedNotificationId}
                    onClearPreSelected={() => setPreSelectedNotificationId(null)}
                    onViewPost={(postId, commentId) => {
                        setHighlightPostId(postId);
                        setHighlightCommentId(commentId || null);
                        handleTabChange('feed');
                    }}
                  />
               </TabsContent>

               <TabsContent value="contestants" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">{renderVotingContent()}</div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="feed" className="flex-1 h-full m-0 outline-none overflow-hidden flex flex-col">
                  <div className="flex-1 min-h-0 flex flex-col">
                     <SocialFeed 
                        user={user} 
                        onUserClick={setViewingProfileId} 
                        onTabChange={handleTabChange}
                        highlightPostId={highlightPostId}
                        highlightCommentId={highlightCommentId}
                        onClearHighlight={() => {
                            setHighlightPostId(null);
                            setHighlightCommentId(null);
                        }}
                     />
                  </div>
               </TabsContent>

               <TabsContent value="wallet" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><Wallet user={user} /></div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="live" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><LiveArena user={user} /></div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="spin" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        {user?.hasPaidForWheelCreation ? (
                            <WheelCreator user={user} onWheelCreated={handleWheelCreated} />
                        ) : creatorWheels.length > 0 ? (
                            <CreatorWheelDashboard user={user} wheels={creatorWheels} />
                        ) : (
                            <SpinToWin user={user} onTabChange={handleTabChange} />
                        )}
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="chat" className="flex-1 overflow-auto m-0 outline-none">
                  <ChatView 
                    user={user} 
                    onUserClick={setViewingProfileId} 
                    preSelectedUserId={preSelectedChatUserId}
                    onClearSelection={() => setPreSelectedChatUserId(null)}
                  />
               </TabsContent>

               <TabsContent value="profile" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <UserProfilePage 
                            user={user} 
                            onUserClick={setViewingProfileId} 
                            onBack={() => setActiveTab(previousTab)}
                        />
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="resources" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><ResourcesStore user={user} /></div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="verification" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><VerificationPage user={user} /></div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="leaderboard" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1"><Leaderboard user={user} onUserClick={setViewingProfileId} /></div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               {user.role === 'admin' && (
                  <TabsContent value="admin" className="flex-1 overflow-auto m-0 outline-none">
                     <AdminDashboard 
                       user={user} 
                       onTabChange={handleTabChange} 
                       onUserClick={(uid) => setViewingProfileId(uid)}
                     />
                  </TabsContent>
               )}            </Tabs>
         </div>
      </div>

      <AnimatePresence>
        {viewingProfileId && (
            <PublicProfile 
                userId={viewingProfileId} 
                currentUser={user} 
                onClose={() => setViewingProfileId(null)}
                onUserClick={(uid) => setViewingProfileId(uid)}
                onMessage={(uid) => {
                    setViewingProfileId(null);
                    setPreSelectedChatUserId(uid);
                    setActiveTab('chat');
                }}
                onOpenComments={(postId) => {
                    setViewingProfileId(null);
                    setActiveTab('feed');
                    setTimeout(() => {
                        const target = document.getElementById(`post-${postId}`);
                        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 500);
                }}
            />
        )}
      </AnimatePresence>
    </div>
  );
}
