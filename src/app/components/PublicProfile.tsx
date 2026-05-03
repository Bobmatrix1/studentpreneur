import { useState, useEffect, useMemo } from 'react';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, deleteDoc, arrayUnion, arrayRemove, updateDoc, setDoc, serverTimestamp, increment, addDoc, writeBatch, runTransaction } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
    ArrowLeft, MoreHorizontal, Trash2, Heart, MessageCircle, Share2, 
    Eye, User, Trophy, TrendingUp, Zap, Calendar, Pin, PinOff, 
    MessageSquare, Star, UserMinus, UserCheck, Gift, Repeat 
} from 'lucide-react';
import { 
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import VerifiedBadge from './VerifiedBadge';
import { cn, formatCount } from './ui/utils';
import PostComments from './PostComments';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from './ui/drawer';
import GiftPanel from './GiftPanel';
import { GIFTS } from '../../utils/gifts';

interface PublicProfileProps {
  userId: string;
  currentUser: any;
  onClose: () => void;
  onUserClick: (userId: string) => void;
  onMessage: (userId: string) => void;
  onOpenComments: (postId: string) => void;
}

export default function PublicProfile({ userId, currentUser, onClose, onUserClick, onMessage, onOpenComments }: PublicProfileProps) {
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [echoedPosts, setEchoedPosts] = useState<any[]>([]);
  const [likedPosts, setLikedPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('thoughts');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followsMe, setFollowsMe] = useState(false);
  const [activeCommentPost, setActiveCommentPost] = useState<string | null>(null);

  const isOwner = currentUser?.uid === userId;
  const isMutual = isFollowing && followsMe;

  useEffect(() => {
    // 1. Fetch User Profile
    const unsubProfile = onSnapshot(doc(db, "users", userId), (docSnap) => {
      if (docSnap.exists()) {
        setProfile({ id: docSnap.id, ...docSnap.data() });
      }
      setLoading(false);
    });

    // 2. Fetch User's Posts
    const qPosts = query(
      collection(db, "posts"), 
      where("userId", "==", userId),
      orderBy("timestamp", "desc")
    );
    const unsubPosts = onSnapshot(qPosts, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // 3. Fetch Echoed Posts
    const qEchoes = query(
        collection(db, "echoes"),
        where("userId", "==", userId),
        orderBy("timestamp", "desc")
    );
    
    let allEchoEntries: any[] = [];
    const unsubEchoes = onSnapshot(qEchoes, async (snap) => {
        allEchoEntries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        // Fetch full post objects for echos
        const postsRef = collection(db, "posts");
        const fullEchoPosts = await Promise.all(allEchoEntries.map(async (echo) => {
            const pDoc = await getDoc(doc(postsRef, echo.originalPostId));
            if (pDoc.exists()) {
                return {
                    ...pDoc.data(),
                    id: `${echo.id}_echo`,
                    originalPostId: echo.originalPostId,
                    isEcho: true,
                    echoedByNickname: echo.userNickname,
                    timestamp: echo.timestamp
                };
            }
            return null;
        }));
        setEchoedPosts(fullEchoPosts.filter(Boolean));
    });

    // 4. Fetch Liked Posts
    const qLiked = query(
      collection(db, "posts"),
      where("likedBy", "array-contains", userId),
      orderBy("timestamp", "desc")
    );
    const unsubLiked = onSnapshot(qLiked, (snap) => {
      setLikedPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // 5. Check If I follow them
    const unsubFollow = onSnapshot(doc(db, "follows", `${currentUser.uid}_${userId}`), (doc) => {
        setIsFollowing(doc.exists());
    });

    // 6. Check If they follow me
    const unsubFollowsMe = onSnapshot(doc(db, "follows", `${userId}_${currentUser.uid}`), (doc) => {
        setFollowsMe(doc.exists());
    });

    return () => {
      unsubProfile();
      unsubPosts();
      unsubEchoes();
      unsubLiked();
      unsubFollow();
      unsubFollowsMe();
    };
  }, [userId, currentUser.uid]);

  const handleFollow = async () => {
    if (isOwner) return;
    const followId = `${currentUser.uid}_${userId}`;
    const followRef = doc(db, "follows", followId);
    const targetUserRef = doc(db, "users", userId);
    const currentUserRef = doc(db, "users", currentUser.uid);

    try {
        const batch = writeBatch(db);

        if (isFollowing) {
            batch.delete(followRef);
            batch.update(targetUserRef, { followersCount: increment(-1) });
            batch.update(currentUserRef, { followingCount: increment(-1) });
        } else {
            batch.set(followRef, {
                followerId: currentUser.uid,
                followedId: userId,
                timestamp: serverTimestamp()
            });
            batch.update(targetUserRef, { followersCount: increment(1) });
            batch.update(currentUserRef, { followingCount: increment(1) });

            // Notify target
            const notifRef = doc(collection(db, "notifications"));
            batch.set(notifRef, {
                userId: userId,
                type: 'new_follower',
                title: 'New Follower! 👤',
                message: `${currentUser.name} started following you.`,
                fromUser: currentUser.uid,
                timestamp: new Date().toISOString(),
                read: false
            });
        }
        await batch.commit();
    } catch (e) {
        console.error("Follow Error:", e);
        toast.error("Action failed.");
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?ref=${userId}`;
    if (navigator.share) {
        await navigator.share({ title: `${profile.name}'s Profile`, url: shareUrl });
    } else {
        navigator.clipboard.writeText(shareUrl);
        toast.success("Profile link copied!");
    }
  };

  const handlePinPost = async (postId: string, isCurrentlyPinned: boolean) => {
    const userRef = doc(db, "users", currentUser.uid);
    const currentPinned = profile.pinnedMedia || [];
    
    if (!isCurrentlyPinned && currentPinned.length >= 3) {
        toast.error("You can only pin up to 3 items.");
        return;
    }

    try {
        await updateDoc(userRef, {
            pinnedMedia: isCurrentlyPinned ? arrayRemove(postId) : arrayUnion(postId)
        });
        toast.success(isCurrentlyPinned ? "Post unpinned" : "Post pinned to top!");
    } catch (e) {
        toast.error("Failed to pin post");
    }
  };

  // Filtering Logic
  const thoughts = posts.filter(p => !p.mediaUrl);
  const mediaPosts = useMemo(() => {
    const allMedia = posts.filter(p => p.mediaUrl);
    const pinnedIds = profile?.pinnedMedia || [];
    
    const pinned = allMedia.filter(p => pinnedIds.includes(p.id));
    const unpinned = allMedia.filter(p => !pinnedIds.includes(p.id));
    
    return [...pinned, ...unpinned];
  }, [posts, profile?.pinnedMedia]);

  if (loading) return null;

  return (
    <motion.div 
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      className="fixed inset-0 bg-black z-50 overflow-y-auto pb-32 no-scrollbar"
    >
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; } .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }`}} />
      
      {/* Navbar */}
      <div className="sticky top-0 z-30 bg-black/80 backdrop-blur-md border-b border-white/5 p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
            <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-white transition-colors">
                <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
                <h2 className="text-sm font-black uppercase tracking-widest text-white">{profile.name}</h2>
                <VerifiedBadge user={profile} size={14} />
            </div>
        </div>
        <button onClick={handleShare} className="p-2 rounded-full text-white hover:bg-white/10 transition-colors">
            <Share2 className="w-5 h-5" />
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="p-6 text-center space-y-6">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-white/5 overflow-hidden bg-zinc-800 shadow-2xl mx-auto relative">
            {profile.profileUrl ? <img src={profile.profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl">👤</div>}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-black text-white flex items-center justify-center gap-2">
                {profile.name}
                <VerifiedBadge user={profile} size={20} />
            </h1>
            <p className="text-gray-400 font-medium text-sm">@{profile.nickname || profile.name.toLowerCase().replace(/\s/g, '')}</p>
          </div>

          <div className="flex justify-center items-center gap-8 py-4">
            <div className="text-center">
              <p className="text-lg font-black text-white">{formatCount(profile.followingCount || 0)}</p>
              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Following</p>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-center">
              <p className="text-lg font-black text-white">{formatCount(profile.followersCount || 0)}</p>
              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Followers</p>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-center">
              <p className="text-lg font-black text-white">{formatCount(profile.totalLikes || 0)}</p>
              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Likes</p>
            </div>
          </div>

                    <div className="flex justify-center gap-3">
                        {!isOwner && (
                            <>
                                <div className="flex items-center gap-2">
                                    {isFollowing ? (
                                        <div className="flex items-center gap-2 animate-in fade-in zoom-in-95 duration-300">
                                            <Button 
                                                disabled
                                                className="h-10 w-32 bg-zinc-900 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest rounded-xl cursor-default opacity-100 shadow-xl flex items-center justify-center"
                                            >
                                                <UserCheck className="w-4 h-4 mr-2 text-pink-500" />
                                                Following
                                            </Button>
                                            <Button 
                                                onClick={handleFollow}
                                                className="h-10 w-10 bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white hover:bg-red-600/20 hover:border-red-500/50 transition-all rounded-xl shadow-xl flex items-center justify-center p-0"
                                            >
                                                <UserMinus className="w-5 h-5" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button 
                                            onClick={handleFollow}
                                            className="h-10 w-40 bg-pink-600 hover:bg-pink-500 text-white font-black uppercase text-xs tracking-widest transition-all rounded-xl shadow-xl shadow-pink-600/20"
                                        >
                                            {isMutual ? 'Mutual Follow' : followsMe ? 'Follow Back' : 'Follow'}
                                        </Button>
                                    )}
                                </div>

                                {isMutual && (
                                    <Button 
                                        variant="outline" 
                                        onClick={() => onMessage(userId)}
                                        className="h-10 border-white/10 hover:bg-white/5 font-black uppercase text-[10px] tracking-widest px-6 rounded-xl animate-in slide-in-from-left-2"
                                    >
                                        <MessageSquare className="w-3.5 h-3.5 mr-2" /> Message
                                    </Button>
                                )}
                            </>
                        )}
                    </div>

          <div className="space-y-3 px-4">
            <p className="text-gray-300 text-sm leading-relaxed max-w-sm mx-auto italic">"{profile.bio || 'No bio yet.'}"</p>
            {profile.institution && (
                <div className="px-4 py-1.5 rounded-full bg-pink-600/10 border border-pink-500/20 text-[10px] font-black text-pink-500 uppercase tracking-widest inline-flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5" />
                    {profile.institution}
                </div>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-4">
          <TabsList className="w-full bg-transparent border-b border-white/5 rounded-none p-0 h-14">
            {['thoughts', 'media', 'echoes', 'likes'].map((t) => (
                <TabsTrigger 
                    key={t} value={t} 
                    className="flex-1 h-full data-[state=active]:bg-transparent data-[state=active]:text-white relative rounded-none font-black text-[10px] uppercase tracking-widest text-gray-400 transition-all"
                >
                    {t}
                    {activeTab === t && (
                        <motion.div layoutId="profileTab" className="absolute bottom-0 left-6 right-6 h-1 bg-pink-500 rounded-full" />
                    )}
                </TabsTrigger>
            ))}
          </TabsList>

          <div className="p-4 space-y-4 text-white">
            {activeTab === 'thoughts' && (
                thoughts.length === 0 ? <EmptyState icon={<TrendingUp />} text="NO THOUGHTS YET" /> :
                thoughts.map(p => (
                    <ProfilePost 
                        key={p.id} post={p} currentUser={currentUser} 
                        onOpenComments={setActiveCommentPost} profile={profile}
                        isPinned={profile.pinnedMedia?.includes(p.id)}
                        onPin={isOwner ? () => handlePinPost(p.id, profile.pinnedMedia?.includes(p.id)) : undefined}
                    />
                ))
            )}
            {activeTab === 'media' && (
                mediaPosts.length === 0 ? <EmptyState icon={<Star className="w-12 h-12" />} text="NO MEDIA YET" /> :
                mediaPosts.map(p => (
                    <ProfilePost 
                        key={p.id} post={p} currentUser={currentUser} 
                        onOpenComments={setActiveCommentPost} profile={profile}
                        isPinned={profile.pinnedMedia?.includes(p.id)}
                        onPin={isOwner ? () => handlePinPost(p.id, profile.pinnedMedia?.includes(p.id)) : undefined}
                    />
                ))
            )}
            {activeTab === 'echoes' && (
                echoedPosts.length === 0 ? <EmptyState icon={<Repeat className="w-12 h-12" />} text="NO ECHOS YET" /> :
                echoedPosts.map(p => (
                    <ProfilePost 
                        key={p.id} post={p} currentUser={currentUser} 
                        onOpenComments={setActiveCommentPost} profile={profile}
                    />
                ))
            )}
            {activeTab === 'likes' && (
                likedPosts.length === 0 ? <EmptyState icon={<Heart />} text="NO LIKED POSTS" /> :
                likedPosts.map(p => <ProfilePost key={p.id} post={p} currentUser={currentUser} onOpenComments={setActiveCommentPost} profile={profile} />)
            )}
          </div>
        </Tabs>
      </div>

      <Drawer open={!!activeCommentPost} onOpenChange={(open) => !open && setActiveCommentPost(null)}>
        <DrawerContent className="h-[70vh] border-none bg-transparent">
            <DrawerTitle className="sr-only">Comments</DrawerTitle>
            <DrawerDescription className="sr-only">Post interaction section</DrawerDescription>
            {activeCommentPost && (
                <PostComments 
                    postId={activeCommentPost} 
                    user={currentUser} 
                    onClose={() => setActiveCommentPost(null)} 
                    onUserClick={(uid) => {
                        setActiveCommentPost(null);
                        onUserClick(uid);
                    }}
                />
            )}
        </DrawerContent>
      </Drawer>
    </motion.div>
  );
}

function EmptyState({ icon, text }: { icon: any, text: string }) {
    return (
        <div className="text-center py-20 bg-zinc-900/20 rounded-3xl border border-dashed border-white/5">
            <div className="text-zinc-800 w-12 h-12 mx-auto mb-4">{icon}</div>
            <p className="text-gray-500 font-black uppercase text-[10px] tracking-widest">{text}</p>
        </div>
    );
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

function ProfilePost({ post, currentUser, onOpenComments, profile, isPinned, onPin }: { post: any, currentUser: any, onOpenComments: (id: string) => void, profile: any, isPinned?: boolean, onPin?: () => void }) {
    const isLiked = post.likedBy?.includes(currentUser.uid);
    const isOwner = currentUser.uid === post.userId;
    const [isGiftOpen, setIsGiftOpen] = useState(false);
    const [hasEchoed, setHasEchoed] = useState(false);

    useEffect(() => {
        const unsub = onSnapshot(doc(db, "echoes", `${currentUser.uid}_${post.originalPostId || post.id}`), (doc) => setHasEchoed(doc.exists()));
        return () => unsub();
    }, [post.id, currentUser.uid, post.originalPostId]);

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

    const handleLike = async () => {
        const postRef = doc(db, "posts", post.originalPostId || post.id);
        const authorRef = doc(db, "users", post.userId);
        const userRef = doc(db, "users", currentUser.uid);
        if (isLiked) {
            await updateDoc(postRef, { likedBy: arrayRemove(currentUser.uid) });
            await updateDoc(authorRef, { totalLikes: increment(-1) });
        } else {
            await updateDoc(postRef, { likedBy: arrayUnion(currentUser.uid) });
            await updateDoc(authorRef, { totalLikes: increment(1) });
            if (currentUser.uid !== post.userId) {
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(1),
                    likesGiven: increment(1)
                });
            }
        }
    };

    const handleEcho = async () => {
        const targetId = post.originalPostId || post.id;
        if (currentUser.uid === post.userId) return;
        
        const echoId = `${currentUser.uid}_${targetId}`;
        const echoRef = doc(db, "echoes", echoId);
        const postRef = doc(db, "posts", targetId);
        const userRef = doc(db, "users", currentUser.uid);

        try {
            await runTransaction(db, async (transaction) => {
                const echoSnap = await transaction.get(echoRef);
                if (echoSnap.exists()) {
                    transaction.delete(echoRef);
                    transaction.update(postRef, { echoesCount: increment(-1) });
                } else {
                    transaction.set(echoRef, {
                        userId: currentUser.uid,
                        userName: currentUser.name,
                        userNickname: currentUser.nickname || currentUser.name.replace(/\s+/g, '').toLowerCase(),
                        originalPostId: targetId,
                        timestamp: serverTimestamp()
                    });
                    transaction.update(postRef, { echoesCount: increment(1) });
                    transaction.update(userRef, { 
                        engagementCountWeekly: increment(1),
                        echoesGiven: increment(1)
                    });
                    
                    // Notify author
                    const notifRef = doc(collection(db, "notifications"));
                    transaction.set(notifRef, {
                        userId: post.userId,
                        type: 'echo',
                        title: 'Echoed your post! 🔁',
                        message: `${currentUser.name} echoed your post.`,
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
        const shareText = `Check out this post by @${post.userNickname || post.userName?.replace(/\s+/g, '').toLowerCase()} on StudentPreneur:\n\n"${post.content.substring(0, 100)}${post.content.length > 100 ? '...' : ''}"\n\nJoin the ecosystem to view!`;
        
        try {
            if (navigator.share) {
                await navigator.share({ title: 'StudentPreneur Post', text: shareText, url: shareUrl });
            } else {
                navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`);
                toast.success("Link copied!");
            }

            // Update stats
            const postRef = doc(db, "posts", targetId);
            const userRef = doc(db, "users", currentUser.uid);
            
            // Visual increment EVERY time
            await updateDoc(postRef, { shares: increment(1) });

            // Anti-Cheat: Only award impact once per user per post
            if (!post.sharedBy?.includes(currentUser.uid)) {
                await updateDoc(postRef, { 
                    sharedBy: arrayUnion(currentUser.uid)
                });
                await updateDoc(userRef, { 
                    engagementCountWeekly: increment(1),
                    sharesGiven: increment(1)
                });
            }
        } catch (e) {
            console.error("Share error:", e);
        }
    };

    return (
        <Card className="bg-zinc-900/50 border-white/5 overflow-hidden shadow-xl group text-white">
            {post.isEcho && (
                <div className="bg-pink-600/5 px-4 py-2 border-b border-pink-500/10 flex items-center gap-2">
                    <Repeat className="w-3.5 h-3.5 text-pink-500" />
                    <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">
                        @{post.echoedByNickname} Echoed
                    </span>
                </div>
            )}
            {isPinned && !post.isEcho && (
                <div className="bg-pink-600/10 px-4 py-1.5 flex items-center justify-between border-b border-pink-500/10">
                    <div className="flex items-center gap-2">
                        <Pin className="w-3 h-3 text-pink-500 fill-current" />
                        <span className="text-[8px] font-black text-pink-500 uppercase tracking-widest">Pinned Post</span>
                    </div>
                </div>
            )}
            <div className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-zinc-800 overflow-hidden border border-white/5 flex items-center justify-center">
                            {post.userAvatar ? (
                                post.userAvatar.length === 1 ? <span className="font-bold text-white text-xs">{post.userAvatar}</span> : <img src={post.userAvatar} className="w-full h-full object-cover" />
                            ) : <User className="w-4 h-4 text-gray-500" />}
                        </div>
                        <div className="text-left">
                            <div className="flex items-center gap-1.5">
                                <p className="text-xs font-black text-white">@{post.userNickname || post.userName?.replace(/\s/g, '').toLowerCase()}</p>
                                <VerifiedBadge user={post} size={12} />
                            </div>
                            <p className="text-[9px] text-gray-500 font-bold uppercase tracking-tighter">{getTime()}</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                        {isOwner && !post.isEcho ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-white hover:bg-white/5 rounded-full">
                                        <MoreHorizontal className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-zinc-900 border-white/10 text-white w-40">
                                    {onPin && (
                                        <DropdownMenuItem onClick={onPin} className="focus:bg-white/5 cursor-pointer gap-2 text-xs font-bold uppercase">
                                            {isPinned ? <PinOff className="w-4 h-4 text-gray-400" /> : <Pin className="w-4 h-4 text-pink-500" />}
                                            {isPinned ? 'Unpin' : 'Pin to Top'}
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={handleShare} className="focus:bg-white/5 cursor-pointer gap-2 text-xs font-bold uppercase">
                                        <Share2 className="w-4 h-4 text-blue-400" />
                                        Share Post ({formatCount(post.shares || 0)})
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

                <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap text-left">{post.content}</p>

                <PostGifts gifts={post.receivedGifts} />

                {post.mediaUrl && (
                    <div className="rounded-2xl border border-white/10 overflow-hidden bg-black aspect-square max-h-[400px]">
                        <img src={post.mediaUrl} className="w-full h-full object-contain" />
                    </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <div className="flex items-center gap-6">
                        <button 
                            onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleLike(); }} 
                            className={cn("flex items-center gap-1.5 transition-all group", isLiked ? "text-pink-500" : "text-gray-500 hover:text-pink-400")}
                        >
                            <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
                            <span className="text-[10px] font-black">{formatCount(post.likedBy?.length || 0)}</span>
                        </button>
                        <button 
                            onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); onOpenComments(post.originalPostId || post.id); }} 
                            className="flex items-center gap-1.5 text-gray-500 hover:text-blue-400 transition-colors"
                        >
                            <MessageCircle className="w-4 h-4" />
                            <span className="text-[10px] font-black">{formatCount(post.comments || 0)}</span>
                        </button>
                        <button 
                            onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); handleEcho(); }} 
                            className={cn("flex items-center gap-1.5 transition-all text-gray-500 hover:text-white", hasEchoed && "text-pink-500")}
                        >
                            <Repeat className="w-4 h-4" />
                            <span className="text-[10px] font-black">{formatCount(post.echoesCount || 0)}</span>
                        </button>
                        {!isOwner && (
                            <button 
                                onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); setIsGiftOpen(true); }} 
                                className="flex items-center gap-1.5 text-pink-500/60 hover:text-pink-500 transition-colors group"
                            >
                                <Gift className="w-4 h-4 transition-transform group-hover:scale-110" />
                                <span className="text-[10px] font-black uppercase tracking-tighter">Gift</span>
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-700">
                        <Eye className="w-3.5 h-3.5" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">{formatCount(post.viewedBy?.length || 0)}</span>
                    </div>
                </div>
            </div>

            <Drawer open={isGiftOpen} onOpenChange={setIsGiftOpen}>
                <DrawerContent className="bg-transparent border-none">
                    <DrawerHeader className="sr-only">
                        <DrawerTitle>Send a Gift</DrawerTitle>
                        <DrawerDescription>Support this builder with SP Tokens</DrawerDescription>
                    </DrawerHeader>
                    <GiftPanel postId={post.originalPostId || post.id} recipientId={post.userId} currentUser={currentUser} onClose={() => setIsGiftOpen(false)} />
                </DrawerContent>
            </Drawer>
        </Card>
    );
}
