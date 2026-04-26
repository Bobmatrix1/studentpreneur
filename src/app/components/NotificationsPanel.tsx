import { useState, useEffect } from 'react';
import { X, Bell, CheckCheck, Megaphone } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, addDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../../utils/firebase';

interface NotificationsPanelProps {
  user: any;
  onClose: () => void;
  onTabChange: (tab: string) => void;
  onSelectNotification?: (id: string) => void;
}

export default function NotificationsPanel({ user, onClose, onTabChange, onSelectNotification }: NotificationsPanelProps) {
  const [personal, setPersonal] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [readReceipts, setReadReceipts] = useState<Set<string>>(new Set());
  const [combinedNotifications, setCombinedNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Listen to Personal Notifications
    const q1 = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("timestamp", "desc")
    );
    const unsub1 = onSnapshot(q1, (snap) => {
      setPersonal(snap.docs.map(doc => ({ id: doc.id, ...doc.data(), isPersonal: true })));
    });

    // 2. Listen to Announcements
    const q2 = query(
      collection(db, "announcements"),
      orderBy("timestamp", "desc")
    );
    const unsub2 = onSnapshot(q2, (snap) => {
      setAnnouncements(snap.docs.map(doc => ({ id: doc.id, ...doc.data(), isPersonal: false })));
    });

    // 3. Listen to Read Receipts
    const q3 = query(
      collection(db, "read_receipts"),
      where("userId", "==", user.uid)
    );
    const unsub3 = onSnapshot(q3, (snap) => {
      const receipts = new Set(snap.docs.map(d => d.data().announcementId));
      setReadReceipts(receipts);
    });

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [user.uid]);

  useEffect(() => {
    // Combine and Filter
    const unreadAnnouncements = announcements.map(a => ({
        ...a,
        read: readReceipts.has(a.id)
    }));

    const all = [...personal, ...unreadAnnouncements].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    setCombinedNotifications(all);
    setLoading(false);
  }, [personal, announcements, readReceipts]);

  const markAsRead = async (notification: any) => {
    try {
      if (notification.isPersonal) {
        const ref = doc(db, "notifications", notification.id);
        await updateDoc(ref, { read: true });
      } else {
        // Create read receipt for announcement
        if (!readReceipts.has(notification.id)) {
            await addDoc(collection(db, "read_receipts"), {
                userId: user.uid,
                announcementId: notification.id,
                timestamp: new Date().toISOString()
            });
        }
      }
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const handleClearAnnouncements = async () => {
    if (!confirm("Are you sure you want to delete all announcements? This cannot be undone.")) return;

    const toastId = toast.loading("Deleting announcements...");
    try {
        const announcementsSnapshot = await getDocs(collection(db, "announcements"));
        const batch = writeBatch(db);
        announcementsSnapshot.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        toast.success("All announcements cleared.", { id: toastId });
    } catch (error) {
        console.error("Failed to clear announcements:", error);
        toast.error("Failed to clear announcements.", { id: toastId });
    }
  };

  const unreadCount = combinedNotifications.filter(n => !n.read).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="absolute top-16 right-4 z-50 w-80 sm:w-96 max-h-[600px] flex flex-col"
    >
      <Card className="bg-gray-900 border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[600px]">
        {/* Header */}
        <div className="p-4 border-b border-gray-800 flex items-center justify-between bg-gray-900/95 backdrop-blur">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notifications
            </h3>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-400">{unreadCount} unread</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user.role === 'admin' && announcements.length > 0 && (
                <Button onClick={handleClearAnnouncements} size="sm" variant="destructive" className="h-7 text-xs">Clear All</Button>
            )}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-pink-500"></div>
            </div>
          ) : combinedNotifications.length === 0 ? (
            <div className="text-center p-8 text-gray-400">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-800">
              {combinedNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-800/50 transition-colors cursor-pointer relative ${
                    !notification.read ? 'bg-pink-500/5' : ''
                  }`}
                  onClick={() => {
                    if (!notification.read) markAsRead(notification);
                    if (onSelectNotification) onSelectNotification(notification.id);
                    onTabChange('notifications');
                    onClose();
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-1 flex-shrink-0`}>
                        {notification.isPersonal ? (
                            <div className={`w-2 h-2 rounded-full ${!notification.read ? 'bg-pink-500' : 'bg-gray-600'}`} />
                        ) : (
                            <Megaphone className={`w-4 h-4 ${!notification.read ? 'text-orange-500' : 'text-gray-600'}`} />
                        )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium mb-1 flex items-center gap-2">
                          {notification.title}
                          {!notification.isPersonal && <span className="text-[10px] bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded uppercase">Admin</span>}
                      </p>
                      
                      <p className="text-sm text-gray-400 mb-2 whitespace-pre-wrap">{notification.content}</p>
                      
                      {notification.link && (
                          <a 
                            href={notification.link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-blue-400 hover:underline mb-2 block truncate"
                            onClick={(e) => e.stopPropagation()}
                          >
                              {notification.link}
                          </a>
                      )}

                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-500">
                          {new Date(notification.timestamp).toLocaleDateString()} at{' '}
                          {new Date(notification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        {!notification.read && (
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(notification);
                            }}
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs text-pink-500 hover:text-pink-400 p-0 hover:bg-transparent"
                          >
                            <CheckCheck className="w-3 h-3 mr-1" />
                            Mark read
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}
