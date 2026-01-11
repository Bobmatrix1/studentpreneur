import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Trash2, Plus, Loader2, Sparkles, Share2, Globe, Phone, Mail, X, Gift, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { addDoc, collection, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';

interface WheelCreatorProps {
  user: any;
  onWheelCreated: () => void;
}

export default function WheelCreator({ user, onWheelCreated }: WheelCreatorProps) {
  const [loading, setLoading] = useState(false);
  
  const [creatorDetails, setCreatorDetails] = useState({
    brandName: '',
    contactEmail: user?.email || '',
    phoneNumber: '',
    twitter: '',
    instagram: '',
    rewardsDescription: '',
  });

  const [wheelConfig, setWheelConfig] = useState({
    title: '',
    description: '',
    spinsPerUser: 1, // Base daily spins (default)
    prizes: [
      { label: '50% OFF', color: '#ec4899', weight: 1, type: 'gift', quantity: 10 },
      { label: 'Try Again', color: '#1f2937', weight: 5, type: 'no_luck', quantity: 9999 },
    ],
    challenges: [] as { type: string, description: string, url: string, spinsReward: number | string }[],
  });

  const handleAddPrize = () => {
    setWheelConfig(prev => ({
      ...prev,
      prizes: [...prev.prizes, { label: 'New Prize', color: '#3b82f6', weight: 1, type: 'gift', quantity: 1 }]
    }));
  };

  const handleRemovePrize = (index: number) => {
    if (wheelConfig.prizes.length <= 2) {
        toast.error("A wheel must have at least 2 segments.");
        return;
    }
    setWheelConfig(prev => ({
      ...prev,
      prizes: prev.prizes.filter((_, i) => i !== index)
    }));
  };

  const handleAddChallenge = () => {
    setWheelConfig(prev => ({
      ...prev,
      challenges: [...prev.challenges, { type: 'social', description: 'Follow on Instagram', url: '', spinsReward: 1 }]
    }));
  };

  const handleSubmit = async () => {
    if (!creatorDetails.brandName || !creatorDetails.phoneNumber || !creatorDetails.rewardsDescription || !wheelConfig.title) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    const toastId = toast.loading("Submitting wheel for admin approval...");

    try {
      // Ensure numbers are valid (handle empty strings from inputs)
      const sanitizedWheelConfig = {
        ...wheelConfig,
        spinsPerUser: Number(wheelConfig.spinsPerUser) || 1,
        prizes: wheelConfig.prizes.map(p => ({
            ...p,
            weight: Number(p.weight) || 0,
            quantity: Number(p.quantity) || 0
        })),
        challenges: wheelConfig.challenges.map(c => ({
            ...c,
            spinsReward: Number(c.spinsReward) || 1
        }))
      };

      const wheelData = {
        creatorId: user.uid,
        creatorDetails,
        wheelConfig: sanitizedWheelConfig,
        status: 'pending_approval',
        createdAt: serverTimestamp(),
        totalSpins: 0,
        uniqueParticipants: 0,
        prizesWon: {} // To track count of won prizes
      };

      await addDoc(collection(db, "wheels"), wheelData);
      
      // Reset payment status after creation (per-wheel charge)
      await updateDoc(doc(db, "users", user.uid), { hasPaidForWheelCreation: false });

      toast.success("Successfully submitted! We will notify you once it's approved.", { id: toastId });
      onWheelCreated();
    } catch (error) {
      console.error(error);
      toast.error("Submission failed.", { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black via-gray-900 to-black p-4 md:p-8 text-white">
      <div className="max-w-4xl mx-auto space-y-8 pb-20">
        
        <header className="text-center space-y-2">
            <div className="inline-flex p-3 bg-purple-500/10 rounded-full border border-purple-500/20 mb-2">
                <Sparkles className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter italic">Create Your Game</h1>
            <p className="text-gray-400 text-sm max-w-md mx-auto">Design your custom wheel, set the prizes, and engage your audience.</p>
        </header>

        {/* 1. Creator Identity */}
        <Card className="bg-white/5 border-white/10 overflow-hidden">
          <CardHeader className="bg-white/5">
            <CardTitle className="text-lg flex items-center gap-2 font-black uppercase italic text-pink-500">
                <Globe className="w-5 h-5" /> 1. Creator Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label className="text-xs uppercase font-bold text-gray-400">Full Name / Brand Name*</Label>
                    <Input value={creatorDetails.brandName} onChange={e => setCreatorDetails({...creatorDetails, brandName: e.target.value})} className="bg-black/40 border-white/10 h-12 text-white placeholder:text-gray-500" placeholder="e.g. Star Enterprise" />
                </div>
                <div className="space-y-2">
                    <Label className="text-xs uppercase font-bold text-gray-400">Phone Number*</Label>
                    <Input 
                      value={creatorDetails.phoneNumber} 
                      onChange={e => {
                        const val = e.target.value;
                        if (val === '' || /^[\d+]*$/.test(val)) {
                          setCreatorDetails({...creatorDetails, phoneNumber: val});
                        }
                      }} 
                      className="bg-black/40 border-white/10 h-12 text-white placeholder:text-gray-500" 
                      placeholder="+234..." 
                    />
                </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label className="text-xs uppercase font-bold text-gray-400">Instagram Handle</Label>
                    <Input value={creatorDetails.instagram} onChange={e => setCreatorDetails({...creatorDetails, instagram: e.target.value})} className="bg-black/40 border-white/10 h-12 text-white placeholder:text-gray-500" placeholder="@username" />
                </div>
                <div className="space-y-2">
                    <Label className="text-xs uppercase font-bold text-gray-400">X (Twitter) Handle</Label>
                    <Input value={creatorDetails.twitter} onChange={e => setCreatorDetails({...creatorDetails, twitter: e.target.value})} className="bg-black/40 border-white/10 h-12 text-white placeholder:text-gray-500" placeholder="@username" />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-gray-400">Description of Rewards*</Label>
                <Textarea value={creatorDetails.rewardsDescription} onChange={e => setCreatorDetails({...creatorDetails, rewardsDescription: e.target.value})} className="bg-black/40 border-white/10 min-h-[100px] text-white placeholder:text-gray-500" placeholder="Briefly describe what users can win..." />
            </div>
          </CardContent>
        </Card>

        {/* 2. Wheel Configuration */}
        <Card className="bg-white/5 border-white/10 overflow-hidden">
          <CardHeader className="bg-white/5">
            <CardTitle className="text-lg flex items-center gap-2 font-black uppercase italic text-orange-500">
                <Share2 className="w-5 h-5" /> 2. Wheel Config
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-gray-400">Game Title*</Label>
                <Input value={wheelConfig.title} onChange={e => setWheelConfig({...wheelConfig, title: e.target.value})} className="bg-black/40 border-white/10 h-12 text-white placeholder:text-gray-500" placeholder="e.g. Summer Mega Spin" />
            </div>

            <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-300 italic">Segments & Probability</h3>
                    <Button onClick={handleAddPrize} variant="ghost" size="sm" className="text-xs text-orange-400"><Plus className="w-3 h-3 mr-1"/> ADD PRIZE</Button>
                </div>
                <div className="space-y-3">
                    {wheelConfig.prizes.map((prize, idx) => (
                        <div key={idx} className="p-3 bg-white/5 border border-white/10 rounded-xl space-y-3 animate-in slide-in-from-right-4 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-500 uppercase">Segment #{idx + 1}</span>
                                <Button onClick={() => handleRemovePrize(idx)} variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-300">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>

                            <div className="flex gap-2 items-center">
                                <Input value={prize.label} onChange={e => {
                                    const newPrizes = [...wheelConfig.prizes];
                                    newPrizes[idx].label = e.target.value;
                                    setWheelConfig({...wheelConfig, prizes: newPrizes});
                                }} className="bg-black/40 border-white/10 h-10 flex-1 text-sm text-white placeholder:text-gray-500" placeholder="Label (e.g. Winner!)" />
                                
                                <Input type="color" value={prize.color} onChange={e => {
                                    const newPrizes = [...wheelConfig.prizes];
                                    newPrizes[idx].color = e.target.value;
                                    setWheelConfig({...wheelConfig, prizes: newPrizes});
                                }} className="w-10 h-10 p-1 border-white/10 bg-black/40 shrink-0" />
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-gray-400 uppercase">Type</Label>
                                    <Select value={prize.type} onValueChange={(v) => {
                                        const newPrizes = [...wheelConfig.prizes];
                                        newPrizes[idx].type = v;
                                        setWheelConfig({...wheelConfig, prizes: newPrizes});
                                    }}>
                                        <SelectTrigger className="h-8 bg-black/40 border-white/10 text-xs text-white">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-gray-900 border-gray-800 text-white">
                                            <SelectItem value="gift">Reward / Gift</SelectItem>
                                            <SelectItem value="no_luck">No Luck / Try Again</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-gray-400 uppercase">Quantity (Stock)</Label>
                                    <Input 
                                        type="text" 
                                        inputMode="numeric"
                                        value={prize.quantity} 
                                        onChange={e => {
                                            const val = e.target.value;
                                            if (val === '' || /^\d*$/.test(val)) {
                                                const newPrizes = [...wheelConfig.prizes];
                                                // @ts-ignore
                                                newPrizes[idx].quantity = val;
                                                setWheelConfig({...wheelConfig, prizes: newPrizes});
                                            }
                                        }} 
                                        className="bg-black/40 border-white/10 h-8 text-center text-xs text-white" 
                                        placeholder="e.g. 10"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-gray-400 uppercase">Probability Weight</Label>
                                    <Input 
                                        type="text" 
                                        inputMode="numeric"
                                        value={prize.weight} 
                                        onChange={e => {
                                            const val = e.target.value;
                                            if (val === '' || /^\d*$/.test(val)) {
                                                const newPrizes = [...wheelConfig.prizes];
                                                // @ts-ignore
                                                newPrizes[idx].weight = val;
                                                setWheelConfig({...wheelConfig, prizes: newPrizes});
                                            }
                                        }} 
                                        className="bg-black/40 border-white/10 h-8 text-center text-xs text-white" 
                                        placeholder="e.g. 1"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="pt-4 border-t border-white/5 space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-300 italic">Tasks & Bonus Instructions</h3>
                    <Button onClick={handleAddChallenge} variant="ghost" size="sm" className="text-xs text-blue-400"><Plus className="w-3 h-3 mr-1"/> ADD TASK</Button>
                </div>
                
                <div className="space-y-4">
                    <p className="text-xs text-gray-400 italic">Set tasks for users to complete to earn EXTRA spins.</p>
                    
                    {wheelConfig.challenges.map((task, idx) => (
                        <div key={idx} className="p-3 bg-white/5 border border-white/10 rounded-xl space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-gray-500 uppercase">Task #{idx + 1}</span>
                                <Button onClick={() => {
                                    const newTasks = wheelConfig.challenges.filter((_, i) => i !== idx);
                                    setWheelConfig({...wheelConfig, challenges: newTasks});
                                }} variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-300">
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-gray-400 uppercase">Instruction</Label>
                                    <Input value={task.description} onChange={e => {
                                        const newTasks = [...wheelConfig.challenges];
                                        newTasks[idx].description = e.target.value;
                                        setWheelConfig({...wheelConfig, challenges: newTasks});
                                    }} className="bg-black/40 border-white/10 h-10 text-sm text-white placeholder:text-gray-600" placeholder="e.g. Follow us on Instagram" />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-gray-400 uppercase">Target Link (URL)</Label>
                                    <Input value={task.url} onChange={e => {
                                        const newTasks = [...wheelConfig.challenges];
                                        newTasks[idx].url = e.target.value;
                                        setWheelConfig({...wheelConfig, challenges: newTasks});
                                    }} className="bg-black/40 border-white/10 h-10 text-sm text-white placeholder:text-gray-600" placeholder="https://instagram.com/..." />
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                <Label className="text-[10px] text-gray-400 uppercase">Reward:</Label>
                                <div className="flex items-center gap-2">
                                    <Input 
                                        type="text" 
                                        inputMode="numeric"
                                        value={task.spinsReward} 
                                        onChange={e => {
                                            const val = e.target.value;
                                            if (val === '' || /^\d*$/.test(val)) {
                                                const newTasks = [...wheelConfig.challenges];
                                                newTasks[idx].spinsReward = val;
                                                setWheelConfig({...wheelConfig, challenges: newTasks});
                                            }
                                        }} 
                                        className="bg-black/40 border-white/10 h-8 w-20 text-center text-sm text-white" 
                                    />
                                    <span className="text-xs text-blue-400 font-bold uppercase">Spins</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="pt-4 border-t border-white/5 space-y-2">
                    <Label className="text-xs uppercase font-bold text-gray-400">Daily Free Spins (Base Allowance)</Label>
                    <Input 
                        type="text" 
                        inputMode="numeric"
                        value={wheelConfig.spinsPerUser} 
                        onChange={e => {
                            const val = e.target.value;
                            if (val === '' || /^\d*$/.test(val)) {
                                // @ts-ignore
                                setWheelConfig({...wheelConfig, spinsPerUser: val});
                            }
                        }} 
                        className="bg-black/40 border-white/10 h-12 w-32 text-white" 
                    />
                    <p className="text-[10px] text-gray-500 italic">Every user gets this many spins daily, regardless of tasks.</p>
                </div>
            </div>
          </CardContent>
        </Card>

        <footer className="fixed bottom-0 left-0 right-0 p-4 bg-black/80 backdrop-blur-xl border-t border-white/10 z-50 md:relative md:bg-transparent md:border-none md:p-0">
            <Button onClick={handleSubmit} disabled={loading} className="w-full h-14 bg-pink-600 hover:bg-pink-700 font-black uppercase text-lg tracking-widest shadow-2xl shadow-pink-600/20">
                {loading ? <Loader2 className="animate-spin mr-2" /> : 'Submit for Approval'}
            </Button>
        </footer>

      </div>
    </div>
  );
}
