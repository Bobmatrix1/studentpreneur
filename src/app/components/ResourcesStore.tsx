import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, increment, getDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { BookOpen, FileText, Video, Image as ImageIcon, Download, Search, Filter, Star, Zap, Store, Film, Globe, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { formatCount, cn } from './ui/utils';

interface Resource {
  id: string;
  title: string;
  description: string;
  type: 'ebook' | 'video' | 'image' | 'link';
  price: number;
  downloadUrl: string;
  thumbnail?: string;
  createdAt: string;
}

export default function ResourcesStore({ user }: { user: any }) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [userData, setUserData] = useState<any>(user);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    // 1. Real-time Resources Listener
    const q = query(collection(db, "resources"));
    const unsubRes = onSnapshot(q, (snap) => {
      setResources(snap.docs.map(d => ({ id: d.id, ...d.data() } as Resource)));
      setLoading(false);
    });

    // 2. Real-time User Balance Listener
    const unsubUser = onSnapshot(doc(db, "users", user.uid), (snap) => {
        if (snap.exists()) setUserData(snap.data());
    });

    return () => {
        unsubRes();
        unsubUser();
    };
  }, [user.uid]);

  const handlePurchase = async (resource: Resource) => {
    if (!user?.uid) return;
    
    const currentTokens = userData?.spTokens || 0;
    const isVerified = userData?.isVerified || false;
    const finalPrice = isVerified ? Math.floor(resource.price * 0.9) : resource.price;

    if (currentTokens < finalPrice) {
        toast.error("Insufficient SP Tokens. Head to the wallet to top up!");
        return;
    }

    if (!confirm(`Unlock "${resource.title}" for ${finalPrice} SP?`)) return;

    setPurchasing(resource.id);
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", user.uid);
      const txRef = doc(collection(db, `wallets/${user.uid}/transactions`));

      // 1. Deduct Tokens
      batch.update(userRef, {
        spTokens: increment(-finalPrice)
      });

      // 2. Log Purchase
      batch.set(txRef, {
        type: 'purchase',
        resourceId: resource.id,
        prize: { label: `Vault Entry: ${resource.title}`, value: finalPrice },
        amount: 0,
        status: 'Completed',
        timestamp: serverTimestamp()
      });

      await batch.commit();

      toast.success("Transaction verified! Opening access...");
      
      // 3. Open Content
      setTimeout(() => {
          window.open(resource.downloadUrl, '_blank');
      }, 1000);

    } catch (error: any) {
      toast.error("Access failed: " + error.message);
    } finally {
      setPurchasing(null);
    }
  };

  const filteredResources = resources.filter(r => 
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (type: string) => {
    switch (type) {
      case 'ebook': return <BookOpen className="w-6 h-6" />;
      case 'video': return <Film className="w-6 h-6" />;
      case 'image': return <ImageIcon className="w-6 h-6" />;
      case 'link': return <Globe className="w-6 h-6" />;
      default: return <FileText className="w-6 h-6" />;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto pb-32 no-scrollbar">
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; }` }} />
      
      {/* Premium Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-16 relative">
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-pink-600/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="space-y-2 relative">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-600/10 border border-pink-500/20 text-pink-500 text-[9px] font-black uppercase tracking-[0.3em] mb-2">
                <Zap className="w-3 h-3 fill-current" /> Knowledge Vault
            </div>
            <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter text-white">
                Builder <span className="text-pink-600">Resources</span>
            </h1>
            <p className="text-gray-500 font-medium max-w-lg">Acquire high-impact tools, courses, and templates to accelerate your startup journey.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
            <div className="flex items-center gap-4 bg-zinc-900 border border-white/5 px-6 h-14 rounded-2xl w-full sm:w-80 group focus-within:border-pink-500/50 transition-all">
                <Search className="w-5 h-5 text-gray-600 group-focus-within:text-pink-500" />
                <input 
                    type="text"
                    placeholder="Filter the vault..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-transparent border-none outline-none text-sm w-full font-bold placeholder:text-zinc-800"
                />
            </div>
            <div className="h-14 px-6 bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-center w-full sm:w-auto">
                <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest">Available Credit</p>
                <p className="text-lg font-black text-pink-500 tracking-tighter italic">{formatCount(userData?.spTokens || 0)} SP</p>
            </div>
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1,2,3,4,5,6].map(i => (
                <div key={i} className="h-80 rounded-[2.5rem] bg-zinc-950 border border-white/5 animate-pulse" />
            ))}
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="text-center py-32 bg-zinc-950/50 rounded-[3rem] border-2 border-dashed border-white/5">
            <Store className="w-16 h-16 text-zinc-900 mx-auto mb-6" />
            <h3 className="text-xl font-black text-zinc-700 uppercase italic tracking-widest">Vault is currently empty</h3>
            <p className="text-zinc-800 text-[10px] font-black uppercase mt-2">New resources are deployed weekly by ecosystem partners</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredResources.map((res, i) => {
                const isVerified = userData?.isVerified || false;
                const finalPrice = isVerified ? Math.floor(res.price * 0.9) : res.price;
                
                return (
                    <motion.div
                        key={res.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                    >
                        <Card className="bg-zinc-950 border-white/5 overflow-hidden hover:border-pink-600/30 transition-all duration-500 group rounded-[2.5rem] shadow-2xl relative">
                            {/* Type Badge */}
                            <div className="absolute top-6 left-6 z-20">
                                <Badge className="bg-black/60 backdrop-blur-md border-white/10 text-[8px] font-black uppercase tracking-[0.2em] px-3 h-6">
                                    {res.type}
                                </Badge>
                            </div>

                            <div className="h-48 bg-zinc-900 flex items-center justify-center relative overflow-hidden p-8">
                                <div className="absolute inset-0 bg-gradient-to-br from-pink-600/10 via-transparent to-blue-600/10 opacity-40" />
                                <div className="text-white/10 group-hover:scale-110 group-hover:text-pink-600/20 transition-all duration-700">
                                    {getIcon(res.type)}
                                </div>
                                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-zinc-950 to-transparent" />
                            </div>

                            <CardHeader className="p-8 pb-4">
                                <CardTitle className="text-white text-2xl font-black italic uppercase tracking-tighter leading-tight group-hover:text-pink-500 transition-colors">
                                    {res.title}
                                </CardTitle>
                                <CardDescription className="text-zinc-500 font-bold text-xs line-clamp-3 leading-relaxed mt-2 uppercase tracking-tighter">
                                    {res.description}
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="p-8 pt-0">
                                <div className="h-px w-full bg-white/5 mb-6" />
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Exchange Rate</p>
                                        <div className="flex flex-col">
                                            {isVerified && (
                                                <span className="text-[10px] text-zinc-700 line-through font-bold">
                                                    {res.price} SP
                                                </span>
                                            )}
                                            <div className="flex items-center gap-1.5 text-pink-500 font-black text-xl tracking-tighter italic">
                                                <Zap className="w-4 h-4 fill-current" />
                                                {finalPrice} <span className="text-[10px] uppercase ml-1 not-italic">SP</span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <Button 
                                        onClick={() => handlePurchase(res)}
                                        disabled={purchasing === res.id}
                                        className={cn(
                                            "h-14 px-8 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl transition-all active:scale-95",
                                            res.type === 'link' ? "bg-blue-600 hover:bg-blue-500 text-white" : "bg-white text-black hover:bg-zinc-200"
                                        )}
                                    >
                                        {purchasing === res.id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <>
                                                {res.type === 'link' ? 'Visit URL' : 'Download'}
                                                {res.type === 'link' ? <ExternalLink className="ml-2 w-4 h-4" /> : <Download className="ml-2 w-4 h-4" />}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                );
            })}
        </div>
      )}
    </div>
  );
}
