import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { 
    Heart, MessageCircle, Share2, Play, Plus, Volume2, VolumeX, 
    Music2, Home, User as UserCircle, Send, Search, TrendingUp, 
    Users as FriendsIcon, Loader2, Camera, Film, X, MessageSquare, Eye,
    Trash2, Gift, MoreHorizontal, Repeat, ChevronUp
} from 'lucide-react';
import { 
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { 
    collection, query, where, orderBy, onSnapshot, doc, 
    updateDoc, arrayUnion, arrayRemove, increment, addDoc, 
    serverTimestamp, deleteDoc, getDocs, getDoc, limit, writeBatch, runTransaction
} from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { cn, formatCount } from './ui/utils';
import { toast } from 'sonner';
import VerifiedBadge from './VerifiedBadge';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from './ui/drawer';
import PostComments from './PostComments';
import MentionText from './MentionText';
import UserMentionSelector from './UserMentionSelector';
import { formatDistanceToNow } from 'date-fns';

import GiftPanel from './GiftPanel';
import { GIFTS } from '../../utils/gifts';

interface Post {
  id: string;
  userId: string;
  userName: string;
  userNickname?: string;
  userAvatar?: string;
  content: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  timestamp: any;
  likedBy: string[];
  sharedBy?: string[];
  viewedBy?: string[];
  comments: number;
  isVerified?: boolean;
  receivedGifts?: Record<string, number>;
  echoesCount?: number;
  shares?: number;
  isEcho?: boolean;
  echoedBy?: string;
  echoedByNickname?: string;
  originalPostId?: string;
}

function PostGifts({ gifts }: { gifts?: Record<string, number> }) {
    if (!gifts || Object.keys(gifts).length === 0) return null;
    return (
        <div className="flex flex-wrap gap-1 mt-2">
            {Object.entries(gifts).map(([giftId, count]) => {
                const gift = GIFTS.find(g => g.id === giftId);
                if (!gift) return null;
                return (
                    <div key={giftId} className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-full px-2 py-0.5 animate-in zoom-in-50">
                        <span className="text-xs">{gift.icon}</span>
                        <span className="text-[8px] font-black text-gray-400 uppercase">x{count}</span>
                    </div>
                );
            })}
        </div>
    );
}

// 1. TikTok Style Vertical Media Post
function MediaPost({ post, user, onOpenComments, onUserClick }: { post: Post, user: any, onOpenComments: (id: string, commentId?: string) => void, onUserClick: (id: string) => void }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const [isGiftOpen, setIsGiftOpen] = useState(false);
    const [hasEchoed, setHasEchoed] = useState(false);
    const isLiked = post.likedBy?.includes(user.uid);

    useEffect(() => {
        const targetId = post.originalPostId || post.id;
        const unsub = onSnapshot(doc(db, "echoes", `${user.uid}_${targetId}`), (docSnap) => setHasEchoed(docSnap.exists()));
        return () => unsub();
    }, [post.id, user.uid, post.originalPostId]);

    const handleLike = async () => {
        const targetId = post.originalPostId || post.id;
        const postDocRef = doc(db, "posts", targetId);
        const authorDocRef = doc(db, "users", post.userId);
        const userRef = doc(db, "users", user.uid);
        
        if (isLiked) {
            await updateDoc(postDocRef, { likedBy: arrayRemove(user.uid) });
            await updateDoc(authorDocRef, { totalLikes: increment(-1) });
            if (user.uid !== post.userId) {
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(-1),
                    likesGiven: increment(-1)
                });
            }
        } else {
            await updateDoc(postDocRef, { likedBy: arrayUnion(user.uid) });
            await updateDoc(authorDocRef, { totalLikes: increment(1) });
            if (user.uid !== post.userId) {
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(1),
                    likesGiven: increment(1)
                });
            }
        }
    };

    const handleEcho = async () => {
        const targetId = post.originalPostId || post.id;
        if (user.uid === post.userId) return;
        
        const echoId = `${user.uid}_${targetId}`;
        const echoRef = doc(db, "echoes", echoId);
        const postRef = doc(db, "posts", targetId);
        const userRef = doc(db, "users", user.uid);

        try {
            await runTransaction(db, async (transaction) => {
                const echoSnap = await transaction.get(echoRef);
                if (echoSnap.exists()) {
                    transaction.delete(echoRef);
                    transaction.update(postRef, { echoesCount: increment(-1) });
                    transaction.update(userRef, { 
                        engagementCountWeekly: increment(-1),
                        echoesGiven: increment(-1)
                    });
                } else {
                    transaction.set(echoRef, {
                        userId: user.uid,
                        userName: user.name,
                        userNickname: user.nickname || user.name.replace(/\s+/g, '').toLowerCase(),
                        originalPostId: targetId,
                        timestamp: serverTimestamp()
                    });
                    transaction.update(postRef, { echoesCount: increment(1) });
                    transaction.update(userRef, { 
                        engagementCountWeekly: increment(1),
                        echoesGiven: increment(1)
                    });
                    
                    const notifRef = doc(collection(db, "notifications"));
                    transaction.set(notifRef, {
                        userId: post.userId,
                        type: 'echo',
                        title: 'Echoed your post! 🔁',
                        message: `${user.name} echoed your post to their profile.`,
                        postId: targetId,
                        timestamp: new Date().toISOString(),
                        read: false
                    });
                }
            });
            toast.success(hasEchoed ? "Echo removed" : "Post Echoed!");
        } catch (e) { toast.error("Echo failed"); }
    };

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    videoRef.current?.play().catch(() => {});
                    setIsPlaying(true);
                    if (!post.viewedBy?.includes(user.uid)) {
                        updateDoc(doc(db, "posts", post.id), { viewedBy: arrayUnion(user.uid) });
                    }
                } else {
                    videoRef.current?.pause();
                    setIsPlaying(false);
                }
            });
        }, { threshold: 0.8 });

        if (videoRef.current) observer.observe(videoRef.current);
        return () => observer.disconnect();
    }, [post.id, user.uid]);

    const getTime = () => {
        if (!post.timestamp) return 'just now';
        try {
            const date = post.timestamp.toDate ? post.timestamp.toDate() : new Date(post.timestamp);
            return formatDistanceToNow(date, { addSuffix: true })
                .replace('about ', '')
                .replace('less than a minute ago', 'just now');
        } catch (e) {
            return 'just now';
        }
    };

    return (
        <div id={`post-${post.id}`} className="snap-start h-full w-full relative bg-black flex flex-col justify-center overflow-hidden">
            {post.isEcho && (
                <div className="absolute top-16 left-4 z-30 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/5 animate-in slide-in-from-top-4">
                    <Repeat className="w-3 h-3 text-pink-500" />
                    <span className="text-[10px] font-black uppercase text-white/80 tracking-widest">
                        @{post.echoedByNickname} Echoed
                    </span>
                </div>
            )}
            
            {post.mediaType === 'video' ? (
                <div className="w-full h-full relative" onClick={() => {
                    if (videoRef.current) {
                        if (isPlaying) videoRef.current.pause();
                        else videoRef.current.play();
                        setIsPlaying(!isPlaying);
                    }
                }}>
                    <video ref={videoRef} src={post.mediaUrl} loop playsInline muted={isMuted} className="w-full h-full object-contain" />
                    {!isPlaying && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                            <Play className="w-16 h-16 text-white/40 fill-current" />
                        </div>
                    )}
                    <button 
                        onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); e.stopPropagation(); setIsMuted(!isMuted); }} 
                        className="absolute bottom-32 right-4 p-2 bg-black/40 backdrop-blur-md rounded-full text-white z-30"
                    >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                </div>
            ) : (
                <img src={post.mediaUrl} className="w-full h-full object-contain" alt="Post" />
            )}

            <div className="absolute right-4 bottom-32 flex flex-col items-center gap-6 z-20">
                <div className="flex flex-col items-center group" onClick={() => onUserClick(post.userId)}>
                    <div className="w-12 h-12 rounded-full border-2 border-white overflow-hidden bg-zinc-800 shadow-xl">
                        {post.userAvatar?.length === 1 ? <div className="w-full h-full flex items-center justify-center font-bold text-white">{post.userAvatar}</div> : <img src={post.userAvatar} className="w-full h-full object-cover" />}
                    </div>
                    <div className="w-5 h-5 -mt-3 bg-pink-600 rounded-full flex items-center justify-center border-2 border-black"><Plus className="w-3 h-3 text-white" /></div>
                </div>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleLike(); }} className="flex flex-col items-center gap-1">
                    <div className="p-3 rounded-full bg-black/40 backdrop-blur-md"><Heart className={cn("w-7 h-7 text-white", isLiked && "fill-pink-600 text-pink-600")} /></div>
                    <span className="text-white text-xs font-black drop-shadow-md">{formatCount(post.likedBy?.length || 0)}</span>
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); onOpenComments(post.id); }} className="flex flex-col items-center gap-1">
                    <div className="p-3 rounded-full bg-black/40 backdrop-blur-md"><MessageCircle className="w-7 h-7 text-white" /></div>
                    <span className="text-white text-xs font-black drop-shadow-md">{formatCount(post.comments || 0)}</span>
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleEcho(); }} className="flex flex-col items-center gap-1">
                    <div className="p-3 rounded-full bg-black/40 backdrop-blur-md"><Repeat className={cn("w-7 h-7 text-white", hasEchoed && "text-pink-500")} /></div>
                    <span className="text-white text-xs font-black drop-shadow-md">{formatCount(post.echoesCount || 0)}</span>
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setIsGiftOpen(true); }} className="flex flex-col items-center gap-1">
                    <div className="p-3 rounded-full bg-black/40 backdrop-blur-md border border-pink-500/20"><Gift className="w-7 h-7 text-pink-500" /></div>
                    <span className="text-white text-[10px] font-black drop-shadow-md uppercase tracking-tighter">Gift</span>
                </button>
                <button 
                    onClick={async (e) => { 
                        (e.currentTarget as HTMLButtonElement).blur();
                        const targetId = post.originalPostId || post.id;
                        const shareUrl = `${window.location.origin}/app/feed?post=${targetId}`;
                        const shareText = `Check out this post by @${post.userNickname || post.userName?.replace(/\s+/g, '').toLowerCase()} on StudentPreneur:\n\n"${post.content.substring(0, 100)}${post.content.length > 100 ? '...' : ''}"\n\nJoin the ecosystem to view!`;
                        try {
                            if (navigator.share) {
                                await navigator.share({ title: 'StudentPreneur Post', text: shareText, url: shareUrl });
                            } else {
                                navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`);
                                toast.success("Link copied!");
                            }
                            
                            // Visual increment every time
                            await updateDoc(doc(db, "posts", targetId), { shares: increment(1) });

                            // Anti-Cheat: Only award impact once per user per post
                            if (!post.sharedBy?.includes(user.uid)) {
                                await updateDoc(doc(db, "posts", targetId), { 
                                    sharedBy: arrayUnion(user.uid)
                                });
                                await updateDoc(doc(db, "users", user.uid), { 
                                    engagementCountWeekly: increment(1),
                                    sharesGiven: increment(1)
                                });
                            }
                        } catch (e) { console.error(e); }
                    }} 
                    className="flex flex-col items-center gap-1 text-white"
                >
                    <div className="p-3 rounded-full bg-black/40 backdrop-blur-md"><Share2 className="w-7 h-7 text-white" /></div>
                    <span className="text-white text-xs font-black drop-shadow-md uppercase">{formatCount(post.shares || 0)} Share</span>
                </button>
            </div>

            <div className="absolute bottom-20 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent z-10 pointer-events-none">
                <div className="space-y-2 max-w-[80%] pointer-events-auto">
                    <div className="flex items-center gap-2" onClick={() => onUserClick(post.userId)}>
                        <h3 className="font-black text-white text-lg drop-shadow-lg group-hover:text-pink-500 transition-colors cursor-pointer">
                            @{post.userNickname || post.userName?.replace(/\s+/g, '').toLowerCase()}
                        </h3>
                        <VerifiedBadge user={post} size={16} />
                        <span className="text-[10px] text-white/40 font-bold uppercase ml-1">
                            • {getTime()}
                        </span>
                    </div>
                    <PostGifts gifts={post.receivedGifts} />
                    <MentionText 
                        text={post.content} 
                        onUserClick={onUserClick}
                        className="text-gray-200 text-sm leading-relaxed line-clamp-3 font-medium drop-shadow-lg block"
                    />
                    <div className="flex items-center gap-2 text-white/80"><Music2 className="w-4 h-4 animate-spin-slow" /><span className="text-xs font-bold uppercase tracking-widest overflow-hidden whitespace-nowrap marquee">Original Audio - StudentPreneur Social</span></div>
                </div>
            </div>

            <Drawer open={isGiftOpen} onOpenChange={setIsGiftOpen}>
                <DrawerContent className="bg-transparent border-none">
                    <DrawerHeader className="sr-only">
                        <DrawerTitle>Send a Gift</DrawerTitle>
                        <DrawerDescription>Support this builder with SP Tokens</DrawerDescription>
                    </DrawerHeader>
                    <GiftPanel postId={post.originalPostId || post.id} recipientId={post.userId} currentUser={user} onClose={() => setIsGiftOpen(false)} />
                </DrawerContent>
            </Drawer>
        </div>
    );
}

// 2. Twitter Style Thoughts Post
function ThoughtsPost({ post, user, onOpenComments, onUserClick }: { post: Post, user: any, onOpenComments: (id: string, commentId?: string) => void, onUserClick: (id: string) => void }) {
  const isLiked = post.likedBy?.includes(user.uid);
  const isOwner = user.uid === post.userId;
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [hasEchoed, setHasEchoed] = useState(false);

  useEffect(() => {
    const targetId = post.originalPostId || post.id;
    const unsub = onSnapshot(doc(db, "echoes", `${user.uid}_${targetId}`), (docSnap) => setHasEchoed(docSnap.exists()));
    return () => unsub();
  }, [post.id, user.uid, post.originalPostId]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !post.viewedBy?.includes(user.uid)) {
                updateDoc(doc(db, "posts", post.id), { viewedBy: arrayUnion(user.uid) });
            }
        });
    }, { threshold: 0.5 });

    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [post.id, user.uid, post.viewedBy]);

  const handleLike = async () => {
    const targetId = post.originalPostId || post.id;
    const postDocRef = doc(db, "posts", targetId);
    const authorDocRef = doc(db, "users", post.userId);
    const userRef = doc(db, "users", user.uid);
    try {
        if (isLiked) {
            await updateDoc(postDocRef, { likedBy: arrayRemove(user.uid) });
            await updateDoc(authorDocRef, { totalLikes: increment(-1) });
            if (user.uid !== post.userId) {
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(-1),
                    likesGiven: increment(-1)
                });
            }
        } else {
            await updateDoc(postDocRef, { likedBy: arrayUnion(user.uid) });
            await updateDoc(authorDocRef, { totalLikes: increment(1) });
            if (user.uid !== post.userId) {
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(1),
                    likesGiven: increment(1)
                });
            }
        }
    } catch (e) { console.error(e); }
  };

  const handleEcho = async () => {
    const targetId = post.originalPostId || post.id;
    if (user.uid === post.userId) return;
    
    const echoId = `${user.uid}_${targetId}`;
    const echoRef = doc(db, "echoes", echoId);
    const postRef = doc(db, "posts", targetId);
    const userRef = doc(db, "users", user.uid);

    try {
        await runTransaction(db, async (transaction) => {
            const echoSnap = await transaction.get(echoRef);
            if (echoSnap.exists()) {
                transaction.delete(echoRef);
                transaction.update(postRef, { echoesCount: increment(-1) });
                transaction.update(userRef, { 
                    engagementCountWeekly: increment(-1),
                    echoesGiven: increment(-1)
                });
            } else {
                transaction.set(echoRef, {
                    userId: user.uid,
                    userName: user.name,
                    userNickname: user.nickname || user.name.replace(/\s+/g, '').toLowerCase(),
                    originalPostId: targetId,
                    timestamp: serverTimestamp()
                });
                transaction.update(postRef, { echoesCount: increment(1) });
                transaction.update(userRef, { 
                    engagementCountWeekly: increment(1),
                    echoesGiven: increment(1)
                });
                
                const notifRef = doc(collection(db, "notifications"));
                transaction.set(notifRef, {
                    userId: post.userId,
                    type: 'echo',
                    title: 'Echoed your post! 🔁',
                    message: `${user.name} echoed your post.`,
                    postId: targetId,
                    timestamp: new Date().toISOString(),
                    read: false
                });
            }
        });
        toast.success(hasEchoed ? "Echo removed" : "Post Echoed!");
    } catch (e) { toast.error("Echo failed"); }
  };

  const handleShare = async () => {
    const targetId = post.originalPostId || post.id;
    const shareUrl = `${window.location.origin}/app/feed?post=${targetId}`;
    const shareText = `Check out this thought by @${post.userNickname || post.userName?.replace(/\s+/g, '').toLowerCase()} on StudentPreneur:\n\n"${post.content.substring(0, 100)}${post.content.length > 100 ? '...' : ''}"\n\nJoin the ecosystem to view!`;
    try {
        if (navigator.share) {
            await navigator.share({ title: 'StudentPreneur Thought', text: shareText, url: shareUrl });
        } else {
            navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`);
            toast.success("Link copied!");
        }

        // Visual increment EVERY time
        await updateDoc(doc(db, "posts", targetId), { shares: increment(1) });

        // Anti-Cheat: Only award impact once per user per post
        if (!post.sharedBy?.includes(user.uid)) {
            await updateDoc(doc(db, "posts", targetId), { 
                sharedBy: arrayUnion(user.uid)
            });
            await updateDoc(doc(db, "users", user.uid), { 
                engagementCountWeekly: increment(1),
                sharesGiven: increment(1)
            });
        }
    } catch (e) { console.error(e); }
  };

  const getTime = () => {
    if (!post.timestamp) return 'just now';
    try {
        const date = post.timestamp.toDate ? post.timestamp.toDate() : new Date(post.timestamp);
        return formatDistanceToNow(date, { addSuffix: true })
            .replace('about ', '')
            .replace('less than a minute ago', 'just now');
    } catch (e) {
        return 'just now';
    }
  };

  return (
    <div className="space-y-2">
      {post.isEcho && (
          <div className="flex items-center gap-2 ml-4 mb-1">
              <Repeat className="w-3 h-3 text-pink-500" />
              <span className="text-[10px] font-black uppercase text-gray-500 tracking-widest">
                  @{post.echoedByNickname} Echoed
              </span>
          </div>
      )}
      <Card id={`post-${post.id}`} ref={cardRef} className="bg-zinc-950 border-white/5 overflow-hidden border-l-4 border-l-pink-600/30">
        <div className="p-4 space-y-4 text-white">
            <div className="flex items-start justify-between">
            <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0 overflow-hidden border border-white/5 cursor-pointer" onClick={() => onUserClick(post.userId)}>
                {post.userAvatar?.length === 1 ? <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">{post.userAvatar}</div> : <img src={post.userAvatar} className="w-full h-full object-cover" />}
                </div>
                <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 cursor-pointer group/name" onClick={() => onUserClick(post.userId)}>
                    <p className="text-white font-black text-sm group-hover/name:text-pink-500 transition-colors">
                        @{post.userNickname || post.userName?.replace(/\s+/g, '').toLowerCase()}
                    </p>
                    <VerifiedBadge user={post} size={12} />
                </div>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter text-left">{getTime()}</p>
                </div>
            </div>
            
            <div className="flex items-center gap-1">
                {isOwner && !post.isEcho ? (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-white rounded-full">
                                <MoreHorizontal className="w-5 h-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-white/10 text-white w-40">
                            <DropdownMenuItem onClick={handleShare} className="focus:bg-white/5 cursor-pointer gap-2 text-xs font-bold uppercase">
                                <Share2 className="w-4 h-4 text-blue-400" />
                                Share Thought ({formatCount(post.shares || 0)})
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                                onClick={async () => { if(confirm("Delete?")) await deleteDoc(doc(db, "posts", post.id)); }}
                                className="focus:bg-red-500/10 text-red-500 cursor-pointer gap-2 text-xs font-bold uppercase"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                ) : (
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={handleShare} 
                        className="h-8 gap-1.5 text-gray-500 hover:text-white hover:bg-white/5 rounded-full px-2"
                    >
                        <Share2 className="w-4 h-4" />
                        <span className="text-[10px] font-black">{formatCount(post.shares || 0)}</span>
                    </Button>
                )}
            </div>
            </div>
            
            <MentionText 
                text={post.content} 
                onUserClick={onUserClick}
                className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap block text-left"
            />

            <PostGifts gifts={post.receivedGifts} />

            <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-6">
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleLike(); }} className={cn("flex items-center gap-1.5 transition-all text-xs font-black", isLiked ? "text-pink-500" : "text-gray-500 hover:text-white")}>
                <Heart className={cn("w-4 h-4", isLiked && "fill-current")} /> {formatCount(post.likedBy?.length || 0)}
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); onOpenComments(post.id); }} className="flex items-center gap-1.5 text-gray-500 hover:text-blue-400 transition-colors text-xs font-black">
                <MessageCircle className="w-4 h-4" /> {formatCount(post.comments || 0)}
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleEcho(); }} className={cn("flex items-center gap-1.5 transition-all text-xs font-black", hasEchoed ? "text-pink-500" : "text-gray-500 hover:text-white")}>
                    <Repeat className="w-4 h-4" /> {formatCount(post.echoesCount || 0)}
                </button>
                <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setIsGiftOpen(true); }} className="flex items-center gap-1.5 text-pink-500/60 hover:text-pink-500 transition-colors text-xs font-black">
                <Gift className="w-4 h-4" /> Gift
                </button>
            </div>
            <div className="flex items-center gap-1 text-gray-800 text-[10px] font-black uppercase"><Eye className="w-3 h-3" /> {formatCount(post.viewedBy?.length || 0)}</div>
            </div>
        </div>

        <Drawer open={isGiftOpen} onOpenChange={setIsGiftOpen}>
            <DrawerContent className="bg-transparent border-none">
                <DrawerHeader className="sr-only">
                    <DrawerTitle>Send a Gift</DrawerTitle>
                    <DrawerDescription>Support this builder with SP Tokens</DrawerDescription>
                </DrawerHeader>
                <GiftPanel postId={post.originalPostId || post.id} recipientId={post.userId} currentUser={user} onClose={() => setIsGiftOpen(false)} />
            </DrawerContent>
        </Drawer>
      </Card>
    </div>
  );
}

// 3. Post Creator (Simplified for Thoughts Feed)
function PostCreator({ user, onPostCreated }: { user: any, onPostCreated: () => void }) {
    const [content, setContent] = useState('');
    const [mentionSearch, setMentionSearch] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleMentionSelect = (selectedUser: any) => {
        const parts = content.split(' ');
        const tag = selectedUser.nickname || selectedUser.name.replace(/\s+/g, '').toLowerCase();
        parts[parts.length - 1] = `@${tag} `;
        setContent(parts.join(' '));
        setMentionSearch(null);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setContent(val);
        const words = val.split(' ');
        const lastWord = words[words.length - 1];
        if (lastWord.startsWith('@')) setMentionSearch(lastWord.substring(1));
        else setMentionSearch(null);
    };

    const handleMentionNotification = async (text: string, postId: string) => {
        const mentions = text.match(/@(\w+)/g);
        if (!mentions) return;

        for (const mention of mentions) {
            const targetName = mention.substring(1).toLowerCase();
            const usersRef = collection(db, "users");
            const q = query(usersRef, where("name_lowercase", "==", targetName), limit(1));
            const q2 = query(usersRef, where("nickname_lowercase", "==", targetName), limit(1));
            
            const [snap1, snap2] = await Promise.all([getDocs(q), getDocs(q2)]);
            const targetUser = snap1.docs[0] || snap2.docs[0];

            if (targetUser && targetUser.id !== user.uid) {
                await addDoc(collection(db, "notifications"), {
                    userId: targetUser.id,
                    type: 'mention',
                    title: 'Tagged in a post! 🏷️',
                    message: `${user.name} mentioned you in a new post.`,
                    postId: postId,
                    timestamp: new Date().toISOString(),
                    read: false
                });
            }
        }
    };

    const handleCreate = async () => {
        if (!content.trim()) return;
        setLoading(true);
        try {
            const postRef = await addDoc(collection(db, "posts"), {
                userId: user.uid, 
                userName: user.name, 
                userNickname: user.nickname || user.name.replace(/\s+/g, '').toLowerCase(),
                userAvatar: user.profileUrl || user.name?.[0]?.toUpperCase() || 'U',
                content, isVerified: user.isVerified || false, verificationType: user.verificationType || null,
                role: user.role || 'student', likedBy: [], sharedBy: [], viewedBy: [], comments: 0, echoesCount: 0, timestamp: new Date().toISOString()
            });

            await handleMentionNotification(content, postRef.id);
            
            setContent('');
            onPostCreated();
            toast.success("Thought shared!");
        } catch (e) { toast.error("Failed to share"); } finally { setLoading(false); }
    };

    return (
        <div className="space-y-4 relative">
            <UserMentionSelector searchQuery={mentionSearch} onSelect={handleMentionSelect} />
            <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0 overflow-hidden border border-white/5">
                    {user.profileUrl ? <img src={user.profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">{user.name[0]}</div>}
                </div>
                <div className="flex-1 space-y-4">
                    <Textarea 
                        value={content} 
                        onChange={handleInputChange} 
                        placeholder="What's on your mind?" 
                        className="bg-transparent border-none min-h-[80px] p-0 rounded-none resize-none font-medium placeholder:text-gray-700 text-white caret-pink-500 focus-visible:ring-0 text-lg" 
                    />
                    <div className="flex justify-end border-t border-white/5 pt-4">
                        <Button onClick={handleCreate} disabled={loading || !content.trim()} className="bg-pink-600 hover:bg-pink-500 font-black uppercase tracking-widest px-8 h-10 rounded-full text-white">
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Post'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// 4. Media Only Creator (For FAB/Plus Button)
function MediaCreator({ user, onPostCreated, onClose }: { user: any, onPostCreated: () => void, onClose: () => void }) {
    const [content, setContent] = useState('');
    const [mentionSearch, setMentionSearch] = useState<string | null>(null);
    const [media, setMedia] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleMentionSelect = (selectedUser: any) => {
        const parts = content.split(' ');
        const tag = selectedUser.nickname || selectedUser.name.replace(/\s+/g, '').toLowerCase();
        parts[parts.length - 1] = `@${tag} `;
        setContent(parts.join(' '));
        setMentionSearch(null);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setContent(val);
        const words = val.split(' ');
        const lastWord = words[words.length - 1];
        if (lastWord.startsWith('@')) setMentionSearch(lastWord.substring(1));
        else setMentionSearch(null);
    };

    const handleMentionNotification = async (text: string, postId: string) => {
        const mentions = text.match(/@(\w+)/g);
        if (!mentions) return;

        for (const mention of mentions) {
            const targetName = mention.substring(1).toLowerCase();
            const usersRef = collection(db, "users");
            const q = query(usersRef, where("name_lowercase", "==", targetName), limit(1));
            const q2 = query(usersRef, where("nickname_lowercase", "==", targetName), limit(1));
            
            const [snap1, snap2] = await Promise.all([getDocs(q), getDocs(q2)]);
            const targetUser = snap1.docs[0] || snap2.docs[0];

            if (targetUser && targetUser.id !== user.uid) {
                await addDoc(collection(db, "notifications"), {
                    userId: targetUser.id,
                    type: 'mention',
                    title: 'Tagged in a post! 🏷️',
                    message: `${user.name} mentioned you in a new post.`,
                    postId: postId,
                    timestamp: new Date().toISOString(),
                    read: false
                });
            }
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setMedia(file);
            setMediaPreview(URL.createObjectURL(file));
        }
    };

    const handleCreate = async () => {
        if (!media) { toast.error("Please select a photo or video first"); return; }
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', media);
            formData.append('upload_preset', 'studentpreneur');
            const resourceType = media.type.startsWith('video') ? 'video' : 'image';
            const res = await fetch(`https://api.cloudinary.com/v1_1/drivga8nv/${resourceType}/upload`, { method: 'POST', body: formData });
            const data = await res.json();
            
            const postRef = await addDoc(collection(db, "posts"), {
                userId: user.uid, 
                userName: user.name, 
                userNickname: user.nickname || user.name.replace(/\s+/g, '').toLowerCase(),
                userAvatar: user.profileUrl || user.name?.[0]?.toUpperCase() || 'U',
                content, mediaUrl: data.secure_url, mediaType: resourceType, isVerified: user.isVerified || false, 
                verificationType: user.verificationType || null, role: user.role || 'student', likedBy: [], 
                sharedBy: [], viewedBy: [], comments: 0, echoesCount: 0, timestamp: new Date().toISOString()
            });

            await handleMentionNotification(content, postRef.id);

            setContent(''); setMedia(null); setMediaPreview(null);
            onPostCreated(); onClose();
            toast.success("Media posted!");
        } catch (e) { toast.error("Failed to upload"); } finally { setLoading(false); }
    };

    return (
        <div className="space-y-6">
            {!mediaPreview ? (
                <div className="grid grid-cols-2 gap-4">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-3xl bg-zinc-900 border border-dashed border-white/10 flex flex-col items-center justify-center gap-3 hover:bg-zinc-800 transition-colors"
                    >
                        <div className="p-4 rounded-full bg-pink-600/10 text-pink-500"><Camera className="w-8 h-8" /></div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">Upload Photo</span>
                    </button>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-3xl bg-zinc-900 border border-dashed border-white/10 flex flex-col items-center justify-center gap-3 hover:bg-zinc-800 transition-colors"
                    >
                        <div className="p-4 rounded-full bg-emerald-600/10 text-emerald-500"><Film className="w-8 h-8" /></div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">Upload Video</span>
                    </button>
                    <input type="file" ref={fileInputRef} hidden accept="image/*,video/*" onChange={handleFileChange} />
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="relative rounded-3xl overflow-hidden bg-black aspect-video border border-white/10">
                        {media?.type.startsWith('video') ? <video src={mediaPreview} className="w-full h-full object-contain" /> : <img src={mediaPreview} className="w-full h-full object-cover" alt="Preview" />}
                        <button onClick={() => { setMedia(null); setMediaPreview(null); }} className="absolute top-4 right-4 p-2 bg-black/60 backdrop-blur-md rounded-full text-white"><X className="w-5 h-5" /></button>
                    </div>
                    <div className="space-y-2 relative">
                        <UserMentionSelector searchQuery={mentionSearch} onSelect={handleMentionSelect} />
                        <Label className="text-[10px] font-black uppercase text-gray-500">Caption (Optional)</Label>
                        <Textarea 
                            value={content} 
                            onChange={handleInputChange} 
                            placeholder="Add a caption..." 
                            className="bg-zinc-900 border-white/5 rounded-2xl resize-none text-white h-24" 
                        />
                    </div>
                    <Button onClick={handleCreate} disabled={loading} className="w-full h-14 bg-pink-600 hover:bg-pink-500 font-black uppercase tracking-widest text-white rounded-2xl">
                        {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Send className="w-5 h-5 mr-2" /> Post to Media Feed</>}
                    </Button>
                </div>
            )}
        </div>
    );
}

export default function SocialFeed({ user, onUserClick, onTabChange, highlightPostId, highlightCommentId, onClearHighlight }: { user: any, onUserClick: (id: string) => void, onTabChange: (tab: string) => void, highlightPostId?: string | null, highlightCommentId?: string | null, onClearHighlight?: () => void }) {
  const [activeSubFeed, setActiveSubFeed] = useState<'for_you' | 'friends' | 'thoughts'>('for_you');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCommentPost, setActiveCommentPost] = useState<string | null>(null);
  const [localHighlightCommentId, setLocalHighlightCommentId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [mutuals, setMutuals] = useState<string[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  const creatorRef = useRef<HTMLDivElement>(null);
  const thoughtsScrollRef = useRef<HTMLDivElement>(null);
  const mediaScrollRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);

  // Handle deep linking highlights
  useEffect(() => {
    if (highlightPostId && !loading && posts.length > 0) {
        const targetPost = posts.find(p => p.id === highlightPostId);
        if (targetPost) {
            if (!targetPost.mediaUrl) setActiveSubFeed('thoughts');
            else setActiveSubFeed('for_you');

            setTimeout(() => {
                const el = document.getElementById(`post-${highlightPostId}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    if (highlightCommentId) {
                        openComments(highlightPostId, highlightCommentId);
                    }
                    onClearHighlight?.();
                }
            }, 800);
        }
    }
  }, [highlightPostId, loading, posts]);

  // Function to open comments and highlight if needed
  const openComments = (postId: string, commentId?: string) => {
    setActiveCommentPost(postId);
    if (commentId) setLocalHighlightCommentId(commentId);
    else setLocalHighlightCommentId(null);
  };

  useEffect(() => {
    // Listen to real-time posts and echos
    const qPosts = query(collection(db, "posts"), orderBy("timestamp", "desc"));
    const qEchoes = query(collection(db, "echoes"), orderBy("timestamp", "desc"), limit(50));

    let allOriginalPosts: Post[] = [];
    let allEchoEntries: any[] = [];

    const combineAndSet = () => {
        const echoesAsPosts: Post[] = allEchoEntries.map(echo => {
            const original = allOriginalPosts.find(p => p.id === echo.originalPostId);
            if (!original) return null;
            return {
                ...original,
                id: `${echo.id}_echo`,
                originalPostId: echo.originalPostId,
                isEcho: true,
                echoedBy: echo.userId,
                echoedByNickname: echo.userNickname,
                timestamp: echo.timestamp
            };
        }).filter(Boolean) as Post[];

        const combined = [...allOriginalPosts, ...echoesAsPosts].sort((a, b) => {
            const timeA = a.timestamp?.toDate?.() || new Date(a.timestamp);
            const timeB = b.timestamp?.toDate?.() || new Date(b.timestamp);
            return timeB - timeA;
        });

        setPosts(combined);
        setLoading(false);
    };

    const unsubPosts = onSnapshot(qPosts, (snap) => {
      allOriginalPosts = snap.docs.map(d => ({ id: d.id, ...d.data() } as Post));
      combineAndSet();
    });

    const unsubEchoes = onSnapshot(qEchoes, (snap) => {
      allEchoEntries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      combineAndSet();
    });

    const fetchMutuals = async () => {
        const followingQuery = query(collection(db, "follows"), where("followerId", "==", user.uid));
        const followersQuery = query(collection(db, "follows"), where("followedId", "==", user.uid));
        const [followingSnap, followersSnap] = await Promise.all([getDocs(followingQuery), getDocs(followersQuery)]);
        const followingIds = new Set(followingSnap.docs.map(d => d.data().followedId));
        const followerIds = followersSnap.docs.map(d => d.data().followerId);
        const mutualList = followerIds.filter(id => followingIds.has(id));
        setMutuals(mutualList);
    };
    fetchMutuals();

    return () => { unsubPosts(); unsubEchoes(); };
  }, [user.uid]);

  // Scroll visibility logic for "Back to Top"
  useEffect(() => {
    const handleScroll = () => {
        const ref = activeSubFeed === 'thoughts' ? thoughtsScrollRef : mediaScrollRef;
        if (ref.current) {
            const currentScrollY = ref.current.scrollTop;
            if (currentScrollY > 500) {
                setShowScrollTop(true);
            } else {
                setShowScrollTop(false);
            }
            lastScrollY.current = currentScrollY;
        }
    };

    const currentRef = activeSubFeed === 'thoughts' ? thoughtsScrollRef.current : mediaScrollRef.current;
    if (currentRef) {
        currentRef.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
    }
    return () => {
        if (currentRef) currentRef.removeEventListener('scroll', handleScroll);
    };
  }, [activeSubFeed, loading]);

  const scrollToTop = () => {
      const ref = activeSubFeed === 'thoughts' ? thoughtsScrollRef : mediaScrollRef;
      if (ref.current) {
          ref.current.scrollTo({ top: 0, behavior: 'smooth' });
          toast.success("Feed refreshed!", { duration: 800 });
      }
  };

  const mediaPosts = posts.filter(p => !!p.mediaUrl);
  const friendsPosts = mediaPosts.filter(p => mutuals.includes(p.userId) || p.userId === user.uid);
  const thoughtPosts = posts.filter(p => !p.mediaUrl);

  if (loading) return <div className="flex flex-col items-center justify-center h-full gap-4 bg-black text-white"><Loader2 className="w-10 h-10 animate-spin text-pink-500" /><p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500">Initializing Ecosystem</p></div>;

  return (
    <div className="flex-1 flex flex-col bg-black relative no-scrollbar overflow-hidden h-full">
      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none !important; } 
        .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }
        * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
        *::-webkit-scrollbar { display: none !important; }
      `}} />
      
      <div className="absolute top-0 left-0 right-0 z-40 flex items-center justify-center gap-6 h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="flex gap-6 pointer-events-auto">
            <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setActiveSubFeed('for_you'); }} className={cn("text-xs font-black uppercase tracking-[0.2rem] transition-all pb-1", activeSubFeed === 'for_you' ? "text-white border-b-2 border-pink-500" : "text-white/40 hover:text-white/60")}>For You</button>
            <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setActiveSubFeed('friends'); }} className={cn("text-xs font-black uppercase tracking-[0.2rem] transition-all pb-1", activeSubFeed === 'friends' ? "text-white border-b-2 border-pink-500" : "text-white/40 hover:text-white/60")}>Friends</button>
            <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setActiveSubFeed('thoughts'); }} className={cn("text-xs font-black uppercase tracking-[0.2rem] transition-all pb-1", activeSubFeed === 'thoughts' ? "text-white border-b-2 border-pink-500" : "text-white/40 hover:text-white/60")}>Thoughts</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative overflow-hidden no-scrollbar">
        <AnimatePresence mode="wait">
            {activeSubFeed === 'thoughts' ? (
                <motion.div 
                    key="thoughts" 
                    ref={thoughtsScrollRef}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
                    className="absolute inset-0 overflow-y-auto p-4 space-y-6 pb-40 no-scrollbar pt-20"
                >
                    <div ref={creatorRef}>
                        <Card className="bg-zinc-950 border border-white/10 p-6 rounded-3xl mb-8 shadow-xl">
                            <PostCreator user={user} onPostCreated={() => {}} />
                        </Card>
                    </div>
                    <div className="max-w-2xl mx-auto space-y-8 relative">
                        {thoughtPosts.length === 0 ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 opacity-50 space-y-4 mt-12 text-white">
                                <TrendingUp className="w-16 h-16" />
                                <p className="text-xs font-black uppercase tracking-widest">No thoughts yet</p>
                            </div>
                        ) : (
                            thoughtPosts.map(p => <ThoughtsPost key={p.id} post={p} user={user} onOpenComments={openComments} onUserClick={onUserClick} />)
                        )}
                    </div>
                </motion.div>
            ) : activeSubFeed === 'friends' ? (
                <motion.div 
                    key="friends" 
                    ref={mediaScrollRef}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
                    className="absolute inset-0 bg-black flex flex-col no-scrollbar overflow-y-scroll snap-y snap-mandatory"
                >
                    {friendsPosts.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 opacity-50 space-y-4 mt-12 text-white">
                            <FriendsIcon className="w-16 h-16" />
                            <p className="text-xs font-black uppercase tracking-widest">Follow more users to see their posts</p>
                        </div>
                    ) : (
                        friendsPosts.map(p => <MediaPost key={p.id} post={p} user={user} onOpenComments={openComments} onUserClick={onUserClick} />)
                    )}
                </motion.div>
            ) : (
                <motion.div 
                    key="foryou" 
                    ref={mediaScrollRef}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
                    className="absolute inset-0 bg-black flex flex-col no-scrollbar overflow-y-scroll snap-y snap-mandatory"
                >
                    {mediaPosts.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 opacity-50 space-y-4 mt-12 text-white">
                            <Music2 className="w-16 h-16" />
                            <p className="text-xs font-black uppercase tracking-widest">No media posts yet</p>
                        </div>
                    ) : (
                        mediaPosts.map(p => <MediaPost key={p.id} post={p} user={user} onOpenComments={openComments} onUserClick={onUserClick} />)
                    )}
                </motion.div>
            )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showScrollTop && (
            <motion.button
                initial={{ scale: 0, opacity: 0, y: 50 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0, opacity: 0, y: 50 }}
                onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); scrollToTop(); }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-pink-600 hover:bg-pink-500 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 z-[60] active:scale-95 transition-all border border-white/20"
            >
                <ChevronUp className="w-5 h-5" />
                <span className="text-[10px] font-black uppercase tracking-widest">New Posts</span>
            </motion.button>
        )}
      </AnimatePresence>

      <div className="fixed bottom-0 left-0 right-0 h-16 bg-black/90 backdrop-blur-xl border-t border-white/5 flex items-center justify-around px-4 z-50">
        <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setActiveSubFeed('for_you'); }} className={cn("flex flex-col items-center gap-1 transition-all", activeSubFeed === 'for_you' ? "text-white" : "text-gray-600")}><Home className="w-6 h-6" /><span className="text-[8px] font-black uppercase tracking-widest">Home</span></button>
        <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setActiveSubFeed('friends'); }} className={cn("flex flex-col items-center gap-1 transition-all", activeSubFeed === 'friends' ? "text-white" : "text-gray-600")}><FriendsIcon className="w-6 h-6" /><span className="text-[8px] font-black uppercase tracking-widest">Friends</span></button>
        <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setIsCreateOpen(true); }} className="flex items-center justify-center w-12 h-9 bg-white rounded-lg relative overflow-hidden active:scale-95 transition-transform"><div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-white to-pink-500 p-[2px] rounded-lg"><div className="w-full h-full bg-black rounded-lg flex items-center justify-center"><Plus className="w-6 h-6 text-white" /></div></div></button>
        <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); onTabChange('chat'); }} className="flex flex-col items-center gap-1 text-gray-600 hover:text-white"><MessageSquare className="w-6 h-6" /><span className="text-[8px] font-black uppercase tracking-widest">Inbox</span></button>
        <button onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); onUserClick(user.uid); }} className="flex flex-col items-center gap-1 text-gray-600 hover:text-white"><UserCircle className="w-6 h-6" /><span className="text-[8px] font-black uppercase tracking-widest">Profile</span></button>
      </div>

      <Drawer open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DrawerContent className="bg-zinc-950 border-none px-6 pb-12">
            <DrawerHeader className="px-0 text-white"><DrawerTitle className="text-xl font-black uppercase italic text-white">Upload Media</DrawerTitle><DrawerDescription className="text-gray-500 text-[10px] font-bold uppercase">Share high-impact photos or videos</DrawerDescription></DrawerHeader>
            <div className="py-4"><MediaCreator user={user} onPostCreated={() => setIsCreateOpen(false)} onClose={() => setIsCreateOpen(false)} /></div>
        </DrawerContent>
      </Drawer>

      <Drawer open={!!activeCommentPost} onOpenChange={(o) => !o && setActiveCommentPost(null)}>
        <DrawerContent className="h-[80vh] border-none bg-transparent">
            <DrawerHeader className="sr-only"><DrawerTitle>Comments</DrawerTitle><DrawerDescription>Post discussion</DrawerDescription></DrawerHeader>
            {activeCommentPost && (
              <PostComments 
                postId={activeCommentPost} 
                user={user} 
                onClose={() => setActiveCommentPost(null)} 
                onUserClick={onUserClick}
                highlightCommentId={localHighlightCommentId}
              />
            )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
