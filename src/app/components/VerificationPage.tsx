import { useState } from 'react';
import { usePaystackPayment } from 'react-paystack';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { ShieldCheck, Zap, TrendingUp, Camera, ImagePlus, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { doc, updateDoc, serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';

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
      
      // 1. Upload NIN Image to Cloudinary if new file selected
      if (ninFile) {
        const formData = new FormData();
        formData.append('file', ninFile);
        formData.append('upload_preset', 'studentpreneur');
        
        const res = await fetch(`https://api.cloudinary.com/v1_1/drivga8nv/image/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!res.ok) throw new Error('Failed to upload NIN image');
        const data = await res.json();
        ninImageUrl = data.secure_url;
      }

      // 2. Update User Record
      await updateDoc(doc(db, "users", user.uid), {
        verificationStatus: 'pending',
        verificationFullName: fullName,
        verificationInstitution: institution,
        ninImageUrl,
        paidForVerification: true,
        verificationRequestedAt: serverTimestamp(),
        lastVerificationReference: reference.reference
      });

      // 3. Create Notification for Admin (optional, admin dashboard listens to pending)
      await addDoc(collection(db, "notifications"), {
        userId: 'admin', // Placeholder or use actual admin IDs
        type: 'verification_request',
        message: `${fullName} has requested verification.`,
        fromUser: user.uid,
        timestamp: serverTimestamp(),
        read: false
      });

      toast.success("Payment successful! Your verification request is now pending review.", { id: toastId });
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
      toast.error("Please fill all fields and upload your NIN.");
      return;
    }

    // If user already paid and was rejected, they can resubmit for free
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
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="w-24 h-24 rounded-full bg-blue-500/20 flex items-center justify-center border-4 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.3)]">
          <ShieldCheck className="w-12 h-12 text-blue-500" />
        </div>
        <h1 className="text-4xl font-black italic uppercase tracking-tighter">You Are Verified</h1>
        <p className="text-gray-400 max-w-md">Your account is fully verified. You now enjoy prioritized posts, store discounts, and the blue badge.</p>
        <div className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-500 fill-current" />
            <span className="font-bold text-blue-500 uppercase tracking-widest text-xs">Verification Badge Active</span>
        </div>
      </div>
    );
  }

  if (user.verificationStatus === 'pending') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-orange-500/20 flex items-center justify-center animate-pulse">
          <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
        </div>
        <h1 className="text-3xl font-black italic uppercase tracking-tight">Verification Pending</h1>
        <p className="text-gray-400 max-w-md">Our team is reviewing your NIN and details. This usually takes 12-24 hours. We'll notify you once approved!</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto pb-32">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-black italic uppercase tracking-tighter mb-4 flex items-center justify-center gap-3">
          <ShieldCheck className="w-12 h-12 text-blue-500" />
          Get Verified
        </h1>
        <p className="text-gray-400 text-lg">Stand out from the crowd and unlock premium benefits.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-12">
        {[
          { icon: <TrendingUp className="text-blue-500" />, title: 'Prioritized Posts', desc: 'Your feed posts will be shown to more users and ranked higher.' },
          { icon: <Zap className="text-pink-500" />, title: '10% Store Off', desc: 'Get a automatic 10% discount on all resources in the SP store.' },
          { icon: <CheckCircle2 className="text-green-500" />, title: 'Unique Badge', desc: 'A blue verification mark will appear next to your name everywhere.' }
        ].map((benefit, i) => (
          <Card key={i} className="bg-zinc-900 border-white/5 hover:border-blue-500/50 transition-all">
            <CardHeader>
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-2">
                {benefit.icon}
              </div>
              <CardTitle className="text-white text-lg">{benefit.title}</CardTitle>
              <CardDescription className="text-gray-500">{benefit.desc}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card className="bg-zinc-900 border-white/10 shadow-2xl overflow-hidden relative">
        {user.verificationStatus === 'rejected' && (
          <div className="bg-red-500/10 border-b border-red-500/20 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-red-500 font-bold text-sm">Previous Request Rejected</p>
              <p className="text-red-400/80 text-xs mt-1 italic">"{user.verificationRejectionReason}"</p>
              <p className="text-gray-500 text-[10px] mt-2 font-bold uppercase">Resubmitting is free since you already paid.</p>
            </div>
          </div>
        )}

        <CardHeader>
          <CardTitle className="text-white">Verification Form</CardTitle>
          <CardDescription>Fill in your details and upload your identification.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-gray-400">Full Legal Name</Label>
                <Input 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As it appears on NIN"
                  className="bg-black border-white/10 text-white h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-gray-400">Institution</Label>
                <Input 
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Your University/College"
                  className="bg-black border-white/10 text-white h-12"
                />
              </div>
            </div>

            <div className="space-y-4">
                <Label className="text-gray-400">Identification (NIN Slip/Card)</Label>
                <div 
                    className="relative w-full aspect-video md:aspect-[3/1] bg-black border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 group overflow-hidden transition-all"
                    onClick={() => document.getElementById('nin-upload')?.click()}
                >
                    {previewUrl || user.ninImageUrl ? (
                        <img src={previewUrl || user.ninImageUrl} className="w-full h-full object-cover" />
                    ) : (
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-gray-500 group-hover:text-blue-500 transition-colors">
                                <Camera className="w-6 h-6" />
                            </div>
                            <span className="text-sm font-medium text-gray-500">Tap to snap or upload NIN</span>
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

            <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400 font-medium tracking-tight">Verification Fee:</span>
                    <span className="text-white font-black">₦1,000.00</span>
                </div>
                <div className="flex justify-between items-center text-sm border-t border-white/5 pt-2">
                    <span className="text-gray-400 font-medium tracking-tight">Status:</span>
                    <span className="text-blue-500 font-bold uppercase text-[10px] tracking-widest bg-blue-500/10 px-2 py-0.5 rounded-full">Secure Paystack</span>
                </div>
            </div>

            <Button 
              type="submit"
              disabled={loading || !fullName || !institution || (!ninFile && !user.ninImageUrl)}
              className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-lg font-black uppercase tracking-widest shadow-xl shadow-blue-600/20 active:scale-95 transition-all"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin mr-2" /> : (user.verificationStatus === 'rejected' ? 'Resubmit Verification' : 'Pay ₦1,000 & Get Verified')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
