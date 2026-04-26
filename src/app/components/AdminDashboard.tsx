import { useState, useEffect, useRef } from 'react';
import { 
    Users, Trophy, TrendingUp, UserCog, Bell, Download, Shield, Trash2, 
    Edit, Plus, X, Save, MessageSquare, Globe, Newspaper, ImagePlus, 
    Loader2, Eye, CheckCircle, XCircle, Crown, Store, Zap, Gift, Calendar, Copy, ShieldCheck 
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { cn } from './ui/utils';
import { toast } from 'sonner';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, onSnapshot, addDoc, setDoc, orderBy, collectionGroup, getDoc, writeBatch, increment, serverTimestamp, limit } from 'firebase/firestore';
import { db, rtdb, firebaseConfig } from '../../utils/firebase';
import { ref as rtdbRef, onValue } from 'firebase/database';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

interface AdminDashboardProps {
  user: any;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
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

  const uploadToCloudinary = async (file: File) => {
    const data = new FormData();
    data.append('file', file);
    data.append('upload_preset', 'studentpreneur');
    const cloudName = 'drivga8nv';
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: data });
    if (!res.ok) throw new Error('Upload failed');
    const result = await res.json();
    return result.secure_url;
  };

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
            batch.update(doc(db, "users", editingUser.id), editingUser);
            if (editingUserBank) {
                batch.set(doc(db, "wallets", editingUser.id), { ...editingUserBank, withdrawalDetailsSet: !!(editingUserBank.bankName && editingUserBank.accountNumber) }, { merge: true });
            }
            await batch.commit();
            setEditingUser(null); setEditingUserBank(null);
            toast.success("User updated"); 
        } catch(e) { toast.error("Update failed"); } 
    }
  };

  const handleDeleteUser = async (id: string) => { if (confirm("Delete user?")) { try { await deleteDoc(doc(db, "users", id)); toast.success("User deleted"); } catch(e) { toast.error("Delete failed"); } }};

  const handleApproveWheel = async (wheelId: string) => {
    try { await updateDoc(doc(db, "wheels", wheelId), { status: 'active', isActive: true }); toast.success("Wheel approved!"); } catch (error) { toast.error("Failed."); }
  };
  const handleRejectWheel = async (wheelId: string) => { const reason = prompt("Reason?"); if (!reason) return; try { await updateDoc(doc(db, "wheels", wheelId), { status: 'rejected', rejectionReason: reason, isActive: false }); toast.success("Rejected."); } catch (error) { toast.error("Failed."); } };
  const handleDeleteWheel = async (wheelId: string) => { if (!confirm("Delete?")) return; try { await deleteDoc(doc(db, "wheels", wheelId)); toast.success("Deleted."); } catch (error) { toast.error("Failed."); } };

  const [editingBroadcast, setEditingBroadcast] = useState<any>(null);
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

  const [addContestantOpen, setAddContestantOpen] = useState(false);
  const [addingContestant, setAddingContestant] = useState(false);
  const [newContestant, setNewContestant] = useState({ name: '', email: '', password: '', nickname: '', businessType: '', university: '', department: '', bio: '' });
  const [contestantImage, setContestantImage] = useState<File | null>(null);

  const handleAddContestant = async () => {
    if (!newContestant.email || !newContestant.password) return;
    setAddingContestant(true);
    let secondaryApp;
    try {
        let profileUrl = '';
        if (contestantImage) profileUrl = await uploadToCloudinary(contestantImage);
        secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
        const secondaryAuth = getAuth(secondaryApp);
        const { user: newUser } = await createUserWithEmailAndPassword(secondaryAuth, newContestant.email, newContestant.password);
        await setDoc(doc(db, "users", newUser.uid), { ...newContestant, role: 'contestant', profileUrl, votes: 0, profileViews: 0, createdAt: new Date().toISOString() });
        await deleteApp(secondaryApp);
        setAddContestantOpen(false); toast.success("Contestant created");
    } catch (e: any) { toast.error(e.message); if(secondaryApp) await deleteApp(secondaryApp); } finally { setAddingContestant(false); }
  };

  const [resourceForm, setResourceForm] = useState({ title: '', description: '', type: 'ebook', price: 0, downloadUrl: '' });
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [isAddingResource, setIsAddingResource] = useState(false);

  const handleAddResource = async () => {
    if (!resourceForm.title) return;
    setLoading(true);
    try {
        let downloadUrl = resourceForm.downloadUrl;
        if (resourceFile) downloadUrl = await uploadToCloudinary(resourceFile);
        await addDoc(collection(db, "resources"), { ...resourceForm, downloadUrl, createdAt: new Date().toISOString() });
        toast.success("Resource added");
        setIsAddingResource(false);
    } catch (e) { toast.error("Failed"); } finally { setLoading(false); }
  };

  const [addSlideOpen, setAddSlideOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [newSlide, setNewSlide] = useState({ title: '', type: 'image', url: '', link: '', active: true });
  const [slideFile, setSlideFile] = useState<File | null>(null);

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
  const handleSaveContent = async () => { try { await setDoc(doc(db, "site_content", "main"), tempContent, { merge: true }); setEditingContent(false); toast.success("Updated"); } catch (e) { toast.error("Failed"); } };

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-blue-950/20 p-4 md:p-8 no-scrollbar text-white">
        <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center text-white">
                <div>
                    <h1 className="text-3xl font-black uppercase italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Admin Dashboard</h1>
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1">Full Ecosystem Management Control</p>
                </div>
                <Button onClick={downloadCSV} className="bg-zinc-800 hover:bg-zinc-700 text-white font-black uppercase text-[10px] h-10 px-6 rounded-xl border border-white/10 shadow-lg transition-all active:scale-95">
                    <Download className="w-4 h-4 mr-2 text-pink-500"/> Export Full Data
                </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-white">
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Total Users</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-white">{users.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Online Now</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-green-400">{onlineCount}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Total Votes</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-pink-400">{votes.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Pending Payouts</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-orange-400">{withdrawalRequests.filter(r => r.status === 'Pending').length}</p></CardContent></Card>
            </div>

            <Tabs defaultValue="users" className="w-full">
                <div className="overflow-x-auto no-scrollbar pb-2">
                    <TabsList className="bg-white/5 border border-white/10 p-1 mb-8 inline-flex w-max gap-1 h-auto flex-wrap">
                        <TabsTrigger value="users" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Users</TabsTrigger>
                        <TabsTrigger value="contestants" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Contestants</TabsTrigger>
                        <TabsTrigger value="wheels" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Creator Wheels</TabsTrigger>
                        <TabsTrigger value="broadcasts" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Broadcasts</TabsTrigger>
                        <TabsTrigger value="prizes" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Prizes</TabsTrigger>
                        <TabsTrigger value="withdrawals" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Withdrawals</TabsTrigger>
                        <TabsTrigger value="students" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Students</TabsTrigger>
                        <TabsTrigger value="partners" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Partners</TabsTrigger>
                        <TabsTrigger value="verifications" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Identity</TabsTrigger>
                        <TabsTrigger value="leaderboard_admin" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase italic tracking-widest text-white">Impact Arena</TabsTrigger>
                        <TabsTrigger value="resources_mgr" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Resources</TabsTrigger>
                        <TabsTrigger value="promo_wheel" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Promo Wheel</TabsTrigger>
                        <TabsTrigger value="hero" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Hero</TabsTrigger>
                        <TabsTrigger value="content" className="data-[state=active]:bg-pink-600 px-6 py-2.5 text-[10px] font-black uppercase text-white">Content</TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="users">
                    <Card className="bg-white/5 border-white/10 overflow-hidden shadow-2xl text-white"><div className="overflow-x-auto text-white"><table className="w-full text-left text-sm text-white"><thead className="bg-white/10 uppercase text-[10px] font-black text-gray-400"><tr><th className="px-6 py-4">User Profile</th><th className="px-6 py-4">Role</th><th className="px-6 py-4">Impact Score</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-white/5 text-white">{users.map(u => (<tr key={u.id} className="hover:bg-white/5 text-white"><td className="px-6 py-4 text-white"><div className="font-black text-sm uppercase text-white">{u.name||u.fullName}</div><div className="text-[10px] text-gray-500 font-bold">{u.email}</div></td><td className="px-6 py-4 text-white"><Badge className={cn("uppercase text-[10px] font-black px-3 py-1", u.role === 'admin' ? "bg-red-600" : u.role === 'contestant' ? "bg-pink-600" : u.role === 'voter' ? "bg-blue-600" : "bg-zinc-800")}>{u.role || 'student'}</Badge></td><td className="px-6 py-4 text-white">
                                                <span className="font-black text-pink-500 text-lg">
                                                    {(() => {
                                                        let score = 0;
                                                        if (u.role === 'contestant') {
                                                            score = ((u.votes || 0) * 10) + ((u.profileViews || 0) * 2);
                                                        } else {
                                                            score = ((u.votesCast || 0) * 5) + ((u.spTokens || 0) / 10);
                                                        }
                                                        if (u.isVerified) score = score * 1.2;
                                                        return Math.floor(score);
                                                    })()}
                                                </span>
                                            </td><td className="px-6 py-4 text-white">{onlineStatuses[u.id] ? <span className="text-green-500 text-[10px] font-black uppercase flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"/>online</span> : <span className="text-gray-600 text-[10px] font-black uppercase">Offline</span>}</td><td className="px-6 py-4 text-right flex justify-end gap-2 text-white"><Button size="icon" variant="ghost" onClick={() => openEditUser(u)} className="text-white hover:bg-white/10 h-10 w-10 rounded-xl"><Edit className="w-5 h-5" /></Button><Button size="icon" variant="ghost" onClick={() => handleDeleteUser(u.id)} className="text-red-500/40 hover:text-red-500 hover:bg-red-500/10 h-10 w-10 rounded-xl"><Trash2 className="w-5 h-5" /></Button></td></tr>))}</tbody></table></div></Card>
                </TabsContent>

                <TabsContent value="leaderboard_admin">
                    <div className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4 text-white">
                        <div className="text-white">
                            <h2 className="text-2xl font-black italic uppercase text-white tracking-tighter">Impact Arena Management</h2>
                            <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mt-1 italic">Last Cycle Reset: {lastResetDate ? new Date(lastResetDate?.toDate ? lastResetDate.toDate() : lastResetDate).toLocaleString() : 'Processing...'}</p>
                        </div>
                        <Button onClick={handleProcessWeeklyRewards} className="bg-orange-600 hover:bg-orange-700 text-white font-black uppercase text-xs h-12 px-8 rounded-2xl shadow-2xl shadow-orange-600/30 transition-all active:scale-95"><Zap className="w-5 h-5 mr-2" /> Manual Reward Override</Button>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8 text-white">
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden">
                            <CardHeader className="bg-white/5 border-b border-white/5"><CardTitle className="text-white italic uppercase text-sm font-black flex items-center gap-2"><Trophy className="w-4 h-4 text-pink-500" /> Top Contestants</CardTitle></CardHeader>
                            <CardContent className="pt-6 space-y-3">
                                {users.filter(u => u.role === 'contestant').map(u => ({...u, score: Math.floor((((u.votes||0)*10)+((u.profileViews||0)*2))*(u.isVerified?1.2:1))})).sort((a,b)=>b.score-a.score).slice(0, 50).map((u,i)=>(<div key={u.id} className="flex justify-between items-center p-4 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg"><div className="flex items-center gap-3"><span className="text-[10px] font-black text-gray-600 w-5">#{i+1}</span><span className="font-bold text-white uppercase truncate max-w-[120px]">{u.nickname||u.name}</span></div><span className="text-pink-500 font-black tracking-tight">{u.score} pts</span></div>))}
                            </CardContent>
                        </Card>
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden">
                            <CardHeader className="bg-white/5 border-b border-white/5"><CardTitle className="text-white italic uppercase text-sm font-black flex items-center gap-2"><Users className="w-4 h-4 text-blue-500" /> Top Supporters</CardTitle></CardHeader>
                            <CardContent className="pt-6 space-y-3">
                                {users.filter(u => u.role !== 'contestant' && u.role !== 'admin').map(u => ({...u, score: Math.floor((((u.votesCast||0)*5)+((u.spTokens||0)/10))*(u.isVerified?1.2:1))})).sort((a,b)=>b.score-a.score).slice(0, 50).map((u,i)=>(<div key={u.id} className="flex justify-between items-center p-4 bg-black/40 border border-white/5 rounded-xl text-sm transition-all hover:bg-black/60 shadow-lg"><div className="flex items-center gap-3"><span className="text-[10px] font-black text-gray-600 w-5">#{i+1}</span><span className="font-bold text-white uppercase truncate max-w-[120px]">{u.name}</span></div><span className="text-blue-500 font-black tracking-tight">{u.score} pts</span></div>))}
                            </CardContent>
                        </Card>
                        <Card className="bg-white/5 border-white/10 text-white shadow-2xl overflow-hidden">
                            <CardHeader className="bg-white/5 border-b border-white/5"><CardTitle className="text-white italic uppercase text-sm font-black flex items-center gap-2"><Calendar className="w-4 h-4 text-orange-500" /> Winner History</CardTitle></CardHeader>
                            <CardContent className="pt-6 space-y-4 max-h-[700px] overflow-y-auto no-scrollbar">
                                {winningHistory.map(h => (<div key={h.id} className="p-4 bg-black/20 border border-white/5 rounded-2xl space-y-2 shadow-inner"><div className="flex justify-between text-[10px] font-black uppercase mb-1"><Badge className="bg-zinc-800 text-white border-none">{h.category}</Badge><span className="text-gray-600 font-black tracking-widest">{new Date(h.weekEnding).toLocaleDateString()}</span></div>{h.winners.map((w: any, idx: number)=>(<div key={idx} className="flex justify-between text-xs py-1 border-t border-white/5 mt-1"><span className="text-gray-300 font-bold">{idx+1}. {w.name}</span><span className="text-pink-500 font-black">{w.score} pts</span></div>))}</div>))}
                            </CardContent>
                        </Card>
                    </div>
                    <div className="mt-12">
                        <Card className="bg-white/5 border-white/10 text-white shadow-[0_0_50px_rgba(234,179,8,0.05)] border-yellow-500/10 overflow-hidden">
                            <CardHeader className="bg-white/5 border-b border-white/5"><CardTitle className="text-white italic uppercase text-sm font-black flex items-center gap-2 text-white"><Crown className="w-6 h-6 text-yellow-500" /> Monthly Hall of Fame champions</CardTitle></CardHeader>
                            <CardContent className="pt-8">
                                {(() => {
                                    const winsMap: Record<string, { name: string, uid: string, wins: number }> = {};
                                    winningHistory.forEach(h => { const hDate = new Date(h.weekEnding); if (hDate.getMonth() === new Date().getMonth()) { h.winners.forEach((w: any) => { if(!winsMap[w.uid]) winsMap[w.uid]={name:w.name, uid:w.uid, wins:0}; winsMap[w.uid].wins+=1; }); } });
                                    const champs = Object.values(winsMap).sort((a,b)=>b.wins-a.wins).slice(0, 16);
                                    if (champs.length === 0) return <div className="text-center py-20 opacity-30 font-black uppercase italic tracking-[0.5em]">Awaiting monthly champions...</div>;
                                    return (<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-white">{champs.map((c, i) => (<div key={c.uid} className="p-6 rounded-[2rem] bg-gradient-to-br from-yellow-500/10 via-zinc-900/50 to-transparent border border-yellow-500/20 text-center space-y-4 shadow-2xl"><div className="relative inline-block"><div className="w-16 h-16 rounded-full bg-zinc-800 mx-auto flex items-center justify-center border-2 border-yellow-500 text-3xl shadow-[0_0_30px_rgba(234,179,8,0.3)]">🏆</div><Badge className="absolute -bottom-2 -right-4 bg-yellow-600 text-[12px] font-black h-8 px-4 rounded-full shadow-xl">{c.wins} WINS</Badge></div><p className="text-lg font-black text-white uppercase italic truncate tracking-tight">{c.name}</p><Button onClick={()=>handleAwardMonthlyBonus(c)} className="w-full bg-yellow-600 hover:bg-yellow-500 h-12 text-xs font-black uppercase text-black rounded-2xl shadow-xl shadow-yellow-600/20 transition-all active:scale-95">Award MVP Bonus</Button></div>))}</div>);
                                })()}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Rest of Tabs Restored with Full Layout and Readability */}
                <TabsContent value="contestants"><div className="flex justify-end mb-6"><Button onClick={() => setAddContestantOpen(true)} className="bg-pink-600 font-black uppercase h-12 px-8 rounded-2xl shadow-xl shadow-pink-600/20 text-white"><Plus className="w-5 h-5 mr-2" /> Add New Contestant</Button></div><div className="grid md:grid-cols-2 gap-6 text-white">{contestants.map(c => (<Card key={c.id} className="bg-white/5 border-white/10 flex items-center p-6 gap-6 text-white shadow-2xl transition-all hover:bg-white/10"><img src={c.profileUrl || ''} className="w-24 h-24 rounded-[2rem] bg-gray-800 object-cover border-4 border-white/5 shadow-2xl" /><div className="flex-1 text-white"><h3 className="font-black text-2xl text-white italic uppercase tracking-tighter">{c.nickname || c.name}</h3><div className="flex gap-8 text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mt-2"><span>Votes: <b className="text-pink-500 text-lg">{c.votes || 0}</b></span><span>Views: <b className="text-blue-400 text-lg">{c.profileViews || 0}</b></span></div></div><div className="flex flex-col gap-3 text-white"><Button size="sm" variant="outline" onClick={() => openEditUser(c)} className="text-white border-white/10 font-black uppercase h-10 px-6 rounded-xl hover:bg-white/5">Settings</Button><Button size="sm" variant="destructive" onClick={() => handleDeleteUser(c.id)} className="font-black uppercase h-10 px-6 rounded-xl">Remove</Button></div></Card>))}</div></TabsContent>
                <TabsContent value="wheels"><div className="grid md:grid-cols-2 gap-6 text-white">{wheels.map(w => (<Card key={w.id} className="bg-white/5 border-white/10 p-8 text-white shadow-2xl"><div className="flex justify-between items-start text-white"><div className="space-y-2"><h3 className="text-2xl font-black italic uppercase text-white tracking-tighter">{w.wheelConfig?.title || w.title}</h3><div className="flex items-center gap-3"><Badge variant={w.status === 'active' ? 'default' : 'secondary'} className="uppercase font-black px-4 h-6 text-[10px] tracking-widest">{w.status}</Badge><span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{w.totalSpins || 0} Spins</span></div></div><div className="flex gap-3 text-white"><Button onClick={() => handleApproveWheel(w.id)} className="bg-green-600 text-white font-black uppercase h-10 px-6 rounded-xl shadow-lg shadow-green-600/20">Live</Button><Button onClick={() => handleRejectWheel(w.id)} variant="destructive" className="font-black uppercase h-10 px-6 rounded-xl">Block</Button></div></div></Card>))}</div></TabsContent>
                <TabsContent value="broadcasts"><Card className="bg-white/5 border-white/10 p-10 space-y-8 text-white shadow-2xl max-w-3xl mx-auto"><div className="space-y-6 text-white"><div className="space-y-2"><Label className="text-xs font-black uppercase text-gray-500 tracking-widest ml-1">Alert Headline</Label><Input placeholder="E.G. NEW CHALLENGE ALERT!" value={broadcastForm.title} onChange={e => setBroadcastForm({...broadcastForm, title: e.target.value})} className="bg-black border-white/10 text-white h-14 text-lg font-black uppercase italic rounded-2xl" /></div><div className="space-y-2"><Label className="text-xs font-black uppercase text-gray-500 tracking-widest ml-1">Message Content</Label><Textarea placeholder="WHAT DO YOU WANT TO TELL THE COMMUNITY?" value={broadcastForm.content} onChange={e => setBroadcastForm({...broadcastForm, content: e.target.value})} className="bg-black border-white/10 text-white min-h-[180px] text-base leading-relaxed rounded-2xl" /></div></div><Button onClick={handleSendBroadcast} className="w-full bg-pink-600 hover:bg-pink-500 text-white font-black uppercase h-16 text-lg rounded-[1.5rem] shadow-2xl shadow-pink-600/30 transition-all active:scale-95 tracking-[0.2em]">Blast Global Broadcast</Button></Card></TabsContent>
                <TabsContent value="prizes"><div className="grid gap-6 text-white">{pendingPrizes.length === 0 ? <div className="text-center py-32 opacity-20 font-black uppercase italic tracking-[0.5em] text-white">No prizes awaiting verification</div> : pendingPrizes.map(p => (<Card key={p.id} className="bg-white/5 border-white/10 p-8 flex justify-between items-center text-white shadow-2xl rounded-[2rem]"><div className="space-y-2 text-white"><p className="font-black text-3xl uppercase italic text-white tracking-tighter">{p.prize?.label}</p><div className="flex items-center gap-3"><p className="text-sm text-pink-500 font-black uppercase tracking-widest bg-pink-500/10 px-4 py-1.5 rounded-full shadow-inner border border-pink-500/10">Winner: {p.userData?.name}</p><span className="text-[10px] text-gray-600 font-bold uppercase">{new Date(p.timestamp?.toDate ? p.timestamp.toDate() : p.timestamp).toLocaleString()}</span></div></div><Button size="lg" className="bg-green-600 hover:bg-green-500 text-white font-black uppercase shadow-2xl shadow-green-600/40 h-16 px-12 rounded-2xl transition-all active:scale-95" onClick={() => handleApprovePrize(p.userId, p.id, p.prize)}>Approve & Release Reward</Button></Card>))}</div></TabsContent>
                <TabsContent value="withdrawals"><div className="grid gap-6 text-white">{withdrawalRequests.length === 0 ? <div className="text-center py-32 opacity-20 font-black uppercase italic tracking-[0.5em] text-white">No active payout requests</div> : withdrawalRequests.map(r => (<Card key={r.id} className="bg-white/5 border-white/10 p-8 text-white space-y-6 shadow-2xl rounded-[2rem]"><div className="flex justify-between items-center text-white"><div className="space-y-1"><p className="font-black text-4xl text-white italic uppercase tracking-tighter">₦{r.amount?.toLocaleString()}</p><Badge className="bg-zinc-900 text-xs uppercase tracking-widest text-orange-500 font-black h-8 px-6 rounded-full border border-orange-500/20">{r.status}</Badge></div><div className="text-right space-y-1"><p className="text-lg text-white font-black uppercase tracking-widest">{r.userData?.name}</p><p className="text-xs text-gray-500 font-bold uppercase">{new Date(r.timestamp?.toDate ? r.timestamp.toDate() : r.timestamp).toLocaleString()}</p></div></div><div className="grid grid-cols-2 gap-4 bg-black/40 p-6 rounded-2xl border border-white/5 text-sm uppercase font-black"><div className="space-y-1"><p className="text-gray-600 text-[10px]">Bank Institution</p><p className="text-white">{r.bankDetails?.bankName}</p></div><div className="space-y-1"><p className="text-gray-600 text-[10px]">Account Identity</p><p className="text-white">{r.bankDetails?.accountNumber}</p></div><div className="col-span-2 pt-3 border-t border-white/5"><p className="text-gray-600 text-[10px]">Full Account Holder Name</p><p className="text-emerald-500 tracking-widest">{r.bankDetails?.accountName}</p></div></div><div className="flex gap-4 text-white"><Button onClick={() => handleUpdateWithdrawalStatus(r.userId, r.id, 'Approved')} size="lg" className="bg-green-600 hover:bg-green-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-xl shadow-green-600/20">Approve Request</Button><Button onClick={() => handleUpdateWithdrawalStatus(r.userId, r.id, 'Paid')} size="lg" className="bg-blue-600 hover:bg-blue-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-xl shadow-blue-600/20">Execute Payout</Button></div></Card>))}</div></TabsContent>
                <TabsContent value="students"><Card className="bg-white/5 border-white/10 overflow-hidden shadow-2xl text-white rounded-[2rem]"><div className="overflow-x-auto text-white"><table className="w-full text-left text-white"><thead className="bg-white/10 uppercase text-[12px] font-black text-gray-400 text-white"><tr><th className="px-8 py-6">Student Identity</th><th className="px-8 py-6">Campus & Institution</th><th className="px-8 py-6">Mobile Contact</th><th className="px-8 py-6 text-right">Ecosystem Tokens</th></tr></thead><tbody className="divide-y divide-white/5 text-white">{users.filter(u => u.role === 'student').map(s => (<tr key={s.id} className="hover:bg-white/5 text-white transition-colors"><td className="px-8 py-6 text-white"><div className="font-black text-base uppercase text-white tracking-tight">{s.name}</div><div className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-1">{s.email}</div></td><td className="px-8 py-6 text-white"><div className="font-bold text-sm text-white">{s.institution}</div><div className="text-[10px] text-pink-500 font-black uppercase tracking-[0.2em] mt-1">{s.department}</div></td><td className="px-8 py-6 text-sm font-mono text-white tracking-widest">{s.phone}</td><td className="px-8 py-6 text-right font-black text-pink-500 text-2xl text-white tracking-tighter">{s.spTokens || 0} <span className="text-xs opacity-50">SP</span></td></tr>))}</tbody></table></div></Card></TabsContent>
                <TabsContent value="partners"><div className="grid gap-8 text-white">{partnerRequests.map(p => (<Card key={p.id} className="bg-white/5 border-white/10 p-10 text-white space-y-6 shadow-2xl rounded-[2.5rem] transition-all hover:border-pink-500/20"><div className="flex justify-between items-start text-white"><div><Badge className="bg-pink-600 font-black uppercase text-[10px] px-4 py-1 rounded-full mb-3 shadow-lg">{p.partnerType}</Badge><h3 className="text-3xl font-black italic uppercase text-white tracking-tighter">{p.organization}</h3><p className="text-sm text-gray-500 font-black uppercase tracking-widest mt-1 text-white">{p.firstName} {p.lastName} • {p.email} • {p.phone}</p></div><Badge className="bg-zinc-900 border border-white/10 text-white font-black uppercase text-xs px-4 py-2 rounded-xl">{p.status}</Badge></div><div className="bg-black/40 p-8 rounded-3xl border border-white/5 italic text-base text-gray-300 leading-relaxed text-white shadow-inner shadow-black">"{p.proposal}"</div><div className="flex gap-4 pt-4 text-white"><Button onClick={() => handleUpdatePartnerStatus(p.id, 'approved')} className="bg-green-600 hover:bg-green-500 flex-1 text-white font-black uppercase h-14 rounded-2xl shadow-2xl shadow-green-600/20 tracking-widest text-sm">Approve Partnership</Button><Button onClick={() => handleUpdatePartnerStatus(p.id, 'rejected')} variant="destructive" className="flex-1 font-black uppercase h-14 rounded-2xl tracking-widest text-sm text-white">Reject Proposal</Button></div></Card>))}</div></TabsContent>
                <TabsContent value="verifications"><Card className="bg-white/5 border-white/10 p-10 text-white shadow-2xl rounded-[3rem] border-white/5"><h3 className="text-2xl font-black italic uppercase mb-12 border-b border-white/10 pb-6 text-white tracking-tighter">Identity Verification Review</h3><div className="space-y-8 text-white">{users.filter(u=>u.verificationStatus==='pending').map(u=>(<div key={u.id} className="p-8 bg-black/40 rounded-[2.5rem] border border-white/5 flex flex-col md:flex-row justify-between items-center text-white gap-8 shadow-2xl"><div className="text-white space-y-2"><div className="flex items-center gap-3"><p className="font-black text-2xl text-white uppercase tracking-tighter">{u.name}</p><Badge className="bg-blue-600/10 text-blue-400 border border-blue-500/20 text-[10px] font-black uppercase tracking-widest h-6 px-3">PENDING</Badge></div><p className="text-sm text-gray-500 font-bold uppercase tracking-[0.2em] text-white">{u.email}</p><div className="flex gap-4 pt-2 text-[10px] font-black text-gray-600 uppercase tracking-widest"><span>INST: {u.institution}</span><span>•</span><span>DEPT: {u.department}</span></div></div><div className="flex gap-4 text-white w-full md:w-auto"><Button onClick={async ()=>{const b=writeBatch(db); b.update(doc(db,"users",u.id),{isVerified:true, verificationStatus:'approved', verificationType:'paid_blue', spTokens:increment(1000)}); await b.commit(); toast.success("Approved");}} className="bg-green-600 hover:bg-green-500 text-white font-black uppercase h-14 px-10 rounded-2xl shadow-2xl shadow-green-600/30 transition-all flex-1 md:flex-initial">Approve Verification</Button></div></div>))}</div></Card></TabsContent>
                <TabsContent value="resources_mgr"><Card className="bg-zinc-900 border-white/20 p-10 space-y-8 text-white shadow-2xl rounded-[3rem] max-w-4xl mx-auto"><div className="space-y-6 text-white text-center"><h3 className="text-3xl font-black italic uppercase text-white tracking-tighter">Digital Assets Manager</h3><p className="text-sm text-gray-500 font-black uppercase tracking-widest">Upload e-books, courses and resources</p></div><div className="space-y-6 text-white"><div className="space-y-2"><Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest ml-2">Material Title</Label><Input placeholder="ENTER THE TITLE OF THE RESOURCE" value={resourceForm.title} onChange={e => setResourceForm({...resourceForm, title: e.target.value})} className="bg-black border-white/10 text-white h-14 font-black uppercase text-lg italic rounded-2xl px-6" /></div><div className="space-y-2"><Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest ml-2">Access Price (SP Tokens)</Label><Input type="number" placeholder="0" value={resourceForm.price} onChange={e => setResourceForm({...resourceForm, price: parseInt(e.target.value) || 0})} className="bg-black border-white/10 text-white h-14 font-black text-2xl text-pink-500 rounded-2xl px-6 text-center" /></div></div><Button onClick={handleAddResource} className="w-full bg-pink-600 hover:bg-pink-500 uppercase font-black h-16 text-xl shadow-2xl shadow-pink-600/40 rounded-3xl transition-all active:scale-95 tracking-[0.2em]">Publish to Marketplace</Button></Card></TabsContent>
                <TabsContent value="promo_wheel"><Card className="bg-white/5 border-white/10 p-12 text-white shadow-2xl rounded-[3rem] border-white/5"><h3 className="font-black italic uppercase mb-12 text-white text-3xl tracking-tighter text-center">Ecosystem Spin Game Control</h3><div className="flex flex-col md:flex-row items-center justify-between bg-black/40 p-10 rounded-[2.5rem] border border-white/5 text-white gap-8"><div className="space-y-2"><p className="font-black text-2xl uppercase text-white italic tracking-tighter">Spin-to-Win Availability</p><p className="text-sm text-gray-500 font-black uppercase tracking-widest leading-relaxed">Turn this OFF to stop all users from accessing the daily free spin rewards.</p></div><Switch checked={promoWheelConfig.isActive} onCheckedChange={(c)=>setPromoWheelConfig({...promoWheelConfig, isActive:c})} className="scale-150 shadow-2xl" /></div></Card></TabsContent>
                <TabsContent value="hero"><div className="grid gap-6 text-white">{heroSlides.map(s => (<Card key={s.id} className="bg-white/5 border-white/10 p-8 flex justify-between items-center text-white group hover:bg-white/10 transition-all shadow-xl rounded-[2rem] border-white/5"><div className="flex items-center gap-8 text-white"><div className="w-16 h-16 rounded-2xl bg-pink-600/10 flex items-center justify-center text-pink-500 border border-pink-500/20 shadow-inner"><ImagePlus className="w-8 h-8" /></div><span className="font-black text-white uppercase italic tracking-tighter text-2xl">{s.title}</span></div><Button onClick={() => handleDeleteSlide(s.id)} variant="ghost" className="text-red-500 hover:text-red-400 hover:bg-red-500/10 h-16 w-16 rounded-2xl transition-all"><Trash2 className="w-8 h-8" /></Button></Card>))}</div></TabsContent>
                <TabsContent value="content"><Card className="bg-white/5 border-white/10 p-12 text-white shadow-2xl rounded-[3rem] border-white/5"><div className="text-center space-y-6"><h3 className="font-black italic uppercase text-white text-3xl tracking-tighter">Master Ecosystem Text Settings</h3><p className="text-sm text-gray-500 font-black uppercase tracking-widest max-w-lg mx-auto">Update home page titles, descriptions and site-wide labels in real-time.</p><Button onClick={()=>{setTempContent(siteContent); setEditingContent(true);}} variant="outline" className="text-white border-white/10 font-black uppercase px-12 h-16 text-lg rounded-3xl hover:bg-white/5 transition-all active:scale-95 shadow-2xl">Launch Visual Content Editor</Button></div></Card></TabsContent>
            </Tabs>
        </div>

        <Dialog open={!!editingUser} onOpenChange={(o) => { if(!o) { setEditingUser(null); setEditingUserBank(null); } }}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white w-[95vw] sm:max-w-[550px] max-h-[90vh] overflow-y-auto p-10 rounded-[3rem] shadow-2xl text-white no-scrollbar">
                <DialogHeader className="mb-8 text-white text-center"><DialogTitle className="text-3xl font-black italic uppercase text-white tracking-tighter">User Master Settings</DialogTitle><DialogDescription className="text-[10px] text-gray-600 uppercase font-black tracking-[0.2em] mt-1">Full profile, moderate and economic controls</DialogDescription></DialogHeader>
                <div className="space-y-8 text-white">
                    <div className="grid grid-cols-2 gap-6 text-white">
                        <div className="space-y-2 text-white"><Label className="text-xs uppercase text-gray-500 font-black tracking-widest ml-2">Identity Name</Label><Input value={editingUser?.name || ''} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="bg-black/40 border-white/10 h-14 text-base text-white font-black uppercase tracking-tight rounded-2xl px-6" /></div>
                        <div className="space-y-2 text-white"><Label className="text-xs uppercase text-gray-500 font-black tracking-widest ml-2">Email Identity</Label><Input value={editingUser?.email || ''} readOnly className="bg-black/20 border-white/10 text-gray-400 h-14 text-sm rounded-2xl px-6 italic" /></div>
                    </div>
                    <div className="pt-2 border-t border-white/5 space-y-4 text-white">
                        <div className="p-6 bg-black/40 rounded-[2rem] border border-white/5 shadow-inner space-y-4">
                            <div className="flex items-center justify-between"><div className="space-y-1"><p className="text-base font-black text-pink-500 uppercase italic tracking-tighter">Verification Active</p><p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Badge status on profile and feed</p></div><Switch checked={editingUser?.isVerified || false} onCheckedChange={(c) => setEditingUser({...editingUser, isVerified: c})} className="scale-125 shadow-2xl" /></div>
                            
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
                    <div className="pt-2 border-t border-white/5 space-y-6 text-white">
                        <Label className="text-blue-400 font-black uppercase text-[11px] tracking-[0.3em] ml-2">Economy & Security</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-black/40 p-6 rounded-[2rem] border border-white/5 shadow-2xl">
                            <div className="space-y-2 text-white"><Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block">Token Balance</Label><Input type="number" value={editingUser?.spTokens ?? ''} onChange={e => setEditingUser({...editingUser, spTokens: e.target.value === '' ? '' : Number(e.target.value)})} className="bg-black/60 h-14 text-2xl text-white border-white/10 font-black rounded-2xl text-center shadow-inner" /></div>
                            <div className="space-y-2 text-white text-center">
                                <Label className="text-[10px] text-gray-500 uppercase font-black tracking-widest block">Naira Balance</Label>
                                <div className="h-14 flex items-center justify-center bg-zinc-900 border border-white/5 rounded-2xl shadow-inner">
                                    <span className="text-2xl font-black text-emerald-400 tracking-tighter italic">₦{(editingUserBank?.balance || 0).toLocaleString()}</span>
                                </div>
                            </div>
                            <div className="col-span-full space-y-3 pt-2 border-t border-white/5">
                                <Label className="text-[10px] text-gray-500 uppercase font-black ml-2 text-center block">Access Control</Label>
                                <div className="flex gap-2">
                                    <button onClick={() => setEditingUser({...editingUser, isSuspended: !editingUser?.isSuspended})} className={cn("flex-1 text-[10px] font-black uppercase h-12 rounded-xl border transition-all shadow-xl", editingUser?.isSuspended ? "bg-red-600 text-white border-red-500" : "bg-zinc-800 text-gray-500 border-white/5")}>Suspend Access</button>
                                    <button onClick={() => setEditingUser({...editingUser, isShadowbanned: !editingUser?.isShadowbanned})} className={cn("flex-1 text-[10px] font-black uppercase h-12 rounded-xl border transition-all shadow-xl", editingUser?.isShadowbanned ? "bg-orange-600 text-white border-orange-500" : "bg-zinc-800 text-gray-500 border-white/5")}>Shadowban</button>
                                </div>
                            </div>
                        </div>
                    </div>
                    {editingUserBank && (
                        <div className="pt-2 border-t border-white/5 space-y-4 text-white">
                            <Label className="text-emerald-400 font-black uppercase text-[11px] tracking-[0.3em] ml-2">Secure Financial Data</Label>
                            <div className="space-y-4 bg-black/40 p-6 rounded-[2rem] border border-white/5 text-white">
                                <div className="space-y-1"><Label className="text-[10px] text-gray-600 uppercase font-black ml-2">Bank Institution</Label><Input value={editingUserBank.bankName} className="bg-black/40 h-12 text-sm text-white font-black uppercase border-white/10 rounded-xl px-6" readOnly /></div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-white">
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between ml-2"><Label className="text-[10px] text-gray-600 uppercase font-black">Account No</Label><button onClick={() => { navigator.clipboard.writeText(editingUserBank.accountNumber); toast.success("Copied to clipboard!"); }} className="text-blue-400 hover:text-blue-300 transition-colors"><Copy className="w-4 h-4" /></button></div>
                                        <Input value={editingUserBank.accountNumber} className="bg-black/40 h-12 text-base text-white font-mono rounded-xl px-6 border-white/5" readOnly />
                                    </div>
                                    <div className="space-y-1"><Label className="text-[10px] text-gray-600 uppercase font-black ml-2">Verified Holder</Label><Input value={editingUserBank.accountName} className="bg-black/40 h-12 text-xs text-white font-bold uppercase rounded-xl px-4" readOnly /></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                <DialogFooter className="mt-12 text-white"><Button onClick={handleUpdateUser} className="bg-blue-600 hover:bg-blue-700 h-16 text-base font-black uppercase w-full text-white rounded-[1.5rem] shadow-2xl shadow-blue-600/30 transition-all active:scale-95 tracking-widest">Apply Ecosystem Update</Button></DialogFooter>
            </DialogContent>
        </Dialog>

        <Dialog open={addContestantOpen} onOpenChange={setAddContestantOpen}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white max-w-xl p-10 rounded-[3rem] shadow-2xl text-white">
                <DialogHeader className="mb-8 text-center text-white"><DialogTitle className="text-3xl font-black text-white uppercase italic tracking-tighter">Onboard Contestant</DialogTitle><DialogDescription className="text-gray-600 font-black uppercase text-[10px] tracking-widest mt-1">Create an authenticated contestant account</DialogDescription></DialogHeader>
                <div className="space-y-6 py-4 text-white">
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-gray-500 ml-3 tracking-widest">Full Legal Name</Label><Input placeholder="ENTER FULL NAME" value={newContestant.name} onChange={e => setNewContestant({...newContestant, name: e.target.value})} className="bg-black/40 border-white/10 text-white h-14 rounded-2xl px-6 text-lg font-bold" /></div>
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-gray-500 ml-3 tracking-widest">Login E-Mail</Label><Input placeholder="EMAIL@ADDRESS.COM" value={newContestant.email} onChange={e => setNewContestant({...newContestant, email: e.target.value})} className="bg-black/40 border-white/10 text-white h-14 rounded-2xl px-6 text-lg font-bold" /></div>
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-gray-500 ml-3 tracking-widest">Secure Password</Label><Input type="password" placeholder="••••••••" value={newContestant.password} onChange={e => setNewContestant({...newContestant, password: e.target.value})} className="bg-black/40 border-white/10 text-white h-14 rounded-2xl px-6 text-lg font-bold" /></div>
                </div>
                <DialogFooter className="mt-12 text-white"><Button onClick={handleAddContestant} disabled={addingContestant} className="bg-pink-600 hover:bg-pink-500 w-full h-16 text-white font-black uppercase text-base rounded-[1.5rem] shadow-2xl shadow-pink-600/30 transition-all active:scale-95 tracking-[0.2em]">{addingContestant ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Confirm New Contestant'}</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
