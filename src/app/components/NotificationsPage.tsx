import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Megaphone, CheckCheck, Trash2, ArrowLeft, ExternalLink, Calendar, Clock, ChevronRight, Image as ImageIcon, Film, Loader2, Zap, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, addDoc, getDocs, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { cn } from './ui/utils';

interface NotificationsPageProps {
  user: any;
  onUserClick: (id: string) => void;
  preSelectedId?: string | null;
  onClearPreSelected?: () => void;
  onViewPost?: (postId: string, commentId?: string) => void;
}

export default function NotificationsPage({ user, onUserClick, preSelectedId, onClearPreSelected, onViewPost }: NotificationsPageProps) {
  const [personal, setPersonal] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [readReceipts, setReadReceipts] = useState<Set<string>>(new Set());
  const [combinedNotifications, setCombinedNotifications] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    const q1 = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("timestamp", "desc")
    );
    const unsub1 = onSnapshot(q1, (snap) => {
      setPersonal(snap.docs.map(doc => ({ id: doc.id, ...doc.data(), isPersonal: true })));
    });

    const q2 = query(
      collection(db, "announcements"),
      orderBy("timestamp", "desc")
    );
    const unsub2 = onSnapshot(q2, (snap) => {
      setAnnouncements(snap.docs.map(doc => ({ id: doc.id, ...doc.data(), isPersonal: false })));
    });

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
  }, [user?.uid]);

  useEffect(() => {
    const formattedAnnouncements = announcements.map(a => ({
        ...a,
        read: readReceipts.has(a.id)
    }));

    const all = [...personal, ...formattedAnnouncements].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    setCombinedNotifications(all);
    setLoading(false);

    // Handle pre-selected notification from modal
    if (preSelectedId && all.find(n => n.id === preSelectedId)) {
        setSelectedId(preSelectedId);
        if (onClearPreSelected) onClearPreSelected();
    }
  }, [personal, announcements, readReceipts, preSelectedId]);

  const markAsRead = async (notification: any) => {
    try {
      if (notification.isPersonal) {
        if (!notification.read) {
          await updateDoc(doc(db, "notifications", notification.id), { read: true });
        }
      } else {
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

  const handleDelete = async (notification: any) => {
    if (!notification.isPersonal) return; 
    try {
        await deleteDoc(doc(db, "notifications", notification.id));
        if (selectedId === notification.id) setSelectedId(null);
        toast.success("Notification deleted");
    } catch (e) {
        toast.error("Failed to delete");
    }
  };

  const handleClearAll = async () => {
    if (personal.length === 0) return;
    if (!confirm("Delete all your personal notifications? This cannot be undone.")) return;
    
    const toastId = toast.loading("Clearing all notifications...");
    try {
        const batch = writeBatch(db);
        personal.forEach(n => {
            batch.delete(doc(db, "notifications", n.id));
        });
        await batch.commit();
        setSelectedId(null);
        toast.success("All personal notifications cleared!", { id: toastId });
    } catch (e) {
        toast.error("Failed to clear all", { id: toastId });
    }
  };

  const selectedNotification = combinedNotifications.find(n => n.id === selectedId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-black">
        <Loader2 className="w-10 h-10 animate-spin text-pink-500" />
      </div>
    );
  }

  return (
    <div className="h-full bg-black flex flex-col no-scrollbar">
      <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col md:flex-row overflow-hidden h-full">
        
        {/* Left List Pane */}
        <div className={cn(
            "w-full md:w-80 lg:w-96 flex flex-col border-r border-white/5 bg-zinc-950/50 h-full",
            selectedId && "hidden md:flex"
        )}>
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-black uppercase italic text-white flex items-center gap-2">
                        <Bell className="w-5 h-5 text-pink-500" /> Notifications
                    </h2>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">{combinedNotifications.filter(n => !n.read).length} Unread Updates</p>
                </div>
                {personal.length > 0 && (
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={handleClearAll}
                        className="text-[10px] text-red-500 hover:text-red-400 font-black uppercase tracking-widest px-2 h-8"
                    >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Clear
                    </Button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar pb-32">
                {combinedNotifications.length === 0 ? (
                    <div className="text-center py-20 px-6">
                        <Bell className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                        <p className="text-zinc-500 font-bold uppercase text-xs">No updates yet</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {combinedNotifications.map((n) => (
                            <div 
                                key={n.id}
                                onClick={() => { setSelectedId(n.id); markAsRead(n); }}
                                className={cn(
                                    "p-4 cursor-pointer transition-all hover:bg-white/5 relative group",
                                    !n.read ? "bg-pink-500/[0.02]" : "opacity-60",
                                    selectedId === n.id && "bg-pink-600/10 opacity-100 border-r-2 border-pink-500"
                                )}
                            >
                                <div className="flex gap-4">
                                    <div className={cn(
                                        "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                                        n.isPersonal ? "bg-zinc-800" : "bg-orange-500/10"
                                    )}>
                                        {n.isPersonal ? <Zap className="w-4 h-4 text-pink-500" /> : <Megaphone className="w-4 h-4 text-orange-500" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start gap-2 mb-1">
                                            <p className="text-xs font-black text-white uppercase truncate">{n.title}</p>
                                            <p className="text-[8px] text-zinc-600 font-bold shrink-0">{new Date(n.timestamp).toLocaleDateString()}</p>
                                        </div>
                                        <p className="text-[10px] text-zinc-500 font-bold line-clamp-2 leading-relaxed mb-3">{n.content || n.message}</p>
                                        
                                        <div className="flex gap-2">
                                            {n.postId && (
                                                <Button 
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onViewPost?.(n.postId, n.commentId);
                                                    }}
                                                    className="h-7 px-3 bg-pink-600 hover:bg-pink-500 text-[9px] font-black uppercase tracking-widest rounded-lg shadow-lg shadow-pink-600/20"
                                                >
                                                    <ExternalLink className="w-3 h-3 mr-1" />
                                                    View Post
                                                </Button>
                                            )}
                                            {n.type === 'new_follower' && n.fromUser && (
                                                <Button 
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onUserClick(n.fromUser);
                                                    }}
                                                    className="h-7 px-3 bg-blue-600 hover:bg-blue-500 text-[9px] font-black uppercase tracking-widest rounded-lg shadow-lg shadow-blue-600/20"
                                                >
                                                    <User className="w-3 h-3 mr-1" />
                                                    View Profile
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
        </div>

        {/* Right Detail Pane */}
        <div className={cn(
            "flex-1 flex flex-col bg-black h-full relative",
            !selectedId && "hidden md:flex items-center justify-center text-center p-12"
        )}>
            {selectedNotification ? (
                <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar">
                    {/* Detail Header */}
                    <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between sticky top-0 bg-black/80 backdrop-blur-xl z-10">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setSelectedId(null)} className="md:hidden p-2 hover:bg-white/5 rounded-full"><ArrowLeft className="w-5 h-5 text-white" /></button>
                            <div>
                                <h3 className="text-lg md:text-2xl font-black uppercase italic text-white tracking-tight leading-none mb-2">
                                    {selectedNotification.title}
                                </h3>
                                <div className="flex items-center gap-4 text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(selectedNotification.timestamp).toLocaleDateString()}</span>
                                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(selectedNotification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    {!selectedNotification.isPersonal && <Badge className="bg-orange-600/20 text-orange-400 border-none text-[8px]">ECOSYSTEM BROADCAST</Badge>}
                                </div>
                            </div>
                        </div>
                        {selectedNotification.isPersonal && (
                            <button onClick={() => handleDelete(selectedNotification)} className="p-3 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all">
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    {/* Detail Content */}
                    <div className="p-6 md:p-12 max-w-3xl mx-auto w-full space-y-8 pb-40">
                        {selectedNotification.imageUrl && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-zinc-900 aspect-video">
                                <img src={selectedNotification.imageUrl} className="w-full h-full object-cover" alt="Notification" />
                            </motion.div>
                        )}
                        
                        {selectedNotification.videoUrl && (
                            <div className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-zinc-900 aspect-video">
                                <video src={selectedNotification.videoUrl} controls className="w-full h-full object-cover" />
                            </div>
                        )}

                        <div className="space-y-6">
                            <div className="bg-zinc-900/30 p-8 rounded-[2rem] border border-white/5 shadow-inner">
                                <p className="text-sm md:text-lg text-zinc-300 font-bold leading-relaxed whitespace-pre-wrap">
                                    {selectedNotification.content || selectedNotification.message}
                                </p>
                            </div>

                            {selectedNotification.postId && (
                                <Button 
                                    onClick={() => onViewPost?.(selectedNotification.postId, selectedNotification.commentId)}
                                    className="w-full bg-pink-600 hover:bg-pink-500 font-black uppercase tracking-widest h-12 rounded-xl mt-4"
                                >
                                    <ExternalLink className="w-4 h-4 mr-2" />
                                    View Post
                                </Button>
                            )}

                            {selectedNotification.type === 'new_follower' && selectedNotification.fromUser && (
                                <Button 
                                    onClick={() => onUserClick(selectedNotification.fromUser)}
                                    className="w-full bg-blue-600 hover:bg-blue-500 font-black uppercase tracking-widest h-12 rounded-xl mt-4"
                                >
                                    <User className="w-4 h-4 mr-2" />
                                    View Profile
                                </Button>
                            )}

                            {selectedNotification.link && (
                                <div className="p-6 bg-blue-600/10 rounded-2xl border border-blue-600/20 flex flex-col md:flex-row items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white"><ExternalLink className="w-5 h-5" /></div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-black uppercase text-blue-400">Attached Resource</p>
                                            <p className="text-xs text-zinc-400 font-bold truncate max-w-[200px]">{selectedNotification.link}</p>
                                        </div>
                                    </div>
                                    <Button asChild className="w-full md:w-auto h-12 bg-blue-600 hover:bg-blue-500 font-black uppercase px-8 rounded-xl">
                                        <a href={selectedNotification.link} target="_blank" rel="noopener noreferrer">Visit Link</a>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="w-20 h-20 rounded-[2rem] bg-zinc-900 border border-white/5 flex items-center justify-center mx-auto text-zinc-700">
                        <Bell className="w-10 h-10" />
                    </div>
                    <h2 className="text-zinc-600 font-black uppercase tracking-widest text-xs">Select a notification to view details</h2>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
