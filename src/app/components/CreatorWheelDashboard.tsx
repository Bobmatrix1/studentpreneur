import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, Share2, Copy, BarChart3, Globe, AlertCircle, CheckCircle, Clock, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { doc, onSnapshot, deleteDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import SuccessModal from './SuccessModal';
import LoadingModal from './LoadingModal';

interface CreatorWheelDashboardProps {
  user: any;
  wheels: any[]; // The user's wheels
  onCreateNew?: () => void; // Optional callback if needed, but we handle logic internally via payment
}

export default function CreatorWheelDashboard({ user, wheels }: CreatorWheelDashboardProps) {
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const PAYSTACK_PUBLIC_KEY = 'pk_test_bcaf17258cd41671d12272479d1196b6223e7fc4';
  const wheelCreationAmount = 100000; // ₦1,000 in kobo

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '...';
    const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
    return isNaN(date.getTime()) ? '...' : date.toLocaleDateString();
  };

  const startPayment = () => {
      if (!user) return;
      
      try {
          const PaystackPop = (window as any).PaystackPop;
          if (!PaystackPop) {
              toast.error("Payment library not loaded. Please refresh.");
              return;
          }

          const handleVerification = async (reference: string) => {
              setIsVerifying(true);
              try {
                  const host = window.location.hostname;
                  const [verifyResponse] = await Promise.all([
                      fetch(`http://${host}:5000/paystack-webhook-placeholder`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                              reference: reference,
                              userId: user.uid
                          }),
                      }),
                      new Promise(resolve => setTimeout(resolve, 2500))
                  ]);

                  const data = await verifyResponse.json();
                  if (data.status === 'success') {
                      setShowPaymentSuccess(true);
                  } else {
                      alert("Verification failed: " + data.message);
                  }
              } catch (e: any) {
                  console.error(e);
                  alert("Server error during verification: " + e.message);
              } finally {
                  setIsVerifying(false);
              }
          };

          const handler = PaystackPop.setup({
              key: PAYSTACK_PUBLIC_KEY,
              email: user.email || 'test@example.com',
              amount: wheelCreationAmount,
              ref: `WHL_NEW_${user.uid.slice(0, 5)}_${Date.now()}`,
              callback: (response: any) => {
                  console.log('[Paystack] Payment Successful. Ref:', response.reference);
                  handleVerification(response.reference);
              },
              onClose: () => {
                  toast.info("Payment window closed.");
              }
          });
          handler.openIframe();
      } catch (err: any) {
          console.error("Paystack initialization error:", err);
          alert("Could not start payment: " + err.message);
      }
  };

  const copyLink = (wheelId: string) => {
    const url = `${window.location.origin}/wheel/${wheelId}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard!");
  };

  const shareWheel = (wheelId: string, title: string) => {
    const url = `${window.location.origin}/wheel/${wheelId}`;
    if (navigator.share) {
        navigator.share({
            title: title,
            text: `Play ${title} and win prizes!`,
            url: url
        });
    } else {
        copyLink(wheelId);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black via-gray-900 to-black p-4 md:p-8 text-white">
      <LoadingModal 
        isOpen={isVerifying}
        title="Verifying Payment"
        message="Please wait while we confirm your transaction. This helps prevent double charges."
      />
      <SuccessModal 
        isOpen={showPaymentSuccess}
        title="Verified!"
        message="You can now create your new wheel."
        buttonText="Create Game"
        onConfirm={() => window.location.reload()}
      />
      
      <div className="max-w-4xl mx-auto space-y-8 pb-20">
        
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left">
            <div>
                <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-orange-500">
                    My Game Dashboard
                </h1>
                <p className="text-gray-400 text-sm">Monitor your campaigns ({wheels.length})</p>
            </div>
            <Button onClick={startPayment} className="bg-white text-black hover:bg-gray-200 font-bold px-6">
                <Plus className="w-4 h-4 mr-2" /> CREATE NEW GAME (₦1,000)
            </Button>
        </header>

        <div className="space-y-6">
            {wheels.map((wheel) => {
                const wheelUrl = `${window.location.origin}/wheel/${wheel.id}`;
                
                return (
                    <Card key={wheel.id} className="bg-white/5 border-white/10 overflow-hidden">
                        <CardHeader className="bg-white/5 pb-4">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <CardTitle className="text-xl font-black uppercase italic text-white">
                                        {wheel.wheelConfig?.title || 'Untitled Game'}
                                    </CardTitle>
                                    <div className="flex items-center gap-2 mt-1">
                                        {wheel.status === 'active' && <Badge className="bg-green-500 text-black">ACTIVE</Badge>}
                                        {wheel.status === 'pending_approval' && <Badge className="bg-yellow-500 text-black">PENDING APPROVAL</Badge>}
                                        {wheel.status === 'rejected' && <Badge className="bg-red-500 text-white">REJECTED</Badge>}
                                        {wheel.status === 'completed' && <Badge className="bg-blue-500 text-white">COMPLETED</Badge>}
                                        <span className="text-xs text-gray-500">Created: {formatDate(wheel.createdAt)}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {(wheel.status === 'completed' || wheel.status === 'rejected') && (
                                        <Button 
                                            onClick={async () => {
                                                if (confirm("Delete this game record?")) {
                                                    await deleteDoc(doc(db, "wheels", wheel.id));
                                                    toast.success("Game cleared.");
                                                }
                                            }}
                                            variant="ghost" 
                                            size="sm" 
                                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                        >
                                            <Trash2 className="w-4 h-4 mr-2" /> Clear Game
                                        </Button>
                                    )}
                                    {wheel.status === 'active' && (
                                        <Button onClick={() => window.open(wheelUrl, '_blank')} variant="outline" size="sm">
                                            <Globe className="w-4 h-4 mr-2" /> View Page
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-6">
                            {wheel.status === 'pending_approval' && (
                                <div className="text-center py-4 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
                                    <Clock className="w-8 h-8 text-yellow-500 mx-auto mb-2 animate-pulse" />
                                    <p className="text-gray-300 text-sm">Waiting for admin approval. You'll be notified soon.</p>
                                </div>
                            )}

                            {wheel.status === 'rejected' && (
                                <div className="text-center py-4 bg-red-500/5 border border-red-500/20 rounded-lg">
                                    <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                                    <p className="text-red-400 font-bold text-sm">Submission Rejected</p>
                                    <p className="text-gray-400 text-xs mt-1">Reason: {wheel.rejectionReason || "No reason provided."}</p>
                                </div>
                            )}

                            {wheel.status === 'active' && (
                                <div className="space-y-6">
                                    <div className="p-4 bg-black/40 rounded-xl border border-white/10 flex flex-col md:flex-row gap-4 items-center justify-between">
                                        <div className="flex-1 w-full overflow-hidden">
                                            <label className="text-xs text-gray-500 uppercase font-bold mb-1 block">Game Link</label>
                                            <div className="flex gap-2 items-center">
                                                <code className="bg-black/60 px-3 py-2 rounded text-sm text-pink-400 flex-1 truncate font-mono border border-white/5">
                                                    {wheelUrl}
                                                </code>
                                                <Button onClick={() => copyLink(wheel.id)} size="icon" variant="ghost" className="shrink-0 text-gray-400 hover:text-white">
                                                    <Copy className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                        <Button onClick={() => shareWheel(wheel.id, wheel.wheelConfig?.title)} className="bg-pink-600 hover:bg-pink-700 font-bold uppercase w-full md:w-auto shrink-0">
                                            <Share2 className="w-4 h-4 mr-2" /> Share
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-4 bg-black/40 rounded-xl border border-white/10 text-center">
                                            <p className="text-gray-500 text-xs uppercase font-bold">Total Spins</p>
                                            <p className="text-2xl md:text-3xl font-black text-white mt-1">{wheel.totalSpins || 0}</p>
                                        </div>
                                        <div className="p-4 bg-black/40 rounded-xl border border-white/10 text-center">
                                            <p className="text-gray-500 text-xs uppercase font-bold">Unique Players</p>
                                            <p className="text-2xl md:text-3xl font-black text-blue-400 mt-1">{wheel.uniqueParticipants || 0}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                );
            })}
        </div>
      </div>
    </div>
  );
}