import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, increment, getDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { BookOpen, FileText, Video, Image as ImageIcon, Download, Search, Filter, Star, Zap, Store } from 'lucide-react';
import { toast } from 'sonner';

interface Resource {
  id: string;
  title: string;
  description: string;
  type: 'ebook' | 'pdf' | 'image' | 'video' | 'text';
  price: number;
  downloadUrl: string;
  thumbnail?: string;
}

export default function ResourcesStore({ user }: { user: any }) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "resources"));
    const unsub = onSnapshot(q, (snap) => {
      setResources(snap.docs.map(d => ({ id: d.id, ...d.data() } as Resource)));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handlePurchase = async (resource: Resource) => {
    if (!user?.uid) return;
    
    // Check balance
    const userSnap = await getDoc(doc(db, "users", user.uid));
    const userData = userSnap.data();
    const currentTokens = userData?.spTokens || 0;
    const isVerified = userData?.isVerified || false;
    
    const finalPrice = isVerified ? Math.floor(resource.price * 0.9) : resource.price;

    if (currentTokens < finalPrice) {
        toast.error("Insufficient SP Tokens. Go to Wallet to get more!");
        return;
    }

    setPurchasing(resource.id);
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, "users", user.uid);
      const txRef = doc(collection(db, `wallets/${user.uid}/transactions`));

      // 1. Deduct Tokens
      batch.update(userRef, {
        spTokens: increment(-finalPrice)
      });

      // 2. Log Purchase to Wallet History
      batch.set(txRef, {
        type: 'purchase',
        resourceId: resource.id,
        prize: { label: `Bought: ${resource.title}`, value: finalPrice },
        amount: 0,
        status: 'Completed',
        timestamp: serverTimestamp()
      });

      await batch.commit();

      toast.success(`Purchase successful! Downloading ${resource.title}...`);
      
      // 3. Trigger Download
      window.open(resource.downloadUrl, '_blank');
    } catch (error: any) {
      toast.error("Purchase failed: " + error.message);
    } finally {
      setPurchasing(null);
    }
  };

  const filteredResources = resources.filter(r => 
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (type: string) => {
    switch (type) {
      case 'ebook': return <BookOpen className="w-6 h-6" />;
      case 'video': return <Video className="w-6 h-6" />;
      case 'image': return <ImageIcon className="w-6 h-6" />;
      default: return <FileText className="w-6 h-6" />;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto pb-32">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
            <h1 className="text-4xl font-black mb-2 flex items-center gap-3">
                <Store className="w-10 h-10 text-pink-500" />
                Resource Store
            </h1>
            <p className="text-gray-400">Expand your knowledge. Scale your business.</p>
        </div>
        
        <div className="flex items-center gap-4 bg-zinc-900 px-4 py-2 rounded-2xl border border-white/5 w-full md:w-96">
            <Search className="w-5 h-5 text-gray-500" />
            <input 
                type="text"
                placeholder="Search resources..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent border-none outline-none text-sm w-full"
            />
        </div>
      </div>

      <div className="flex items-center gap-3 mb-8">
        <div className="px-4 py-2 rounded-full bg-pink-600/10 text-pink-500 text-sm font-bold border border-pink-500/20 flex items-center gap-2">
            <Zap className="w-4 h-4 fill-current" />
            Your Balance: {user?.spTokens || 0} SP Tokens
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-8">
            {[1,2,3].map(i => <div key={i} className="h-64 rounded-3xl bg-zinc-900 animate-pulse" />)}
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/50 rounded-3xl border border-dashed border-white/10">
            <FileText className="w-16 h-16 text-gray-700 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-500">No resources found</h3>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredResources.map((res) => (
                <Card key={res.id} className="bg-zinc-900 border-white/10 overflow-hidden hover:border-pink-500/50 transition-all group">
                    <div className="h-40 bg-gradient-to-br from-pink-600/20 to-orange-600/20 flex items-center justify-center relative overflow-hidden">
                        {res.thumbnail ? (
                            <img src={res.thumbnail} alt={res.title} className="w-full h-full object-cover" />
                        ) : (
                            <div className="text-pink-500 opacity-40 group-hover:scale-125 transition-transform duration-500">
                                {getIcon(res.type)}
                            </div>
                        )}
                        <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-bold uppercase tracking-widest">
                            {res.type}
                        </div>
                    </div>
                    <CardHeader>
                        <CardTitle className="text-white text-xl line-clamp-1">{res.title}</CardTitle>
                        <CardDescription className="text-gray-400 line-clamp-2">{res.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <div className="flex items-center justify-between mt-4">
                            <div className="flex flex-col">
                                {user?.isVerified && (
                                    <span className="text-[10px] text-gray-500 line-through decoration-pink-500/50">
                                        {res.price} SP
                                    </span>
                                )}
                                <div className="flex items-center gap-1.5 text-pink-500 font-black">
                                    <Zap className="w-4 h-4 fill-current" />
                                    {user?.isVerified ? Math.floor(res.price * 0.9) : res.price} SP
                                </div>
                            </div>
                            <Button 
                                onClick={() => handlePurchase(res)}
                                disabled={purchasing === res.id}
                                className="bg-pink-600 hover:bg-pink-500 font-bold"
                            >
                                {purchasing === res.id ? "Processing..." : "Download Now"}
                                <Download className="ml-2 w-4 h-4" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
      )}
    </div>
  );
}
