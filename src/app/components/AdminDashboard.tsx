import { useState, useEffect, useRef } from 'react';
import { Users, Trophy, TrendingUp, UserCog, Bell, Download, Shield, Trash2, Edit, Plus, X, Save, MessageSquare, Globe, Newspaper, ImagePlus, Loader2, Eye, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { cn } from './ui/utils';
import { toast } from 'sonner';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, onSnapshot, addDoc, setDoc, orderBy, collectionGroup, getDoc } from 'firebase/firestore';
import { db, rtdb, firebaseConfig } from '../../utils/firebase';
import { ref as rtdbRef, onValue } from 'firebase/database';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import ReactCrop, { type Crop, type PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number) {
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 90 }, aspect, mediaWidth, mediaHeight),
    mediaWidth,
    mediaHeight,
  )
}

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

  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingContent, setEditingContent] = useState<boolean>(false);
  const [tempContent, setTempContent] = useState<any>({});
  const [editingBroadcast, setEditingBroadcast] = useState<any>(null);

  const [broadcastForm, setBroadcastForm] = useState({ title: '', content: '', linkURL: '', imageURL: '', targetPage: 'all' });
  const [broadcastDuration, setBroadcastDuration] = useState({ hours: 24, minutes: 0, seconds: 0 });
  const [broadcastFile, setBroadcastFile] = useState<File | null>(null);

  const [addSlideOpen, setAddSlideOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [newSlide, setNewSlide] = useState({ title: '', type: 'image', url: '', link: '', active: true });
  const [slideFile, setSlideFile] = useState<File | null>(null);
  
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [imgSrc, setImgSrc] = useState('');
  const [showCrop, setShowCrop] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const [addContestantOpen, setAddContestantOpen] = useState(false);
  const [addingContestant, setAddingContestant] = useState(false);
  const [newContestant, setNewContestant] = useState({ name: '', email: '', password: '', nickname: '', businessType: '', university: '', department: '', bio: '' });
  const [contestantImage, setContestantImage] = useState<File | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubContestants = onSnapshot(query(collection(db, "users"), where("role", "==", "contestant")), (snap) => setContestants(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubVotes = onSnapshot(collection(db, "votes"), (snap) => setVotes(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubBroadcasts = onSnapshot(query(collection(db, "broadcasts"), orderBy("timestamp", "desc")), (snap) => setBroadcasts(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubHero = onSnapshot(collection(db, "hero_content"), (snap) => setHeroSlides(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubContent = onSnapshot(doc(db, "site_content", "main"), (doc) => { if (doc.exists()) setSiteContent(doc.data()); });
    const unsubWheels = onSnapshot(collection(db, "wheels"), (snap) => setWheels(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    
    const unsubPromoWheel = onSnapshot(doc(db, "wheels", "promo_wheel"), (doc) => {
        if (doc.exists()) setPromoWheelConfig(doc.data());
    });

    // Listener for all won prizes (Pending Approval)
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

    // Listener for all withdrawal requests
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
        const statuses = snapshot.val();
        setOnlineCount(statuses ? Object.values(statuses).filter((s: any) => s.isOnline).length : 0);
    });
    setLoading(false);
    return () => { 
        clearInterval(timer); 
        unsubUsers(); unsubContestants(); unsubVotes(); unsubBroadcasts(); unsubHero(); unsubContent(); unsubStatus(); unsubPromoWheel(); unsubPrizes(); unsubWithdrawals(); unsubWheels();
    };
  }, []);

  const handleUpdateUser = async () => { if (editingUser) { try { await updateDoc(doc(db, "users", editingUser.id), editingUser); setEditingUser(null); toast.success("User updated"); } catch(e) { toast.error("Update failed"); } }};
  const handleDeleteUser = async (id: string) => { if (confirm("Are you sure you want to delete this user?")) { try { await deleteDoc(doc(db, "users", id)); toast.success("User deleted"); } catch(e) { toast.error("Delete failed"); } }};
  const uploadToCloudinary = async (file: File) => { const data = new FormData(); data.append('file', file); data.append('upload_preset', 'studentpreneur'); const res = await fetch(`https://api.cloudinary.com/v1_1/drivga8nv/image/upload`, { method: 'POST', body: data }); if (!res.ok) throw new Error('Upload failed'); const result = await res.json(); return result.secure_url; };
  const openEditBroadcast = (b: any) => { setEditingBroadcast(b); setBroadcastForm({ title: b.title, content: b.content, linkURL: b.linkURL || '', imageURL: b.imageURL || '', targetPage: b.targetPage || 'all' }); const dur = b.duration > 1000 ? b.duration : (b.duration || 0) * 3600000; setBroadcastDuration({ hours: Math.floor(dur / 3600000), minutes: Math.floor((dur % 3600000) / 60000), seconds: Math.floor(((dur % 3600000) % 60000) / 1000) }); setBroadcastFile(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleSendBroadcast = async () => {
      if (!broadcastForm.title || !broadcastForm.content) {
          toast.error("Title and Content are required");
          return;
      }

      setLoading(true);
      const toastId = toast.loading(editingBroadcast ? "Updating broadcast..." : "Sending broadcast...");

      try {
          let finalImageURL = broadcastForm.imageURL;
          if (broadcastFile) {
              finalImageURL = await uploadToCloudinary(broadcastFile);
          }

          const durationMs = (
              (parseInt(String(broadcastDuration.hours)) || 0) * 3600 +
              (parseInt(String(broadcastDuration.minutes)) || 0) * 60 +
              (parseInt(String(broadcastDuration.seconds)) || 0)
          ) * 1000;

          const data = {
              ...broadcastForm,
              imageURL: finalImageURL,
              duration: durationMs,
          };
          
          if (editingBroadcast) {
            await updateDoc(doc(db, "broadcasts", editingBroadcast.id), data);
          } else {
            await addDoc(collection(db, "broadcasts"), { ...data, timestamp: new Date().toISOString() });
          }

          await addDoc(collection(db, "announcements"), {
              title: broadcastForm.title,
              content: broadcastForm.content,
              link: broadcastForm.linkURL,
              timestamp: new Date().toISOString(),
              type: 'broadcast'
          });

          toast.success(editingBroadcast ? "Broadcast updated" : "Broadcast sent", { id: toastId });
          
          setEditingBroadcast(null);
          setBroadcastForm({ title: '', content: '', linkURL: '', imageURL: '', targetPage: 'all' });
          setBroadcastDuration({ hours: 24, minutes: 0, seconds: 0 });
          setBroadcastFile(null);
      } catch (e) { 
          console.error(e);
          toast.error(editingBroadcast ? "Update failed" : "Send failed", { id: toastId }); 
      } finally {
          setLoading(false);
      }
  };
  const handleDeleteBroadcast = async (id: string) => { if (confirm("Delete?")) { await deleteDoc(doc(db, "broadcasts", id)); toast.success("Broadcast deleted"); } };
  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files && e.target.files.length > 0) { const file = e.target.files[0]; setSlideFile(file); if (file.type.startsWith('image/')) { const reader = new FileReader(); reader.addEventListener('load', () => setImgSrc(reader.result?.toString() || '')); reader.readAsDataURL(file); setShowCrop(true); } else { setShowCrop(false); } }};
  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => { const { width, height } = e.currentTarget; setCrop(centerAspectCrop(width, height, 16 / 9)); };
  const generateCroppedBlob = async () => {
      if (completedCrop && imgRef.current && previewCanvasRef.current) {
          const image = imgRef.current;
          const canvas = previewCanvasRef.current;
          const crop = completedCrop;
          const scaleX = image.naturalWidth / image.width;
          const scaleY = image.naturalHeight / image.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;
          canvas.width = Math.floor(crop.width * scaleX);
          canvas.height = Math.floor(crop.height * scaleY);
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(image, crop.x * scaleX, crop.y * scaleY, crop.width * scaleX, crop.height * scaleY, 0, 0, canvas.width, canvas.height);
          return new Promise<Blob | null>((resolve) => { canvas.toBlob((blob) => { resolve(blob); }, 'image/jpeg', 0.95); });
      }
      return null;
  };

  const handleSaveSlide = async () => {
      if (!newSlide.title) { toast.error("Title required"); return; }
      if (!slideFile && !newSlide.url && !editingSlideId) { toast.error("Media required"); return; }
      setLoading(true); 
      const toastId = toast.loading(editingSlideId ? "Updating..." : "Uploading...");
      try {
          let mediaUrl = newSlide.url;
          let fileToUpload = slideFile;
          if (showCrop && imgSrc && newSlide.type === 'image') {
              const blob = await generateCroppedBlob();
              if (blob) fileToUpload = new File([blob], "hero.jpg", { type: "image/jpeg" });
          }
          if (fileToUpload) mediaUrl = await uploadToCloudinary(fileToUpload);
          if (editingSlideId) {
              await updateDoc(doc(db, "hero_content", editingSlideId), { ...newSlide, url: mediaUrl, updatedAt: new Date().toISOString() });
              toast.success("Updated", { id: toastId });
          } else {
              await addDoc(collection(db, "hero_content"), { ...newSlide, url: mediaUrl, createdAt: new Date().toISOString() });
              toast.success("Added", { id: toastId });
          }
          setAddSlideOpen(false); setEditingSlideId(null); setNewSlide({ title: '', type: 'image', url: '', link: '', active: true }); setSlideFile(null); setImgSrc(''); setShowCrop(false);
      } catch (e) { toast.error("Failed", { id: toastId }); } finally { setLoading(false); }
  };

  const openEditSlide = (slide: any) => {
      setEditingSlideId(slide.id);
      setNewSlide({ title: slide.title, type: slide.type, url: slide.url, link: slide.link || '', active: slide.active });
      setSlideFile(null); setImgSrc(''); setShowCrop(false); setAddSlideOpen(true);
  };

  const handleDeleteSlide = async (id: string) => {
      if(!confirm("Delete?")) return;
      await deleteDoc(doc(db, "hero_content", id));
      toast.success("Deleted");
  };

  const handleSaveContent = async () => {
      try {
          await setDoc(doc(db, "site_content", "main"), tempContent, { merge: true });
          setEditingContent(false);
          toast.success("Content updated");
      } catch (e) { toast.error("Failed to save content"); }
  };

  const handleSavePromoWheel = async () => {
    setLoading(true);
    try {
        const config = { ...promoWheelConfig };
        
        // Sanitize the nested wheelConfig structure
        if (config.wheelConfig) {
            config.wheelConfig.spinsPerUser = Number(config.wheelConfig.spinsPerUser) || 1;
            config.wheelConfig.prizes = (config.wheelConfig.prizes || []).map((p: any) => ({
                ...p,
                weight: Number(p.weight) || 0,
                quantity: Number(p.quantity) || 0,
                type: p.type || 'gift'
            }));
            config.wheelConfig.challenges = (config.wheelConfig.challenges || []).map((c: any) => ({
                ...c,
                spinsReward: Number(c.spinsReward) || 1
            }));

            // Sync root fields for backward compatibility
            config.dailyFreeSpins = config.wheelConfig.spinsPerUser;
            config.prizes = config.wheelConfig.prizes;
            config.challenges = config.wheelConfig.challenges;
            config.title = config.wheelConfig.title;
        }

        await setDoc(doc(db, "wheels", "promo_wheel"), config, { merge: true });
        toast.success("Promo wheel settings saved!");
    } catch (error) {
        console.error("Failed to save promo wheel settings:", error);
        toast.error("Failed to save settings.");
    } finally {
        setLoading(false);
    }
  };

  const handleApprovePrize = async (userId: string, transId: string, prize: any) => {
    try {
        const transRef = doc(db, `wallets/${userId}/transactions`, transId);
        const walletRef = doc(db, "wallets", userId);

        // Update transaction status
        await updateDoc(transRef, { status: 'Available' });

        // If it's a cash prize (value exists), add to wallet balance
        if (prize.value) {
            const wSnap = await getDoc(walletRef);
            const currentBalance = wSnap.exists() ? wSnap.data().balance || 0 : 0;
            await updateDoc(walletRef, { balance: currentBalance + prize.value });
        }

        toast.success("Prize approved and credited!");
    } catch (error) {
        console.error(error);
        toast.error("Failed to approve prize.");
    }
  };

  const handleUpdateWithdrawalStatus = async (userId: string, transId: string, newStatus: 'Approved' | 'Paid' | 'Rejected') => {
    try {
        const transRef = doc(db, `wallets/${userId}/transactions`, transId);
        await updateDoc(transRef, { status: newStatus });
        toast.success(`Withdrawal marked as ${newStatus}.`);
    } catch (error) {
        console.error(error);
        toast.error("Failed to update status.");
    }
  };

  const handleApproveWheel = async (wheelId: string) => {
    if (!confirm("Approve this wheel? It will become active immediately.")) return;
    try {
        await updateDoc(doc(db, "wheels", wheelId), { status: 'active', isActive: true });
        toast.success("Wheel approved!");
    } catch (error) {
        toast.error("Failed to approve wheel.");
    }
  };

  const handleRejectWheel = async (wheelId: string) => {
      const reason = prompt("Enter rejection reason:");
      if (!reason) return;
      try {
          await updateDoc(doc(db, "wheels", wheelId), { status: 'rejected', rejectionReason: reason, isActive: false });
          toast.success("Wheel rejected.");
      } catch (error) {
          toast.error("Failed to reject wheel.");
      }
  };

  const handleDeleteWheel = async (wheelId: string) => {
      if (!confirm("Delete this wheel permanently?")) return;
      try {
          await deleteDoc(doc(db, "wheels", wheelId));
          toast.success("Wheel deleted.");
      } catch (error) {
          toast.error("Failed to delete wheel.");
      }
  };

  const handleAddContestant = async () => {
    if (!newContestant.email || !newContestant.password || !newContestant.name) {
      toast.error("Please fill in all required fields (Name, Email, Password)");
      return;
    }
    
    setAddingContestant(true);
    let secondaryApp;
    
    try {
      let profileUrl = '';
      if (contestantImage) {
        profileUrl = await uploadToCloudinary(contestantImage);
      }

      secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
      const secondaryAuth = getAuth(secondaryApp);
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, newContestant.email, newContestant.password);
      const newUser = userCredential.user;

      await setDoc(doc(db, "users", newUser.uid), {
        uid: newUser.uid,
        name: newContestant.name,
        email: newContestant.email,
        role: 'contestant',
        nickname: newContestant.nickname || newContestant.name,
        businessType: newContestant.businessType || '',
        university: newContestant.university || '',
        department: newContestant.department || '',
        bio: newContestant.bio || '',
        profileUrl,
        votes: 0,
        profileViews: 0,
        createdAt: new Date().toISOString()
      });

      await signOut(secondaryAuth);
      await deleteApp(secondaryApp);
      
      setAddContestantOpen(false);
      setNewContestant({ name: '', email: '', password: '', nickname: '', businessType: '', university: '', department: '', bio: '' });
      setContestantImage(null);
      toast.success("Contestant added successfully");

    } catch (error: any) {
      console.error("Error adding contestant:", error);
      toast.error(error.message || "Failed to add contestant");
      if (secondaryApp) await deleteApp(secondaryApp);
    } finally {
      setAddingContestant(false);
    }
  };
  const downloadCSV = () => { /* ... */ };
  
  const topVoter = users.length > 0 ? users.sort((a, b) => (b.votesCast || 0) - (a.votesCast || 0))[0] : null;

  const pendingWheels = wheels.filter(w => w.status === 'pending_approval');
  const activeWheels = wheels.filter(w => w.status !== 'pending_approval' && w.id !== 'promo_wheel');

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-blue-950/20 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center"><h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">ADMIN DASHBOARD</h1><Button onClick={downloadCSV} variant="outline"><Download className="w-4 h-4 mr-2"/>Export CSV</Button></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-xs text-gray-400 uppercase">Total Users</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-white">{users.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-xs text-gray-400 uppercase">Online Now</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-green-400">{onlineCount}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-xs text-gray-400 uppercase">Total Votes</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-pink-400">{votes.length}</p></CardContent></Card>
                <Card className="bg-white/5 border-white/10"><CardHeader className="pb-2"><CardTitle className="text-xs text-gray-400 uppercase">Pending Wheels</CardTitle></CardHeader><CardContent><p className="text-3xl font-black text-orange-400">{pendingWheels.length}</p></CardContent></Card>
            </div>
            <Tabs defaultValue="users" className="w-full">
                <TabsList className="bg-white/5 border border-white/10 p-1 mb-8 flex-wrap h-auto gap-1">
                    <TabsTrigger value="users" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Users</TabsTrigger>
                    <TabsTrigger value="contestants" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Contestants</TabsTrigger>
                    <TabsTrigger value="wheels" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Creator Wheels</TabsTrigger>
                    <TabsTrigger value="broadcasts" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Broadcasts</TabsTrigger>
                    <TabsTrigger value="prizes" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Prize Approvals</TabsTrigger>
                    <TabsTrigger value="withdrawals" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Withdrawals</TabsTrigger>
                    <TabsTrigger value="promo_wheel" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Promo Wheel</TabsTrigger>
                    <TabsTrigger value="hero" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Hero Section</TabsTrigger>
                    <TabsTrigger value="content" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-gray-400 font-bold px-6 py-2.5 transition-all">Site Content</TabsTrigger>
                </TabsList>
                <TabsContent value="users">
                    <Card className="bg-white/5 border-white/10"><div className="overflow-x-auto"><table className="w-full text-left text-sm text-gray-200"><thead className="bg-white/10 uppercase text-xs font-bold text-gray-300"><tr><th className="px-6 py-3">User</th><th className="px-6 py-3">Role</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-white/5">{users.map(u => (<tr key={u.id} className="hover:bg-white/5"><td className="px-6 py-4"><div className="font-bold text-white">{u.name||u.fullName}</div><div className="text-xs text-gray-400">{u.email}</div></td><td className="px-6 py-4">
                                        <Badge className={cn(
                                            "uppercase text-[10px] font-black tracking-widest px-2 py-0.5",
                                            u.role === 'admin' ? "bg-red-500 text-white" : 
                                            u.role === 'contestant' ? "bg-pink-500 text-white" : 
                                            "bg-blue-600 text-white"
                                        )}>
                                            {u.role || 'voter'}
                                        </Badge>
                                    </td><td className="px-6 py-4">{u.isOnline ? <span className="text-green-400">Online</span> : <span>Offline</span>}</td><td className="px-6 py-4 text-right flex justify-end gap-2"><Button size="icon" variant="ghost" onClick={() => setEditingUser(u)}><Edit className="w-4 h-4" /></Button><Button size="icon" variant="destructive" onClick={() => handleDeleteUser(u.id)}><Trash2 className="w-4 h-4" /></Button></td></tr>))}</tbody></table></div></Card>
                </TabsContent>
                <TabsContent value="contestants">
                  <div className="flex justify-end mb-4"><Button onClick={() => setAddContestantOpen(true)} className="bg-pink-600 hover:bg-pink-700 text-white font-bold"><Plus className="w-4 h-4 mr-2" /> Add Contestant</Button></div><div className="grid gap-4">{contestants.map(c => (<Card key={c.id} className="bg-white/5 border-white/10 flex items-center p-4 gap-4"><img src={c.profileUrl || ''} className="w-16 h-16 rounded-full bg-gray-800 object-cover border-white/10" /><div className="flex-1"><h3 className="font-bold text-white text-lg">{c.nickname || c.name}</h3><div className="flex gap-4 text-sm text-gray-400 font-medium"><span>Votes: <b className="text-white">{c.votes || 0}</b></span><span>Views: <b className="text-white">{c.profileViews || 0}</b></span></div></div><div className="flex flex-col gap-2"><Button size="sm" variant="outline" onClick={() => { const amount = prompt("Add votes:", "0"); if(amount) updateDoc(doc(db, "users", c.id), { votes: (c.votes || 0) + parseInt(amount) }); }}>Adjust Votes</Button><Button size="sm" variant="destructive" onClick={() => handleDeleteUser(c.id)}>Delete</Button></div></Card>))}</div>
                </TabsContent>

                <TabsContent value="wheels">
                    <div className="space-y-8">
                        {/* Pending Approvals */}
                        <Card className="bg-white/5 border-white/10">
                            <CardHeader>
                                <CardTitle className="text-white text-lg uppercase font-black italic flex items-center gap-2">
                                    <Bell className="w-5 h-5 text-orange-500" /> Pending Approvals ({pendingWheels.length})
                                </CardTitle>
                                <CardDescription>Review and approve new wheel games from creators.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {pendingWheels.length === 0 ? (
                                    <p className="text-gray-500 italic">No pending approvals.</p>
                                ) : (
                                    pendingWheels.map(wheel => (
                                        <div key={wheel.id} className="p-4 rounded-xl bg-black/40 border border-white/5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                                            <div className="flex-1">
                                                <h4 className="font-bold text-white text-lg">{wheel.wheelConfig?.title}</h4>
                                                <div className="grid md:grid-cols-2 gap-x-4 gap-y-1 mt-2">
                                                    <p className="text-xs text-pink-500 font-bold uppercase">Creator: {wheel.creatorDetails?.brandName}</p>
                                                    <p className="text-xs text-gray-400">Email: <span className="text-white">{wheel.creatorDetails?.contactEmail || 'N/A'}</span></p>
                                                    <p className="text-xs text-gray-400">Phone: <span className="text-white bg-white/10 px-1 rounded">{wheel.creatorDetails?.phoneNumber || 'N/A'}</span></p>
                                                    <p className="text-xs text-gray-400">Socials: <span className="text-pink-400">IG: {wheel.creatorDetails?.instagram || 'N/A'}</span> | <span className="text-blue-400">X: {wheel.creatorDetails?.twitter || 'N/A'}</span></p>
                                                    
                                                    <details className="md:col-span-2 group mt-1">
                                                        <summary className="text-[10px] text-pink-500 font-black uppercase cursor-pointer hover:text-pink-400 flex items-center gap-1 list-none">
                                                            <span className="group-open:rotate-180 transition-transform">▼</span> View Reward Description
                                                        </summary>
                                                        <div className="mt-2 p-3 bg-black/40 rounded-lg border border-white/5 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                                                            {wheel.creatorDetails?.rewardsDescription || 'No description provided.'}
                                                        </div>
                                                    </details>
                                                </div>
                                            </div>
                                            <div className="flex gap-2 w-full md:w-auto">
                                                <Button onClick={() => window.open(`/wheel/${wheel.id}`, '_blank')} variant="outline" size="sm" className="flex-1"><Eye className="w-4 h-4 mr-2"/> Preview</Button>
                                                <Button onClick={() => handleApproveWheel(wheel.id)} className="bg-green-600 hover:bg-green-700 flex-1" size="sm"><CheckCircle className="w-4 h-4 mr-2"/> Approve</Button>
                                                <Button onClick={() => handleRejectWheel(wheel.id)} variant="destructive" size="sm" className="flex-1"><XCircle className="w-4 h-4 mr-2"/> Reject</Button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>

                        {/* Active Wheels Management */}
                        <Card className="bg-white/5 border-white/10">
                            <CardHeader>
                                <CardTitle className="text-white text-lg uppercase font-black italic">Active / All Wheels</CardTitle>
                                <CardDescription>Monitor and manage all existing creator wheels.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {activeWheels.map(wheel => (
                                        <div key={wheel.id} className="p-4 rounded-xl bg-black/40 border border-white/5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                                            <div className="flex-1">
                                                <h4 className="font-bold text-white">{wheel.wheelConfig?.title}</h4>
                                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                                    <Badge variant={wheel.status === 'active' ? 'default' : wheel.status === 'completed' ? 'secondary' : 'destructive'} className="text-[10px] uppercase">
                                                        {wheel.status}
                                                    </Badge>
                                                    <span className="text-xs text-gray-500">{wheel.totalSpins || 0} spins • {wheel.uniqueParticipants || 0} users</span>
                                                    <p className="text-xs text-gray-400 w-full mt-1">
                                                        Creator: <span className="text-white font-bold">{wheel.creatorDetails?.brandName}</span> | 
                                                        Email: <span className="text-white">{wheel.creatorDetails?.contactEmail || 'N/A'}</span> | 
                                                        Phone: <span className="text-white">{wheel.creatorDetails?.phoneNumber || 'N/A'}</span>
                                                    </p>
                                                    <p className="text-xs text-gray-400 w-full">
                                                        Socials: <span className="text-pink-400 font-medium">IG: {wheel.creatorDetails?.instagram || 'N/A'}</span> | 
                                                        <span className="text-blue-400 font-medium ml-2">X: {wheel.creatorDetails?.twitter || 'N/A'}</span>
                                                    </p>

                                                    <details className="w-full group mt-2">
                                                        <summary className="text-[10px] text-pink-500 font-black uppercase cursor-pointer hover:text-pink-400 flex items-center gap-1 list-none">
                                                            <span className="group-open:rotate-180 transition-transform">▼</span> View Reward Description
                                                        </summary>
                                                        <div className="mt-2 p-3 bg-black/40 rounded-lg border border-white/5 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                                                            {wheel.creatorDetails?.rewardsDescription || 'No description provided.'}
                                                        </div>
                                                    </details>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button onClick={() => window.open(`/wheel/${wheel.id}`, '_blank')} variant="ghost" size="sm" className="text-blue-400 hover:text-blue-300"><Eye className="w-4 h-4 mr-1"/> View</Button>
                                                <Button onClick={() => handleDeleteWheel(wheel.id)} variant="ghost" size="sm" className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4 mr-1"/> Delete</Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="prizes">
                    <Card className="bg-white/5 border-white/10">
                        <CardHeader>
                            <CardTitle className="text-white text-lg uppercase font-black italic">Pending Prize Approvals</CardTitle>
                            <CardDescription>Verify legitimacy before approving prizes.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {pendingPrizes.length === 0 ? (
                                <p className="text-center text-gray-500 py-8 italic">No prizes awaiting approval.</p>
                            ) : (
                                pendingPrizes.map((p) => (
                                    <div key={p.id} className="p-4 rounded-xl bg-black/20 border border-white/5 flex items-center justify-between gap-4">
                                        <div className="flex-1">
                                            <p className="font-bold text-white uppercase tracking-tight">{p.prize?.label}</p>
                                            <p className="text-sm text-pink-500 font-black uppercase tracking-widest bg-pink-500/10 px-2 py-0.5 rounded-md inline-block mt-1">Winner: {p.userData?.name || 'Unknown User'}</p>
                                            <p className="text-[10px] text-gray-500 uppercase mt-1">UID: {p.userId}</p>
                                            <p className="text-[10px] text-gray-500 uppercase">{new Date(p.timestamp?.toDate ? p.timestamp.toDate() : p.timestamp).toLocaleString()}</p>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            className="bg-green-600 hover:bg-green-700 text-[10px] font-black uppercase tracking-widest px-4"
                                            onClick={() => handleApprovePrize(p.userId, p.id, p.prize)}
                                        >
                                            APPROVE & CREDIT
                                        </Button>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="withdrawals">
                    <Card className="bg-white/5 border-white/10">
                        <CardHeader>
                            <CardTitle className="text-white text-lg uppercase font-black italic">Withdrawal Requests</CardTitle>
                            <CardDescription>Manage user payouts and transaction status.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {withdrawalRequests.filter(r => r.status !== 'Paid').length === 0 ? (
                                <p className="text-center text-gray-500 py-8 italic">No active withdrawal requests.</p>
                            ) : (
                                withdrawalRequests.filter(r => r.status !== 'Paid').map((req) => (
                                    <div key={req.id} className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-bold text-white uppercase tracking-tight">₦{req.amount?.toLocaleString()}</p>
                                                <p className="text-xs text-orange-400 font-bold uppercase">{req.userData?.name || 'Unknown User'}</p>
                                                <p className="text-[10px] text-gray-500 uppercase">{new Date(req.timestamp?.toDate ? req.timestamp.toDate() : req.timestamp).toLocaleString()}</p>
                                            </div>
                                            <Badge variant={req.status === 'Pending' ? 'secondary' : 'default'} className="text-[10px] uppercase font-black">
                                                {req.status}
                                            </Badge>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-2 text-[10px] uppercase p-3 bg-black/40 rounded-lg border border-white/5">
                                            <p className="text-gray-500">Bank: <span className="text-white font-bold">{req.bankDetails?.bankName}</span></p>
                                            <p className="text-gray-500">Account: <span className="text-white font-bold">{req.bankDetails?.accountNumber}</span></p>
                                            <p className="text-gray-500 col-span-2 mt-1 border-t border-white/5 pt-1">Holder: <span className="text-white font-bold">{req.bankDetails?.accountName}</span></p>
                                        </div>

                                        <div className="flex gap-2">
                                            {req.status === 'Pending' && (
                                                <Button size="sm" className="bg-green-600 hover:bg-green-700 flex-1 text-[10px] font-black uppercase" onClick={() => handleUpdateWithdrawalStatus(req.userId, req.id, 'Approved')}>Approve</Button>
                                            )}
                                            {req.status === 'Approved' && (
                                                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 flex-1 text-[10px] font-black uppercase" onClick={() => handleUpdateWithdrawalStatus(req.userId, req.id, 'Paid')}>Mark Paid</Button>
                                            )}
                                            {req.status !== 'Rejected' && (
                                                <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10 text-[10px] font-black uppercase" onClick={() => handleUpdateWithdrawalStatus(req.userId, req.id, 'Rejected')}>Reject</Button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
                                <TabsContent value="broadcasts">
                                  <div className="grid md:grid-cols-2 gap-8">
                                      <Card className="bg-white/5 border-white/10">
                                          <CardHeader><CardTitle className="text-white">{editingBroadcast ? 'Edit Broadcast' : 'New Broadcast'}</CardTitle></CardHeader>
                                          <CardContent className="space-y-4">
                                              <Input placeholder="Title" value={broadcastForm.title} onChange={e => setBroadcastForm({...broadcastForm, title: e.target.value})} className="bg-black/20 text-white border-white/10 placeholder:text-gray-500" />
                                              <Textarea placeholder="Message Content" value={broadcastForm.content} onChange={e => setBroadcastForm({...broadcastForm, content: e.target.value})} className="bg-black/20 text-white border-white/10 placeholder:text-gray-500" />
                                              
                                              <div className="space-y-2">
                                                  <Label className="text-gray-400 text-xs uppercase">Broadcast Image</Label>
                                                  <div className="flex gap-2 items-center">
                                                      <div 
                                                          className="relative w-20 h-20 bg-black/20 border border-white/10 rounded-lg flex items-center justify-center cursor-pointer hover:bg-white/5 overflow-hidden"
                                                          onClick={() => document.getElementById('broadcast-upload')?.click()}
                                                      >
                                                          {broadcastFile ? (
                                                              <img src={URL.createObjectURL(broadcastFile)} className="w-full h-full object-cover" />
                                                          ) : broadcastForm.imageURL ? (
                                                              <img src={broadcastForm.imageURL} className="w-full h-full object-cover" />
                                                          ) : (
                                                              <ImagePlus className="w-6 h-6 text-gray-400" />
                                                          )}
                                                          <input 
                                                              id="broadcast-upload" 
                                                              type="file" 
                                                              accept="image/*" 
                                                              className="hidden" 
                                                              onChange={(e) => {
                                                                  if(e.target.files?.[0]) {
                                                                      setBroadcastFile(e.target.files[0]);
                                                                      setBroadcastForm({...broadcastForm, imageURL: ''});
                                                                  }
                                                              }}
                                                          />
                                                      </div>
                                                      <Input 
                                                          placeholder="Or paste Image URL..." 
                                                          value={broadcastForm.imageURL} 
                                                          onChange={e => {
                                                              setBroadcastForm({...broadcastForm, imageURL: e.target.value});
                                                              setBroadcastFile(null);
                                                          }} 
                                                          className="flex-1 bg-black/20 text-white border-white/10 placeholder:text-gray-500" 
                                                      />
                                                  </div>
                                              </div>
                
                                              <Input placeholder="Link URL (Optional)" value={broadcastForm.linkURL} onChange={e => setBroadcastForm({...broadcastForm, linkURL: e.target.value})} className="bg-black/20 text-white border-white/10 placeholder:text-gray-500" />
                                              
                                              <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label className="text-gray-400 text-xs uppercase">Target Page</Label>
                                                    <Select value={broadcastForm.targetPage} onValueChange={v => setBroadcastForm({...broadcastForm, targetPage: v})}>
                                                        <SelectTrigger className="bg-black/20 text-white border-white/10"><SelectValue placeholder="Target Page" /></SelectTrigger>
                                                        <SelectContent className="bg-gray-900 border-gray-800 text-white">
                                                            <SelectItem value="all">All Pages</SelectItem>
                                                            <SelectItem value="contestants">Voting Page</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-gray-400 text-xs uppercase">Duration</Label>
                                                    <div className="flex gap-2">
                                                        <Input type="number" placeholder="HH" value={broadcastDuration.hours || ''} onChange={e => setBroadcastDuration({...broadcastDuration, hours: parseInt(e.target.value) || 0})} className="bg-black/20 text-white border-white/10 text-center p-1" />
                                                        <Input type="number" placeholder="MM" value={broadcastDuration.minutes || ''} onChange={e => setBroadcastDuration({...broadcastDuration, minutes: parseInt(e.target.value) || 0})} className="bg-black/20 text-white border-white/10 text-center p-1" />
                                                        <Input type="number" placeholder="SS" value={broadcastDuration.seconds || ''} onChange={e => setBroadcastDuration({...broadcastDuration, seconds: parseInt(e.target.value) || 0})} className="bg-black/20 text-white border-white/10 text-center p-1" />
                                                    </div>
                                                </div>
                                              </div>
                                              <div className="flex flex-col gap-2 pt-2">
                                                <Button onClick={handleSendBroadcast} className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold" disabled={loading}>
                                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : editingBroadcast ? 'Save Changes' : 'Send Broadcast'}
                                                </Button>
                                                {editingBroadcast && (
                                                    <Button onClick={() => setEditingBroadcast(null)} variant="ghost" className="text-gray-400">Cancel Edit</Button>
                                                )}
                                              </div>
                                          </CardContent>
                                      </Card>
                                      <div className="space-y-4">
                                          <h3 className="text-white font-bold text-lg uppercase tracking-tight">Broadcast History</h3>
                                          {broadcasts.map(b => {
                                              const isExpired = now > new Date(new Date(b.timestamp).getTime() + (b.duration > 1000 ? b.duration : (b.duration || 24) * 3600000));
                                              return (
                                                <Card key={b.id} className={`bg-white/5 border-white/10 relative group ${isExpired ? 'opacity-50' : ''}`}>
                                                  <CardContent className="p-4">
                                                      <div className="flex justify-between items-start">
                                                          <h4 className="font-bold text-white text-lg pr-16">{b.title}</h4>
                                                          <Badge className={isExpired ? 'bg-gray-600' : 'bg-green-600'}>{isExpired ? 'Expired' : 'Active'}</Badge>
                                                      </div>
                                                      <p className="text-sm text-gray-300 mt-1 line-clamp-2">{b.content}</p>
                                                      <div className="mt-3 flex items-center justify-between">
                                                        <div className="flex gap-2 text-xs">
                                                          <Badge variant="secondary">{b.targetPage}</Badge>
                                                          <Badge variant="outline">
                                                              {b.duration > 1000 ? `${Math.floor(b.duration / 3600000)}h ${Math.floor((b.duration % 3600000) / 60000)}m` : `${b.duration}h`}
                                                          </Badge>
                                                        </div>
                                                        <div className="flex gap-1">
                                                            <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-400/60" onClick={() => openEditBroadcast(b)}><Edit className="w-4 h-4" /></Button>
                                                            <Button size="icon" variant="outline" className="h-7 w-7 border-red-500/30" onClick={() => handleDeleteBroadcast(b.id)}><X className="w-4 h-4" /></Button>
                                                        </div>
                                                      </div>
                                                  </CardContent>
                                                </Card>
                                              );
                                          })}
                                      </div>
                                  </div>
                                </TabsContent>
                
                                <TabsContent value="promo_wheel">
                                    <Card className="bg-white/5 border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Promo Wheel Configuration</CardTitle>
                                            <CardDescription>Manage the official daily free spin-the-wheel game.</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-8">
                                            <div className="flex items-center justify-between p-4 bg-black/20 rounded-xl border border-white/5">
                                                <div className="space-y-0.5">
                                                    <Label htmlFor="promo-active" className="text-lg font-bold text-white">Promo Status</Label>
                                                    <p className="text-xs text-gray-500">Enable or disable the official promo wheel for all users.</p>
                                                </div>
                                                <Switch
                                                    id="promo-active"
                                                    checked={promoWheelConfig.isActive}
                                                    onCheckedChange={(checked) => setPromoWheelConfig((prev: any) => ({ ...prev, isActive: checked }))}
                                                />
                                            </div>

                                            <div className="grid md:grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <Label className="text-white">Game Title</Label>
                                                    <Input
                                                        value={promoWheelConfig.wheelConfig?.title || promoWheelConfig.title || ''}
                                                        onChange={(e) => setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), title: e.target.value } }))}
                                                        className="bg-black/20 text-white border-white/10"
                                                        placeholder="e.g. Official Daily Spin"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-white">Base Daily Spins</Label>
                                                    <Input
                                                        type="number"
                                                        value={promoWheelConfig.wheelConfig?.spinsPerUser || promoWheelConfig.dailyFreeSpins || ''}
                                                        onChange={(e) => setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), spinsPerUser: parseInt(e.target.value) || 0 } }))}
                                                        className="bg-black/20 text-white border-white/10"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                                    <h3 className="text-lg font-bold text-white italic">Prize Segments</h3>
                                                    <Button variant="outline" size="sm" onClick={() => {
                                                        const newPrizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes || []), { label: 'New Prize', color: '#1f2937', weight: 1, type: 'gift', quantity: 1 }];
                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes: newPrizes } }));
                                                    }}>
                                                        <Plus className="w-4 h-4 mr-2" /> Add Prize
                                                    </Button>
                                                </div>
                                                
                                                <div className="grid gap-4">
                                                    {(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes || []).map((prize: any, index: number) => (
                                                        <div key={index} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                                                            <div className="flex gap-2 items-center">
                                                                <Input
                                                                    placeholder="Label"
                                                                    value={prize.label}
                                                                    onChange={(e) => {
                                                                        const prizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes)];
                                                                        prizes[index].label = e.target.value;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                    }}
                                                                    className="flex-1 bg-black/20 text-white border-white/10"
                                                                />
                                                                <div className="relative w-12 h-10 shrink-0 group">
                                                                    <div 
                                                                        className="absolute inset-0 rounded-md border-2 border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-all group-hover:border-white/60"
                                                                        style={{ backgroundColor: prize.color }}
                                                                    />
                                                                    <input
                                                                        type="color"
                                                                        value={prize.color}
                                                                        onChange={(e) => {
                                                                            const prizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes)];
                                                                            prizes[index].color = e.target.value;
                                                                            setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                        }}
                                                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                                    />
                                                                </div>
                                                                <Button variant="ghost" size="icon" className="text-red-500" onClick={() => {
                                                                    const prizes = (promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes).filter((_: any, i: number) => i !== index);
                                                                    setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                }}><Trash2 className="w-4 h-4"/></Button>
                                                            </div>
                                                            <div className="grid grid-cols-3 gap-4">
                                                                <div className="space-y-1">
                                                                    <Label className="text-[10px] uppercase text-gray-500">Type</Label>
                                                                    <Select value={prize.type || 'gift'} onValueChange={(v) => {
                                                                        const prizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes)];
                                                                        prizes[index].type = v;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                    }}>
                                                                        <SelectTrigger className="h-9 bg-black/20 border-white/10 text-white text-xs"><SelectValue /></SelectTrigger>
                                                                        <SelectContent className="bg-gray-900 border-gray-800 text-white">
                                                                            <SelectItem value="gift">Reward</SelectItem>
                                                                            <SelectItem value="no_luck">No Luck</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[10px] uppercase text-gray-500">Quantity</Label>
                                                                    <Input type="number" value={prize.quantity || ''} onChange={(e) => {
                                                                        const prizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes)];
                                                                        prizes[index].quantity = parseInt(e.target.value) || 0;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                    }} className="h-9 bg-black/20 border-white/10 text-white" />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[10px] uppercase text-gray-500">Weight</Label>
                                                                    <Input type="number" value={prize.weight || ''} onChange={(e) => {
                                                                        const prizes = [...(promoWheelConfig.wheelConfig?.prizes || promoWheelConfig.prizes)];
                                                                        prizes[index].weight = parseInt(e.target.value) || 0;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), prizes } }));
                                                                    }} className="h-9 bg-black/20 border-white/10 text-white" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-4 pt-4 border-t border-white/5">
                                                <div className="flex justify-between items-center">
                                                    <h3 className="text-lg font-bold text-white italic">Bonus Tasks</h3>
                                                    <Button variant="outline" size="sm" onClick={() => {
                                                        const challenges = [...(promoWheelConfig.wheelConfig?.challenges || []), { type: 'social', description: 'New Task', url: '', spinsReward: 1 }];
                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...(prev.wheelConfig || {}), challenges } }));
                                                    }}>
                                                        <Plus className="w-4 h-4 mr-2" /> Add Task
                                                    </Button>
                                                </div>
                                                
                                                <div className="grid gap-4">
                                                    {(promoWheelConfig.wheelConfig?.challenges || []).map((task: any, index: number) => (
                                                        <div key={index} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                                                            <div className="grid md:grid-cols-2 gap-4">
                                                                <div className="space-y-1">
                                                                    <Label className="text-[10px] uppercase text-gray-500">Description</Label>
                                                                    <Input value={task.description} onChange={(e) => {
                                                                        const challenges = [...promoWheelConfig.wheelConfig.challenges];
                                                                        challenges[index].description = e.target.value;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...prev.wheelConfig, challenges } }));
                                                                    }} className="bg-black/20 text-white border-white/10" />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[10px] uppercase text-gray-500">Link (Optional)</Label>
                                                                    <Input value={task.url} onChange={(e) => {
                                                                        const challenges = [...promoWheelConfig.wheelConfig.challenges];
                                                                        challenges[index].url = e.target.value;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...prev.wheelConfig, challenges } }));
                                                                    }} className="bg-black/20 text-white border-white/10" />
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center gap-3">
                                                                    <Label className="text-xs text-gray-400">Reward:</Label>
                                                                    <Input type="number" value={task.spinsReward} onChange={(e) => {
                                                                        const challenges = [...promoWheelConfig.wheelConfig.challenges];
                                                                        challenges[index].spinsReward = parseInt(e.target.value) || 0;
                                                                        setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...prev.wheelConfig, challenges } }));
                                                                    }} className="w-20 bg-black/20 text-white border-white/10 h-8" />
                                                                    <span className="text-xs text-blue-400 font-bold uppercase">Spins</span>
                                                                </div>
                                                                <Button variant="ghost" size="sm" className="text-red-500" onClick={() => {
                                                                    const challenges = promoWheelConfig.wheelConfig.challenges.filter((_: any, i: number) => i !== index);
                                                                    setPromoWheelConfig((prev: any) => ({ ...prev, wheelConfig: { ...prev.wheelConfig, challenges } }));
                                                                }}><Trash2 className="w-4 h-4 mr-1"/> Remove</Button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <Button
                                                onClick={handleSavePromoWheel}
                                                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-lg font-black uppercase tracking-widest mt-8 shadow-xl shadow-blue-600/20"
                                                disabled={loading}
                                            >
                                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Update Promo Wheel'}
                                            </Button>
                                        </CardContent>
                                    </Card>
                                </TabsContent>                <TabsContent value="hero">
                  <div className="flex justify-end mb-4">
                    <Button onClick={() => { setEditingSlideId(null); setNewSlide({ title: '', type: 'image', url: '', link: '', active: true }); setSlideFile(null); setImgSrc(''); setAddSlideOpen(true); }} className="bg-pink-600 hover:bg-pink-700 text-white font-bold">
                        <Plus className="w-4 h-4 mr-2" /> Add Slide
                    </Button>
                  </div>
                  <div className="grid gap-4">
                    {heroSlides.map(slide => (
                        <Card key={slide.id} className="bg-white/5 border-white/10 flex flex-row items-center p-4 gap-4">
                            <div className="w-32 h-20 bg-gray-800 rounded overflow-hidden flex-shrink-0">
                                {slide.type === 'video' ? <video src={slide.url} className="w-full h-full object-cover" /> : <img src={slide.url} className="w-full h-full object-cover" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="font-bold text-white truncate">{slide.title}</h3>
                                <Badge variant={slide.active ? 'default' : 'outline'}>{slide.active ? 'Active' : 'Inactive'}</Badge>
                            </div>
                            <div className="flex gap-2">
                                <Button size="icon" variant="ghost" className="text-blue-400/60" onClick={() => openEditSlide(slide)}><Edit className="w-4 h-4" /></Button>
                                <Button size="icon" variant="outline" className="border-red-500/30 text-red-400" onClick={() => handleDeleteSlide(slide.id)}><Trash2 className="w-4 h-4" /></Button>
                            </div>
                        </Card>
                    ))}
                  </div>
                </TabsContent>
                <TabsContent value="content">
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-white">Site Text & Content</CardTitle>
                            {!editingContent ? (
                                <Button onClick={() => { setTempContent(siteContent); setEditingContent(true); }} variant="outline">Edit Content</Button>
                                                        ) : (
                                                            <div className="flex gap-2">
                                                                <Button onClick={() => setEditingContent(false)} variant="ghost" className="text-xs text-gray-400">Cancel Edit</Button>
                                                                <Button onClick={handleSaveContent} className="bg-green-600 hover:bg-green-700 text-xs">Save Changes</Button>
                                                            </div>
                                                        )}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <Label className="text-gray-400">Hero Title</Label>
                                <Input disabled={!editingContent} value={editingContent ? (tempContent.heroTitle || '') : (siteContent.heroTitle || '')} onChange={e => setTempContent({...tempContent, heroTitle: e.target.value})} className="bg-black/20 border-white/10 text-white" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-gray-400">Hero Subtitle</Label>
                                <Input disabled={!editingContent} value={editingContent ? (tempContent.heroSubtitle || '') : (siteContent.heroSubtitle || '')} onChange={e => setTempContent({...tempContent, heroSubtitle: e.target.value})} className="bg-black/20 border-white/10 text-white" />
                            </div>
                        </div>
                    </CardContent>
                  </Card>
                </TabsContent>
            </Tabs>
        </div>

        <Dialog open={!!editingUser} onOpenChange={(o) => !o && setEditingUser(null)}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white">
                <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Name</Label>
                        <Input value={editingUser?.name || ''} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="bg-black/20 border-white/10" />
                    </div>
                    <div className="space-y-2">
                        <Label>Email (Read-only)</Label>
                        <Input value={editingUser?.email || ''} readOnly className="bg-black/20 border-white/10 text-gray-500" />
                    </div>
                    <div className="space-y-2">
                        <Label>Role</Label>
                        <Select value={editingUser?.role} onValueChange={v => setEditingUser({...editingUser, role: v})}>
                            <SelectTrigger className="bg-black/20 border-white/10"><SelectValue /></SelectTrigger>
                            <SelectContent className="bg-gray-900 border-gray-800 text-white">
                                <SelectItem value="voter">Voter</SelectItem>
                                <SelectItem value="contestant">Contestant</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleUpdateUser} className="bg-blue-600 w-full">Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        <Dialog open={addContestantOpen} onOpenChange={setAddContestantOpen}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Add New Contestant</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative w-24 h-24 rounded-full border-2 border-dashed border-gray-600 flex items-center justify-center overflow-hidden bg-gray-800 cursor-pointer hover:border-pink-500" onClick={() => document.getElementById('admin-contestant-upload')?.click()}>
                            {contestantImage ? (
                                <img src={URL.createObjectURL(contestantImage)} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                                <ImagePlus className="w-8 h-8 text-gray-400" />
                            )}
                            <input id="admin-contestant-upload" type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && setContestantImage(e.target.files[0])} />
                        </div>
                        <span className="text-xs text-gray-500">Click to upload photo</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Full Name</Label>
                            <Input value={newContestant.name} onChange={e => setNewContestant({...newContestant, name: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                        <div className="space-y-2">
                            <Label>Nickname/Brand</Label>
                            <Input value={newContestant.nickname} onChange={e => setNewContestant({...newContestant, nickname: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input type="email" value={newContestant.email} onChange={e => setNewContestant({...newContestant, email: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                        <div className="space-y-2">
                            <Label>Password</Label>
                            <Input type="password" value={newContestant.password} onChange={e => setNewContestant({...newContestant, password: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>University</Label>
                            <Input value={newContestant.university} onChange={e => setNewContestant({...newContestant, university: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                        <div className="space-y-2">
                            <Label>Department</Label>
                            <Input value={newContestant.department} onChange={e => setNewContestant({...newContestant, department: e.target.value})} className="bg-black/20 border-white/10" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Business Type</Label>
                        <Input value={newContestant.businessType} onChange={e => setNewContestant({...newContestant, businessType: e.target.value})} className="bg-black/20 border-white/10" />
                    </div>

                    <div className="space-y-2">
                        <Label>Bio</Label>
                        <Textarea value={newContestant.bio} onChange={e => setNewContestant({...newContestant, bio: e.target.value})} className="bg-black/20 border-white/10" />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleAddContestant} disabled={addingContestant} className="bg-pink-600 w-full">
                        {addingContestant ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Contestant'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        <Dialog open={addSlideOpen} onOpenChange={setAddSlideOpen}>
            <DialogContent className="bg-gray-900 border-gray-800 text-white">
                <DialogHeader><DialogTitle>{editingSlideId ? 'Edit Hero Slide' : 'Add Hero Slide'}</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Title</Label>
                        <Input value={newSlide.title} onChange={e => setNewSlide({...newSlide, title: e.target.value})} className="bg-black/20 border-white/10" />
                    </div>
                    <div className="space-y-2">
                        <Label>Type</Label>
                        <Select value={newSlide.type} onValueChange={v => setNewSlide({...newSlide, type: v})}>
                            <SelectTrigger className="bg-black/20 border-white/10"><SelectValue /></SelectTrigger>
                            <SelectContent className="bg-gray-900 border-gray-800 text-white">
                                <SelectItem value="image">Image</SelectItem>
                                <SelectItem value="video">Video</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Media</Label>
                        <div className="relative w-full h-40 border-2 border-dashed border-gray-600 rounded-xl flex flex-col items-center justify-center bg-black/20 overflow-hidden cursor-pointer" onClick={() => document.getElementById('hero-upload')?.click()}>
                            {slideFile ? <img src={URL.createObjectURL(slideFile)} className="w-full h-full object-cover" /> : newSlide.url ? <img src={newSlide.url} className="w-full h-full object-cover" /> : <ImagePlus className="w-10 h-10 text-gray-400" />}
                            <input id="hero-upload" type="file" accept={newSlide.type === 'video' ? "video/*" : "image/*"} className="hidden" onChange={onSelectFile} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Link URL (Optional)</Label>
                        <Input value={newSlide.link} onChange={e => setNewSlide({...newSlide, link: e.target.value})} className="bg-black/20 border-white/10" />
                    </div>
                </div>
                <DialogFooter><Button onClick={handleSaveSlide} className="bg-pink-600 w-full">{editingSlideId ? 'Save Changes' : 'Add Slide'}</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}