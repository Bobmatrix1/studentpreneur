import { useState } from 'react';
import { usePaystackPayment } from 'react-paystack';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { ShieldCheck, Zap, TrendingUp, Camera, ImagePlus, Loader2, AlertCircle, CheckCircle2, Crown, Star, Sparkles, ArrowRight } from 'lucide-react';
import { doc, updateDoc, serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './ui/utils';

export default function VerificationPage({ user }: { user: any }) {
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState(user.name || '');
  const [institution, setInstitution] = useState(user.institution || '');
  const [ninFile, setNinFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const config = {
    reference: (new Date()).getTime().toString(),
    email: user.email,
    amount: 1000 * 100, // ₦1000 in kobo
    publicKey: 'pk_test_d3a86348425d97f223126f5367733f389369d76d', // Using test public key
  };

  const handlePaystackSuccess = async (reference: any) => {
    setLoading(true);
    const toastId = toast.loading("Processing verification request...");
    
    try {
      let ninImageUrl = user.ninImageUrl || '';
      
      if (ninFile) {
        const formData = new FormData();
        formData.append('file', ninFile);
        formData.append('upload_preset', 'studentpreneur');
        
        const res = await fetch(`https://api.cloudinary.com/v1_1/drivga8nv/image/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!res.ok) throw new Error('Failed to upload identification');
        const data = await res.json();
        ninImageUrl = data.secure_url;
      }

      await updateDoc(doc(db, "users", user.uid), {
        verificationStatus: 'pending',
        verificationFullName: fullName,
        verificationInstitution: institution,
        ninImageUrl,
        paidForVerification: true,
        verificationRequestedAt: serverTimestamp(),
        lastVerificationReference: reference.reference
      });

      await addDoc(collection(db, "notifications"), {
        userId: 'admin',
        type: 'verification_request',
        message: `${fullName} has requested verification.`,
        fromUser: user.uid,
        timestamp: serverTimestamp(),
        read: false
      });

      toast.success("Verification request submitted for review.", { id: toastId });
    } catch (error: any) {
      toast.error(error.message || "Failed to submit request", { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const handlePaystackClose = () => {
    toast.error("Payment cancelled.");
  };

  const initializePayment = usePaystackPayment(config);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !institution || (!ninFile && !user.ninImageUrl)) {
      toast.error("Please fill all fields and upload your identification.");
      return;
    }

    if (user.paidForVerification && user.verificationStatus === 'rejected') {
        handlePaystackSuccess({ reference: 'RESUBMISSION_FREE' });
    } else {
        initializePayment(handlePaystackSuccess, handlePaystackClose);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setNinFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  if (user.verificationStatus === 'approved') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center min-h-[60vh] space-y-8 max-w-2xl mx-auto">
        <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-tr from-blue-600 to-blue-400 flex items-center justify-center shadow-[0_0_50px_rgba(37,99,235,0.4)]"
        >
          <ShieldCheck className="w-16 h-16 text-white" />
        </motion.div>
        <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white">Identity Verified</h1>
            <p className="text-gray-400 font-medium">You have officially unlocked all ecosystem privileges. Your profile now carries the mark of authenticity.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
            <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-600/20 text-blue-400">
                <CheckCircle2 className="w-5 h-5 mb-2 mx-auto" />
                <span className="text-[10px] font-black uppercase tracking-widest">Global Badge</span>
            </div>
            <div className="p-4 rounded-2xl bg-pink-600/10 border border-pink-600/20 text-pink-400">
                <Zap className="w-5 h-5 mb-2 mx-auto" />
                <span className="text-[10px] font-black uppercase tracking-widest">Feed Priority</span>
            </div>
        </div>
      </div>
    );
  }

  if (user.verificationStatus === 'pending') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center min-h-[60vh] space-y-6 max-w-xl mx-auto">
        <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
            <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="w-24 h-24 rounded-full border-4 border-dashed border-blue-500/50 flex items-center justify-center relative z-10"
            >
                <ShieldCheck className="w-10 h-10 text-blue-500" />
            </motion.div>
        </div>
        <div className="space-y-2">
            <h1 className="text-3xl font-black italic uppercase tracking-tight text-white">Review in Progress</h1>
            <p className="text-gray-500 font-bold uppercase text-xs tracking-[0.2em]">ETA: 12-24 Hours</p>
        </div>
        <p className="text-gray-400 leading-relaxed font-medium">Our ecosystem guardians are currently authenticating your credentials. We'll notify you the moment your badge is active.</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto pb-32 space-y-12 no-scrollbar">
      <header className="text-center relative">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 bg-blue-600/10 rounded-full blur-[100px]" />
        <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="space-y-4"
        >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 text-blue-500 text-[10px] font-black uppercase tracking-[0.3em]">
                <Crown className="w-3 h-3" /> Professional Identity
            </div>
            <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-white">
                Verify <span className="text-blue-500">Authenticity</span>
            </h1>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto font-medium">
                Validate your identity to unlock premium features and stand out as a verified builder in the ecosystem.
            </p>
        </motion.div>
      </header>

      {/* Benefits Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {[
          { icon: TrendingUp, color: "text-blue-500", bg: "bg-blue-500/10", title: 'Feed Dominance', desc: 'Verified posts receive 2x more visibility and higher ranking.' },
          { icon: Zap, color: "text-pink-500", bg: "bg-pink-500/10", title: 'Eco Perks', desc: 'Access exclusive store discounts and premium building tools.' },
          { icon: Sparkles, color: "text-amber-500", bg: "bg-amber-500/10", title: 'Trusted Badge', desc: 'Carry the blue mark of trust across all platform interactions.' }
        ].map((benefit, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-8 rounded-[2rem] bg-zinc-950 border border-white/5 hover:border-blue-500/30 transition-all group"
          >
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform", benefit.bg)}>
              <benefit.icon className={cn("w-7 h-7", benefit.color)} />
            </div>
            <h3 className="text-xl font-black text-white uppercase italic tracking-tight mb-2">{benefit.title}</h3>
            <p className="text-zinc-500 text-sm font-bold leading-relaxed">{benefit.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Verification Form */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="bg-zinc-950 border-white/10 shadow-2xl rounded-[3rem] overflow-hidden relative border-t-blue-600/50 border-t-2">
            {user.verificationStatus === 'rejected' && (
                <div className="bg-red-500/10 border-b border-red-500/20 p-6 flex items-start gap-4">
                    <div className="p-3 rounded-2xl bg-red-500/20 text-red-500">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-red-500 font-black uppercase text-xs tracking-widest">Application Rejected</p>
                        <p className="text-red-400/80 text-sm mt-1 font-bold italic">"{user.verificationRejectionReason}"</p>
                        <div className="mt-4 flex items-center gap-2 text-[9px] font-black text-white/40 uppercase tracking-widest">
                            <CheckCircle2 className="w-3 h-3" /> Resubmission is free of charge
                        </div>
                    </div>
                </div>
            )}

            <CardHeader className="p-8 md:p-12 pb-0">
                <CardTitle className="text-3xl font-black uppercase italic tracking-tight text-white">Identity Credentials</CardTitle>
                <CardDescription className="text-zinc-500 font-bold uppercase text-[10px] tracking-[0.2rem] mt-2">Required for Ecosystem Authentication</CardDescription>
            </CardHeader>

            <CardContent className="p-8 md:p-12 space-y-10">
                <form onSubmit={handleSubmit} className="space-y-10">
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Full Legal Identity</Label>
                            <Input 
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="As shown on identification"
                                className="bg-black border-white/10 text-white h-14 rounded-2xl focus:border-blue-500 transition-all font-bold placeholder:text-zinc-800"
                            />
                        </div>
                        <div className="space-y-3">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Affiliated Institution</Label>
                            <Input 
                                value={institution}
                                onChange={(e) => setInstitution(e.target.value)}
                                placeholder="Current University / Org"
                                className="bg-black border-white/10 text-white h-14 rounded-2xl focus:border-blue-500 transition-all font-bold placeholder:text-zinc-800"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">Official Document (NIN Slip)</Label>
                        <div 
                            className="relative w-full aspect-video md:aspect-[4/1] bg-black border-2 border-dashed border-white/5 rounded-[2rem] flex flex-col items-center justify-center cursor-pointer hover:border-blue-600/50 hover:bg-blue-600/[0.02] group overflow-hidden transition-all duration-500"
                            onClick={() => document.getElementById('nin-upload')?.click()}
                        >
                            {previewUrl || user.ninImageUrl ? (
                                <div className="relative w-full h-full">
                                    <img src={previewUrl || user.ninImageUrl} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                        <div className="p-4 rounded-full bg-white text-black"><Camera className="w-6 h-6" /></div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-4">
                                    <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center text-zinc-700 group-hover:text-blue-500 group-hover:bg-blue-500/10 transition-all duration-500">
                                        <ImagePlus className="w-8 h-8" />
                                    </div>
                                    <div className="space-y-1 text-center">
                                        <p className="text-sm font-black text-white uppercase">Upload Document</p>
                                        <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Tap to snap or select file</p>
                                    </div>
                                </div>
                            )}
                            <input 
                                id="nin-upload" 
                                type="file" 
                                accept="image/*" 
                                capture="environment"
                                className="hidden"
                                onChange={onFileChange}
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 items-center">
                        <div className="p-6 rounded-[2rem] bg-white/[0.02] border border-white/5">
                            <div className="flex justify-between items-center">
                                <div className="space-y-1">
                                    <p className="text-[8px] font-black text-zinc-600 uppercase tracking-[0.2em]">Administrative Fee</p>
                                    <p className="text-2xl font-black text-white italic">₦1,000.00</p>
                                </div>
                                <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[8px] font-black uppercase tracking-widest">
                                    One-time payment
                                </div>
                            </div>
                        </div>

                        <Button 
                            type="submit"
                            disabled={loading || !fullName || !institution || (!ninFile && !user.ninImageUrl)}
                            className="w-full h-16 bg-white text-black hover:bg-zinc-200 text-sm font-black uppercase tracking-[0.2em] rounded-[2rem] shadow-2xl active:scale-[0.98] transition-all disabled:opacity-30"
                        >
                            {loading ? (
                                <Loader2 className="w-6 h-6 animate-spin" />
                            ) : (
                                <span className="flex items-center gap-3">
                                    {user.verificationStatus === 'rejected' ? 'Resubmit Verification' : 'Authenticate Identity'}
                                    <ArrowRight className="w-4 h-4" />
                                </span>
                            )}
                        </Button>
                    </div>

                    <div className="flex items-center justify-center gap-6 pt-4 grayscale opacity-30">
                        <p className="text-[8px] font-black uppercase tracking-[0.3em] text-zinc-500">Secured by Paystack</p>
                        <div className="w-1 h-1 rounded-full bg-zinc-800" />
                        <p className="text-[8px] font-black uppercase tracking-[0.3em] text-zinc-500">Ecosystem Standard SSL</p>
                    </div>
                </form>
            </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
