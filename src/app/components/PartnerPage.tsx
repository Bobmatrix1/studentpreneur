import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Label } from './ui/label';
import { Building2, Users, GraduationCap, ArrowRight, CheckCircle2, ShieldCheck, Zap, Globe, Rocket, Loader2, Sparkles, ShieldCheck as ShieldCheckIcon, Eye, EyeOff, ChevronLeft } from 'lucide-react';
import { auth, db } from '../../utils/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { cn } from './ui/utils';

type PartnerType = 'investor' | 'corporation' | 'university' | null;

export default function PartnerPage() {
  const [selectedType, setSelectedType] = useState<PartnerType>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    organization: '',
    password: '',
    proposal: '',
    // Investor Specific
    investmentFocus: '',
    ticketSize: '',
    // Corporation Specific
    industrySector: '',
    csrGoals: '',
    // University Specific
    universityName: '',
    department: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType) {
        toast.error("Please select a partnership type");
        return;
    }
    setLoading(true);

    try {
      // 1. Create Auth User
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      // 2. Prepare Data based on type
      const baseUserData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone,
        role: 'partner',
        partnerType: selectedType,
        createdAt: serverTimestamp(),
        spTokens: 100
      };

      const baseRequestData = {
        userId: user.uid,
        ...formData,
        partnerType: selectedType,
        status: 'pending',
        createdAt: serverTimestamp()
      };

      // 3. Save User Profile
      await setDoc(doc(db, "users", user.uid), baseUserData);

      // 4. Save Partnership Request for Admin Review
      await addDoc(collection(db, "partner_requests"), baseRequestData);

      toast.success("Partnership request submitted! Redirecting to feed...");
      setTimeout(() => navigate('/app/feed'), 1500);
    } catch (error: any) {
      toast.error(error.message || "Failed to submit partnership request");
    } finally {
      setLoading(false);
    }
  };

  const partnerOptions = [
    { 
        id: 'investor', 
        title: 'Venture Investor', 
        desc: 'Access high-potential startups led by African student founders.', 
        icon: <Zap className="w-10 h-10" />,
        color: "from-pink-500/20 to-purple-600/20",
        border: "group-hover:border-pink-500/50",
        glow: "shadow-pink-500/10"
    },
    { 
        id: 'corporation', 
        title: 'Corporate Partner', 
        desc: 'Drive CSR and innovation by supporting student entrepreneurship.', 
        icon: <Building2 className="w-10 h-10" />,
        color: "from-blue-500/20 to-cyan-600/20",
        border: "group-hover:border-blue-500/50",
        glow: "shadow-blue-500/10"
    },
    { 
        id: 'university', 
        title: 'Academic Institution', 
        desc: 'Empower your students and improve your campus ranking.', 
        icon: <GraduationCap className="w-10 h-10" />,
        color: "from-emerald-500/20 to-teal-600/20",
        border: "group-hover:border-emerald-500/50",
        glow: "shadow-emerald-500/10"
    }
  ];

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-32 px-4 no-scrollbar">
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
      
      {/* Back to Home Arrow */}
      <Link to="/" className="fixed top-8 left-8 z-50 flex items-center gap-2 text-gray-500 hover:text-white transition-all group font-black uppercase text-[10px] tracking-widest">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/20 transition-all shadow-2xl">
            <ChevronLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
        </div>
        <span className="opacity-0 group-hover:opacity-100 transition-opacity">Back to Home</span>
      </Link>

      <div className="max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-20">
            <Badge className="bg-zinc-800 text-zinc-400 border-none mb-6 h-8 px-6 font-black uppercase tracking-[0.3em] rounded-full">Partnership Ecosystem</Badge>
            <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter mb-6">
                Build the Future <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-blue-500">With Us</span>
            </h1>
            <p className="text-gray-500 text-xl font-bold uppercase tracking-widest max-w-2xl mx-auto">Select your identity to begin the onboarding process.</p>
        </div>

        {/* Selection Cards Redesigned */}
        <div className="grid md:grid-cols-3 gap-8 mb-24">
            {partnerOptions.map((opt) => (
                <div 
                    key={opt.id}
                    className={cn(
                        "group relative p-1 rounded-[2.5rem] transition-all duration-500 cursor-pointer overflow-hidden",
                        selectedType === opt.id ? "bg-gradient-to-br from-pink-500 to-blue-600 scale-[1.02] shadow-2xl" : "bg-white/5 hover:scale-105"
                    )}
                    onClick={() => setSelectedType(opt.id as PartnerType)}
                >
                    <div className="absolute inset-0 bg-black m-[2px] rounded-[2.3rem] z-0" />
                    <div className={cn(
                        "relative z-10 p-10 h-[320px] flex flex-col items-center justify-center text-center space-y-6 rounded-[2.3rem] transition-all",
                        selectedType === opt.id ? "bg-gradient-to-br " + opt.color : "bg-black"
                    )}>
                        <div className={cn(
                            "w-20 h-20 rounded-3xl flex items-center justify-center transition-all duration-500 shadow-2xl",
                            selectedType === opt.id ? "bg-white text-black rotate-12 scale-110" : "bg-zinc-900 text-gray-500 group-hover:bg-zinc-800 group-hover:text-white group-hover:rotate-6"
                        )}>
                            {opt.icon}
                        </div>
                        <div className="space-y-2">
                            <h3 className={cn(
                                "text-2xl font-black uppercase italic tracking-tighter transition-colors",
                                selectedType === opt.id ? "text-white" : "text-gray-400 group-hover:text-white"
                            )}>{opt.title}</h3>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-widest leading-relaxed px-4">{opt.desc}</p>
                        </div>
                        {selectedType === opt.id && (
                            <div className="absolute top-4 right-4 animate-bounce">
                                <Sparkles className="w-6 h-6 text-yellow-500" />
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>

        {/* Dynamic Modern Form */}
        {selectedType && (
            <div className="bg-white/5 backdrop-blur-3xl rounded-[3rem] p-12 border-2 border-white/10 animate-in fade-in zoom-in-95 duration-500 shadow-2xl relative overflow-hidden">
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-pink-600/10 rounded-full blur-[100px]" />
                <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-600/10 rounded-full blur-[100px]" />
                
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
                    <div>
                        <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white">Application Form</h2>
                        <p className="text-xs text-pink-500 font-black uppercase tracking-[0.4em] mt-2">Partnering as a {selectedType.toUpperCase()}</p>
                    </div>
                    <Badge className="bg-zinc-800 text-gray-400 h-10 px-8 rounded-2xl border border-white/5 font-black uppercase tracking-widest">Step 2 of 2</Badge>
                </div>

                <form onSubmit={handleSubmit} className="space-y-12 relative z-10">
                    {/* Basic Info Section */}
                    <div className="space-y-8">
                        <div className="flex items-center gap-4 text-gray-500 font-black uppercase text-[10px] tracking-[0.4em]">
                            <div className="w-1.5 h-1.5 rounded-full bg-pink-500" /> Administrative Contact
                        </div>
                        <div className="grid md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">First Name</Label>
                                <Input 
                                    required 
                                    placeholder="John"
                                    value={formData.firstName}
                                    onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                                    className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold focus:border-pink-500/50 shadow-inner"
                                />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Last Name</Label>
                                <Input 
                                    required 
                                    placeholder="Doe"
                                    value={formData.lastName}
                                    onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                                    className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold focus:border-pink-500/50 shadow-inner"
                                />
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                                <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Official Email</Label>
                                <Input 
                                    type="email" 
                                    required 
                                    placeholder="john@organization.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold focus:border-pink-500/50 shadow-inner"
                                />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Verified Mobile</Label>
                                <Input 
                                    required 
                                    placeholder="+234 ..."
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold focus:border-pink-500/50 shadow-inner"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Specialized Section */}
                    <div className="space-y-8 pt-8 border-t border-white/5">
                        <div className="flex items-center gap-4 text-gray-500 font-black uppercase text-[10px] tracking-[0.4em]">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Partnership Credentials
                        </div>

                        {selectedType === 'investor' && (
                            <div className="grid md:grid-cols-2 gap-8 animate-in slide-in-from-left-4 duration-500">
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Primary Investment Focus</Label>
                                    <Input 
                                        placeholder="E.g. EdTech, SaaS, AgriTech"
                                        value={formData.investmentFocus}
                                        onChange={(e) => setFormData({...formData, investmentFocus: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Avg. Ticket Size</Label>
                                    <Input 
                                        placeholder="E.g. $5k - $25k"
                                        value={formData.ticketSize}
                                        onChange={(e) => setFormData({...formData, ticketSize: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                            </div>
                        )}

                        {selectedType === 'corporation' && (
                            <div className="grid md:grid-cols-2 gap-8 animate-in slide-in-from-left-4 duration-500">
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Corporation Name</Label>
                                    <Input 
                                        required
                                        placeholder="Enter Legal Company Name"
                                        value={formData.organization}
                                        onChange={(e) => setFormData({...formData, organization: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Industry Sector</Label>
                                    <Input 
                                        placeholder="E.g. Banking, FMCG, Telco"
                                        value={formData.industrySector}
                                        onChange={(e) => setFormData({...formData, industrySector: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                            </div>
                        )}

                        {selectedType === 'university' && (
                            <div className="grid md:grid-cols-2 gap-8 animate-in slide-in-from-left-4 duration-500">
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Full University Name</Label>
                                    <Input 
                                        required
                                        placeholder="University of Lagos ..."
                                        value={formData.universityName}
                                        onChange={(e) => setFormData({...formData, universityName: e.target.value, organization: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Department / Faculty</Label>
                                    <Input 
                                        placeholder="E.g. Faculty of Engineering"
                                        value={formData.department}
                                        onChange={(e) => setFormData({...formData, department: e.target.value})}
                                        className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-bold shadow-inner"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Proposal Section */}
                    <div className="space-y-8 pt-8 border-t border-white/5">
                        <div className="flex items-center gap-4 text-gray-500 font-black uppercase text-[10px] tracking-[0.4em]">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Proposal & Security
                        </div>
                        <div className="space-y-3">
                            <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Ecosystem Password</Label>
                            <div className="relative group/pass">
                                <Input 
                                    type={showPassword ? "text" : "password"} 
                                    required 
                                    placeholder="Create Secure Access Key"
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    className="bg-black/40 border-white/10 h-14 rounded-2xl px-6 text-white font-black shadow-inner pr-14"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-all hover:bg-white/10"
                                >
                                    {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <Label className="text-[10px] uppercase text-gray-600 font-black tracking-widest ml-2">Partnership Offer / Proposal</Label>
                            <Textarea 
                                required 
                                placeholder="Describe your vision for this partnership and what you are offering to the student founders..."
                                value={formData.proposal}
                                onChange={(e) => setFormData({...formData, proposal: e.target.value})}
                                className="bg-black/40 border-white/10 min-h-[180px] rounded-[2rem] px-8 py-6 text-white leading-relaxed italic shadow-inner"
                            />
                        </div>
                    </div>

                    <Button 
                        type="submit" 
                        disabled={loading}
                        className="w-full h-20 bg-gradient-to-r from-pink-600 to-blue-700 hover:from-pink-500 hover:to-blue-600 text-xl font-black uppercase italic tracking-[0.3em] rounded-[2rem] shadow-[0_30px_100px_rgba(219,39,119,0.3)] transition-all active:scale-95 border-b-[12px] border-black/40"
                    >
                        {loading ? <Loader2 className="w-10 h-10 animate-spin" /> : "Partner Now"}
                    </Button>
                </form>
            </div>
        )}

        {/* Benefits Section Redesigned */}
        <div className="mt-32 border-t border-white/5 pt-24 pb-12">
            <div className="text-center mb-24">
                <Badge className="bg-pink-600/10 text-pink-500 border border-pink-500/20 mb-6 h-8 px-6 font-black uppercase tracking-[0.3em] rounded-full">Why StudentPreneur?</Badge>
                <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter mb-4 text-white">Partnership Benefits</h2>
                <p className="text-gray-500 font-black uppercase tracking-widest">Empowering the African student entrepreneurship ecosystem.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-16">
                {[
                    { icon: <ShieldCheck className="w-10 h-10" />, title: "Brand Visibility", desc: "Gain massive exposure across 50+ African institutions and a digital network of 100k+ student founders." },
                    { icon: <Users className="w-10 h-10" />, title: "Talent Pipeline", desc: "Access the top 1% of student innovators for early-stage recruitment, internships, or acquisition." },
                    { icon: <Globe className="w-10 h-10" />, title: "UN Impact", desc: "Directly contribute to the UN Sustainable Development Goals by fostering economic growth and innovation." },
                    { icon: <div className="w-10 h-10 bg-zinc-900 border border-white/10 rounded-xl flex items-center justify-center p-1.5"><img src="/logo.svg" className="w-full h-full object-contain" /></div>, title: "Innovation Node", desc: "Stay ahead of market trends by observing the next generation of consumer behavior and technological leaps." }
                ].map((b, i) => (
                    <div key={i} className="flex flex-col sm:flex-row gap-8 group">
                        <div className="shrink-0 w-20 h-20 rounded-[1.5rem] bg-zinc-900 border-2 border-white/5 flex items-center justify-center text-pink-500 shadow-2xl transition-all group-hover:bg-pink-600 group-hover:text-white group-hover:rotate-12 duration-500">
                            {b.icon}
                        </div>
                        <div className="space-y-3">
                            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white group-hover:text-pink-500 transition-colors">{b.title}</h3>
                            <p className="text-gray-500 font-medium leading-relaxed italic border-l-2 border-white/5 pl-6 group-hover:border-pink-500/50 transition-all">"{b.desc}"</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>

        <div className="mt-32 text-center">
            <Link to="/" className="text-gray-600 hover:text-white font-black uppercase tracking-[0.4em] text-xs transition-all flex items-center justify-center gap-4">
                <div className="h-px w-12 bg-white/10" /> EXIT TO HOME SYSTEM <div className="h-px w-12 bg-white/10" />
            </Link>
        </div>
      </div>
    </div>
  );
}
