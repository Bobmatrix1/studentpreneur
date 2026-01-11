import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { 
  Banknote, 
  History, 
  Settings, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Loader2, 
  Plus, 
  Wallet as WalletIcon,
  CheckCircle2,
  Clock,
  ShieldCheck,
  CreditCard,
  Gift
} from 'lucide-react';
import { doc, onSnapshot, collection, query, orderBy, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { cn } from './ui/utils';

interface WalletProps {
  user: any;
}

// Number Animation Component
function CountUp({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 1000;
    const increment = (end - start) / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if ((increment > 0 && start >= end) || (increment < 0 && start <= end)) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue.toLocaleString()}</span>;
}

export default function Wallet({ user }: WalletProps) {
  const [walletData, setWalletData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [bankDetails, setBankDetails] = useState({ bankName: '', accountNumber: '', accountName: '' });
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const unsubWallet = onSnapshot(doc(db, "wallets", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setWalletData(data);
        setBankDetails({
            bankName: data.bankName || '',
            accountNumber: data.accountNumber || '',
            accountName: data.accountName || ''
        });
      } else {
        setWalletData({ balance: 0, withdrawalDetailsSet: false });
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching wallet data:", error);
      setLoading(false);
    });

    const unsubTransactions = onSnapshot(
      query(collection(db, `wallets/${user.uid}/transactions`), orderBy('timestamp', 'desc')),
      (snapshot) => {
        setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => {
        console.error("Error fetching transactions:", error);
      }
    );

    return () => {
      unsubWallet();
      unsubTransactions();
    };
  }, [user]);

  const handleSaveDetails = async () => {
    if (!bankDetails.bankName || !bankDetails.accountNumber || !bankDetails.accountName) {
        toast.error("All fields are required.");
        return;
    }
    setFormLoading(true);
    try {
        const walletRef = doc(db, "wallets", user.uid);
        await setDoc(walletRef, {
            ...bankDetails,
            withdrawalDetailsSet: true,
        }, { merge: true });
        toast.success("Details saved successfully!");
        setIsSetupOpen(false);
    } catch (error) {
        toast.error("Failed to save details.");
    } finally {
        setFormLoading(false);
    }
  };

  const handleWithdrawFunds = () => {
    if (!walletData?.withdrawalDetailsSet) {
        toast.error("Set up withdrawal details first.");
        setIsSetupOpen(true);
        return;
    }
    if ((walletData?.balance || 0) <= 0) {
        toast.error("Insufficient balance.");
        return;
    }
    setIsWithdrawOpen(true);
  };

  const handleRequestWithdrawal = async () => {
    const amount = Number(withdrawAmount);
    const fee = amount * 0.01;
    const finalAmount = amount - fee;

    if (amount <= 0) {
        toast.error("Enter a valid amount.");
        return;
    }
    if (amount > walletData.balance) {
        toast.error("Exceeds available balance.");
        return;
    }

    setFormLoading(true);
    try {
        const walletRef = doc(db, "wallets", user.uid);
        const batch = writeBatch(db);
        const transRef = doc(collection(db, `wallets/${user.uid}/transactions`));
        
        batch.set(transRef, {
            type: 'withdrawal',
            status: 'Pending',
            amount: amount,
            fee,
            finalAmount,
            bankDetails,
            timestamp: serverTimestamp()
        });

        batch.update(walletRef, { balance: walletData.balance - amount });
        await batch.commit();

        toast.success("Withdrawal request submitted!");
        setIsWithdrawOpen(false);
        setWithdrawAmount('');
    } catch (error) {
        toast.error("Submission failed.");
    } finally {
        setFormLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full bg-black"><Loader2 className="w-10 h-10 animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className="h-full overflow-y-auto bg-black p-4 md:p-8">
      <div className="max-w-xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex justify-between items-center px-2">
            <div>
                <h1 className="text-2xl font-black text-white uppercase italic tracking-tight">Wallet</h1>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
            </div>
        </header>

        {/* 2. Primary Wallet Card (Hero Section) */}
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5, scale: 1.02 }}
            className="relative w-full aspect-[1.6/1] rounded-[2rem] overflow-hidden shadow-2xl shadow-emerald-500/10 group"
        >
            {/* Background Gradient & Glassmorphism */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-emerald-900 to-black" />
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 mix-blend-overlay" />
            <div className="absolute inset-0 backdrop-blur-[2px]" />
            
            {/* Abstract light streaks */}
            <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-white/5 rotate-45 blur-3xl animate-pulse" />
            <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-emerald-400/10 -rotate-45 blur-3xl" />

            {/* Card Content */}
            <CardContent className="relative h-full flex flex-col justify-between p-8 text-white">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300/80">Wallet Balance</p>
                        <h2 className="text-4xl md:text-5xl font-black flex items-center gap-1">
                            <span className="text-2xl md:text-3xl text-emerald-400 font-bold">₦</span>
                            <CountUp value={walletData?.balance || 0} />
                        </h2>
                    </div>
                    {/* Logo Area */}
                    <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center shadow-lg shadow-black/20">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-300 flex items-center justify-center shadow-inner">
                            <span className="text-black font-black italic text-lg">S</span>
                        </div>
                    </div>
                </div>

                <div className="flex justify-between items-end">
                    <div className="space-y-2">
                        <p className="font-mono text-sm tracking-widest text-white/60">
                            {user?.uid ? `**** **** **** ${user.uid.slice(-4)}` : '**** **** **** ****'}
                        </p>
                        <div className="flex items-center gap-4">
                            <div className="flex flex-col">
                                <span className="text-[8px] uppercase text-emerald-300/60 font-bold">Card Holder</span>
                                <span className="text-xs font-bold truncate max-w-[120px] uppercase italic">{user?.name || 'User'}</span>
                            </div>
                            <div className="flex flex-col border-l border-white/10 pl-4">
                                <span className="text-[8px] uppercase text-emerald-300/60 font-bold">Status</span>
                                <span className="text-xs font-bold uppercase italic text-emerald-400 flex items-center gap-1">
                                    VERIFIED <CheckCircle2 className="w-2.5 h-2.5" />
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="opacity-40 group-hover:opacity-100 transition-opacity">
                        <CreditCard className="w-8 h-8" />
                    </div>
                </div>
            </CardContent>
        </motion.div>

        {/* 5. Action Buttons */}
        <div className="flex gap-4">
            <Button 
                onClick={handleWithdrawFunds}
                disabled={(walletData?.balance || 0) <= 0}
                className="flex-1 h-16 rounded-2xl bg-white text-black hover:bg-emerald-50 font-black uppercase tracking-widest text-xs shadow-xl transition-all active:scale-95 disabled:opacity-50"
            >
                <Banknote className="w-5 h-5 mr-2 text-emerald-600" /> Withdraw
            </Button>
            <Button 
                onClick={() => setIsSetupOpen(true)}
                variant="outline"
                className="w-16 h-16 rounded-2xl border-white/10 bg-white/5 text-white hover:bg-white/10 transition-all active:scale-95"
            >
                <Settings className="w-6 h-6" />
            </Button>
        </div>

        {/* 6. Wallet Sections - Transaction Feed */}
        <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between px-2">
                <h3 className="text-sm font-black text-white uppercase italic tracking-widest flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-500" /> Recent Activity
                </h3>
                <span className="text-[10px] text-gray-500 font-bold uppercase">{transactions.length} Records</span>
            </div>

            <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                    {transactions.length > 0 ? transactions.map((tx, idx) => {
                        const isWin = tx.type === 'win';
                        return (
                            <motion.div
                                key={tx.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="bg-white/[0.03] border border-white/[0.05] rounded-2xl p-4 flex items-center gap-4 hover:bg-white/[0.05] transition-colors group"
                            >
                                <div className={cn(
                                    "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border",
                                    isWin ? "bg-emerald-500/10 border-emerald-500/20" : "bg-orange-500/10 border-orange-500/20"
                                )}>
                                    {isWin ? <Gift className="w-6 h-6 text-emerald-500" /> : <ArrowUpRight className="w-6 h-6 text-orange-500" />}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-white uppercase truncate">
                                        {tx.prize?.label || (isWin ? 'Game Reward' : 'Withdrawal')}
                                    </p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase">
                                            {new Date(tx.timestamp?.toDate ? tx.timestamp.toDate() : tx.timestamp).toLocaleDateString()}
                                        </p>
                                        <span className="w-1 h-1 rounded-full bg-white/10" />
                                        <p className="text-[10px] text-gray-500 font-bold truncate uppercase">
                                            {isWin ? (tx.wheelId === 'promo_wheel' ? 'Official Promo' : 'Creator Wheel') : 'Bank Transfer'}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right space-y-1">
                                    <p className={cn(
                                        "text-sm font-black",
                                        isWin ? "text-emerald-400" : "text-white"
                                    )}>
                                        {isWin ? '+' : '-'}₦{tx.prize?.value ? tx.prize.value.toLocaleString() : (tx.amount ? tx.amount.toLocaleString() : '0')}
                                    </p>
                                    <Badge className={cn(
                                        "text-[8px] font-black uppercase px-1.5 py-0 border-none",
                                        tx.status === 'Paid' || tx.status === 'Available' ? "bg-emerald-500 text-black" :
                                        tx.status === 'Pending' ? "bg-orange-500/20 text-orange-400" :
                                        tx.status === 'Approved' ? "bg-blue-500/20 text-blue-400" :
                                        "bg-gray-800 text-gray-400"
                                    )}>
                                        {tx.status}
                                    </Badge>
                                </div>
                            </motion.div>
                        );
                    }) : (
                        <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-3xl">
                            <WalletIcon className="w-12 h-12 text-gray-800 mx-auto mb-4" />
                            <p className="text-gray-600 text-xs font-bold uppercase tracking-widest">No activity found yet</p>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>

        {/* Dialogs - Maintained logic with improved UI */}
        <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
          <DialogContent className="bg-gray-900 border-white/10 text-white rounded-[2rem] p-8">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter">Request Withdrawal</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
                <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                    <p className="text-[10px] text-emerald-400 font-black uppercase mb-1">Available</p>
                    <p className="text-3xl font-black">₦{walletData?.balance.toLocaleString()}</p>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="withdrawAmount" className="text-xs font-bold uppercase text-gray-500">Amount to Withdraw (₦)</Label>
                    <Input 
                        id="withdrawAmount" 
                        type="number" 
                        placeholder="0.00"
                        value={withdrawAmount} 
                        onChange={e => setWithdrawAmount(e.target.value)} 
                        className="h-14 bg-black/40 text-white border-white/10 rounded-xl text-lg font-bold" 
                    />
                </div>

                <div className="p-4 bg-white/5 rounded-2xl space-y-2">
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500 uppercase font-bold">Handling Fee (1%)</span>
                        <span className="text-orange-400 font-black">₦{(Number(withdrawAmount) * 0.01).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-t border-white/5 pt-2">
                        <span className="text-white uppercase font-black tracking-tighter">You will receive</span>
                        <span className="text-emerald-400 font-black text-lg">₦{(Number(withdrawAmount) * 0.99).toLocaleString()}</span>
                    </div>
                </div>
            </div>
            <Button onClick={handleRequestWithdrawal} disabled={formLoading || !withdrawAmount || Number(withdrawAmount) <= 0} className="h-14 bg-white text-black hover:bg-emerald-50 rounded-2xl font-black uppercase tracking-widest shadow-xl">
                {formLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Withdrawal'}
            </Button>
          </DialogContent>
        </Dialog>

        <Dialog open={isSetupOpen} onOpenChange={setIsSetupOpen}>
          <DialogContent className="bg-gray-900 border-white/10 text-white rounded-[2rem] p-8">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter">Bank Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="bankName" className="text-[10px] uppercase text-gray-500 font-bold">Bank Name</Label>
                    <Input id="bankName" value={bankDetails.bankName} onChange={e => setBankDetails(prev => ({ ...prev, bankName: e.target.value }))} className="h-12 bg-black/40 text-white border-white/10 rounded-xl" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="accountNumber" className="text-[10px] uppercase text-gray-500 font-bold">Account Number</Label>
                    <Input id="accountNumber" value={bankDetails.accountNumber} onChange={e => setBankDetails(prev => ({ ...prev, accountNumber: e.target.value }))} className="h-12 bg-black/40 text-white border-white/10 rounded-xl" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="accountName" className="text-[10px] uppercase text-gray-500 font-bold">Account Holder Name</Label>
                    <Input id="accountName" value={bankDetails.accountName} onChange={e => setBankDetails(prev => ({ ...prev, accountName: e.target.value }))} className="h-12 bg-black/40 text-white border-white/10 rounded-xl" />
                </div>
            </div>
            <Button onClick={handleSaveDetails} disabled={formLoading} className="h-14 bg-white text-black hover:bg-emerald-50 rounded-2xl font-black uppercase tracking-widest shadow-xl">
                {formLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Details'}
            </Button>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
