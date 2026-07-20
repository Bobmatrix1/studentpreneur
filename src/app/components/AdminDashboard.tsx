import { useState, useEffect, useRef } from 'react';
import { 
    Users, Trophy, TrendingUp, UserCog, Bell, Download, Shield, Trash2, 
    Edit, Plus, X, Save, MessageSquare, Globe, Newspaper, ImagePlus, 
    Loader2, Eye, CheckCircle, XCircle, Crown, Store, Zap, Gift, Calendar, Copy, ShieldCheck, Settings, Search, Camera, ArrowRight, UserPlus, Heart, Film, ExternalLink, Repeat, User as UserCircle, Share2, MessageCircle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { cn, formatCount } from './ui/utils';
import { toast } from 'sonner';
import { uploadToCloudflare } from '../../utils/upload';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, onSnapshot, addDoc, setDoc, orderBy, collectionGroup, getDoc, writeBatch, increment, serverTimestamp, limit, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, rtdb, firebaseConfig } from '../../utils/firebase';
import { ref as rtdbRef, onValue } from 'firebase/database';
import { GIFTS } from '../../utils/gifts';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { motion, AnimatePresence } from 'motion/react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import VerifiedBadge from './VerifiedBadge';

interface AdminDashboardProps {
  user: any;
  onTabChange?: (tab: string) => void;
  onUserClick?: (userId: string) => void;
}

export default function AdminDashboard({ user, onTabChange, onUserClick }: AdminDashboardProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [contestants, setContestants] = useState<any[]>([]);
  const [votes, setVotes] = useState<any[]>([]);
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [heroSlides, setHeroSlides] = useState<any[]>([]);
  const [siteContent, setSiteContent] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [promoWheelConfig, setPromoWheelConfig] = useState<any>({ prizes: [], isActive: false, dailyFreeSpins: 1 });
  const [pendingPrizes, setPendingPrizes] = useState<any[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<any[]>([]);
  const [wheels, setWheels] = useState<any[]>([]);
  const [partnerRequests, setPartnerRequests] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [onlineStatuses, setOnlineStatuses] = useState<Record<string, boolean>>({});

  // User Management Pagination & Search
  const [userSearch, setUserSearch] = useState('');
  const [visibleUsersCount, setVisibleUsersCount] = useState(20);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  // Contestant Management State
  const [addContestantOpen, setAddContestantOpen] = useState(false);
  const [addingContestant, setAddingContestant] = useState(false);
  const [contestantSearch, setContestantSearch] = useState('');
  const [visibleContestantsCount, setVisibleContestantsCount] = useState(20);
  const [expandedContestantId, setExpandedContestantId] = useState<string | null>(null);
  const [newContestant, setNewContestant] = useState({ 
    name: '', email: '', password: '', nickname: '', 
    businessType: '', institution: '', department: '', bio: '', phone: '' 
  });
  const [contestantImage, setContestantImage] = useState<File | null>(null);

  // Resource Management State
  const [resourceForm, setResourceForm] = useState({ 
    title: '', description: '', type: 'ebook' as 'ebook'|'video'|'image'|'link', 
    price: '' as string | number, downloadUrl: '' 
  });
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const resourceFileInputRef = useRef<HTMLInputElement>(null);

  // Hero Management State
  const [addSlideOpen, setAddSlideOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [newSlide, setNewSlide] = useState({ title: '', type: 'image', url: '', link: '', active: true });
  const [slideFile, setSlideFile] = useState<File | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubContestants = onSnapshot(query(collection(db, "users"), where("role", "==", "contestant")), (snap) => setContestants(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubVotes = onSnapshot(collection(db, "votes"), (snap) => setVotes(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubBroadcasts = onSnapshot(query(collection(db, "broadcasts"), orderBy("timestamp", "desc")), (snap) => setBroadcasts(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubHero = onSnapshot(collection(db, "hero_content"), (snap) => setHeroSlides(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubContent = onSnapshot(doc(db, "site_content", "main"), (doc) => { if (doc.exists()) setSiteContent(doc.data()); });
    const unsubWheels = onSnapshot(collection(db, "wheels"), (snap) => setWheels(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubPartners = onSnapshot(collection(db, "partner_requests"), (snap) => setPartnerRequests(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubResources = onSnapshot(collection(db, "resources"), (snap) => setResources(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    
    const unsubPromoWheel = onSnapshot(doc(db, "wheels", "promo_wheel"), (doc) => {
        if (doc.exists()) setPromoWheelConfig(doc.data());
    });

    const unsubPrizes = onSnapshot(
      query(collectionGroup(db, 'transactions'), where('type', '==', 'win'), where('status', '==', 'Pending')),
      async (snapshot) => {
        const prizes = await Promise.all(snapshot.docs.map(async (d) => {
          const data = d.data();
          const userId = d.ref.parent.parent?.id;
          const userSnap = userId ? await getDoc(doc(db, "users", userId)) : null;
          return { id: d.id, userId, userData: userSnap?.data(), ...data };
        }));
        setPendingPrizes(prizes);
      }
    );

    const unsubWithdrawals = onSnapshot(
      query(collectionGroup(db, 'transactions'), where('type', '==', 'withdrawal')),
      async (snapshot) => {
        const requests = await Promise.all(snapshot.docs.map(async (d) => {
          const data = d.data();
          const userId = d.ref.parent.parent?.id;
          const userSnap = userId ? await getDoc(doc(db, "users", userId)) : null;
          return { id: d.id, userId, userData: userSnap?.data(), ...data };
        }));
        setWithdrawalRequests(requests);
      }
    );

    const statusRef = rtdbRef(rtdb, 'status');
    const unsubStatus = onValue(statusRef, (snapshot) => {
        const statuses = snapshot.val() || {};
        const now = Date.now();
        const twoMinutesAgo = now - 120000;
        const activeStatuses = Object.entries(statuses).filter(([_, data]: [string, any]) => data.isOnline && (data.lastSeen >= twoMinutesAgo));
        setOnlineCount(activeStatuses.length);
        const mappedStatuses: Record<string, boolean> = {};
        Object.entries(statuses).forEach(([uid, data]: [string, any]) => {
            mappedStatuses[uid] = data.isOnline && (data.lastSeen >= twoMinutesAgo);
        });
        setOnlineStatuses(mappedStatuses);
    });
    setLoading(false);
    return () => { 
        clearInterval(timer); 
        unsubUsers(); unsubContestants(); unsubVotes(); unsubBroadcasts(); unsubHero(); unsubContent(); unsubStatus(); unsubPromoWheel(); unsubPrizes(); unsubWithdrawals(); unsubWheels(); unsubPartners(); unsubResources();
    };
  }, []);

  const [winningHistory, setWinningHistory] = useState<any[]>([]);
  const [lastResetDate, setLastResetDate] = useState<any>(null);

  useEffect(() => {
    const unsubWinners = onSnapshot(query(collection(db, "weekly_winners"), orderBy("timestamp", "desc"), limit(100)), (snap) => {
      setWinningHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubMeta = onSnapshot(doc(db, "system_metadata", "leaderboard"), (doc) => {
      if (doc.exists()) setLastResetDate(doc.data().lastReset);
    });
    return () => { unsubWinners(); unsubMeta(); };
  }, []);

  const filteredContestants = contestants.filter(c => 
    (c.name || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
    (c.nickname || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(contestantSearch.toLowerCase())
  );

  const navigateToContestant = (id: string) => {
    localStorage.setItem('contestantRef', id);
    if (onTabChange) {
        onTabChange('contestants');
    }
  };

  const downloadCSV = () => {
    const headers = ['Name', 'Email', 'Role', 'Votes', 'Institution', 'Department', 'Tokens'];
    const rows = users.map(u => [u.name || u.fullName || '', u.email || '', u.role || 'voter', u.votes || 0, u.institution || '', u.department || '', u.spTokens || 0]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `studentpreneur_users_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const uploadToCloudinary = uploadToCloudflare;

  const processWeeklyRewardsInternal = async () => {
    setLoading(true);
    try {
        const batch = writeBatch(db);
        const usersRef = collection(db, "users");
        const weekEnding = new Date().toISOString();

        const processCategory = async (catKey: string, label: string, title: string, msg: string) => {
            const q = query(usersRef, orderBy(catKey, "desc"), limit(3));
            const snap = await getDocs(q);
            const winners = snap.docs.filter(d => (d.data()[catKey] || 0) > 0).map(d => ({ uid: d.id, name: d.data().name, score: d.data()[catKey] }));

            if (winners.length > 0) {
                await addDoc(collection(db, "weekly_winners"), { category: label, winners, timestamp: serverTimestamp(), weekEnding });
                for (const w of winners) {
                    batch.update(doc(db, "users", w.uid), { spTokens: increment(100) });
                    const txRef = doc(collection(db, `wallets/${w.uid}/transactions`));
                    batch.set(txRef, { type: 'reward', amount: 0, prize: { label: `Weekly ${label} Winner`, value: 100 }, status: 'Completed', timestamp: serverTimestamp() });
                    batch.set(doc(collection(db, "notifications")), { userId: w.uid, type: 'reward', title, message: msg, timestamp: new Date().toISOString(), read: false });
                }
            }
        };

        await processCategory("referralCountWeekly", "Referrals", "Weekly Champion! 🏆", "Top 3 Referrer! Enjoy 100 SP.");
        await processCategory("engagementCountWeekly", "Engagement", "Creator Champion! 👑", "Top 3 Engagement! Enjoy 100 SP.");
        await processCategory("giftsSentWeekly", "Gifting", "Philanthropist King! 💚", "Top 3 Gifter! Enjoy 100 SP.");

        const allUsers = await getDocs(usersRef);
        allUsers.docs.forEach(u => { batch.update(u.ref, { referralCountWeekly: 0, engagementCountWeekly: 0, giftsSentWeekly: 0 }); });
        batch.set(doc(db, "system_metadata", "leaderboard"), { lastReset: serverTimestamp() }, { merge: true });

        await batch.commit();
        toast.success("Automatic weekly cycle completed!");
    } catch (e: any) { console.error("Heartbeat Error:", e); } finally { setLoading(false); }
  };

  const handleProcessWeeklyRewards = async () => {
    if (!confirm("MANUAL OVERRIDE: Process rewards and reset counts now?")) return;
    await processWeeklyRewardsInternal();
  };

  const handleAwardMonthlyBonus = async (user: any) => {
    const amount = prompt(`Enter SP Token amount for Monthly Bonus for ${user.name}:`, "500");
    if (!amount) return;
    try {
        await updateDoc(doc(db, "users", user.uid || user.id), { spTokens: increment(Number(amount)) });
        const txRef = doc(collection(db, `wallets/${user.uid || user.id}/transactions`));
        await setDoc(txRef, { type: 'reward', amount: 0, prize: { label: 'Monthly MVP Bonus', value: Number(amount) }, status: 'Completed', timestamp: serverTimestamp() });
        toast.success("Monthly bonus awarded!");
    } catch (e: any) { toast.error(e.message); }
  };

  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingUserBank, setEditingUserBank] = useState<any>(null);

  const openEditUser = async (user: any) => {
    setEditingUser(user);
    try {
        const walletSnap = await getDoc(doc(db, "wallets", user.id));
        if (walletSnap.exists()) setEditingUserBank(walletSnap.data());
        else setEditingUserBank({ bankName: '', accountNumber: '', accountName: '' });
    } catch (e) { console.error("Failed to fetch wallet", e); }
  };

  const handleUpdateUser = async () => { 
    if (editingUser) { 
        try { 
            const batch = writeBatch(db);
            const userUpdate = {
                ...editingUser,
                name_lowercase: (editingUser.name || '').toLowerCase(),
                nickname_lowercase: (editingUser.nickname || '').toLowerCase(),
                // Ensure numeric fields are saved as numbers even if they were empty strings in state
                spTokens: Number(editingUser.spTokens) || 0,
                followersCount: Number(editingUser.followersCount) || 0,
                votes: Number(editingUser.votes) || 0,
                powerLikesCount: Number(editingUser.powerLikesCount) || 0,
                profileViews: Number(editingUser.profileViews) || 0,
                totalLikes: Number(editingUser.totalLikes) || 0,
                impactAdjustment: Number(editingUser.impactAdjustment) || 0
            };
            batch.update(doc(db, "users", editingUser.id), userUpdate);
            if (editingUserBank) {
                batch.set(doc(db, "wallets", editingUser.id), { ...editingUserBank, withdrawalDetailsSet: !!(editingUserBank.bankName && editingUserBank.accountNumber) }, { merge: true });
            }
            await batch.commit();
            setEditingUser(null); setEditingUserBank(null);
            toast.success("User successfully updated!"); 
        } catch(e) { toast.error("Update failed"); } 
    }
  };

  const handleDeleteUser = async (id: string) => { if (confirm("Delete user?")) { try { await deleteDoc(doc(db, "users", id)); toast.success("User deleted"); } catch(e) { toast.error("Delete failed"); } }};

  const handleApproveWheel = async (wheelId: string) => {
    try { await updateDoc(doc(db, "wheels", wheelId), { status: 'active', isActive: true }); toast.success("Wheel approved!"); } catch (error) { toast.error("Failed."); }
  };
  const handleRejectWheel = async (wheelId: string) => { const reason = prompt("Reason?"); if (!reason) return; try { await updateDoc(doc(db, "wheels", wheelId), { status: 'rejected', rejectionReason: reason, isActive: false }); toast.success("Rejected."); } catch (error) { toast.error("Failed."); } };
  const handleDeleteWheel = async (wheelId: string) => { if (!confirm("Delete?")) return; try { await deleteDoc(doc(db, "wheels", wheelId)); toast.success("Deleted."); } catch (error) { toast.error("Failed."); } };

  const [broadcastForm, setBroadcastForm] = useState({ title: '', content: '', linkURL: '', imageURL: '', targetPage: 'all' });
  const [broadcastFile, setBroadcastFile] = useState<File | null>(null);

  const handleSendBroadcast = async () => {
    if (!broadcastForm.title || !broadcastForm.content) return;
    setLoading(true);
    try {
        let imageURL = broadcastForm.imageURL;
        if (broadcastFile) imageURL = await uploadToCloudinary(broadcastFile);
        await addDoc(collection(db, "broadcasts"), { ...broadcastForm, imageURL, timestamp: new Date().toISOString(), duration: 86400000 });
        toast.success("Broadcast sent");
        setBroadcastForm({ title: '', content: '', linkURL: '', imageURL: '', targetPage: 'all' });
    } catch (e) { toast.error("Failed"); } finally { setLoading(false); }
  };

  const handleApprovePrize = async (userId: string, transId: string, prize: any) => {
    try {
        await updateDoc(doc(db, `wallets/${userId}/transactions`, transId), { status: 'Available' });
        if (prize.value) await updateDoc(doc(db, "wallets", userId), { balance: increment(prize.value) });
        toast.success("Approved");
    } catch (error) { toast.error("Failed."); }
  };

  const handleUpdateWithdrawalStatus = async (userId: string, transId: string, newStatus: string) => {
    try { await updateDoc(doc(db, `wallets/${userId}/transactions`, transId), { status: newStatus }); toast.success(`Marked as ${newStatus}`); } catch (error) { toast.error("Failed."); }
  };

  const handleUpdatePartnerStatus = async (requestId: string, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, "partner_requests", requestId), { status });
      if (status === 'approved') {
          const reqSnap = await getDoc(doc(db, "partner_requests", requestId));
          if (reqSnap.exists()) {
              const reqData = reqSnap.data();
              await updateDoc(doc(db, "users", reqData.userId), { isVerified: true, verificationType: 'partner_green' });
          }
      }
      toast.success(`Partner request ${status}`);
    } catch (e) { toast.error("Update failed"); }
  };

  const handleAddContestant = async () => {
    if (!newContestant.email || !newContestant.password) {
        toast.error("Email and Password are required for authentication.");
        return;
    }
    setAddingContestant(true);
    let secondaryApp;
    try {
        let profileUrl = '';
        if (contestantImage) profileUrl = await uploadToCloudinary(contestantImage);
        
        secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
        const secondaryAuth = getAuth(secondaryApp);
        const { user: newUser } = await createUserWithEmailAndPassword(secondaryAuth, newContestant.email, newContestant.password);
        
        const fullName = newContestant.name;
        const nickname = newContestant.nickname;

        await setDoc(doc(db, "users", newUser.uid), { 
            ...newContestant, 
            role: 'contestant', 
            profileUrl, 
            name: fullName,
            name_lowercase: fullName.toLowerCase(),
            nickname_lowercase: nickname.toLowerCase(),
            votes: 0, 
            profileViews: 0, 
            powerLikesCount: 0,
            createdAt: new Date().toISOString() 
        });
        
        await deleteApp(secondaryApp);
        setAddContestantOpen(false); 
        toast.success("Contestant onboarded successfully!");
    } catch (e: any) { 
        toast.error(e.message); 
        if(secondaryApp) await deleteApp(secondaryApp); 
    } finally { 
        setAddingContestant(false); 
    }
  };

  const handleAddResource = async () => {
    if (!resourceForm.title) {
        toast.error("Resource title is required");
        return;
    }
    if (resourceForm.type !== 'link' && !resourceFile) {
        toast.error("Please select a file to upload");
        return;
    }

    setLoading(true);
    const toastId = toast.loading("Deploying asset to marketplace...");
    try {
        let downloadUrl = resourceForm.downloadUrl;
        if (resourceFile) {
            downloadUrl = await uploadToCloudinary(resourceFile);
        }

        await addDoc(collection(db, "resources"), { 
            ...resourceForm, 
            price: Number(resourceForm.price) || 0,
            downloadUrl, 
            createdAt: new Date().toISOString() 
        });

        toast.success("Resource successfully published!", { id: toastId });
        setResourceForm({ title: '', description: '', type: 'ebook', price: '', downloadUrl: '' });
        setResourceFile(null);
    } catch (e: any) { 
        console.error("Upload error:", e);
        toast.error("Publication failed", { id: toastId, description: e.message }); 
    } finally { 
        setLoading(false); 
    }
  };

  const handleSaveSlide = async () => {
    if (!newSlide.title) return;
    setLoading(true);
    try {
        let url = newSlide.url;
        if (slideFile) url = await uploadToCloudinary(slideFile);
        if (editingSlideId) await updateDoc(doc(db, "hero_content", editingSlideId), { ...newSlide, url });
        else await addDoc(collection(db, "hero_content"), { ...newSlide, url });
        setAddSlideOpen(false); toast.success("Saved");
    } catch (e) { toast.error("Failed"); } finally { setLoading(false); }
  };

  const handleDeleteSlide = async (id: string) => { if(confirm("Delete?")) await deleteDoc(doc(db, "hero_content", id)); toast.success("Deleted"); };
  
  const [editingContent, setEditingContent] = useState<boolean>(false);
  const [tempContent, setTempContent] = useState<any>({});

  // Cheat Sheet States
  const [cheatPostLink, setCheatPostLink] = useState('');
  const [cheatPostData, setCheatPostData] = useState<any>(null);
  const [cheatLoading, setCheatLoading] = useState(false);
  const [cheatInputs, setCheatInputs] = useState<Record<string, string>>({
    likedBy: '0',
    echoesCount: '0',
    shares: '0',
    viewedBy: '0',
    comments: '0',
    gifts: '0'
  });
  
  // Forge Inputs
  const [cheatMetrics, setCheatMetrics] = useState({
    likes: '0',
    echoes: '0',
    shares: '0',
    views: '0',
    gifts: '0'
  });
  const [selectedCheatGift, setSelectedCheatGift] = useState('rose');
  const [botCommentCount, setBotCommentCount] = useState('0');

  const BOT_NAMES = ['Ahmad', 'Blessing', 'Chidi', 'David', 'Efe', 'Femi', 'Grace', 'Hassan', 'Ibrahim', 'Joy', 'Kelechi', 'Ladi', 'Musa', 'Ngozi', 'Ola', 'Patience', 'Quincy', 'Rachael', 'Sani', 'Tunde', 'Uche', 'Victoria', 'Wole', 'Yusuf', 'Zainab'];
  const BOT_COMMENTS = [
    'Great project! Keep building! 🚀', 'Love the vision here. 💎', 'Pure impact! StudentPreneur to the world! 🔥',
    'This is exactly what we need. 🙌', 'Amazing growth! Proud of you. 📈', 'Keep pushing the boundaries! 🌟',
    'Inspiring work! Nigerian youths are building. 🇳🇬', 'The future is bright with projects like this. ✨',
    'This deserves more attention. 🗣️', 'Excellent execution! 👏', 'Top tier work! 👑', 'Solid build. Let’s go! ⚡',
    'I’m following this journey closely. 👀', 'Impactful and necessary. 💚', 'Brilliant stuff! 🧠'
  ];

  const fetchPostByLink = async () => {
    if (!cheatPostLink.includes('post=')) {
        toast.error("Invalid post link. Copy from the Share button.");
        return;
    }
    setCheatLoading(true);
    try {
        const url = new URL(cheatPostLink);
        const postId = url.searchParams.get('post');
        if (!postId) throw new Error("ID not found");
        const postSnap = await getDoc(doc(db, "posts", postId));
        if (postSnap.exists()) {
            setCheatPostData({ id: postSnap.id, ...postSnap.data() });
            toast.success("Post linked!");
        } else toast.error("Post not found.");
    } catch (e: any) { toast.error("Link error"); } finally { setCheatLoading(false); }
  };

  const handleForgeEngagement = async () => {
    if (!cheatPostData) return;
    setCheatLoading(true);
    const toastId = toast.loading("Forging community engagement...");
    try {
        const postRef = doc(db, "posts", cheatPostData.id);
        const updates: any = {};
        
        // 1. Array-based metrics (Likes/Views)
        const likesToAdd = parseInt(cheatMetrics.likes);
        if (likesToAdd > 0) {
            const dummies = Array(likesToAdd).fill(0).map(() => `bot_${Math.random().toString(36).slice(2)}`);
            updates.likedBy = arrayUnion(...dummies);
        }
        
        const viewsToAdd = parseInt(cheatMetrics.views);
        if (viewsToAdd > 0) {
            const dummies = Array(viewsToAdd).fill(0).map(() => `bot_view_${Math.random().toString(36).slice(2)}`);
            updates.viewedBy = arrayUnion(...dummies);
        }

        // 2. Incremental metrics
        if (parseInt(cheatMetrics.echoes) !== 0) updates.echoesCount = increment(parseInt(cheatMetrics.echoes));
        if (parseInt(cheatMetrics.shares) !== 0) updates.shares = increment(parseInt(cheatMetrics.shares));
        
        // 3. Gift Forge
        const giftsToAdd = parseInt(cheatMetrics.gifts);
        if (giftsToAdd > 0) {
            updates[`receivedGifts.${selectedCheatGift}`] = increment(giftsToAdd);
        }

        // 4. Bot Comments Forge
        const commentsToAdd = parseInt(botCommentCount);
        if (commentsToAdd > 0) {
            const commentsRef = collection(db, "posts", cheatPostData.id, "comments");
            for (let i = 0; i < commentsToAdd; i++) {
                const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
                await addDoc(commentsRef, {
                    userId: `bot_${Math.random().toString(36).slice(2)}`,
                    userName: name,
                    userNickname: name.toLowerCase() + Math.floor(Math.random() * 999),
                    userAvatar: name[0],
                    content: BOT_COMMENTS[Math.floor(Math.random() * BOT_COMMENTS.length)],
                    timestamp: serverTimestamp(),
                    likedBy: [],
                    replies: 0,
                    isVerified: Math.random() > 0.8
                });
            }
            updates.comments = increment(commentsToAdd);
        }

        await updateDoc(postRef, updates);
        
        // Refresh
        const updatedSnap = await getDoc(postRef);
        setCheatPostData({ id: updatedSnap.id, ...updatedSnap.data() });
        setCheatMetrics({ likes: '0', echoes: '0', shares: '0', views: '0', gifts: '0' });
        setBotCommentCount('0');
        toast.success("Engagement forged successfully!", { id: toastId });
    } catch (e) {
        toast.error("Forge failed", { id: toastId });
    } finally {
        setCheatLoading(false);
    }
  };

  const updatePostMetric = async (field: string, value: number) => {
    if (!cheatPostData || value <= 0) return;
    const toastId = toast.loading(`Updating ${field}...`);
    try {
        const postRef = doc(db, "posts", cheatPostData.id);
        let updateValue: any;
        const updates: any = {};
        
        if (field === 'likedBy' || field === 'viewedBy') {
            const prefix = field === 'likedBy' ? 'bot_' : 'bot_view_';
            const dummies = Array(value).fill(0).map(() => `${prefix}${Math.random().toString(36).slice(2)}`);
            updates[field] = arrayUnion(...dummies);
        } else if (field === 'comments') {
            const commentsRef = collection(db, "posts", cheatPostData.id, "comments");
            const batch = writeBatch(db);
            for (let i = 0; i < value; i++) {
                const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
                const newCommentRef = doc(commentsRef);
                batch.set(newCommentRef, {
                    userId: `bot_${Math.random().toString(36).slice(2)}`,
                    userName: name,
                    userNickname: name.toLowerCase() + Math.floor(Math.random() * 999),
                    userAvatar: name[0],
                    content: BOT_COMMENTS[Math.floor(Math.random() * BOT_COMMENTS.length)],
                    timestamp: serverTimestamp(),
                    likedBy: [],
                    replies: 0,
                    isVerified: Math.random() > 0.8
                });
            }
            await batch.commit();
            updates.comments = increment(value);
        } else {
            updates[field] = increment(value);
        }

        await updateDoc(postRef, updates);
        
        // Refresh local state
        const updatedSnap = await getDoc(postRef);
        setCheatPostData({ id: updatedSnap.id, ...updatedSnap.data() });
        toast.success("Sync complete", { id: toastId });
    } catch (e) {
        console.error("Update failed:", e);
        toast.error("Update failed", { id: toastId });
    }
  };

  const handleSaveContent = async () => { 
    setLoading(true);
    const toastId = toast.loading("Syncing ecosystem changes...");
    try { 
        await setDoc(doc(db, "site_content", "main"), tempContent, { merge: true }); 
        setEditingContent(false); 
        toast.success("Visual content successfully updated!", { id: toastId }); 
    } catch (e) { 
        toast.error("Failed to sync changes", { id: toastId }); 
    } finally {
        setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full bg-black"><Loader2 className="w-10 h-10 animate-spin text-pink-500" /></div>;

  const totalContestants = users.filter(u => u.role === 'contestant').length;
  const totalStudents = users.filter(u => u.role === 'student' || !u.role).length;
  const totalVoters = users.filter(u => u.role === 'voter').length;
  const totalVerified = users.filter(u => u.isVerified).length;

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden bg-gradient-to-b from-black to-blue-950/20 p-4 md:p-8 no-scrollbar text-white">
        <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
        <div className="max-w-7xl mx-auto space-y-8 w-full overflow-x-hidden">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Admin Dashboard</h1>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Full Ecosystem Management Control</p>
                </div>
                <Button onClick={downloadCSV} className="w-full md:w-auto bg-zinc-800 hover:bg-zinc-700 text-white font-black uppercase text-[10px] h-10 px-6 rounded-xl border border-white/10 shadow-lg transition-all active:scale-95">
                    <Download className="w-4 h-4 mr-2 text-pink-500"/> Export Full Data
                </Button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 md:gap-4">
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Users</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-white">{users.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Contestants</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-pink-500">{totalContestants}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Students</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-emerald-500">{totalStudents}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Voters</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-blue-500">{totalVoters}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Verified</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-amber-500">{totalVerified}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Online Now</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-green-400">{onlineCount}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Votes</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-purple-400">{votes.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-1 md:pb-2 p-3 md:p-4"><CardTitle className="text-[7px] md:text-[9px] text-gray-500 uppercase font-black tracking-widest">Total Payouts</CardTitle></CardHeader><CardContent className="p-3 md:p-4 pt-0 md:pt-0"><p className="text-xl md:text-2xl font-black text-orange-400">{withdrawalRequests.filter(r => r.status === 'Pending').length}</p></CardContent></Card>
            </div>

            <Tabs defaultValue="users" className="w-full">
                <div className="overflow-x-auto no-scrollbar pb-4 -mx-4 px-4 md:mx-0 md:px-0">
                    <TabsList className="bg-zinc-900 border border-white/10 p-1 flex w-max md:w-auto md:inline-flex gap-1 h-auto min-w-full md:min-w-0">
                        <TabsTrigger value="users" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Users</TabsTrigger>
                        <TabsTrigger value="contestants" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Contestants</TabsTrigger>
                        <TabsTrigger value="wheels" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Creator Wheels</TabsTrigger>
                        <TabsTrigger value="broadcasts" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Broadcasts</TabsTrigger>
                        <TabsTrigger value="prizes" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Prizes</TabsTrigger>
                        <TabsTrigger value="withdrawals" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Withdrawals</TabsTrigger>
                        <TabsTrigger value="students" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Students</TabsTrigger>
                        <TabsTrigger value="partners" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Partners</TabsTrigger>
                        <TabsTrigger value="verifications" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Identity</TabsTrigger>
                        <TabsTrigger value="leaderboard_admin" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white italic tracking-widest">Impact Arena</TabsTrigger>
                        <TabsTrigger value="resources_mgr" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Resources</TabsTrigger>
                        <TabsTrigger value="promo_wheel" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Promo Wheel</TabsTrigger>
                        <TabsTrigger value="hero" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Hero</TabsTrigger>
                        <TabsTrigger value="content" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white">Content</TabsTrigger>
                        <TabsTrigger value="cheat_sheet" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-zinc-400 hover:text-white data-[state=active]:text-white italic">Cheat Sheet ⚡</TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="users" className="space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-2">
                        <div className="relative w-full md:w-96 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-pink-500 transition-colors" />
                            <Input 
                                placeholder="Search by name, email or ID..." 
                                value={userSearch}
                                onChange={(e) => {
                                    setUserSearch(e.target.value);
                                    setVisibleUsersCount(20); // Reset pagination on search
                                }}
                                className="bg-white/5 border-white/10 pl-12 h-12 rounded-2xl text-white focus:border-pink-500/50 transition-all"
                            />
                        </div>
                        <div className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">
                            Showing {Math.min(visibleUsersCount, users.filter(u => 
                                (u.name || u.fullName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                                (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                                (u.id || '').toLowerCase().includes(userSearch.toLowerCase())
                            ).length)} of {users.length} Users
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {users
                            .filter(u => 
                                (u.name || u.fullName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                                (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                                (u.id || '').toLowerCase().includes(userSearch.toLowerCase())
                            )
                            .slice(0, visibleUsersCount)
                            .map(u => (
                                <Card key={u.id} className="bg-white/5 border-white/10 overflow-hidden transition-all duration-300 hover:border-pink-500/20">
                                    <div 
                                        className="p-4 md:p-6 flex items-center justify-between cursor-pointer"
                                        onClick={() => setExpandedUserId(expandedUserId === u.id ? null : u.id)}
                                    >
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div 
                                                className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer hover:border-pink-500/50 transition-all active:scale-90"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (onUserClick) onUserClick(u.id);
                                                }}
                                            >
                                                {u.profileUrl ? <img src={u.profileUrl} className="w-full h-full rounded-full object-cover" /> : <Users className="w-5 h-5 text-zinc-700" />}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-black text-sm uppercase text-white truncate">{u.name || u.fullName}</h3>
                                                    <VerifiedBadge user={u} size={14} />
                                                    <Badge className={cn(
                                                        "text-[8px] font-black uppercase px-2 h-4", 
                                                        u.role === 'admin' ? "bg-red-600" : 
                                                        u.role === 'contestant' ? "bg-pink-600" : 
                                                        u.role === 'voter' ? "bg-blue-600" : 
                                                        "bg-emerald-600"
                                                    )}>
                                                        {u.role || 'student'}
                                                    </Badge>
                                                </div>
                                                <p className="text-[10px] text-gray-500 font-bold truncate">{u.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {onlineStatuses[u.id] && <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse hidden md:block" />}
                                            <Button variant="ghost" size="icon" className="text-zinc-500">
                                                {expandedUserId === u.id ? <XCircle className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                                            </Button>
                                        </div>
                                    </div>

                                    {expandedUserId === u.id && (
                                        <div className="px-4 pb-6 md:px-6 md:pb-8 pt-2 border-t border-white/5 animate-in slide-in-from-top-2 duration-300">
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Impact Score</p>
                                                    <p className="text-lg font-black text-pink-500">
                                                        {(() => {
                                                            let score = 0;
                                                            const socialImpact = ((u.likesGiven || 0) * 1) + ((u.commentsGiven || 0) * 2) + ((u.sharesGiven || 0) * 5) + (u.echoesGiven || 0);
                                                            const tokenImpact = (((u.spentTokens || 0) + (u.receivedTokens || 0)) / 10);
                                                            const adjustment = (u.impactAdjustment || 0);
                                                            
                                                            if (u.role === 'contestant') {
                                                                score = ((u.votes || 0) * 10) + ((u.profileViews || 0) * 2) + tokenImpact + socialImpact + adjustment;
                                                            } else {
                                                                score = ((u.votesCast || 0) * 5) + tokenImpact + socialImpact + adjustment;
                                                            }
                                                            return Math.floor(u.isVerified ? score * 1.2 : score);
                                                        })()}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">SP Tokens</p>
                                                    <p className="text-lg font-black text-white">{u.spTokens || 0}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Nickname</p>
                                                    <p className="text-[10px] font-black text-white uppercase italic">@{u.nickname || 'none'}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Status</p>
                                                    <p className={cn("text-[10px] font-black uppercase", onlineStatuses[u.id] ? "text-green-500" : "text-zinc-600")}>
                                                        {onlineStatuses[u.id] ? "Online" : "Offline"}
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex gap-3">
                                                <Button 
                                                    className="flex-1 bg-white text-black hover:bg-zinc-200 font-black uppercase text-[10px] h-10 rounded-xl"
                                                    onClick={() => openEditUser(u)}
                                                >
                                                    <Settings className="w-3.5 h-3.5 mr-2" /> Master Settings
                                                </Button>
                                                <Button 
                                                    variant="destructive"
                                                    className="px-4 h-10 rounded-xl bg-red-600/20 text-red-500 border border-red-900/50 hover:bg-red-600 hover:text-white"
                                                    onClick={() => handleDeleteUser(u.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            ))}
                    </div>

                    {visibleUsersCount < users.filter(u => 
                        (u.name || u.fullName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                        (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                        (u.id || '').toLowerCase().includes(userSearch.toLowerCase())
                    ).length && (
                        <div className="flex justify-center pt-4">
                            <Button 
                                onClick={() => setVisibleUsersCount(prev => prev + 20)}
                                className="bg-zinc-900 border border-white/10 text-white font-black uppercase text-[10px] px-10 h-12 rounded-2xl hover:bg-white/5 transition-all"
                            >
                                Load Next 20 Users
                            </Button>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="contestants" className="space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-2">
                        <div className="relative w-full md:w-96 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-pink-500 transition-colors" />
                            <Input 
                                placeholder="Search contestants by name, email or nickname..." 
                                value={contestantSearch}
                                onChange={(e) => {
                                    setContestantSearch(e.target.value);
                                    setVisibleContestantsCount(20); // Reset pagination on search
                                }}
                                className="bg-white/5 border-white/10 pl-12 h-12 rounded-2xl text-white focus:border-pink-500/50 transition-all"
                            />
                        </div>
                        <Button onClick={() => setAddContestantOpen(true)} className="w-full md:w-auto bg-pink-600 hover:bg-pink-500 font-black uppercase h-12 px-8 rounded-2xl shadow-xl shadow-pink-600/20 text-white">
                            <Plus className="w-5 h-5 mr-2" /> Add New Contestant
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {contestants
                            .filter(c => 
                                (c.name || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
                                (c.nickname || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
                                (c.email || '').toLowerCase().includes(contestantSearch.toLowerCase())
                            )
                            .slice(0, visibleContestantsCount)
                            .map(c => (
                                <Card key={c.id} className="bg-zinc-950 border-white/5 overflow-hidden transition-all duration-300 hover:border-pink-500/20">
                                    <div 
                                        className="p-4 md:p-6 flex items-center justify-between cursor-pointer"
                                        onClick={() => setExpandedContestantId(expandedContestantId === c.id ? null : c.id)}
                                    >
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div 
                                                className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer hover:border-pink-500/50 transition-all active:scale-90"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigateToContestant(c.id);
                                                }}
                                            >
                                                {c.profileUrl ? <img src={c.profileUrl} className="w-full h-full object-cover" /> : <div className="text-lg">👤</div>}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-black text-sm uppercase text-white truncate italic tracking-tighter">@{c.nickname || c.name}</h3>
                                                    <VerifiedBadge user={c} size={12} />
                                                    <Badge className="text-[8px] font-black uppercase px-2 h-4 bg-pink-600 text-white">Contestant</Badge>
                                                </div>
                                                <p className="text-[10px] text-gray-500 font-bold truncate uppercase tracking-widest">{c.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {onlineStatuses[c.id] && <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse hidden md:block" />}
                                            <Button variant="ghost" size="icon" className="text-zinc-500">
                                                {expandedContestantId === c.id ? <XCircle className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                                            </Button>
                                        </div>
                                    </div>

                                    {expandedContestantId === c.id && (
                                        <div className="px-4 pb-6 md:px-6 md:pb-8 pt-2 border-t border-white/5 animate-in slide-in-from-top-2 duration-300">
                                            <div className="grid grid-cols-3 gap-3 mb-6">
                                                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 text-center">
                                                    <p className="text-[7px] font-black text-pink-500 uppercase tracking-widest mb-1">Votes</p>
                                                    <p className="text-base font-black text-white">{formatCount(c.votes || 0)}</p>
                                                </div>
                                                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 text-center">
                                                    <p className="text-[7px] font-black text-blue-500 uppercase tracking-widest mb-1">Views</p>
                                                    <p className="text-base font-black text-white">{formatCount(c.profileViews || 0)}</p>
                                                </div>
                                                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 text-center">
                                                    <p className="text-[7px] font-black text-amber-500 uppercase tracking-widest mb-1">Power Likes</p>
                                                    <p className="text-base font-black text-white">{formatCount(c.powerLikesCount || 0)}</p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex gap-3">
                                                <Button 
                                                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] h-10 rounded-xl"
                                                    onClick={() => openEditUser(c)}
                                                >
                                                    <Settings className="w-3.5 h-3.5 mr-2" /> Settings
                                                </Button>
                                                <Button 
                                                    variant="destructive"
                                                    className="px-4 h-10 rounded-xl bg-red-600/20 text-red-500 border border-red-900/50 hover:bg-red-600 hover:text-white"
                                                    onClick={() => handleDeleteUser(c.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            ))}
                    </div>

                    {visibleContestantsCount < contestants.filter(c => 
                        (c.name || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
                        (c.nickname || '').toLowerCase().includes(contestantSearch.toLowerCase()) ||
                        (c.email || '').toLowerCase().includes(contestantSearch.toLowerCase())
                    ).length && (
                        <div className="flex justify-center pt-4">
                            <Button 
                                onClick={() => setVisibleContestantsCount(prev => prev + 20)}
                                className="bg-zinc-900 border border-white/10 text-white font-black uppercase text-[10px] px-10 h-12 rounded-2xl hover:bg-white/5 transition-all"
                            >
                                Load Next 20 Contestants
                            </Button>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="leaderboard_admin">
                    <div className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div>
                            <h2 className="text-2xl font-black italic uppercase text-white tracking-tighter">Impact Arena Management</h2>
                            <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mt-1 italic">Last Cycle Reset: {lastResetDate ? new Date(lastResetDate?.toDate ? lastResetDate.toDate() : lastResetDate).toLocaleString() : 'Processing...'}</p>
                        </div>
                        <Button onClick={handleProcessWeeklyRewards} className="bg-orange-600 hover:bg-orange-700 text-white font-black uppercase text-xs h-12 px-8 rounded-2xl shadow-2xl shadow-orange-600/30 transition-all active:scale-95"><Zap className="w-5 h-5 mr-2" /> Manual Reward Override</Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                        {/* 1. Top Contestants */}
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden flex flex-col">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-xs font-black flex items-center gap-2">
                                    <Trophy className="w-4 h-4 text-pink-500" /> Top Contestants
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-3 flex-1 max-h-[400px] overflow-y-auto no-scrollbar">
                                {users.filter(u => u.role === 'contestant').map(u => ({...u, score: Math.floor((((u.votes||0)*10)+((u.profileViews||0)*2))*(u.isVerified?1.2:1))})).sort((a,b)=>b.score-a.score).slice(0, 20).map((u,i)=>(
                                    <div key={u.id} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-gray-600 w-4">#{i+1}</span>
                                            <span className="font-bold text-white uppercase truncate max-w-[100px]">{u.nickname||u.name}</span>
                                        </div>
                                        <span className="text-pink-500 font-black tracking-tight">{u.score} pts</span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* 2. Top Referrers */}
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden flex flex-col">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-xs font-black flex items-center gap-2">
                                    <UserPlus className="w-4 h-4 text-orange-500" /> Top Referrers
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-3 flex-1 max-h-[400px] overflow-y-auto no-scrollbar">
                                {users.filter(u => (u.referralCountWeekly || 0) > 0).sort((a,b)=> (b.referralCountWeekly || 0) - (a.referralCountWeekly || 0)).slice(0, 20).map((u,i)=>(
                                    <div key={u.id} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-gray-600 w-4">#{i+1}</span>
                                            <span className="font-bold text-white uppercase truncate max-w-[100px]">{u.nickname||u.name}</span>
                                        </div>
                                        <span className="text-orange-500 font-black tracking-tight">{u.referralCountWeekly} refs</span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* 3. Top Institutions */}
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden flex flex-col">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-xs font-black flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-purple-500" /> Top Schools
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-3 flex-1 max-h-[400px] overflow-y-auto no-scrollbar">
                                {(() => {
                                    const schoolStats: Record<string, any> = {};
                                    users.forEach(u => {
                                        if (!u.institution) return;
                                        const school = u.institution.trim();
                                        if (!schoolStats[school]) schoolStats[school] = { name: school, impactScore: 0 };
                                        const activity = (u.engagementCountWeekly || 0) + (u.referralCountWeekly || 0) * 10 + (u.giftsSentWeekly || 0) * 5;
                                        schoolStats[school].impactScore += activity;
                                    });
                                    return Object.values(schoolStats).sort((a, b) => b.impactScore - a.impactScore).slice(0, 20).map((s, i) => (
                                        <div key={i} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg">
                                            <div className="flex items-center gap-3">
                                                <span className="text-[10px] font-black text-gray-600 w-4">#{i+1}</span>
                                                <span className="font-bold text-white uppercase truncate max-w-[100px]">{s.name}</span>
                                            </div>
                                            <span className="text-purple-500 font-black tracking-tight">{s.impactScore}</span>
                                        </div>
                                    ));
                                })()}
                            </CardContent>
                        </Card>

                        {/* 4. Top Gifters */}
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden flex flex-col">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-xs font-black flex items-center gap-2">
                                    <Heart className="w-4 h-4 text-emerald-500" /> Top Gifters
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-3 flex-1 max-h-[400px] overflow-y-auto no-scrollbar">
                                {users.filter(u => (u.giftsSentWeekly || 0) > 0).sort((a,b)=> (b.giftsSentWeekly || 0) - (a.giftsSentWeekly || 0)).slice(0, 20).map((u,i)=>(
                                    <div key={u.id} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-gray-600 w-4">#{i+1}</span>
                                            <span className="font-bold text-white uppercase truncate max-w-[100px]">{u.nickname||u.name}</span>
                                        </div>
                                        <span className="text-emerald-500 font-black tracking-tight">{u.giftsSentWeekly} gifts</span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* 5. Top Engaged */}
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden flex flex-col">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-xs font-black flex items-center gap-2">
                                    <MessageSquare className="w-4 h-4 text-blue-500" /> Top Engaged
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-3 flex-1 max-h-[400px] overflow-y-auto no-scrollbar">
                                {users.filter(u => (u.engagementCountWeekly || 0) > 0).sort((a,b)=> (b.engagementCountWeekly || 0) - (a.engagementCountWeekly || 0)).slice(0, 20).map((u,i)=>(
                                    <div key={u.id} className="flex justify-between items-center p-3 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-gray-600 w-4">#{i+1}</span>
                                            <span className="font-bold text-white uppercase truncate max-w-[100px]">{u.nickname||u.name}</span>
                                        </div>
                                        <span className="text-blue-500 font-black tracking-tight">{u.engagementCountWeekly} pts</span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* 6. Winner History */}
                        <Card className="md:col-span-2 lg:col-span-3 xl:col-span-5 bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden">
                            <CardHeader className="bg-white/5 border-b border-white/5">
                                <CardTitle className="text-white italic uppercase text-sm font-black flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-orange-500" /> Weekly Hall of Fame (Winner History)
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[600px] overflow-y-auto no-scrollbar">
                                    {winningHistory.length === 0 ? (
                                        <div className="col-span-full py-20 text-center opacity-20">
                                            <Trophy className="w-12 h-12 mx-auto mb-4" />
                                            <p className="font-black uppercase tracking-widest text-xs">No historical cycles recorded yet</p>
                                        </div>
                                    ) : (
                                        winningHistory.map(h => (
                                            <div key={h.id} className="p-4 bg-black/30 border border-white/5 rounded-3xl space-y-3 shadow-inner hover:bg-black/50 transition-all border-l-4 border-l-pink-600/50">
                                                <div className="flex justify-between items-start">
                                                    <Badge className="bg-zinc-800 text-white border-none text-[8px] font-black uppercase">{h.category}</Badge>
                                                    <span className="text-[9px] text-gray-600 font-black tracking-widest">{new Date(h.weekEnding).toLocaleDateString()}</span>
                                                </div>
                                                <div className="space-y-2">
                                                    {h.winners.map((w: any, idx: number) => (
                                                        <div key={idx} className="flex justify-between items-center py-2 border-t border-white/5 first:border-0">
                                                            <div className="flex items-center gap-2">
                                                                <span className={cn("text-[10px] font-black", idx === 0 ? "text-yellow-500" : idx === 1 ? "text-zinc-400" : "text-orange-700")}>#{idx+1}</span>
                                                                <span className="text-xs font-bold text-white uppercase truncate max-w-[100px]">{w.name}</span>
                                                            </div>
                                                            <span className="text-[10px] font-black text-pink-500">+{w.score} pts</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="wheels"><div className="grid md:grid-cols-2 gap-6 text-white">{wheels.map(w => (<Card key={w.id} className="bg-white/5 border-white/10 p-8 text-white shadow-2xl"><div className="flex justify-between items-start text-white"><div className="space-y-2"><h3 className="text-2xl font-black italic uppercase text-white tracking-tighter">{w.wheelConfig?.title || w.title}</h3><div className="flex items-center gap-3"><Badge variant={w.status === 'active' ? 'default' : 'secondary'} className="uppercase font-black px-4 h-6 text-[10px] tracking-widest">{w.status}</Badge><span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{w.totalSpins || 0} Spins</span></div></div><div className="flex gap-3 text-white"><Button onClick={() => handleApproveWheel(w.id)} className="bg-green-600 text-white font-black uppercase h-10 px-6 rounded-xl shadow-lg shadow-green-600/20">Live</Button><Button onClick={() => handleRejectWheel(w.id)} variant="destructive" className="font-black uppercase h-10 px-6 rounded-xl">Block</Button></div></div></Card>))}</div></TabsContent>
                <TabsContent value="broadcasts"><Card className="bg-white/5 border-white/10 p-10 space-y-8 text-white shadow-2xl max-w-3xl mx-auto"><div className="space-y-6 text-white"><div className="space-y-2"><Label className="text-xs font-black uppercase text-gray-500 tracking-widest ml-1">Alert Headline</Label><Input placeholder="E.G. NEW CHALLENGE ALERT!" value={broadcastForm.title} onChange={e => setBroadcastForm({...broadcastForm, title: e.target.value})} className="bg-black border-white/10 text-white h-14 text-lg font-black uppercase italic rounded-2xl" /></div><div className="space-y-2"><Label className="text-xs font-black uppercase text-gray-500 tracking-widest ml-1">Message Content</Label><Textarea placeholder="WHAT DO YOU WANT TO TELL THE COMMUNITY?" value={broadcastForm.content} onChange={e => setBroadcastForm({...broadcastForm, content: e.target.value})} className="bg-black border-white/10 text-white min-h-[180px] text-base leading-relaxed rounded-2xl" /></div></div><Button onClick={handleSendBroadcast} className="w-full bg-pink-600 hover:bg-pink-500 text-white font-black uppercase h-16 text-lg rounded-[1.5rem] shadow-2xl shadow-pink-600/30 transition-all active:scale-95 tracking-[0.2em]">Blast Global Broadcast</Button></Card></TabsContent>
                <TabsContent value="prizes"><div className="grid gap-6 text-white">{pendingPrizes.length === 0 ? <div className="text-center py-32 opacity-20 font-black uppercase italic tracking-[0.5em] text-white">No prizes awaiting verification</div> : pendingPrizes.map(p => (<Card key={p.id} className="bg-white/5 border-white/10 p-8 flex justify-between items-center text-white shadow-2xl rounded-[2rem]"><div className="space-y-2 text-white"><p className="font-black text-3xl uppercase italic text-white tracking-tighter">{p.prize?.label}</p><div className="flex items-center gap-3"><p className="text-sm text-pink-500 font-black uppercase tracking-widest bg-pink-500/10 px-4 py-1.5 rounded-full shadow-inner border border-pink-500/10">Winner: {p.userData?.name}</p><span className="text-[10px] text-gray-600 font-bold uppercase">{new Date(p.timestamp?.toDate ? p.timestamp.toDate() : p.timestamp).toLocaleString()}</span></div></div><Button size="lg" className="bg-green-600 hover:bg-green-500 text-white font-black uppercase shadow-2xl shadow-green-600/40 h-16 px-12 rounded-2xl transition-all active:scale-95" onClick={() => handleApprovePrize(p.userId, p.id, p.prize)}>Approve & Release Reward</Button></Card>))}</div></TabsContent>
                <TabsContent value="withdrawals"><div className="grid gap-6 text-white">{withdrawalRequests.length === 0 ? <div className="text-center py-32 opacity-20 font-black uppercase italic tracking-[0.5em] text-white">No active payout requests</div> : withdrawalRequests.map(r => (<Card key={r.id} className="bg-white/5 border-white/10 p-8 text-white space-y-6 shadow-2xl rounded-[2rem]"><div className="flex justify-between items-center text-white"><div className="space-y-1"><p className="font-black text-4xl text-white italic uppercase tracking-tighter">₦{r.amount?.toLocaleString()}</p><Badge className="bg-zinc-900 text-xs uppercase tracking-widest text-orange-500 font-black h-8 px-6 rounded-full border border-orange-500/20">{r.status}</Badge></div><div className="text-right space-y-1"><p className="text-lg text-white font-black uppercase tracking-widest">{r.userData?.name}</p><p className="text-xs text-gray-500 font-bold uppercase">{new Date(r.timestamp?.toDate ? r.timestamp.toDate() : r.timestamp).toLocaleString()}</p></div></div><div className="grid grid-cols-2 gap-4 bg-black/40 p-6 rounded-2xl border border-white/5 text-sm uppercase font-black"><div className="space-y-1"><p className="text-gray-600 text-[10px]">Bank Institution</p><p className="text-white">{r.bankDetails?.bankName}</p></div><div className="space-y-1"><p className="text-gray-600 text-[10px]">Account Identity</p><p className="text-white">{r.bankDetails?.accountNumber}</p></div><div className="col-span-2 pt-3 border-t border-white/5"><p className="text-gray-600 text-[10px]">Full Account Holder Name</p><p className="text-emerald-500 tracking-widest">{r.bankDetails?.accountName}</p></div></div><div className="flex gap-4 text-white"><Button onClick={() => handleUpdateWithdrawalStatus(r.userId, r.id, 'Approved')} size="lg" className="bg-green-600 hover:bg-green-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-xl shadow-green-600/20">Approve Request</Button><Button onClick={() => handleUpdateWithdrawalStatus(r.userId, r.id, 'Paid')} size="lg" className="bg-blue-600 hover:bg-blue-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-xl shadow-blue-600/20">Execute Payout</Button></div></Card>))}</div></TabsContent>
                <TabsContent value="students"><Card className="bg-white/5 border-white/10 overflow-hidden shadow-2xl text-white rounded-[2rem]"><div className="overflow-x-auto text-white"><table className="w-full text-left text-white"><thead className="bg-white/10 uppercase text-[12px] font-black text-gray-400 text-white"><tr><th className="px-8 py-6">Student Identity</th><th className="px-8 py-6">Campus & Institution</th><th className="px-8 py-6">Mobile Contact</th><th className="px-8 py-6 text-right">Ecosystem Tokens</th></tr></thead><tbody className="divide-y divide-white/5 text-white">{users.filter(u => u.role === 'student').map(s => (<tr key={s.id} className="hover:bg-white/5 text-white transition-colors"><td className="px-8 py-6 text-white"><div className="font-black text-base uppercase text-white tracking-tight">{s.name}</div><div className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1">{s.email}</div></td><td className="px-8 py-6 text-white"><div className="font-bold text-sm text-white">{s.institution}</div><div className="text-[10px] text-pink-500 font-black uppercase tracking-[0.2em] mt-1">{s.department}</div></td><td className="px-8 py-6 text-sm font-mono text-white tracking-widest">{s.phone}</td><td className="px-8 py-6 text-right font-black text-pink-500 text-2xl text-white tracking-tighter">{s.spTokens || 0} <span className="text-xs opacity-50">SP</span></td></tr>))}</tbody></table></div></Card></TabsContent>
                <TabsContent value="partners"><div className="grid gap-8 text-white">{partnerRequests.map(p => (<Card key={p.id} className="bg-white/5 border-white/10 p-10 text-white space-y-6 shadow-2xl rounded-[2.5rem] transition-all hover:border-pink-500/20"><div className="flex justify-between items-start text-white"><div><Badge className="bg-pink-600 font-black uppercase text-[10px] px-4 py-1 rounded-full mb-3 shadow-lg">{p.partnerType}</Badge><h3 className="text-3xl font-black italic uppercase text-white tracking-tighter">{p.organization}</h3><p className="text-sm text-gray-500 font-black uppercase tracking-widest mt-1 text-white">{p.firstName} {p.lastName} • {p.email} • {p.phone}</p></div><Badge className="bg-zinc-900 border border-white/10 text-white font-black uppercase text-xs px-4 py-2 rounded-xl">{p.status}</Badge></div><div className="bg-black/40 p-8 rounded-3xl border border-white/5 italic text-base text-gray-300 leading-relaxed text-white shadow-inner shadow-black">"{p.proposal}"</div><div className="flex gap-4 pt-4 text-white"><Button onClick={() => handleUpdatePartnerStatus(p.id, 'approved')} className="bg-green-600 hover:bg-green-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-2xl shadow-green-600/20 tracking-widest text-sm">Approve Partnership</Button><Button onClick={() => handleUpdatePartnerStatus(p.id, 'rejected')} variant="destructive" className="flex-1 font-black uppercase h-14 rounded-2xl tracking-widest text-sm text-white">Reject Proposal</Button></div></Card>))}</div></TabsContent>
                <TabsContent value="verifications"><Card className="bg-white/5 border-white/10 p-10 text-white shadow-2xl rounded-[3rem] border-white/5"><h3 className="text-2xl font-black italic uppercase mb-12 border-b border-white/10 pb-6 text-white tracking-tighter">Identity Verification Review</h3><div className="space-y-8 text-white">{users.filter(u=>u.verificationStatus==='pending').map(u=>(<div key={u.id} className="p-8 bg-black/40 rounded-[2.5rem] border border-white/5 flex flex-col md:flex-row justify-between items-center text-white gap-8 shadow-2xl"><div className="text-white space-y-2"><div className="flex items-center gap-3"><p className="font-black text-2xl text-white uppercase tracking-tighter">{u.name}</p><Badge className="bg-blue-600/10 text-blue-400 border border-blue-500/20 text-[10px] font-black uppercase tracking-widest h-6 px-3">PENDING</Badge></div><p className="text-sm text-gray-500 font-bold uppercase tracking-[0.2em] text-white">{u.email}</p><div className="flex gap-4 pt-2 text-[10px] font-black text-gray-600 uppercase tracking-widest"><span>INST: {u.institution}</span><span>•</span><span>DEPT: {u.department}</span></div></div><div className="flex gap-4 text-white w-full md:w-auto"><Button onClick={async ()=>{const b=writeBatch(db); b.update(doc(db,"users",u.id),{isVerified:true, verificationStatus:'approved', verificationType:'paid_blue', spTokens:increment(1000)}); await b.commit(); toast.success("Approved");}} className="bg-green-600 hover:bg-green-500 text-white font-black uppercase h-14 px-10 rounded-2xl shadow-2xl shadow-green-600/30 transition-all flex-1 md:flex-initial">Approve Verification</Button></div></div>))}</div></Card></TabsContent>
                <TabsContent value="resources_mgr">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Resource Creation Form */}
                        <Card className="lg:col-span-1 bg-zinc-900 border-white/10 shadow-2xl rounded-[2.5rem] h-fit sticky top-8">
                            <CardHeader className="bg-white/5 border-b border-white/5 p-8 text-center">
                                <div className="w-16 h-16 rounded-2xl bg-pink-600/10 flex items-center justify-center mx-auto mb-4 text-pink-500">
                                    <Store className="w-8 h-8" />
                                </div>
                                <CardTitle className="text-2xl font-black italic uppercase text-white tracking-tighter">Asset Forge</CardTitle>
                                <CardDescription className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.2em] mt-1">Publish to Ecosystem Marketplace</CardDescription>
                            </CardHeader>
                            <CardContent className="p-8 space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Asset Category</Label>
                                        <Select 
                                            value={resourceForm.type} 
                                            onValueChange={(v: any) => setResourceForm({...resourceForm, type: v})}
                                        >
                                            <SelectTrigger className="bg-black/50 border-white/10 h-12 rounded-xl text-white font-bold">
                                                <SelectValue placeholder="Select Type" />
                                            </SelectTrigger>
                                            <SelectContent className="bg-zinc-900 border-white/10 text-white">
                                                <SelectItem value="ebook" className="font-bold">E-Book (PDF/EPUB)</SelectItem>
                                                <SelectItem value="video" className="font-bold">Video Course / Keynote</SelectItem>
                                                <SelectItem value="image" className="font-bold">Templates / Design</SelectItem>
                                                <SelectItem value="link" className="font-bold">External Resource / URL</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Resource Title</Label>
                                        <Input 
                                            placeholder="E.g. Startup Blueprint 1.0" 
                                            value={resourceForm.title} 
                                            onChange={e => setResourceForm({...resourceForm, title: e.target.value})} 
                                            className="bg-black/50 border-white/10 h-12 rounded-xl text-white font-bold"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Access Cost (SP Tokens)</Label>
                                        <div className="relative">
                                            <Zap className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-pink-500" />
                                            <Input 
                                                type="number"
                                                placeholder="0" 
                                                value={resourceForm.price} 
                                                onChange={e => setResourceForm({...resourceForm, price: e.target.value})} 
                                                className="bg-black/50 border-white/10 h-12 pl-12 rounded-xl text-white font-black text-xl"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Asset Bio / Description</Label>
                                        <Textarea 
                                            placeholder="What will users learn or receive?" 
                                            value={resourceForm.description} 
                                            onChange={e => setResourceForm({...resourceForm, description: e.target.value})} 
                                            className="bg-black/50 border-white/10 min-h-[100px] rounded-2xl text-white font-medium resize-none"
                                        />
                                    </div>

                                    {resourceForm.type !== 'link' ? (
                                        <div className="space-y-3">
                                            <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Asset Source</Label>
                                            <div className="flex items-center gap-3">
                                                <label 
                                                    htmlFor="resource-upload-input"
                                                    className="flex-1 h-14 bg-white text-black hover:bg-zinc-200 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                                                >
                                                    <ImagePlus className="w-5 h-5 mr-2 text-pink-600" />
                                                    Select Resource File
                                                </label>
                                                <input 
                                                    id="resource-upload-input"
                                                    type="file" 
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            setResourceFile(file);
                                                            e.target.value = '';
                                                        }
                                                    }} 
                                                />
                                                {resourceFile && (
                                                    <div className="h-14 px-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-2 animate-in fade-in slide-in-from-right-2">
                                                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                                                        <span className="text-[10px] font-black text-emerald-500 uppercase truncate max-w-[100px]">{resourceFile.name}</span>
                                                        <button type="button" onClick={() => setResourceFile(null)} className="ml-1 text-zinc-500 hover:text-white transition-colors">
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                            {!resourceFile && <p className="text-[8px] text-zinc-600 font-bold uppercase ml-2 italic">Select a PDF, MP4, or ZIP file to publish.</p>}
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Destination URL</Label>
                                            <Input 
                                                placeholder="https://..." 
                                                value={resourceForm.downloadUrl} 
                                                onChange={e => setResourceForm({...resourceForm, downloadUrl: e.target.value})} 
                                                className="bg-black/50 border-white/10 h-12 rounded-xl text-white font-bold"
                                            />
                                        </div>
                                    )}
                                </div>

                                <Button 
                                    onClick={handleAddResource} 
                                    disabled={loading || !resourceForm.title}
                                    className="w-full bg-white text-black hover:bg-zinc-200 uppercase font-black h-14 rounded-2xl shadow-2xl transition-all active:scale-95 tracking-widest text-xs"
                                >
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Deploy Asset"}
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Resource Management List */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="flex justify-between items-center px-4">
                                <h3 className="text-xl font-black italic uppercase text-white tracking-tight">Active Inventory</h3>
                                <Badge className="bg-zinc-900 border border-white/10 text-zinc-500 font-black px-4">{resources.length} ITEMS</Badge>
                            </div>

                            <div className="grid gap-4">
                                {resources.length > 0 && resources.map((res) => (
                                    <Card key={res.id} className="bg-white/5 border-white/10 p-6 flex justify-between items-center rounded-3xl transition-all hover:bg-white/10 group">
                                        <div className="flex items-center gap-6">
                                            <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center text-pink-500">
                                                {res.type === 'ebook' ? <Newspaper className="w-6 h-6" /> : 
                                                 res.type === 'video' ? <Film className="w-6 h-6" /> : 
                                                 res.type === 'image' ? <ImagePlus className="w-6 h-6" /> : 
                                                 <Globe className="w-6 h-6" />}
                                            </div>
                                            <div>
                                                <h4 className="font-black text-white uppercase italic tracking-tight">{res.title}</h4>
                                                <div className="flex items-center gap-3 mt-1">
                                                    <Badge className="bg-zinc-800 text-[8px] font-black uppercase text-gray-400 border-none">{res.type}</Badge>
                                                    <span className="text-[10px] text-pink-500 font-black flex items-center gap-1">
                                                        <Zap className="w-3 h-3 fill-current" /> {res.price} SP
                                                    </span>
                                                    <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">
                                                        {new Date(res.createdAt).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={async () => { if(confirm("Delete asset?")) await deleteDoc(doc(db, "resources", res.id)); }}
                                            className="text-zinc-700 hover:text-red-500 hover:bg-red-500/10 h-12 w-12 rounded-xl transition-all"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </Button>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    </div>
                </TabsContent>
                <TabsContent value="promo_wheel"><Card className="bg-white/5 border-white/10 p-12 text-white shadow-2xl rounded-[3rem] border-white/5"><h3 className="font-black italic uppercase mb-12 text-white text-3xl tracking-tighter text-center">Ecosystem Spin Game Control</h3><div className="flex flex-col md:flex-row items-center justify-between bg-black/40 p-10 rounded-[2.5rem] border border-white/5 text-white gap-8"><div className="space-y-2"><p className="font-black text-2xl uppercase text-white italic tracking-tighter">Spin-to-Win Availability</p><p className="text-sm text-gray-500 font-black uppercase tracking-widest leading-relaxed">Turn this OFF to stop all users from accessing the daily free spin rewards.</p></div><Switch checked={promoWheelConfig.isActive} onCheckedChange={(c)=>setPromoWheelConfig({...promoWheelConfig, isActive:c})} className="scale-150 shadow-2xl" /></div></Card></TabsContent>
                <TabsContent value="hero">
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h2 className="text-2xl font-black italic uppercase text-white tracking-tighter">Hero Spotlight</h2>
                            <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mt-1 italic">Manage home page marquee slides</p>
                        </div>
                        <Button 
                            onClick={() => {
                                setEditingSlideId(null);
                                setNewSlide({ title: '', type: 'image', url: '', link: '', active: true });
                                setSlideFile(null);
                                setAddSlideOpen(true);
                            }} 
                            className="bg-pink-600 hover:bg-pink-500 font-black uppercase h-12 px-8 rounded-2xl shadow-xl shadow-pink-600/20 text-white"
                        >
                            <Plus className="w-5 h-5 mr-2" /> Add New Slide
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-white">
                        {heroSlides.length === 0 ? (
                            <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[3rem] opacity-20">
                                <ImagePlus className="w-16 h-16 mx-auto mb-4" />
                                <p className="font-black uppercase tracking-[0.3em] text-xs">No active spotlights recorded</p>
                            </div>
                        ) : (
                            heroSlides.map(s => (
                                <Card key={s.id} className="bg-zinc-950 border-white/5 overflow-hidden hover:border-pink-600/30 transition-all duration-500 group rounded-[2.5rem] shadow-2xl relative">
                                    <div className="h-48 bg-zinc-900 relative overflow-hidden">
                                        <img src={s.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={s.title} />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                                        <Badge className={cn("absolute top-4 right-4 uppercase font-black px-3 py-1 text-[8px]", s.active ? "bg-emerald-600" : "bg-zinc-800")}>
                                            {s.active ? 'ACTIVE' : 'INACTIVE'}
                                        </Badge>
                                    </div>
                                    <CardHeader className="p-6">
                                        <CardTitle className="text-lg font-black uppercase italic text-white tracking-tight truncate">{s.title}</CardTitle>
                                        <CardDescription className="text-[9px] font-bold text-zinc-500 truncate uppercase tracking-widest">{s.link || 'No redirect link'}</CardDescription>
                                    </CardHeader>
                                    <div className="p-6 pt-0 flex gap-3">
                                        <Button 
                                            variant="secondary" 
                                            size="sm" 
                                            onClick={() => {
                                                setEditingSlideId(s.id);
                                                setNewSlide({ title: s.title, type: s.type || 'image', url: s.url, link: s.link || '', active: s.active ?? true });
                                                setSlideFile(null);
                                                setAddSlideOpen(true);
                                            }}
                                            className="flex-1 bg-white text-black hover:bg-zinc-200 font-black uppercase text-[10px] h-10 rounded-xl"
                                        >
                                            <Edit className="w-3.5 h-3.5 mr-2" /> Edit
                                        </Button>
                                        <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            onClick={() => handleDeleteSlide(s.id)}
                                            className="text-red-500/40 hover:text-red-500 hover:bg-red-500/10 h-10 px-4 rounded-xl"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </Card>
                            ))
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="content">
                    <Card className="bg-white/5 border-white/10 p-6 md:p-12 text-white shadow-2xl rounded-2xl md:rounded-[3rem] border-white/5">
                        <div className="text-center space-y-6 max-w-2xl mx-auto">
                            <div className="w-16 h-16 md:w-20 md:h-20 rounded-3xl bg-pink-600/10 flex items-center justify-center mx-auto text-pink-500 border border-pink-500/20 shadow-inner">
                                <Settings className="w-8 h-8 md:w-10 md:h-10" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-black italic uppercase text-white text-xl md:text-3xl tracking-tighter">Master Ecosystem Text Settings</h3>
                                <p className="text-[10px] md:text-sm text-gray-500 font-black uppercase tracking-widest leading-relaxed">
                                    Update landing page titles, mission statements, contact details, and site-wide labels in real-time.
                                </p>
                            </div>
                            <Button 
                                onClick={() => {
                                    setTempContent({
                                        heroBadgeText: siteContent?.heroBadgeText || "Empowering the next generation of African entrepreneurs",
                                        heroTitle_Part1: siteContent?.heroTitle_Part1 || "Ignite Your",
                                        heroTitle_Part2: siteContent?.heroTitle_Part2 || "Startup Journey",
                                        heroSubtitle: siteContent?.heroSubtitle || "The ultimate platform for student entrepreneurs to build, compete, and scale their ventures.",
                                        aboutTitle: siteContent?.aboutTitle || "Our Vision & Mission",
                                        aboutDesc: siteContent?.aboutDesc || "At StudentPreneur, we envision a future where dreams transform into thriving businesses.",
                                        mission1Title: siteContent?.mission1Title || "Empowerment",
                                        mission1Desc: siteContent?.mission1Desc || "Providing resources and training for sustainable growth.",
                                        mission2Title: siteContent?.mission2Title || "Competition",
                                        mission2Desc: siteContent?.mission2Desc || "Sparking innovation through high-stakes pitching contests.",
                                        growthTitle: siteContent?.growthTitle || "Growth & Outlook",
                                        growthDesc: siteContent?.growthDesc || "Expanding across 50+ institutions this year.",
                                        tosLink: siteContent?.tosLink || "",
                                        privacyLink: siteContent?.privacyLink || "",
                                        contactEmail: siteContent?.contactEmail || "hello@studentpreneur.site",
                                        contactPhone: siteContent?.contactPhone || "+234 800 000 0000",
                                        officeAddress: siteContent?.officeAddress || "Lagos, Nigeria",
                                        contactCity: siteContent?.contactCity || "Lagos",
                                        twitterUrl: siteContent?.twitterUrl || "",
                                        instagramUrl: siteContent?.instagramUrl || "",
                                        facebookUrl: siteContent?.facebookUrl || "",
                                        tiktokUrl: siteContent?.tiktokUrl || "",
                                        linkedinUrl: siteContent?.linkedinUrl || ""
                                    }); 
                                    setEditingContent(true);
                                }} 
                                className="w-full md:w-auto bg-white text-black hover:bg-zinc-200 font-black uppercase px-12 h-14 md:h-16 text-xs md:text-lg rounded-xl md:rounded-3xl transition-all active:scale-95 shadow-2xl tracking-widest"
                            >
                                Launch Visual Content Forge
                            </Button>
                        </div>
                    </Card>
                </TabsContent>

                <TabsContent value="cheat_sheet">
                    <Card className="bg-zinc-950 border-white/10 p-6 md:p-12 shadow-2xl rounded-3xl">
                        <div className="max-w-3xl mx-auto space-y-12">
                            <div className="text-center space-y-4">
                                <div className="w-20 h-20 bg-pink-600/10 rounded-[2rem] flex items-center justify-center mx-auto text-pink-500 border border-pink-500/20">
                                    <Repeat className="w-10 h-10" />
                                </div>
                                <h2 className="text-4xl font-black italic uppercase tracking-tighter">Engagement Forge</h2>
                                <p className="text-xs text-zinc-500 font-black uppercase tracking-[0.3em]">Direct Engagement Manipulation ⚡</p>
                            </div>

                            <div className="space-y-4">
                                <Label className="text-[10px] font-black uppercase text-zinc-500 ml-1">Paste Post Share Link</Label>
                                <div className="flex gap-3">
                                    <Input 
                                        placeholder="https://studentpreneur.site/app/feed?post=..." 
                                        value={cheatPostLink}
                                        onChange={(e) => setCheatPostLink(e.target.value)}
                                        className="bg-black h-14 rounded-2xl border-white/10 font-mono text-xs px-6 text-white"
                                    />
                                    <Button 
                                        onClick={fetchPostByLink} 
                                        disabled={cheatLoading || !cheatPostLink}
                                        className="h-14 px-8 bg-white text-black hover:bg-zinc-200 font-black uppercase rounded-2xl transition-all active:scale-95"
                                    >
                                        {cheatLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                                    </Button>
                                </div>
                            </div>

                            {cheatPostData && (
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 p-8 bg-white/5 rounded-[2.5rem] border border-white/10 shadow-inner">
                                    <div className="flex items-center gap-4 border-b border-white/5 pb-6">
                                        <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center overflow-hidden">
                                            {cheatPostData.userAvatar ? <img src={cheatPostData.userAvatar} className="w-full h-full object-cover" /> : <UserCircle className="w-6 h-6 text-zinc-700" />}
                                        </div>
                                        <div>
                                            <p className="font-black text-white uppercase italic tracking-tight">@{cheatPostData.userNickname || 'builder'}</p>
                                            <p className="text-[10px] text-zinc-500 font-bold uppercase truncate max-w-[300px]">{cheatPostData.content?.substring(0, 60)}...</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {[
                                            { label: 'Fake Likes', field: 'likedBy', icon: <Heart className="w-4 h-4" />, count: cheatPostData.likedBy?.length || 0, color: 'text-pink-500' },
                                            { label: 'Total Echoes', field: 'echoesCount', icon: <Repeat className="w-4 h-4" />, count: cheatPostData.echoesCount || 0, color: 'text-purple-500' },
                                            { label: 'Total Shares', field: 'shares', icon: <Share2 className="w-4 h-4" />, count: cheatPostData.shares || 0, color: 'text-emerald-500' },
                                            { label: 'Fake Views', field: 'viewedBy', icon: <Eye className="w-4 h-4" />, count: cheatPostData.viewedBy?.length || 0, color: 'text-blue-500' },
                                            { label: 'Bot Comments', field: 'comments', icon: <MessageCircle className="w-4 h-4" />, count: cheatPostData.comments || 0, color: 'text-orange-500' }
                                        ].map((m) => (
                                            <div key={m.field} className="bg-black/40 p-6 rounded-[2rem] border border-white/5 space-y-4 shadow-xl">
                                                <div className="flex justify-between items-start">
                                                    <div className="flex items-center gap-2">
                                                        <span className={m.color}>{m.icon}</span>
                                                        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">{m.label}</span>
                                                    </div>
                                                    <div className="text-xl font-black text-white">{formatCount(m.count)}</div>
                                                </div>
                                                <div className="space-y-3">
                                                    <Input 
                                                        type="number"
                                                        placeholder="Enter amount to add..." 
                                                        value={cheatInputs[m.field]}
                                                        onChange={(e) => setCheatInputs({...cheatInputs, [m.field]: e.target.value})}
                                                        className="bg-black/40 h-12 rounded-xl border-white/5 font-black text-center text-lg text-white"
                                                    />
                                                    <Button 
                                                        onClick={() => {
                                                            const val = parseInt(cheatInputs[m.field]);
                                                            if (val > 0) {
                                                                updatePostMetric(m.field, val);
                                                                setCheatInputs({...cheatInputs, [m.field]: '0'});
                                                            }
                                                        }} 
                                                        disabled={cheatLoading || parseInt(cheatInputs[m.field]) <= 0}
                                                        className="w-full h-12 bg-white text-black hover:bg-zinc-200 font-black uppercase rounded-xl transition-all active:scale-95"
                                                    >
                                                        Forge {m.label.split(' ')[1] || m.label}
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Gift Manipulation */}
                                        <div className="bg-black/40 p-6 rounded-[2rem] border border-white/5 space-y-4 shadow-xl">
                                            <div className="flex justify-between items-start">
                                                <div className="flex items-center gap-2">
                                                    <Gift className="w-4 h-4 text-pink-400" />
                                                    <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Ecosystem Gifts</span>
                                                </div>
                                            </div>
                                            <div className="space-y-3">
                                                <Select value={selectedCheatGift} onValueChange={setSelectedCheatGift}>
                                                    <SelectTrigger className="bg-black/40 border-white/5 h-12 rounded-xl text-white font-black uppercase">
                                                        <SelectValue placeholder="Select Gift" />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-zinc-900 border-white/10 text-white">
                                                        {GIFTS.map(g => (
                                                            <SelectItem key={g.id} value={g.id} className="font-black uppercase">
                                                                <span className="mr-2">{g.icon}</span> {g.name} ({cheatPostData.receivedGifts?.[g.id] || 0})
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <Input 
                                                    type="number"
                                                    placeholder="Qty..." 
                                                    value={cheatInputs.gifts}
                                                    onChange={(e) => setCheatInputs({...cheatInputs, gifts: e.target.value})}
                                                    className="bg-black/40 h-12 rounded-xl border-white/5 font-black text-center text-lg text-white"
                                                />
                                                <Button 
                                                    onClick={() => {
                                                        const val = parseInt(cheatInputs.gifts);
                                                        if (val > 0) {
                                                            updatePostMetric(`receivedGifts.${selectedCheatGift}`, val);
                                                            setCheatInputs({...cheatInputs, gifts: '0'});
                                                        }
                                                    }} 
                                                    disabled={cheatLoading || parseInt(cheatInputs.gifts) <= 0}
                                                    className="w-full h-12 bg-pink-600 text-white hover:bg-pink-500 font-black uppercase rounded-xl transition-all active:scale-95"
                                                >
                                                    Inject {GIFTS.find(g => g.id === selectedCheatGift)?.name}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-6 border-t border-white/5 text-center">
                                        <p className="text-[9px] text-zinc-600 font-bold uppercase italic tracking-widest">
                                            Warning: Changes made here update global counts instantly across the ecosystem.
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>

        {/* Hero Slide Dialog */}
        <Dialog open={addSlideOpen} onOpenChange={setAddSlideOpen}>
            <DialogContent className="bg-zinc-950 border-white/10 text-white w-[95vw] sm:max-w-[550px] p-0 rounded-[3rem] shadow-2xl overflow-hidden">
                <div className="p-8 md:p-12 space-y-8">
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-3xl font-black text-white uppercase italic tracking-tighter">
                            {editingSlideId ? 'Modify Spotlight' : 'New Spotlight'}
                        </DialogTitle>
                        <DialogDescription className="text-zinc-500 font-black uppercase text-[10px] tracking-[0.3em] mt-2">Home Marquee Asset Configuration</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Spotlight Title</Label>
                            <Input 
                                placeholder="E.g. Builder of the Week" 
                                value={newSlide.title} 
                                onChange={e => setNewSlide({...newSlide, title: e.target.value})} 
                                className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold" 
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Target URL (Optional)</Label>
                            <Input 
                                placeholder="https://studentpreneur.site/..." 
                                value={newSlide.link} 
                                onChange={e => setNewSlide({...newSlide, link: e.target.value})} 
                                className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold font-mono text-[10px]" 
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Visual Content</Label>
                            <div className="flex items-center gap-4">
                                <label 
                                    htmlFor="hero-upload-input"
                                    className="flex-1 h-24 bg-black/40 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-pink-500/50 transition-all group"
                                >
                                    {slideFile ? (
                                        <div className="flex items-center gap-2 text-emerald-500 font-bold text-xs">
                                            <CheckCircle className="w-4 h-4" /> {slideFile.name.slice(0, 15)}...
                                        </div>
                                    ) : newSlide.url ? (
                                        <img src={newSlide.url} className="w-full h-full object-cover rounded-xl" />
                                    ) : (
                                        <>
                                            <Camera className="w-6 h-6 text-zinc-700 group-hover:text-pink-500 mb-1" />
                                            <p className="text-[8px] font-black uppercase text-zinc-600">Select Slide Image</p>
                                        </>
                                    )}
                                    <input 
                                        id="hero-upload-input"
                                        type="file" 
                                        className="hidden" 
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setSlideFile(file);
                                                e.target.value = '';
                                            }
                                        }}
                                    />
                                </label>
                                {(slideFile || newSlide.url) && (
                                    <Button variant="ghost" size="icon" onClick={() => { setSlideFile(null); setNewSlide({...newSlide, url: ''}); }} className="h-10 w-10 text-zinc-500 hover:text-white">
                                        <X className="w-5 h-5" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                            <div className="space-y-1">
                                <p className="text-[10px] font-black text-white uppercase italic tracking-widest">Visibility Status</p>
                                <p className="text-[8px] font-bold text-zinc-500 uppercase">Visible on home page if enabled</p>
                            </div>
                            <Switch 
                                checked={newSlide.active} 
                                onCheckedChange={(c) => setNewSlide({...newSlide, active: c})} 
                                className="scale-110"
                            />
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                        <Button 
                            variant="ghost" 
                            onClick={() => setAddSlideOpen(false)} 
                            className="flex-1 h-14 text-zinc-400 hover:text-white hover:bg-white/5 font-black uppercase rounded-2xl text-xs tracking-widest"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSaveSlide} 
                            disabled={loading || !newSlide.title || (!slideFile && !newSlide.url)} 
                            className="flex-[2] bg-white text-black hover:bg-zinc-200 h-14 font-black uppercase text-xs rounded-2xl shadow-2xl transition-all active:scale-95"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : editingSlideId ? 'Update Spotlight' : 'Publish Spotlight'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>

        {/* Visual Content Editor Dialog */}
        <Dialog open={editingContent} onOpenChange={setEditingContent}>
            <DialogContent className="bg-zinc-950 border-white/10 text-white w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto p-0 rounded-2xl md:rounded-[3rem] shadow-2xl no-scrollbar overflow-x-hidden">
                <div className="p-5 md:p-12 space-y-8 md:space-y-10 max-w-full overflow-x-hidden">
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-2xl md:text-3xl font-black text-white uppercase italic tracking-tighter">Visual Content Forge</DialogTitle>
                        <DialogDescription className="text-zinc-500 font-black uppercase text-[10px] tracking-[0.3em] mt-2 leading-relaxed">Master Ecosystem Text & Branding Controls</DialogDescription>
                    </DialogHeader>

                    <Tabs defaultValue="hero_tab" className="w-full">
                        <div className="overflow-x-auto no-scrollbar pb-2 -mx-2 px-2">
                            <TabsList className="bg-white/5 border border-white/10 p-1 mb-8 flex w-max min-w-full h-auto justify-start">
                                <TabsTrigger value="hero_tab" className="text-[9px] md:text-[10px] font-black uppercase px-4 md:px-6 py-2 data-[state=active]:bg-pink-600">Hero Section</TabsTrigger>
                                <TabsTrigger value="about_tab" className="text-[9px] md:text-[10px] font-black uppercase px-4 md:px-6 py-2 data-[state=active]:bg-pink-600">About & Vision</TabsTrigger>
                                <TabsTrigger value="growth_tab" className="text-[9px] md:text-[10px] font-black uppercase px-4 md:px-6 py-2 data-[state=active]:bg-pink-600">Growth & Stats</TabsTrigger>
                                <TabsTrigger value="legal_tab" className="text-[9px] md:text-[10px] font-black uppercase px-4 md:px-6 py-2 data-[state=active]:bg-pink-600">Legal & Social</TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="hero_tab" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Floating Badge Text</Label>
                                    <Input value={tempContent.heroBadgeText || ''} onChange={e => setTempContent({...tempContent, heroBadgeText: e.target.value})} className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold text-sm" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Title Part 1 (White)</Label>
                                        <Input value={tempContent.heroTitle_Part1 || ''} onChange={e => setTempContent({...tempContent, heroTitle_Part1: e.target.value})} className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold text-sm" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Title Part 2 (Gradient)</Label>
                                        <Input value={tempContent.heroTitle_Part2 || ''} onChange={e => setTempContent({...tempContent, heroTitle_Part2: e.target.value})} className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold text-sm" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Hero Subtitle</Label>
                                    <Textarea value={tempContent.heroSubtitle || ''} onChange={e => setTempContent({...tempContent, heroSubtitle: e.target.value})} className="bg-white/5 border-white/10 min-h-[100px] rounded-2xl p-4 font-medium text-sm leading-relaxed" />
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="about_tab" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">About Section Title</Label>
                                    <Input value={tempContent.aboutTitle || ''} onChange={e => setTempContent({...tempContent, aboutTitle: e.target.value})} className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold text-sm" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Vision Description</Label>
                                    <Textarea value={tempContent.aboutDesc || ''} onChange={e => setTempContent({...tempContent, aboutDesc: e.target.value})} className="bg-white/5 border-white/10 min-h-[100px] rounded-2xl p-4 font-medium text-sm leading-relaxed" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                                        <Label className="text-[10px] uppercase font-black text-pink-500 ml-2">Mission Item 1</Label>
                                        <Input placeholder="Title" value={tempContent.mission1Title || ''} onChange={e => setTempContent({...tempContent, mission1Title: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-xs font-bold" />
                                        <Textarea placeholder="Description" value={tempContent.mission1Desc || ''} onChange={e => setTempContent({...tempContent, mission1Desc: e.target.value})} className="bg-black/40 border-white/10 min-h-[60px] rounded-xl p-3 text-xs" />
                                    </div>
                                    <div className="space-y-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                                        <Label className="text-[10px] uppercase font-black text-orange-500 ml-2">Mission Item 2</Label>
                                        <Input placeholder="Title" value={tempContent.mission2Title || ''} onChange={e => setTempContent({...tempContent, mission2Title: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-xs font-bold" />
                                        <Textarea placeholder="Description" value={tempContent.mission2Desc || ''} onChange={e => setTempContent({...tempContent, mission2Desc: e.target.value})} className="bg-black/40 border-white/10 min-h-[60px] rounded-xl p-3 text-xs" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="growth_tab" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Growth Box Title</Label>
                                    <Input value={tempContent.growthTitle || ''} onChange={e => setTempContent({...tempContent, growthTitle: e.target.value})} className="bg-white/5 border-white/10 h-12 rounded-xl px-4 font-bold text-sm" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Outlook Text</Label>
                                    <Textarea value={tempContent.growthDesc || ''} onChange={e => setTempContent({...tempContent, growthDesc: e.target.value})} className="bg-white/5 border-white/10 min-h-[120px] rounded-2xl p-4 font-medium text-sm leading-relaxed" />
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="legal_tab" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4 bg-white/5 p-4 rounded-2xl border border-white/5">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Legal Links</Label>
                                    <Input placeholder="TOS URL" value={tempContent.tosLink || ''} onChange={e => setTempContent({...tempContent, tosLink: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                    <Input placeholder="Privacy Policy URL" value={tempContent.privacyLink || ''} onChange={e => setTempContent({...tempContent, privacyLink: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-4 bg-white/5 p-4 rounded-2xl border border-white/5">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Contact Details</Label>
                                    <Input placeholder="Email Address" value={tempContent.contactEmail || ''} onChange={e => setTempContent({...tempContent, contactEmail: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                    <Input placeholder="Phone Number" value={tempContent.contactPhone || ''} onChange={e => setTempContent({...tempContent, contactPhone: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-4 bg-white/5 p-4 rounded-2xl border border-white/5">
                                    <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Office Identity</Label>
                                    <Input placeholder="Street Address" value={tempContent.officeAddress || ''} onChange={e => setTempContent({...tempContent, officeAddress: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                    <Input placeholder="City, Country" value={tempContent.contactCity || ''} onChange={e => setTempContent({...tempContent, contactCity: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                </div>
                                <div className="space-y-4 flex flex-col justify-center px-4">
                                    <p className="text-[9px] text-zinc-600 font-bold uppercase italic leading-relaxed">
                                        Note: All legal and contact details are automatically synced to the global ecosystem footer and landing page contact blocks.
                                    </p>
                                </div>
                                <div className="md:col-span-2 space-y-4 bg-white/5 p-4 md:p-6 rounded-2xl md:rounded-3xl border border-white/5">
                                    <Label className="text-[10px] uppercase font-black text-pink-500 ml-2">Social Presence (Profile URLs)</Label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Input placeholder="Twitter URL" value={tempContent.twitterUrl || ''} onChange={e => setTempContent({...tempContent, twitterUrl: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                        <Input placeholder="Instagram URL" value={tempContent.instagramUrl || ''} onChange={e => setTempContent({...tempContent, instagramUrl: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                        <Input placeholder="Facebook URL" value={tempContent.facebookUrl || ''} onChange={e => setTempContent({...tempContent, facebookUrl: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                        <Input placeholder="TikTok URL" value={tempContent.tiktokUrl || ''} onChange={e => setTempContent({...tempContent, tiktokUrl: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                        <Input placeholder="LinkedIn URL" value={tempContent.linkedinUrl || ''} onChange={e => setTempContent({...tempContent, linkedinUrl: e.target.value})} className="bg-black/40 border-white/10 h-10 rounded-xl px-4 text-[10px] font-mono" />
                                    </div>
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>

                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 pb-4 md:pb-0">
                        <Button variant="ghost" onClick={() => setEditingContent(false)} className="order-2 sm:order-1 flex-1 h-14 md:h-16 text-zinc-400 hover:text-white font-black uppercase rounded-xl md:rounded-[1.5rem] text-xs tracking-widest">Discard</Button>
                        <Button 
                            onClick={handleSaveContent} 
                            className="order-1 sm:order-2 flex-[2] bg-pink-600 hover:bg-pink-500 text-white h-14 md:h-16 font-black uppercase text-sm md:text-base rounded-xl md:rounded-[1.5rem] shadow-2xl shadow-pink-600/30 transition-all active:scale-95 tracking-widest"
                        >
                            <Save className="w-5 h-5 mr-2" /> Save Changes
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>

        <Dialog open={!!editingUser} onOpenChange={(o) => { if(!o) { setEditingUser(null); setEditingUserBank(null); } }}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white w-[95vw] sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-5 md:p-10 rounded-2xl md:rounded-[3rem] shadow-2xl no-scrollbar overflow-x-hidden">
                <DialogHeader className="mb-6 md:mb-8 text-center">
                    <DialogTitle className="text-2xl md:text-3xl font-black italic uppercase text-white tracking-tighter">User Master Settings</DialogTitle>
                    <DialogDescription className="text-[10px] text-gray-600 uppercase font-black tracking-[0.2em] mt-1 leading-relaxed">Full profile, moderate and economic controls</DialogDescription>
                </DialogHeader>
                
                <div className="space-y-8 max-w-full overflow-x-hidden">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-gray-500 font-black tracking-widest ml-2">Identity Name</Label>
                            <Input value={editingUser?.name || ''} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="bg-black/40 border-white/10 h-14 text-base text-white font-black uppercase tracking-tight rounded-2xl px-6" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-gray-500 font-black tracking-widest ml-2">Brand Nickname</Label>
                            <Input placeholder="nickname" value={editingUser?.nickname || ''} onChange={e => setEditingUser({...editingUser, nickname: e.target.value})} className="bg-black/40 border-white/10 h-14 text-base text-white font-black uppercase tracking-tight rounded-2xl px-6" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-gray-500 font-black tracking-widest ml-2">User Permission Role</Label>
                            <Select value={editingUser?.role || 'student'} onValueChange={(v) => setEditingUser({...editingUser, role: v})}>
                                <SelectTrigger className="bg-black/40 border-white/10 text-white h-14 rounded-2xl px-6 font-black uppercase italic tracking-tight">
                                    <SelectValue placeholder="Select Role" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-900 border-white/10 text-white">
                                    <SelectItem value="student" className="font-bold">Student (Basic)</SelectItem>
                                    <SelectItem value="contestant" className="font-bold text-pink-500">Contestant (Builder)</SelectItem>
                                    <SelectItem value="voter" className="font-bold text-blue-500">Voter</SelectItem>
                                    <SelectItem value="admin" className="font-bold text-red-500 italic">Ecosystem Admin</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase text-gray-500 font-black tracking-widest ml-2">Email Identity</Label>
                            <Input value={editingUser?.email || ''} readOnly className="bg-black/20 border-white/10 text-gray-400 h-14 text-sm rounded-2xl px-6 italic" />
                        </div>
                    </div>

                    <div className="pt-2 border-t border-white/5 space-y-6">
                        <Label className="text-emerald-400 font-black uppercase text-[11px] tracking-[0.3em] ml-2">Settlement Profile (Bank Details)</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/5 shadow-2xl">
                            <div className="space-y-2 md:col-span-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Account Holder Name</Label>
                                <Input value={editingUserBank?.accountName || ''} onChange={e => setEditingUserBank({...editingUserBank, accountName: e.target.value})} className="bg-black/60 h-12 text-white border-white/10 font-bold rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Bank Institution</Label>
                                <Input value={editingUserBank?.bankName || ''} onChange={e => setEditingUserBank({...editingUserBank, bankName: e.target.value})} className="bg-black/60 h-12 text-white border-white/10 font-bold rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Account Identity Number</Label>
                                <div className="relative">
                                    <Input value={editingUserBank?.accountNumber || ''} onChange={e => setEditingUserBank({...editingUserBank, accountNumber: e.target.value})} className="bg-black/60 h-12 text-white border-white/10 font-mono rounded-xl pr-12" />
                                    {editingUserBank?.accountNumber && (
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => {
                                                navigator.clipboard.writeText(editingUserBank.accountNumber);
                                                toast.success("Account number copied");
                                            }}
                                            className="absolute right-1 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                                        >
                                            <Copy className="w-4 h-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-white/5 space-y-4">
                        <div className="p-5 md:p-6 bg-black/40 rounded-2xl md:rounded-[2rem] border border-white/5 shadow-inner space-y-4">
                            <div className="flex items-center justify-between"><div className="space-y-1"><p className="text-sm md:text-base font-black text-pink-500 uppercase italic tracking-tighter">Verification Active</p><p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Badge status on profile and feed</p></div><Switch checked={editingUser?.isVerified || false} onCheckedChange={(c) => setEditingUser({...editingUser, isVerified: c})} className="scale-110 md:scale-125 shadow-2xl" /></div>
                            
                            {editingUser?.isVerified && (
                                <div className="pt-4 border-t border-white/5 space-y-2 animate-in fade-in slide-in-from-top-2">
                                    <Label className="text-[10px] uppercase text-gray-500 font-black tracking-widest ml-1">Checkmark Type</Label>
                                    <Select value={editingUser?.verificationType || 'default'} onValueChange={(v) => setEditingUser({...editingUser, verificationType: v})}>
                                        <SelectTrigger className="bg-black/40 border-white/10 text-white h-12 rounded-xl px-4 font-bold">
                                            <span className="text-white"><SelectValue placeholder="Select Type" /></span>
                                        </SelectTrigger>
                                        <SelectContent className="bg-gray-900 border-white/10 text-white">
                                            <SelectItem value="default" className="text-pink-500 font-black">Admin (Pink)</SelectItem>
                                            <SelectItem value="paid_blue" className="text-blue-500 font-black">Verified (Blue)</SelectItem>
                                            <SelectItem value="partner_green" className="text-emerald-500 font-black">Partner (Green)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {editingUser?.role === 'contestant' && (
                        <div className="pt-2 border-t border-white/5 space-y-6">
                            <Label className="text-pink-500 font-black uppercase text-[11px] tracking-[0.3em] ml-2">Engagement Metrics (Real-time)</Label>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-black/40 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/5 shadow-2xl">
                                <div className="space-y-2">
                                    <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Total Votes</Label>
                                    <Input type="number" value={editingUser?.votes ?? ''} onChange={e => setEditingUser({...editingUser, votes: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-12 text-white border-white/10 font-black rounded-xl text-center shadow-inner" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Power Likes</Label>
                                    <Input type="number" value={editingUser?.powerLikesCount ?? ''} onChange={e => setEditingUser({...editingUser, powerLikesCount: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-12 text-white border-white/10 font-black rounded-xl text-center shadow-inner" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] text-gray-500 uppercase font-black ml-2">Profile Views</Label>
                                    <Input type="number" value={editingUser?.profileViews ?? ''} onChange={e => setEditingUser({...editingUser, profileViews: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-12 text-white border-white/10 font-black rounded-xl text-center shadow-inner" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="pt-2 border-t border-white/5 space-y-6">
                        <Label className="text-blue-400 font-black uppercase text-[11px] tracking-[0.3em] ml-2">Economy & Influence</Label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 bg-black/40 p-5 md:p-6 rounded-2xl md:rounded-[2rem] border border-white/5 shadow-2xl">
                            <div className="space-y-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block">Token Balance</Label>
                                <Input type="number" value={editingUser?.spTokens ?? ''} onChange={e => setEditingUser({...editingUser, spTokens: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-14 text-2xl text-white border-white/10 font-black rounded-2xl text-center shadow-inner" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block">Follower Count</Label>
                                <Input type="number" value={editingUser?.followersCount ?? ''} onChange={e => setEditingUser({...editingUser, followersCount: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-14 text-2xl text-pink-500 border-white/10 font-black rounded-2xl text-center shadow-inner" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block">Total Likes Received</Label>
                                <Input type="number" value={editingUser?.totalLikes ?? ''} onChange={e => setEditingUser({...editingUser, totalLikes: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-14 text-2xl text-orange-400 border-white/10 font-black rounded-2xl text-center shadow-inner" />
                            </div>
                            <div className="space-y-2 p-4 bg-purple-600/5 border border-purple-500/10 rounded-2xl">
                                <div className="flex justify-between items-center mb-2 px-1">
                                    <Label className="text-[10px] text-purple-400 uppercase font-black tracking-widest">Current Impact</Label>
                                    <span className="text-xl font-black text-white">
                                        {editingUser && (() => {
                                            let score = 0;
                                            const socialImpact = ((editingUser.likesGiven || 0) * 1) + ((editingUser.commentsGiven || 0) * 2) + ((editingUser.sharesGiven || 0) * 5) + (editingUser.echoesGiven || 0);
                                            const tokenImpact = (((editingUser.spentTokens || 0) + (editingUser.receivedTokens || 0)) / 10);
                                            const adjustment = (editingUser.impactAdjustment || 0);
                                            
                                            if (editingUser.role === 'contestant') {
                                                score = ((editingUser.votes || 0) * 10) + ((editingUser.profileViews || 0) * 2) + tokenImpact + socialImpact + adjustment;
                                            } else {
                                                score = ((editingUser.votesCast || 0) * 5) + tokenImpact + socialImpact + adjustment;
                                            }
                                            return Math.floor(editingUser.isVerified ? score * 1.2 : score);
                                        })()} pts
                                    </span>
                                </div>
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block mb-1">Impact Adjustment</Label>
                                <Input type="number" value={editingUser?.impactAdjustment ?? ''} onChange={e => setEditingUser({...editingUser, impactAdjustment: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-14 text-2xl text-purple-400 border-white/10 font-black rounded-2xl text-center shadow-inner" />
                            </div>
                            <div className="space-y-2 text-center">
                                <Label className="text-[10px] text-gray-500 uppercase font-black tracking-widest block">Naira Balance</Label>
                                <div className="h-14 flex items-center justify-center bg-zinc-900 border border-white/5 rounded-2xl shadow-inner">
                                    <span className="text-2xl font-black text-emerald-400 tracking-tighter italic">₦{(editingUserBank?.balance || 0).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <DialogFooter className="mt-8 md:mt-12">
                    <Button onClick={handleUpdateUser} className="bg-blue-600 hover:bg-blue-700 h-14 md:h-16 text-sm md:text-base font-black uppercase w-full text-white rounded-xl md:rounded-[1.5rem] shadow-2xl shadow-blue-600/30 transition-all active:scale-95 tracking-widest">
                        Apply Ecosystem Update
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <Dialog open={addContestantOpen} onOpenChange={setAddContestantOpen}>
            <DialogContent className="bg-zinc-950 border-white/10 text-white w-[95vw] sm:max-w-[700px] max-h-[90vh] overflow-y-auto p-0 rounded-2xl md:rounded-[3rem] shadow-2xl no-scrollbar overflow-x-hidden">
                <div className="p-5 md:p-12 space-y-8 md:space-y-10 max-w-full overflow-x-hidden">
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-3xl md:text-4xl font-black text-white uppercase italic tracking-tighter">Onboard Contestant</DialogTitle>
                        <DialogDescription className="text-zinc-500 font-black uppercase text-[10px] tracking-[0.3em] mt-2 leading-relaxed">Authenticated Ecosystem Identity Profile</DialogDescription>
                    </DialogHeader>

                    <div className="flex justify-center">
                        <div className="relative group">
                            <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl md:rounded-[2rem] bg-zinc-900 border-2 border-dashed border-white/10 flex items-center justify-center overflow-hidden transition-all group-hover:border-pink-500/50 cursor-pointer" onClick={() => document.getElementById('contestant-photo')?.click()}>
                                {contestantImage ? <img src={URL.createObjectURL(contestantImage)} className="w-full h-full object-cover" /> : <div className="text-center"><Camera className="w-6 h-6 md:w-8 md:h-8 mx-auto text-zinc-700 mb-1" /><p className="text-[7px] md:text-[8px] font-black uppercase text-zinc-600">Add Photo</p></div>}
                            </div>
                            <input id="contestant-photo" type="file" hidden accept="image/*" onChange={(e) => setContestantImage(e.target.files?.[0] || null)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Full Legal Name</Label>
                            <Input placeholder="John Doe" value={newContestant.name} onChange={e => setNewContestant({...newContestant, name: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Brand Nickname</Label>
                            <Input placeholder="brand_nickname" value={newContestant.nickname} onChange={e => setNewContestant({...newContestant, nickname: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Login Email</Label>
                            <Input placeholder="contestant@email.com" value={newContestant.email} onChange={e => setNewContestant({...newContestant, email: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Secure Password</Label>
                            <Input type="password" placeholder="••••••••" value={newContestant.password} onChange={e => setNewContestant({...newContestant, password: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Institution</Label>
                            <Input placeholder="University of..." value={newContestant.institution} onChange={e => setNewContestant({...newContestant, institution: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Department</Label>
                            <Input placeholder="E.g. Computer Science" value={newContestant.department} onChange={e => setNewContestant({...newContestant, department: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Nature of Work</Label>
                            <Input placeholder="E.g. Creative Designer" value={newContestant.businessType} onChange={e => setNewContestant({...newContestant, businessType: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Contact Phone</Label>
                            <Input placeholder="+234 800 000 0000" value={newContestant.phone} onChange={e => setNewContestant({...newContestant, phone: e.target.value})} className="bg-white/5 border-white/10 h-12 md:h-14 rounded-xl md:rounded-2xl px-4 md:px-6 font-bold text-sm" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-zinc-500 ml-2">Builder Bio</Label>
                        <Textarea placeholder="Describe the builder's vision..." value={newContestant.bio} onChange={e => setNewContestant({...newContestant, bio: e.target.value})} className="bg-white/5 border-white/10 min-h-[100px] md:min-h-[120px] rounded-2xl md:rounded-3xl p-4 md:p-6 font-medium text-sm" />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 pb-4 md:pb-0">
                        <Button 
                            variant="ghost" 
                            onClick={() => setAddContestantOpen(false)} 
                            className="order-2 sm:order-1 flex-1 h-14 md:h-16 text-zinc-400 hover:text-white hover:bg-white/5 font-black uppercase rounded-xl md:rounded-[1.5rem] tracking-widest text-xs"
                        >
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleAddContestant} 
                            disabled={addingContestant || !newContestant.email || !newContestant.password} 
                            className="order-1 sm:order-2 flex-[2] bg-white text-black hover:bg-zinc-200 h-14 md:h-16 font-black uppercase text-sm md:text-base rounded-xl md:rounded-[1.5rem] shadow-2xl transition-all active:scale-95 tracking-widest"
                        >
                            {addingContestant ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Onboard & Authenticate'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    </div>
  );
}
