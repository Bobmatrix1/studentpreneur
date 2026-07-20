import { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment, deleteDoc, getDoc, writeBatch, arrayUnion, arrayRemove, getDocs, limit } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Loader2, Send, Trash2, X, MessageSquare, Heart, Play, MoreHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import VerifiedBadge from './VerifiedBadge';
import { cn, formatCount } from './ui/utils';
import { formatDistanceToNow } from 'date-fns';
import MentionText from './MentionText';
import UserMentionSelector from './UserMentionSelector';

interface PostCommentsProps {
  postId: string;
  user: any;
  onClose: () => void;
  onUserClick?: (uid: string) => void;
  highlightCommentId?: string | null;
}

export default function PostComments({ postId, user, onClose, onUserClick, highlightCommentId }: PostCommentsProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [totalComments, setTotalComments] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [mentionSearch, setMentionSearch] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Real-time listener for total post comments
    const postRef = doc(db, "posts", postId);
    const unsubPost = onSnapshot(postRef, (snap) => {
        if (snap.exists()) {
            setTotalComments(snap.data().comments || 0);
        }
    });

    const q = query(collection(db, "posts", postId, "comments"), orderBy("timestamp", "asc"));
    const unsubComments = onSnapshot(q, (commentsSnap) => {
      const allComments = commentsSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));
      
      const mainComments = allComments.filter((c: any) => !c.parentId);
      
      const threaded = mainComments.map((main: any) => {
        const findDescendants = (parentId: string): any[] => {
            const children = allComments.filter((c: any) => c.parentId === parentId)
                .sort((a: any, b: any) => {
                    const timeA = a.timestamp?.seconds || (a.timestamp ? new Date(a.timestamp).getTime() / 1000 : 0);
                    const timeB = b.timestamp?.seconds || (b.timestamp ? new Date(b.timestamp).getTime() / 1000 : 0);
                    return timeA - timeB;
                });
            
            let descendants: any[] = [];
            children.forEach(child => {
                descendants.push(child);
                descendants.push(...findDescendants(child.id));
            });
            return descendants;
        };

        return {
          ...main,
          replies: findDescendants(main.id)
        };
      });
      
      setComments(threaded);
      setLoading(false);

      // Handle highlighting
      if (highlightCommentId && !loading) {
          setTimeout(() => {
              const el = document.getElementById(`comment-${highlightCommentId}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 1000);
      }
    });

    return () => {
        unsubPost();
        unsubComments();
    };
  }, [postId, highlightCommentId, loading]);

  const handleMentionSelect = (selectedUser: any) => {
    const parts = newComment.split(' ');
    const tag = selectedUser.nickname || selectedUser.name.replace(/\s+/g, '').toLowerCase();
    parts[parts.length - 1] = `@${tag} `;
    setNewComment(parts.join(' '));
    setMentionSearch(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNewComment(val);

    const words = val.split(' ');
    const lastWord = words[words.length - 1];
    if (lastWord.startsWith('@')) {
        setMentionSearch(lastWord.substring(1));
    } else {
        setMentionSearch(null);
    }
  };

  const handleMentionNotification = async (text: string, commentId: string) => {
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
                title: 'You were tagged! 🏷️',
                message: `${user.name} mentioned you in a comment.`,
                postId: postId,
                commentId: commentId,
                timestamp: new Date().toISOString(),
                read: false
            });
        }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);
    const postRef = doc(db, "posts", postId);
    
    try {
      const commentData: any = {
        userId: user.uid,
        userName: user.name,
        userNickname: user.nickname || user.name.replace(/\s+/g, '').toLowerCase(),
        userAvatar: user.profileUrl || user.name.charAt(0),
        content: newComment.trim(),
        timestamp: serverTimestamp(),
        likedBy: [],
        likes: 0,
        isVerified: user.isVerified || false,
        role: user.role || 'student'
      };

      if (replyTo) {
        commentData.parentId = replyTo.id;
        commentData.repliedToId = replyTo.userId;
        commentData.repliedToName = replyTo.userName;
      }

      // Check for first comment impact
      const userCommentsQuery = query(
          collection(db, "posts", postId, "comments"),
          where("userId", "==", user.uid),
          limit(1)
      );
      const existingComments = await getDocs(userCommentsQuery);
      const isFirstComment = existingComments.empty;

      const batch = writeBatch(db);
      const newCommentRef = doc(collection(db, "posts", postId, "comments"));
      
      batch.set(newCommentRef, commentData);
      batch.update(postRef, { comments: increment(1) });

      if (isFirstComment) {
          batch.update(doc(db, "users", user.uid), { 
              engagementCountWeekly: increment(1),
              commentsGiven: increment(1)
          });
      } else {
          batch.update(doc(db, "users", user.uid), { 
              engagementCountWeekly: increment(1)
          });
      }

      await batch.commit();

      await handleMentionNotification(newComment.trim(), newCommentRef.id);

      const postSnap = await getDoc(postRef);
      if (postSnap.exists() && postSnap.data().userId !== user.uid) {
          await addDoc(collection(db, "notifications"), {
              userId: postSnap.data().userId,
              type: 'comment',
              title: replyTo ? 'New Reply! ↩️' : 'New Comment! 💬',
              message: replyTo ? `${user.name} replied to a comment on your post.` : `${user.name} commented on your post.`,
              postId: postId,
              timestamp: new Date().toISOString(),
              read: false
          });
      }

      setNewComment('');
      setMentionSearch(null);
      setReplyTo(null);
    } catch (error) {
      console.error("Comment submit error:", error);
      toast.error("Failed to post");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeComment = async (commentId: string, isLiked: boolean) => {
    const commentRef = doc(db, "posts", postId, "comments", commentId);
    await updateDoc(commentRef, {
      likedBy: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
      likes: increment(isLiked ? -1 : 1)
    });
  };

  const handleDelete = async (commentId: string) => {
    try {
      const allCommentsQuery = await getDocs(collection(db, "posts", postId, "comments"));
      const allComments: any[] = allCommentsQuery.docs.map(d => ({ id: d.id, ...d.data() }));
      const batch = writeBatch(db);
      
      const getDescendantIds = (parentId: string): string[] => {
        const children = allComments.filter((c: any) => c.parentId === parentId);
        let ids = children.map((c: any) => c.id);
        children.forEach((child: any) => {
          ids = [...ids, ...getDescendantIds(child.id)];
        });
        return ids;
      };

      const descendantIds = getDescendantIds(commentId);
      const idsToDelete = [commentId, ...descendantIds];
      
      // Impact logic: if the user deletes their own comment, check if they have any others left on this post
      const targetComment = allComments.find((c: any) => c.id === commentId);
      const uid = user?.uid;
      
      if (targetComment && targetComment.userId && uid && targetComment.userId === uid) {
          const userRemainingComments = allComments.filter((c: any) => c.userId === uid && !idsToDelete.includes(c.id));
          if (userRemainingComments.length === 0) {
              // Deduct impact points
              batch.update(doc(db, "users", uid), {
                  engagementCountWeekly: increment(-1),
                  commentsGiven: increment(-1)
              });
          } else {
              // Just decrement weekly count as they still have a "first comment" presence
              batch.update(doc(db, "users", uid), {
                  engagementCountWeekly: increment(-1)
              });
          }
      }
      
      let deletedCount = 0;

      // Only delete comments that either:
      // 1. Belong to the user
      // 2. The user is an admin
      // 3. The user owns the main post (checked via post snapshot in rules)
      // Since we can't easily check post ownership for every descendant in the batch without more rules,
      // we filter to only the user's own comments OR if they are the post owner (which we'll assume they know)
      
      const postSnap = await getDoc(doc(db, "posts", postId));
      const isPostOwner = postSnap.data()?.userId === user.uid;

      idsToDelete.forEach(id => {
        const commentData = allComments.find(c => c.id === id) as any;
        if (isPostOwner || user.role === 'admin' || commentData?.userId === user.uid) {
            batch.delete(doc(db, "posts", postId, "comments", id));
            deletedCount++;
        }
      });

      if (deletedCount > 0) {
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        const currentCount = postSnap.data()?.comments || 0;
        const newCount = Math.max(0, currentCount - deletedCount);
        
        batch.update(postRef, { 
            comments: newCount
        });
        await batch.commit();
        toast.success("Deleted");
      }
    } catch (error: any) {
      console.error("Error deleting:", error);
      toast.error("Error deleting", { description: error.message });
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 rounded-t-[2.5rem] border-t border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-pink-600 to-purple-600" />
        
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/40 backdrop-blur-xl">
            <div className="flex-1 text-center">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-400">
                    {formatCount(totalComments)} {totalComments === 1 ? 'Comment' : 'Comments'}
                </p>
            </div>
            <button onClick={onClose} className="absolute right-4 p-2 rounded-full hover:bg-white/10 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
            </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-8 no-scrollbar">
            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-pink-500" /></div>
            ) : comments.length === 0 ? (
                <div className="text-center py-20 opacity-20">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-widest">No conversation yet</p>
                </div>
            ) : (
                <AnimatePresence initial={false}>
                    {comments.map((comment) => (
                        <CommentThread 
                            key={comment.id}
                            comment={comment}
                            user={user}
                            onReply={setReplyTo}
                            onLike={handleLikeComment}
                            onDelete={handleDelete}
                            onUserClick={(uid: string) => { onClose(); onUserClick?.(uid); }}
                        />
                    ))}
                </AnimatePresence>
            )}
            <div ref={scrollRef} />
        </div>

        <div className="p-4 bg-black/90 backdrop-blur-2xl border-t border-white/5 pb-10 z-50">
            <AnimatePresence>
                {replyTo && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="flex items-center justify-between px-4 py-2 bg-pink-600/10 rounded-t-xl border-x border-t border-white/5">
                        <p className="text-[10px] font-black text-pink-500 uppercase tracking-widest">Replying to @{replyTo.userNickname || replyTo.userName}</p>
                        <button onClick={() => setReplyTo(null)} className="text-gray-500 hover:text-white"><X className="w-3 h-3" /></button>
                    </motion.div>
                )}
            </AnimatePresence>
            <div className="relative">
                <UserMentionSelector 
                    searchQuery={mentionSearch} 
                    onSelect={handleMentionSelect} 
                />
                <form onSubmit={handleSubmit} className="flex items-center gap-3 bg-zinc-900/50 rounded-full px-4 py-1 border border-white/5 focus-within:border-pink-500/50 transition-all">
                    <Avatar className="w-7 h-7 border border-white/10 shrink-0">
                        <AvatarImage src={user.profileUrl} />
                        <AvatarFallback className="bg-zinc-800 text-white text-[10px]">{user.name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <Input
                        value={newComment}
                        onChange={handleInputChange}
                        placeholder={replyTo ? "Write a reply..." : "Add comment..."}
                        className="bg-transparent border-none h-10 text-white placeholder:text-gray-600 focus-visible:ring-0 text-sm font-medium"
                    />
                    <button type="submit" disabled={!newComment.trim() || submitting} className="text-pink-500 font-black uppercase text-xs tracking-widest disabled:opacity-30">
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Post'}
                    </button>
                </form>
            </div>
        </div>
    </div>
  );
}

function CommentThread({ comment, user, onReply, onLike, onDelete, onUserClick }: any) {
    const [visibleReplies, setVisibleReplies] = useState(0);
    const hasReplies = comment.replies?.length > 0;
    const remainingCount = Math.max(0, comment.replies?.length - visibleReplies);

    const visibleItems = comment.replies.slice(0, visibleReplies);
    const groups: any[] = [];
    let currentGroup: any = null;

    visibleItems.forEach((item: any) => {
        if (item.parentId === comment.id) {
            if (currentGroup) groups.push(currentGroup);
            currentGroup = { parent: item, children: [] };
        } else {
            if (currentGroup) currentGroup.children.push(item);
            else groups.push({ parent: item, children: [] });
        }
    });
    if (currentGroup) groups.push(currentGroup);

    return (
        <div className="space-y-4">
            <CommentItem 
                comment={comment} 
                user={user} 
                onReply={onReply} 
                onLike={onLike} 
                onDelete={onDelete}
                onUserClick={onUserClick}
            />
            
            {hasReplies && (
                <div className="pl-12 space-y-4 mt-2">
                    {groups.map((group) => (
                        <div key={group.parent.id} className={cn(
                            "space-y-4 relative",
                            group.children.length > 0 && "before:absolute before:left-[17px] before:top-[16px] before:bottom-[15px] before:w-[1px] before:bg-zinc-800/30"
                        )}>
                            <CommentItem 
                                comment={group.parent} 
                                user={user} 
                                isReply 
                                mainCommentId={comment.id}
                                onReply={onReply}
                                onLike={onLike}
                                onDelete={onDelete}
                                onUserClick={onUserClick}
                            />
                            {group.children.map((child: any) => (
                                <CommentItem 
                                    key={child.id}
                                    comment={child} 
                                    user={user} 
                                    isReply 
                                    mainCommentId={comment.id}
                                    onReply={onReply}
                                    onLike={onLike}
                                    onDelete={onDelete}
                                    onUserClick={onUserClick}
                                />
                            ))}
                        </div>
                    ))}
                    
                    <div className="flex items-center gap-4">
                        {remainingCount > 0 && (
                            <button 
                                onClick={() => setVisibleReplies(prev => prev + 4)}
                                className="flex items-center gap-2 group transition-all"
                            >
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1 group-hover:text-white">
                                    View {remainingCount} {remainingCount === 1 ? 'reply' : 'replies'}
                                    <ChevronDown className="w-3 h-3 transition-transform group-hover:translate-y-0.5" />
                                </span>
                            </button>
                        )}
                        {visibleReplies > 0 && (
                            <button 
                                onClick={() => setVisibleReplies(0)}
                                className="flex items-center gap-2 group transition-all"
                            >
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1 group-hover:text-white">
                                    Hide
                                    <ChevronUp className="w-3 h-3 transition-transform group-hover:-translate-y-0.5" />
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function CommentItem({ comment, user, isReply = false, mainCommentId, onReply, onLike, onDelete, onUserClick }: any) {
    const isLiked = comment.likedBy?.includes(user.uid);
    const isLevel2Plus = isReply && comment.parentId !== mainCommentId;
    
    const getTime = () => {
        if (!comment.timestamp) return 'Just now';
        try {
            const date = comment.timestamp.toDate ? comment.timestamp.toDate() : new Date(comment.timestamp);
            return formatDistanceToNow(date, { addSuffix: true }).replace('about ', '').replace('less than a minute ago', 'just now');
        } catch (e) {
            return 'Just now';
        }
    };
    
    return (
        <motion.div id={`comment-${comment.id}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3 group relative">
            {isLevel2Plus && (
                <div className="absolute -left-[31px] top-4 w-[31px] h-[1px] bg-zinc-800/20" />
            )}
            <Avatar 
                className={cn(
                    "border border-white/5 shrink-0 transition-opacity z-10", 
                    !comment.userId?.startsWith('bot_') ? "cursor-pointer hover:opacity-80" : "cursor-default"
                )} 
                onClick={() => {
                    if (!comment.userId?.startsWith('bot_')) {
                        onUserClick?.(comment.userId);
                    }
                }}
            >
                <AvatarImage src={comment.userAvatar} />
                <AvatarFallback className="bg-zinc-800 text-white text-[10px] font-bold">{comment.userName?.charAt(0)}</AvatarFallback>
            </Avatar>
            
            <div className="flex-1 space-y-1 min-w-0">
                <div className="flex items-center flex-wrap gap-y-1">
                    <span 
                        className={cn(
                            "text-[11px] font-black text-gray-500 uppercase",
                            !comment.userId?.startsWith('bot_') && "cursor-pointer hover:text-white transition-colors"
                        )} 
                        onClick={() => {
                            if (!comment.userId?.startsWith('bot_')) {
                                onUserClick?.(comment.userId);
                            }
                        }}
                    >
                        @{comment.userNickname || comment.userName}
                    </span>
                    <VerifiedBadge user={comment} size={10} className="mx-1" />
                    {comment.repliedToName && isLevel2Plus && (
                        <div className="flex items-center">
                            <Play className="w-2 h-2 fill-zinc-700 text-zinc-700 mx-1.5" />
                            <span className="text-[11px] font-black text-gray-600 uppercase">@{comment.repliedToNickname || comment.repliedToName}</span>
                        </div>
                    )}
                    {comment.role === 'admin' && <span className="text-[7px] bg-red-600/20 text-red-500 px-1.5 py-0.5 ml-2 rounded font-black uppercase">Admin</span>}
                </div>
                
                <MentionText 
                    text={comment.content} 
                    onUserClick={onUserClick}
                    className="text-sm text-white leading-snug break-words block"
                />
                
                <div className="flex items-center gap-4 mt-1.5">
                    <span className="text-[9px] text-gray-600 font-bold uppercase">{getTime()}</span>
                    <button onClick={() => onReply(comment)} className="text-[9px] text-gray-500 hover:text-white font-black uppercase tracking-widest transition-colors">Reply</button>
                    {(comment.userId === user.uid || user.role === 'admin') && (
                        <button onClick={() => onDelete(comment.id)} className="text-[9px] text-gray-700 hover:text-red-500 font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">Delete</button>
                    )}
                </div>
            </div>

            <div className="flex flex-col items-center gap-1 pt-1">
                <button 
                    onClick={() => onLike(comment.id, isLiked)}
                    className={cn("transition-all active:scale-125", isLiked ? "text-pink-500" : "text-gray-600 hover:text-gray-400")}
                >
                    <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
                </button>
                <span className="text-[10px] font-bold text-gray-600">{formatCount(comment.likes || 0)}</span>
            </div>
        </motion.div>
    );
}
