import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Tabs, TabsContent } from './ui/tabs';
import { SidebarContent } from './Sidebar';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from './ui/sheet';
import { Button } from './ui/button';
import { Menu, Bell } from 'lucide-react';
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
import ContestantProfile from './ContestantProfile';
import { collection, query, where, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import BroadcastPopup from './BroadcastPopup';
import Footer from './Footer';
import { useLocation } from 'react-router-dom';

interface MainAppProps {
  user: any;
  onSignOut: () => void;
  initialTab?: string;
  session?: any;
  serverUrl?: any;
}

export default function MainApp({ user, onSignOut, initialTab }: MainAppProps) {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(initialTab || 'contestants');
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [siteContent, setSiteContent] = useState<any>({});
  const [creatorWheels, setCreatorWheels] = useState<any[]>([]);

  // Sync tab with route if initialTab or navigation state changes
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (location.state && (location.state as any).activeTab) {
      setActiveTab((location.state as any).activeTab);
    }
  }, [initialTab, location.state]);

  useEffect(() => {
    // Listen to Site Content
    const unsubContent = onSnapshot(doc(db, "site_content", "main"), (doc) => {
        if (doc.exists()) setSiteContent(doc.data());
    });
    return () => unsubContent();
  }, []);

  // Listen for Creator Wheels (Always listen for logged in user)
  useEffect(() => {
    if (user?.uid) {
        const q = query(collection(db, "wheels"), where("creatorId", "==", user.uid));
        const unsub = onSnapshot(q, (snapshot) => {
            setCreatorWheels(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });
        return () => unsub();
    }
  }, [user?.uid]);

  // Live Unread Counter Logic
  useEffect(() => {
    if (!user?.uid) return;

    // 1. Personal Notifications
    const qPersonal = query(collection(db, "notifications"), where("userId", "==", user.uid));
    
    // 2. Announcements
    const qAnnouncements = query(collection(db, "announcements"));

    // 3. Read Receipts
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
    });

    const unsubAnnouncements = onSnapshot(qAnnouncements, (snap) => {
        announcementTotal = snap.docs.length;
        updateCount();
    });

    const unsubReceipts = onSnapshot(qReceipts, (snap) => {
        readAnnouncementIds = new Set(snap.docs.map(d => d.data().announcementId));
        updateCount();
    });

    return () => {
        unsubPersonal();
        unsubAnnouncements();
        unsubReceipts();
    };
  }, [user?.uid]);

  const handleWheelCreated = () => {
    // After wheel creation, maybe redirect to a different tab or show a success message
    // Staying on 'spin' tab but since wheels will be > 0, it should show dashboard
    toast.success("Your wheel has been submitted for approval!");
  };

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden">
      <BroadcastPopup currentPage={activeTab} />
      
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 flex-col">
         <SidebarContent 
            user={user}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isAdmin={user.role === 'admin'}
            onSignOut={onSignOut}
            socials={siteContent}
         />
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
         {/* Top Bar */}
         <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-900 to-pink-900 border-b border-gray-800 shrink-0">
            <div className="flex items-center gap-2">
               {/* Mobile Trigger */}
               <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                 <SheetTrigger asChild>
                   <Button variant="ghost" size="icon" className="md:hidden text-white -ml-2 mr-1 hover:bg-white/10">
                     <Menu className="w-6 h-6" />
                   </Button>
                 </SheetTrigger>
                 <SheetContent side="left" className="p-0 w-72 bg-transparent border-none shadow-none text-white">
                   <SheetHeader className="sr-only">
                     <SheetTitle>Navigation Menu</SheetTitle>
                     <SheetDescription>Mobile navigation sidebar</SheetDescription>
                   </SheetHeader>
                   <SidebarContent 
                      user={user}
                      activeTab={activeTab}
                      onTabChange={setActiveTab}
                      isAdmin={user.role === 'admin'}
                      onSignOut={onSignOut}
                      onCloseMobile={() => setMobileMenuOpen(false)}
                      socials={siteContent}
                   />
                 </SheetContent>
               </Sheet>

               <span className="text-2xl md:hidden">🚀</span>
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
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 flex items-center justify-center border border-white/10">
                  {user.name?.[0]?.toUpperCase() || '?'}
                </div>
                <span className="text-sm text-gray-300 hidden sm:inline">{user.name}</span>
              </div>
            </div>
         </div>

         {/* Content */}
         <div className="flex-1 overflow-hidden relative flex flex-col">
            {showNotifications && (
               <>
                 {/* Click-outside backdrop */}
                 <div 
                    className="fixed inset-0 z-40 bg-black/5" 
                    onClick={() => setShowNotifications(false)} 
                 />
                 <NotificationsPanel
                    user={user}
                    onClose={() => setShowNotifications(false)}
                 />
               </>
            )}
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col min-h-0">
               <TabsContent value="contestants" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <ContestantsView user={user} />
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="feed" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <SocialFeed user={user} />
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="wallet" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <Wallet user={user} />
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="live" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <LiveArena user={user} />
                     </div>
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
                            <SpinToWin user={user} onTabChange={setActiveTab} />
                        )}
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               <TabsContent value="chat" className="flex-1 overflow-auto m-0 outline-none">
                  <ChatView user={user} />
               </TabsContent>

               <TabsContent value="profile" className="flex-1 overflow-auto m-0 outline-none">
                  <div className="min-h-full flex flex-col">
                     <div className="flex-1">
                        <ContestantProfile user={user} />
                     </div>
                     <Footer socials={siteContent} />
                  </div>
               </TabsContent>

               {user.role === 'admin' && (
                  <TabsContent value="admin" className="flex-1 overflow-auto m-0 outline-none">
                     <AdminDashboard user={user} />
                  </TabsContent>
               )}
            </Tabs>
         </div>
      </div>
    </div>
  );
}