import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth, db } from '../../utils/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Camera, Loader2, Trophy, TrendingUp, Users, Zap, Clock, Star, Share2, Copy, ShieldLock, Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import VerifiedBadge from './VerifiedBadge';
import { cn, formatCount } from './ui/utils';

interface UserProfilePageProps {
  user: any;
  onUserClick: (userId: string) => void;
  onBack?: () => void;
}

export default function UserProfilePage({ user, onUserClick, onBack }: UserProfilePageProps) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(user);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [passLoading, setPassLoading] = useState(false);

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };
  
  const [formData, setFormData] = useState({
    firstName: user.firstName || user.name?.split(' ')[0] || '',
    lastName: user.lastName || user.name?.split(' ').slice(1).join(' ') || '',
    nickname: user.nickname || '',
    institution: user.institution || '',
    department: user.department || '',
    natureOfWork: user.natureOfWork || '',
    phone: user.phone || '',
    bio: user.bio || ''
  });

  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "users", user.uid), (doc) => {
      if (doc.exists()) {
          const data = doc.data();
          setProfile({ ...data, uid: doc.id });
          setFormData({
            firstName: data.firstName || data.name?.split(' ')[0] || '',
            lastName: data.lastName || data.name?.split(' ').slice(1).join(' ') || '',
            nickname: data.nickname || '',
            institution: data.institution || '',
            department: data.department || '',
            natureOfWork: data.natureOfWork || '',
            phone: data.phone || '',
            bio: data.bio || ''
          });
      }
    });
    return () => unsub();
  }, [user.uid]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const fullName = `${formData.firstName} ${formData.lastName}`.trim();
    try {
      await updateDoc(doc(db, "users", user.uid), {
        ...formData,
        name: fullName,
        name_lowercase: fullName.toLowerCase(),
        nickname_lowercase: formData.nickname.toLowerCase(),
        updatedAt: new Date().toISOString()
      });
      toast.success("Profile updated successfully!");
    } catch (error: any) {
      toast.error("Failed to update profile: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passForm.currentPassword || !passForm.newPassword) {
        toast.error("Please fill all password fields");
        return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
        toast.error("New passwords do not match");
        return;
    }
    if (passForm.newPassword.length < 6) {
        toast.error("New password must be at least 6 characters");
        return;
    }

    setPassLoading(true);
    try {
        const credential = EmailAuthProvider.credential(auth.currentUser!.email!, passForm.currentPassword);
        await reauthenticateWithCredential(auth.currentUser!, credential);
        await updatePassword(auth.currentUser!, passForm.newPassword);
        
        toast.success("Password updated successfully!");
        setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
        console.error("Password error caught:", error.code);
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-password') {
            toast.error("Incorrect password", { description: "The current password you entered is incorrect." });
        } else {
            toast.error("Action failed", { description: "Could not update password. Please try again later." });
        }
    } finally {
        setPassLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    
    setUploading(true);
    const file = e.target.files[0];
    const toastId = toast.loading("Uploading profile picture...");

    try {
      const data = new FormData();
      data.append('file', file);
      data.append('upload_preset', 'studentpreneur');
      const cloudName = 'drivga8nv';
      
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: data
      });
      
      if (!res.ok) throw new Error('Upload failed');
      const result = await res.json();
      
      await updateDoc(doc(db, "users", user.uid), {
        profileUrl: result.secure_url
      });
      
      toast.success("Profile picture updated!", { id: toastId });
    } catch (error: any) {
      toast.error("Upload failed: " + error.message, { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const impactScore = useMemo(() => {
    let base = 0;
    const socialImpact = ((profile.likesGiven || 0) * 1) + ((profile.commentsGiven || 0) * 2) + ((profile.sharesGiven || 0) * 5) + (profile.echoesGiven || 0);
    const tokenImpact = (((profile.spentTokens || 0) + (profile.receivedTokens || 0)) / 10);
    
    if (profile.role === 'contestant') {
      base = ((profile.votes || 0) * 10) + ((profile.profileViews || 0) * 2) + tokenImpact + socialImpact;
    } else {
      base = ((profile.votesCast || 0) * 5) + tokenImpact + socialImpact;
    }
    return profile.isVerified ? Math.floor(base * 1.2) : Math.floor(base);
  }, [profile]);

  return (
    <div className="h-full overflow-y-auto bg-black pb-32 no-scrollbar relative">
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; } .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }`}} />
      
      {/* Sticky Navbar */}
      <div className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5 p-4 flex items-center gap-4">
        <button 
            onClick={handleBack} 
            className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
        >
            <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-sm font-black uppercase tracking-widest text-white">Edit Profile</h2>
      </div>

      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-center gap-8 bg-zinc-900/50 p-8 rounded-[2.5rem] border border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
                <Trophy className="w-32 h-32 text-white" />
            </div>

            <div className="relative group">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-pink-600/20 overflow-hidden bg-zinc-800 shadow-2xl relative">
                    {profile.profileUrl ? (
                        <img src={profile.profileUrl} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-5xl">👤</div>
                    )}
                    {uploading && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
                        </div>
                    )}
                </div>
                <button 
                    onClick={() => document.getElementById('avatar-upload')?.click()}
                    className="absolute bottom-1 right-1 p-3 bg-pink-600 rounded-full text-white shadow-lg hover:bg-pink-500 transition-colors active:scale-95"
                >
                    <Camera className="w-5 h-5" />
                </button>
                <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </div>

            <div className="text-center md:text-left space-y-3 relative z-10 flex-1">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center justify-center md:justify-start gap-3">
                            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">{profile.name}</h1>
                            <VerifiedBadge user={profile} size={24} />
                        </div>
                        <div className="flex items-center justify-center md:justify-start gap-2">
                            <p className="text-gray-400 font-medium text-lg">@{profile.nickname || profile.name?.toLowerCase().replace(/\s+/g, '')}</p>
                            <button 
                                onClick={() => {
                                    const tag = `@${profile.nickname || profile.name?.toLowerCase().replace(/\s+/g, '')}`;
                                    navigator.clipboard.writeText(tag);
                                    toast.success("Nickname copied!");
                                }}
                                className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-gray-500 hover:text-white"
                                title="Copy Nickname"
                            >
                                <Copy className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-white/10 hover:bg-white/5 text-[10px] font-black uppercase tracking-widest h-8 px-4"
                        onClick={() => onUserClick(user.uid)}
                    >
                        View Public Profile
                    </Button>
                </div>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-2">
                    <Badge className="bg-pink-600/10 text-pink-500 border-pink-500/20 uppercase font-black tracking-widest text-[10px] px-3 py-1">
                        {profile.role || 'Voter'}
                    </Badge>
                    <span className="text-gray-500">•</span>
                    <span className="text-sm font-bold text-gray-400">{profile.email}</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-6 pt-4">
                    <div className="text-center md:text-left">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Impact Score</p>
                        <p className="text-2xl font-black text-pink-500">{formatCount(impactScore)}</p>
                    </div>
                    <div className="h-8 w-px bg-white/10" />
                    <div className="text-center md:text-left">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">SP Tokens</p>
                        <p className="text-2xl font-black text-blue-400">{formatCount(profile.spTokens || 0)}</p>
                    </div>
                </div>
            </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-1 space-y-6">
                <Card className="bg-zinc-900 border-white/5 overflow-hidden">
                    <CardHeader className="bg-white/5 border-b border-white/5">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-pink-500" /> Platform Stats
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500 font-bold uppercase">Votes Cast</span>
                            <span className="text-white font-black">{formatCount(profile.votesCast || 0)}</span>
                        </div>
                        {profile.role === 'contestant' && (
                            <>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-gray-500 font-bold uppercase">Received Votes</span>
                                    <span className="text-white font-black">{formatCount(profile.votes || 0)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-gray-500 font-bold uppercase">Profile Views</span>
                                    <span className="text-white font-black">{formatCount(profile.profileViews || 0)}</span>
                                </div>
                            </>
                        )}
                        <div className="flex justify-between items-center border-t border-white/5 pt-4">
                            <span className="text-xs text-gray-500 font-bold uppercase">Joined</span>
                            <span className="text-white font-bold text-xs">{new Date(profile.createdAt).toLocaleDateString()}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-white/5 overflow-hidden">
                    <CardHeader className="bg-white/5 border-b border-white/5 text-center">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 tracking-tighter">refer your friends and family so you all can earn</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 text-center space-y-4">
                        <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center mx-auto mb-2 text-orange-500">
                            <Share2 className="w-8 h-8" />
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed font-bold uppercase tracking-tighter">Earn 50 SP tokens instantly for every friend who joins! Plus, climb the leaderboard for a weekly 100 SP bonus.</p>
                        <Button
                            variant="outline" 
                            className="w-full border-white/10 hover:bg-white/5 text-[10px] font-black uppercase"
                            onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/?ref=${user.uid}`);
                                toast.success("Share link copied!");
                            }}
                        >
                            <Copy className="w-3 h-3 mr-2" /> Copy Referral Link
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="md:col-span-2 space-y-8">
                {/* 1. Account Information */}
                <Card className="bg-zinc-900 border-white/5 shadow-2xl">
                    <CardHeader>
                        <CardTitle className="text-xl font-black italic uppercase tracking-tight">Account Information</CardTitle>
                        <CardDescription>Update your personal and professional details.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpdateProfile} className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">First Name</Label>
                                    <Input 
                                        value={formData.firstName}
                                        onChange={e => setFormData({...formData, firstName: e.target.value})}
                                        placeholder="First Name"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Last Name</Label>
                                    <Input 
                                        value={formData.lastName}
                                        onChange={e => setFormData({...formData, lastName: e.target.value})}
                                        placeholder="Last Name"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Brand Nickname (e.g. @johndoe)</Label>
                                <Input 
                                    value={formData.nickname}
                                    onChange={e => setFormData({...formData, nickname: e.target.value.replace(/[^a-zA-Z0-9_]/g, '')})}
                                    placeholder="your_nickname"
                                    className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-bold"
                                />
                                <p className="text-[9px] text-zinc-600 font-bold uppercase ml-1">This will be your official @tag in the ecosystem.</p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Phone Number</Label>
                                    <Input 
                                        value={formData.phone}
                                        onChange={e => setFormData({...formData, phone: e.target.value})}
                                        placeholder="e.g. +234 800 000 0000"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Institution</Label>
                                    <Input 
                                        value={formData.institution}
                                        onChange={e => setFormData({...formData, institution: e.target.value})}
                                        placeholder="Your University"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Department</Label>
                                    <Input 
                                        value={formData.department}
                                        onChange={e => setFormData({...formData, department: e.target.value})}
                                        placeholder="e.g. Computer Science"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Nature of Work</Label>
                                    <Input 
                                        value={formData.natureOfWork}
                                        onChange={e => setFormData({...formData, natureOfWork: e.target.value})}
                                        placeholder="e.g. Creative, Freelancer"
                                        className="bg-black border-white/20 text-white h-12 focus:border-pink-500 font-medium"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Short Bio</Label>
                                <Textarea 
                                    value={formData.bio}
                                    onChange={e => setFormData({...formData, bio: e.target.value})}
                                    placeholder="Tell the community about your journey..."
                                    className="bg-black border-white/20 text-white min-h-[100px] focus:border-pink-500 resize-none"
                                />
                            </div>

                            <Button 
                                type="submit" 
                                disabled={loading}
                                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-lg font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all"
                            >
                                {loading ? <Loader2 className="w-6 h-6 animate-spin mr-2" /> : "Save Profile Details"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* 2. Security Settings */}
                <Card className="bg-zinc-900 border-white/5 shadow-2xl">
                    <CardHeader>
                        <CardTitle className="text-xl font-black italic uppercase tracking-tight flex items-center gap-2">
                            <Lock className="w-5 h-5 text-pink-500" /> Security & Privacy
                        </CardTitle>
                        <CardDescription>Secure your account by updating your access credentials.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpdatePassword} className="space-y-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Current Password</Label>
                                <div className="relative">
                                    <Input 
                                        type={showCurrent ? "text" : "password"}
                                        value={passForm.currentPassword}
                                        onChange={e => setPassForm({...passForm, currentPassword: e.target.value})}
                                        placeholder="••••••••"
                                        className="bg-black border-white/20 text-white h-12 pr-12 focus:border-pink-500"
                                    />
                                    <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                                        {showCurrent ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">New Password</Label>
                                    <div className="relative">
                                        <Input 
                                            type={showNew ? "text" : "password"}
                                            value={passForm.newPassword}
                                            onChange={e => setPassForm({...passForm, newPassword: e.target.value})}
                                            placeholder="••••••••"
                                            className="bg-black border-white/20 text-white h-12 pr-12 focus:border-pink-500"
                                        />
                                        <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                                            {showNew ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase text-white/70 tracking-widest">Confirm New Password</Label>
                                    <div className="relative">
                                        <Input 
                                            type={showConfirm ? "text" : "password"}
                                            value={passForm.confirmPassword}
                                            onChange={e => setPassForm({...passForm, confirmPassword: e.target.value})}
                                            placeholder="••••••••"
                                            className="bg-black border-white/20 text-white h-12 pr-12 focus:border-pink-500"
                                        />
                                        <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                                            {showConfirm ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <Button 
                                type="submit" 
                                disabled={passLoading}
                                className="w-full h-14 bg-pink-600 hover:bg-pink-700 text-lg font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all"
                            >
                                {passLoading ? <Loader2 className="w-6 h-6 animate-spin mr-2" /> : "Update Secure Password"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>

      </div>
    </div>
  );
}
