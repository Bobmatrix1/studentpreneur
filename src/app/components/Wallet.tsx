import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { 
  Banknote, History, Settings, ArrowUpRight, ArrowDownLeft, Loader2, Wallet as WalletIcon,
  CheckCircle2, ShieldCheck, CreditCard, Gift, Zap, Eye, EyeOff, Copy, Search, Send, Trash2, ChevronRight, User as UserIcon, ChevronUp, ChevronDown
} from 'lucide-react';
import { doc, onSnapshot, collection, query, orderBy, setDoc, writeBatch, serverTimestamp, getDoc, getDocs, limit, startAfter, addDoc, where, increment } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { cn } from './ui/utils';

// Lucide-react export issues on some environments, using individual imports or string names
import * as Lucide from 'lucide-react';

interface WalletProps {
  user: any;
}

const NIGERIAN_BANKS = [
  { name: "AB Microfinance Bank", domain: "" },
  { name: "Abigi Microfinance Bank", domain: "" },
  { name: "Access Bank", domain: "accessbankplc.com" },
  { name: "Accion Microfinance Bank", domain: "" },
  { name: "Addosser Microfinance Bank", domain: "" },
  { name: "Alpha Morgan Bank", domain: "accessbankplc.com" },
  { name: "Alternative Bank", domain: "alternativebank.ng" },
  { name: "Aso Savings & Loans", domain: "" },
  { name: "Bank of Agriculture", domain: "" },
  { name: "Bank of Industry", domain: "boi.ng" },
  { name: "Boctrust Microfinance Bank", domain: "" },
  { name: "Carbon (Fintech)", domain: "getcarbon.co" },
  { name: "Citibank Nigeria", domain: "citigroup.com" },
  { name: "Coronation Merchant Bank", domain: "coronationmb.com" },
  { name: "Development Bank of Nigeria", domain: "devbankng.com" },
  { name: "Dot Microfinance Bank", domain: "dot.ng" },
  { name: "Ecobank Nigeria", domain: "ecobank.com" },
  { name: "FairMoney Microfinance Bank", domain: "fairmoney.io" },
  { name: "FCMB (First City Monument Bank)", domain: "fcmb.com" },
  { name: "FBNQuest Merchant Bank", domain: "fbnquest.com" },
  { name: "Fidelity Bank", domain: "fidelitybank.ng" },
  { name: "Fina Trust Microfinance Bank", domain: "" },
  { name: "First Bank of Nigeria", domain: "firstbanknigeria.com" },
  { name: "Globus Bank", domain: "globusbank.com" },
  { name: "Greenwich Merchant Bank", domain: "" },
  { name: "GTBank (Guaranty Trust Bank)", domain: "gtbank.com" },
  { name: "Heritage Bank", domain: "" },
  { name: "Infinity Microfinance Bank", domain: "" },
  { name: "Jaiz Bank", domain: "jaizbank.com" },
  { name: "Keystone Bank", domain: "keystonebankng.com" },
  { name: "Kuda Bank", domain: "kuda.com" },
  { name: "LAPO Microfinance Bank", domain: "" },
  { name: "Lotus Bank", domain: "lotusbank.com" },
  { name: "Mainstreet Microfinance Bank", domain: "" },
  { name: "MIC Microfinance Bank", domain: "" },
  { name: "Mint Finex MFB", domain: "bankmint.com" },
  { name: "Mkobo Microfinance Bank", domain: "" },
  { name: "Moniepoint Microfinance Bank", domain: "moniepoint.com" },
  { name: "Mutual Trust Microfinance Bank", domain: "" },
  { name: "NIRSAL Microfinance Bank", domain: "" },
  { name: "Nova Merchant Bank", domain: "" },
  { name: "NPF Microfinance Bank", domain: "" },
  { name: "OPay (Fintech / MFB)", domain: "opayweb.com" },
  { name: "Optimus Bank", domain: "optimusbank.com" },
  { name: "PalmPay (Fintech)", domain: "palmpay.com" },
  { name: "Parallex Bank", domain: "parallexbank.com" },
  { name: "Polaris Bank", domain: "polarisbanklimited.com" },
  { name: "Premium Trust Bank", domain: "premiumtrustbank.com" },
  { name: "Providus Bank", domain: "providusbank.com" },
  { name: "Prudential Microfinance Bank", domain: "" },
  { name: "Rand Merchant Bank", domain: "" },
  { name: "Raven Bank", domain: "getravenbank.com" },
  { name: "Rex Microfinance Bank", domain: "" },
  { name: "Signature Bank", domain: "" },
  { name: "Sparkle Bank", domain: "sparkle.ng" },
  { name: "Stanbic IBTC Bank", domain: "" },
  { name: "Standard Chartered Bank", domain: "sc.com" },
  { name: "Sterling Bank", domain: "sterling.ng" },
  { name: "SunTrust Bank", domain: "suntrustng.com" },
  { name: "Summit Bank", domain: "" },
  { name: "Taj Bank", domain: "tajbank.com" },
  { name: "Titan Trust Bank", domain: "titantrustbank.com" },
  { name: "UBA (United Bank for Africa)", domain: "ubagroup.com" },
  { name: "Union Bank", domain: "unionbankng.com" },
  { name: "Unity Bank", domain: "unionbankng.com" },
  { name: "VFD Microfinance Bank", domain: "vfdmfb.com" },
  { name: "Wema Bank", domain: "wemabank.com" },
  { name: "Zenith Bank", domain: "zenithbank.com" }
].sort((a, b) => a.name.localeCompare(b.name));

function BankLogo({ bank }: { bank: any }) {
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const logoUrl = bank.domain ? `https://www.google.com/s2/favicons?domain=${bank.domain}&sz=128` : null;

    if (!bank.domain || status === 'error') {
        return (
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-black text-emerald-500 uppercase">{bank.name.charAt(0)}</span>
            </div>
        );
    }

    return (
        <div className="w-8 h-8 rounded-full bg-white overflow-hidden border border-white/10 shrink-0 flex items-center justify-center relative p-1">
            {status === 'loading' && (
                <div className="absolute inset-0 bg-zinc-800 animate-pulse" />
            )}
            <img 
                src={logoUrl || ''} 
                alt={bank.name} 
                className={cn("w-full h-full object-contain transition-opacity duration-300", status === 'success' ? "opacity-100" : "opacity-0")}
                onLoad={() => setStatus('success')}
                onError={() => setStatus('error')}
            />
        </div>
    );
}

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
  const walletCacheKey = `sp_wallet_data_${user?.uid}`;
  const txCacheKey = `sp_wallet_tx_${user?.uid}`;

  const getInitialWalletData = () => {
    try {
      const cached = localStorage.getItem(walletCacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return { balance: 0, withdrawalDetailsSet: false };
  };

  const getInitialTx = () => {
    try {
      const cached = localStorage.getItem(txCacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  };

  const [walletData, setWalletData] = useState<any>(getInitialWalletData);
  const [userData, setUserData] = useState<any>(user);
  const [transactions, setTransactions] = useState<any[]>(getInitialTx);
  const [loading, setLoading] = useState(false);
  
  // UI States
  const [showFullId, setShowFullId] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [showBankList, setShowBankList] = useState(false);
  const [activitySearch, setActivitySearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(5);
  
  // Form States
  const [bankDetails, setBankDetails] = useState({ bankName: '', accountNumber: '', accountName: '' });
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferTargetUser, setTransferTargetUser] = useState<any>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  const bankDropdownRef = useRef<HTMLDivElement>(null);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setActivitySearch(e.target.value);
    setVisibleCount(5);
  };

  const filteredTransactions = transactions.filter(tx => {
    if (!activitySearch.trim()) return true;
    const query = activitySearch.toLowerCase();
    
    const typeStr = (tx.type || '').toLowerCase();
    const toUserStr = (tx.toUser || '').toLowerCase();
    const fromUserStr = (tx.fromUser || '').toLowerCase();
    const giftIdStr = (tx.giftId || '').toLowerCase();
    const recipientNicknameStr = (tx.recipientNickname || '').toLowerCase();
    const senderNicknameStr = (tx.senderNickname || '').toLowerCase();
    const senderNameStr = (tx.senderName || '').toLowerCase();
    const prizeLabelStr = (tx.prize?.label || '').toLowerCase();
    const amountStr = String(tx.amount || tx.prize?.value || '').toLowerCase();
    const statusStr = (tx.status || '').toLowerCase();

    let displayTitle = '';
    if (tx.type === 'transfer_out') displayTitle = `sent to ${tx.toUser}`;
    else if (tx.type === 'transfer_in') displayTitle = `received from ${tx.fromUser}`;
    else if (tx.type === 'gift_sent') displayTitle = `gifted ${tx.giftId} to @${tx.recipientNickname || 'builder'}`;
    else if (tx.type === 'gift_received') displayTitle = `received ${tx.giftId} from @${tx.senderNickname || tx.senderName || 'user'}`;
    else if (tx.type === 'win' && tx.prize?.label?.toLowerCase().includes('power')) displayTitle = `tokens from power`;
    else displayTitle = tx.prize?.label || tx.type || '';
    displayTitle = displayTitle.toLowerCase();

    return typeStr.includes(query) ||
           toUserStr.includes(query) ||
           fromUserStr.includes(query) ||
           giftIdStr.includes(query) ||
           recipientNicknameStr.includes(query) ||
           senderNicknameStr.includes(query) ||
           senderNameStr.includes(query) ||
           prizeLabelStr.includes(query) ||
           amountStr.includes(query) ||
           statusStr.includes(query) ||
           displayTitle.includes(query);
  });

  // Clear Transfer Form on Close
  useEffect(() => {
    if (!isTransferOpen) {
        setTransferTargetId('');
        setTransferTargetUser(null);
        setTransferAmount('');
        setSearching(false);
    }
  }, [isTransferOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(event.target as Node)) {
        setShowBankList(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    
    // 1. Real-time User Profile Listener (for spTokens)
    const unsubUser = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
        if (docSnap.exists()) {
            setUserData(docSnap.data());
        }
    });

    // 2. Wallet Balance Listener
    const unsubWallet = onSnapshot(doc(db, "wallets", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setWalletData(data);
        localStorage.setItem(walletCacheKey, JSON.stringify(data));
        setBankDetails({ bankName: data.bankName || '', accountNumber: data.accountNumber || '', accountName: data.accountName || '' });
        setBankSearch(data.bankName || '');
      } else {
        setWalletData({ balance: 0, withdrawalDetailsSet: false });
      }
      setLoading(false);
    });

    // 3. REAL-TIME Transaction History Listener
    const q = query(
      collection(db, `wallets/${user.uid}/transactions`),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubHistory = onSnapshot(q, (snap) => {
        const newTx = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setTransactions(newTx);
        localStorage.setItem(txCacheKey, JSON.stringify(newTx));
    }, (error) => {
        console.error("History Listener Error:", error);
    });

    return () => {
        unsubUser();
        unsubWallet();
        unsubHistory();
    };
  }, [user?.uid]);

  const handleCopyId = () => {
    navigator.clipboard.writeText(user.uid);
    toast.success("User ID copied!");
  };

  const handleClearHistory = async () => {
    if (!confirm("Clear your local recent activity? This cannot be undone.")) return;
    setFormLoading(true);
    try {
        const batch = writeBatch(db);
        transactions.forEach(tx => {
            batch.delete(doc(db, `wallets/${user.uid}/transactions`, tx.id));
        });
        await batch.commit();
        toast.success("History cleared");
    } catch (e) {
        toast.error("Failed to clear history");
    } finally {
        setFormLoading(false);
    }
  };

  const findUser = async () => {
    if (!transferTargetId.trim()) return;
    if (transferTargetId === user.uid) { toast.error("You cannot send to yourself."); return; }
    
    setSearching(true);
    try {
        const userDoc = await getDoc(doc(db, "users", transferTargetId));
        if (userDoc.exists()) {
            setTransferTargetUser({ id: userDoc.id, ...userDoc.data() });
        } else {
            setTransferTargetUser(null);
            toast.error("User not found.");
        }
    } catch (e) {
        toast.error("Search failed.");
    } finally {
        setSearching(false);
    }
  };

  const handleTransferTokens = async () => {
    const amount = Number(transferAmount);
    if (!amount || amount <= 0) { toast.error("Invalid amount."); return; }
    if (amount > (userData?.spTokens || 0)) { toast.error("Insufficient tokens."); return; }
    if (!transferTargetUser) return;

    setFormLoading(true);
    try {
        const batch = writeBatch(db);
        
        const senderRef = doc(db, "users", user.uid);
        batch.update(senderRef, { 
            spTokens: increment(-amount),
            spentTokens: increment(amount)
        });
        
        const receiverRef = doc(db, "users", transferTargetUser.id);
        batch.update(receiverRef, { 
            spTokens: increment(amount),
            receivedTokens: increment(amount)
        });

        // Sender Transaction Record
        const senderTxRef = doc(collection(db, `wallets/${user.uid}/transactions`));
        batch.set(senderTxRef, {
            userId: user.uid,
            type: 'transfer_out', amount: amount, toUser: transferTargetUser.name,
            toUserId: transferTargetUser.id, status: 'Completed', timestamp: serverTimestamp()
        });

        // Receiver Transaction Record
        const receiverTxRef = doc(collection(db, `wallets/${transferTargetUser.id}/transactions`));
        batch.set(receiverTxRef, {
            userId: transferTargetUser.id,
            type: 'transfer_in', amount: amount, fromUser: userData?.name || user.name,
            fromUserId: user.uid, status: 'Completed', timestamp: serverTimestamp()
        });

        // Atomic Notifications
        const senderNotifRef = doc(collection(db, "notifications"));
        batch.set(senderNotifRef, {
            userId: user.uid, type: 'debit', title: `Sent ${amount} SP to ${transferTargetUser.name}! 📤`,
            message: `You sent ${amount} SP Tokens to ${transferTargetUser.name}.`,
            timestamp: new Date().toISOString(), read: false
        });

        const receiverNotifRef = doc(collection(db, "notifications"));
        batch.set(receiverNotifRef, {
            userId: transferTargetUser.id, type: 'credit', title: `Received ${amount} SP from ${userData?.name || user.name}! 📥`,
            message: `You received ${amount} SP Tokens from ${userData?.name || user.name}.`,
            timestamp: new Date().toISOString(), read: false
        });

        await batch.commit();
        toast.success("Transfer successful!");
        setIsTransferOpen(false);
    } catch (e) {
        console.error("Transfer error:", e);
        toast.error("Transfer failed. Check permissions.");
    } finally {
        setFormLoading(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!bankDetails.bankName || !bankDetails.accountNumber || !bankDetails.accountName) { toast.error("All fields required."); return; }
    setFormLoading(true);
    try {
        await setDoc(doc(db, "wallets", user.uid), { ...bankDetails, withdrawalDetailsSet: true }, { merge: true });
        toast.success("Details saved!");
        setIsSetupOpen(false);
    } catch (error) { toast.error("Failed to save."); } finally { setFormLoading(false); }
  };

  const handleWithdrawFunds = () => {
    if (!walletData?.withdrawalDetailsSet) {
        toast.error("Please set up your bank details first.");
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
    if (amount <= 0 || amount > (walletData?.balance || 0)) { toast.error("Invalid amount."); return; }
    setFormLoading(true);
    try {
        const batch = writeBatch(db);
        const transRef = doc(collection(db, `wallets/${user.uid}/transactions`));
        batch.set(transRef, { userId: user.uid, type: 'withdrawal', status: 'Pending', amount, bankDetails, timestamp: serverTimestamp() });
        batch.update(doc(db, "wallets", user.uid), { balance: (walletData.balance || 0) - amount });
        await batch.commit();
        toast.success("Withdrawal requested!");
        setIsWithdrawOpen(false);
        setWithdrawAmount('');
    } catch (e) { toast.error("Failed."); } finally { setFormLoading(false); }
  };

  const filteredBanks = NIGERIAN_BANKS.filter(b => b.name.toLowerCase().includes((bankSearch || '').toLowerCase()));

  if (loading) return <div className="flex items-center justify-center h-full bg-black"><Lucide.Loader2 className="w-10 h-10 animate-spin text-emerald-500" /></div>;

  return (
    <div className="h-full overflow-y-auto bg-black p-4 md:p-8 no-scrollbar">
      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none !important; }
        .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }
      `}} />
      <div className="max-w-xl mx-auto space-y-8 pb-32 text-white">
        <header className="flex justify-between items-center px-2">
            <h1 className="text-2xl font-black text-white uppercase italic tracking-tight">Wallet</h1>
            <Lucide.ShieldCheck className="w-6 h-6 text-emerald-500" />
        </header>

        {/* 1. Primary Wallet Card */}
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-full aspect-[1.6/1] rounded-[2.5rem] overflow-hidden shadow-2xl shadow-emerald-500/10 group"
        >
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-emerald-900 to-black" />
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 mix-blend-overlay" />
            <CardContent className="relative h-full flex flex-col justify-between p-8 text-white">
                <div className="flex justify-between items-start">
                    <div className="space-y-6">
                        <div className="space-y-1 text-white">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300/80">Available Balance</p>
                            <h2 className="text-4xl md:text-5xl font-black flex items-center gap-1">
                                <span className="text-2xl text-emerald-400">₦</span>
                                <CountUp value={walletData?.balance || 0} />
                            </h2>
                        </div>
                        <div className="space-y-1 text-white">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-pink-300/80">SP Tokens</p>
                            <h2 className="text-2xl font-black flex items-center gap-2">
                                <Lucide.Zap className="w-5 h-5 text-pink-500 fill-current" />
                                <CountUp value={userData?.spTokens || 0} />
                            </h2>
                        </div>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center">
                        <span className="text-emerald-400 font-black italic text-xl">S</span>
                    </div>
                </div>

                <div className="flex justify-between items-end">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <p className="font-mono text-xs tracking-[0.3em] text-white/80">
                                {showFullId ? user.uid : `**** **** **** ${user.uid.slice(-4)}`}
                            </p>
                            <button onClick={() => setShowFullId(!showFullId)} className="p-1 hover:bg-white/10 rounded-full transition-colors text-white">
                                {showFullId ? <Lucide.Eye className="w-3.5 h-3.5" /> : <Lucide.EyeOff className="w-3.5 h-3.5" />}
                            </button>
                            <button onClick={handleCopyId} className="p-1 hover:bg-white/10 rounded-full transition-colors text-white">
                                <Lucide.Copy className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-[10px] font-bold uppercase italic text-white/90">{userData?.name || user.name}</span>
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-none text-[8px] font-black">ACTIVE</Badge>
                        </div>
                    </div>
                    <Lucide.CreditCard className="w-8 h-8 opacity-40 text-white" />
                </div>
            </CardContent>
        </motion.div>

        {/* 2. Bank Details Card */}
        <Card className="bg-zinc-900/50 border-white/5 p-6 rounded-[2rem]">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-500">Linked Bank Account</h3>
                <Button variant="ghost" size="sm" onClick={() => setIsSetupOpen(true)} className="h-7 text-xs font-black text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/5">
                    {walletData?.withdrawalDetailsSet ? 'Update' : 'Set Up'}
                </Button>
            </div>
            {walletData?.withdrawalDetailsSet ? (
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <p className="text-[8px] font-black text-gray-600 uppercase">Bank Name</p>
                        <p className="text-xs font-bold text-white uppercase">{walletData.bankName}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[8px] font-black text-gray-600 uppercase">Account Number</p>
                        <p className="text-xs font-bold text-white">{walletData.accountNumber}</p>
                    </div>
                    <div className="col-span-2 space-y-1 border-t border-white/5 pt-3 mt-1">
                        <p className="text-[8px] font-black text-gray-600 uppercase">Account Holder</p>
                        <p className="text-xs font-bold text-white uppercase">{walletData.accountName}</p>
                    </div>
                </div>
            ) : (
                <div className="text-center py-4">
                    <p className="text-xs text-gray-600 font-bold uppercase">No bank details set yet.</p>
                </div>
            )}
        </Card>

        {/* 3. Action Grid */}
        <div className="grid grid-cols-2 gap-4">
            <Button 
                onClick={() => setIsTransferOpen(true)}
                className="h-16 rounded-[1.5rem] bg-pink-600 hover:bg-pink-700 text-white font-black uppercase tracking-widest text-[10px] shadow-xl"
            >
                <Lucide.Send className="w-4 h-4 mr-2" /> Send Tokens
            </Button>
            <Button 
                onClick={handleWithdrawFunds}
                disabled={(walletData?.balance || 0) <= 0}
                className="h-16 rounded-[1.5rem] bg-white text-black hover:bg-gray-100 font-black uppercase tracking-widest text-[10px] shadow-xl disabled:opacity-50"
            >
                <Lucide.Banknote className="w-4 h-4 mr-2 text-emerald-600" /> Payout
            </Button>
        </div>

        {/* 4. Recent Activity */}
        <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
                <h3 className="text-sm font-black text-white uppercase italic tracking-widest flex items-center gap-2">
                    <Lucide.History className="w-4 h-4 text-emerald-500" /> Recent Activity
                </h3>
                <button 
                    onClick={handleClearHistory}
                    className="text-[10px] text-red-500 hover:text-red-400 font-black uppercase tracking-widest transition-colors flex items-center gap-1"
                >
                    <Lucide.Trash2 className="w-3 h-3" /> Clear
                </button>
            </div>

            {/* Filter Search Input */}
            <div className="relative px-2">
                <Input
                    type="text"
                    value={activitySearch}
                    onChange={handleSearchChange}
                    placeholder="Search recent activity..."
                    className="bg-zinc-900/50 border-white/5 h-10 pl-10 rounded-xl text-xs font-bold text-white placeholder-gray-500 focus:border-emerald-500/50"
                />
                <Lucide.Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            </div>

            <div className="space-y-3">
                {filteredTransactions.slice(0, visibleCount).map((tx, idx) => {
                    const isCredit = tx.type === 'win' || tx.type === 'transfer_in' || tx.type === 'reward' || tx.type === 'gift_received';
                    return (
                        <motion.div
                            key={tx.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="bg-white/[0.03] border border-white/[0.05] rounded-2xl p-4 flex items-center gap-4 group text-white"
                        >
                            <div className={cn(
                                "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                                isCredit ? "bg-emerald-500/10" : "bg-orange-500/10"
                            )}>
                                {tx.type === 'win' ? <Lucide.Gift className="w-5 h-5 text-emerald-500" /> : 
                                 tx.type === 'transfer_in' ? <Lucide.ArrowDownLeft className="w-5 h-5 text-emerald-500" /> :
                                 tx.type === 'transfer_out' ? <Lucide.ArrowUpRight className="w-5 h-5 text-orange-500" /> :
                                 tx.type === 'gift_sent' ? <Gift className="w-5 h-5 text-orange-500" /> :
                                 tx.type === 'gift_received' ? <Gift className="w-5 h-5 text-emerald-500" /> :
                                 <Lucide.Banknote className="w-5 h-5 text-orange-500" />}
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-white uppercase truncate">
                                    {tx.type === 'transfer_out' ? `Sent to ${tx.toUser}` :
                                     tx.type === 'transfer_in' ? `Received from ${tx.fromUser}` :
                                     tx.type === 'gift_sent' ? `GIFTED ${tx.giftId?.toUpperCase()} TO @${(tx.recipientNickname || 'BUILDER').toUpperCase()}` :
                                     tx.type === 'gift_received' ? `RECEIVED ${tx.giftId?.toUpperCase()} FROM @${(tx.senderNickname || tx.senderName || 'USER').toUpperCase()}` :
                                     tx.type === 'win' && tx.prize?.label?.toLowerCase().includes('power') ? `Tokens from Power` :
                                     tx.prize?.label || tx.type.replace('_', ' ')}
                                </p>
                                <p className="text-[9px] text-gray-500 font-bold uppercase mt-1">
                                    {tx.timestamp ? (tx.timestamp.toDate ? tx.timestamp.toDate() : new Date(tx.timestamp)).toLocaleDateString() : 'Pending'}
                                </p>
                            </div>

                            <div className="text-right">
                                <p className={cn("text-xs font-black", isCredit ? "text-emerald-400" : "text-white")}>
                                    {isCredit ? '+' : '-'} {tx.type === 'withdrawal' ? `₦${tx.amount.toLocaleString()}` : `${tx.amount || tx.prize?.value || 0} SP`}
                                </p>
                                <Badge className="bg-white/5 text-gray-500 border-none text-[8px] px-1 py-0 uppercase">{tx.status || 'Success'}</Badge>
                            </div>
                        </motion.div>
                    );
                })}

                {filteredTransactions.length === 0 && (
                    <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-3xl">
                        <Lucide.WalletIcon className="w-10 h-10 text-gray-800 mx-auto mb-3" />
                        <p className="text-gray-600 text-[10px] font-black uppercase tracking-[0.2em]">
                            {transactions.length === 0 ? "No history found" : "No matching transactions"}
                        </p>
                    </div>
                )}

                {/* Drop Down Pagination: Load More / Load Less */}
                {filteredTransactions.length > 5 && (
                    <div className="flex justify-center pt-2">
                        {visibleCount < filteredTransactions.length ? (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setVisibleCount(prev => Math.min(prev + 5, filteredTransactions.length))}
                                className="text-xs font-black text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/5 flex items-center gap-1 uppercase tracking-widest"
                            >
                                Load More <Lucide.ChevronDown className="w-3.5 h-3.5" />
                            </Button>
                        ) : (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setVisibleCount(5)}
                                className="text-xs font-black text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/5 flex items-center gap-1 uppercase tracking-widest"
                            >
                                Load Less <Lucide.ChevronUp className="w-3.5 h-3.5" />
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>

        {/* 5. Send Tokens Dialog */}
        <Dialog open={isTransferOpen} onOpenChange={setIsTransferOpen}>
          <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[2rem] p-8 max-md">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-white">Send SP Tokens</DialogTitle>
                <DialogDescription className="text-gray-500 text-xs font-bold uppercase">Transfer tokens to another user instantly</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
                <div className="space-y-2">
                    <Label className="text-[10px] uppercase text-gray-500 font-black">Recipient User ID</Label>
                    <div className="flex gap-2">
                        <Input 
                            value={transferTargetId}
                            onChange={e => setTransferTargetId(e.target.value)}
                            placeholder="Enter User ID..."
                            className="bg-black/50 border-white/10 h-12 rounded-xl text-xs font-bold text-white"
                        />
                        <Button onClick={findUser} disabled={searching} className="h-12 w-12 p-0 bg-pink-600 rounded-xl">
                            {searching ? <Lucide.Loader2 className="w-4 h-4 animate-spin" /> : <Lucide.Search className="w-4 h-4" />}
                        </Button>
                    </div>
                </div>

                <AnimatePresence>
                    {transferTargetUser && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-white/5 rounded-2xl border border-white/10 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full overflow-hidden border border-white/10 bg-zinc-800 flex items-center justify-center text-white">
                                {transferTargetUser.profileUrl ? <img src={transferTargetUser.profileUrl} className="w-full h-full object-cover" /> : <Lucide.UserIcon className="w-5 h-5 text-gray-500" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-black uppercase text-emerald-400">{transferTargetUser.name}</p>
                                <p className="text-[10px] text-gray-500 truncate font-bold uppercase">{transferTargetUser.email}</p>
                            </div>
                            <Lucide.CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="space-y-2">
                    <Label className="text-[10px] uppercase text-gray-500 font-black">Amount to Send</Label>
                    <div className="relative">
                        <Lucide.Zap className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-pink-500" />
                        <Input 
                            type="number"
                            value={transferAmount}
                            onChange={e => setTransferAmount(e.target.value)}
                            placeholder="0 SP"
                            className="bg-black/50 border-white/10 h-14 pl-12 rounded-xl text-xl font-black text-pink-500"
                        />
                    </div>
                    <p className="text-[9px] text-gray-600 font-bold uppercase text-right">Available: {userData?.spTokens || 0} SP</p>
                </div>
            </div>
            <Button 
                onClick={handleTransferTokens}
                disabled={formLoading || !transferTargetUser || !transferAmount}
                className="h-14 bg-white text-black hover:bg-gray-100 rounded-2xl font-black uppercase tracking-widest shadow-xl"
            >
                {formLoading ? <Lucide.Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Transfer'}
            </Button>
          </DialogContent>
        </Dialog>

        {/* 6. Bank Setup Dialog (Searchable) */}
        <Dialog open={isSetupOpen} onOpenChange={(o) => { setIsSetupOpen(o); if(!o) { setShowBankList(false); setBankSearch(''); } }}>
          <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[2rem] p-8 max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-white">Bank Details</DialogTitle>
                <DialogDescription className="text-gray-500 text-xs font-bold uppercase">Provide your payout destination details</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4 overflow-y-auto no-scrollbar flex-1">
                <div className="space-y-2 relative" ref={bankDropdownRef}>
                    <Label className="text-[10px] uppercase text-gray-500 font-black">Bank Name</Label>
                    <div className="relative">
                        <Input 
                            value={bankDetails.bankName || bankSearch} 
                            onChange={e => {
                                setBankSearch(e.target.value);
                                setBankDetails(prev => ({ ...prev, bankName: '' }));
                                setShowBankList(true);
                            }}
                            onFocus={() => setShowBankList(true)}
                            placeholder="Type to search bank..."
                            className="h-12 bg-black/50 border-white/10 rounded-xl pr-10 text-white" 
                        />
                        <Lucide.Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                    </div>

                    <AnimatePresence>
                        {showBankList && (
                            <motion.div 
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="absolute z-50 left-0 right-0 top-full mt-2 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl max-h-48 overflow-y-auto no-scrollbar"
                            >
                                {filteredBanks.map((bank, i) => (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            setBankDetails(prev => ({ ...prev, bankName: bank.name }));
                                            setBankSearch(bank.name);
                                            setShowBankList(false);
                                        }}
                                        className="w-full text-left px-4 py-3 text-xs font-bold uppercase hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 text-white flex items-center gap-3"
                                    >
                                        <BankLogo bank={bank} />
                                        {bank.name}
                                    </button>
                                ))}
                                {filteredBanks.length === 0 && (
                                    <div className="p-4 text-center text-xs text-gray-500 font-bold">No banks found.</div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                <div className="space-y-2 text-white"><Label className="text-[10px] uppercase text-gray-500 font-black">Account Number</Label><Input value={bankDetails.accountNumber} onChange={e => setBankDetails(prev => ({ ...prev, accountNumber: e.target.value }))} className="h-12 bg-black/50 border-white/10 rounded-xl text-white" /></div>
                <div className="space-y-2 text-white"><Label className="text-[10px] uppercase text-gray-500 font-black">Account Holder Name</Label><Input value={bankDetails.accountName} onChange={e => setBankDetails(prev => ({ ...prev, accountName: e.target.value }))} className="h-12 bg-black/50 border-white/10 rounded-xl text-white" /></div>
            </div>
            <Button onClick={handleSaveDetails} disabled={formLoading || !bankDetails.bankName} className="h-14 bg-white text-black hover:bg-gray-100 rounded-2xl font-black uppercase tracking-widest shadow-xl mt-4 shrink-0">
                {formLoading ? <Lucide.Loader2 className="w-5 h-5 animate-spin" /> : 'Save Details'}
            </Button>
          </DialogContent>
        </Dialog>

        {/* 7. Payout Dialog */}
        <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
          <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[2rem] p-8">
            <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-white">Request Payout</DialogTitle>
                <DialogDescription className="text-gray-500 text-xs font-bold uppercase">Withdraw funds to your linked bank account</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
                <div className="p-5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                    <p className="text-[10px] text-emerald-400 font-black uppercase mb-1">Available to Withdraw</p>
                    <p className="text-4xl font-black text-white">₦{(walletData?.balance || 0).toLocaleString()}</p>
                </div>
                <div className="space-y-2">
                    <Label className="text-[10px] uppercase text-gray-500 font-black">Amount (₦)</Label>
                    <Input type="number" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} placeholder="0.00" className="h-14 bg-black/50 border-white/10 rounded-xl text-xl font-black text-white" />
                </div>
            </div>
            <Button onClick={handleRequestWithdrawal} disabled={formLoading || !withdrawAmount} className="h-14 bg-emerald-500 text-black hover:bg-emerald-400 rounded-2xl font-black uppercase tracking-widest shadow-xl">
                {formLoading ? <Lucide.Loader2 className="w-5 h-5 animate-spin" /> : 'Request Payout'}
            </Button>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
