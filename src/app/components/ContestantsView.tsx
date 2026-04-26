import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ThumbsUp, Eye, TrendingUp, RotateCw, Share2, Heart, Loader2, Trophy, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { toast } from 'sonner';
import { collection, query, where, getDocs, doc, updateDoc, increment, addDoc, serverTimestamp, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { usePaystackPayment } from 'react-paystack';
import { cn } from './ui/utils';
import HeroSection from './HeroSection';
import VerifiedBadge from './VerifiedBadge';

interface ContestantsViewProps {
  user: any;
  onUserClick: (userId: string) => void;
}

const VOTE_COST_NGN = 100; // Cost per vote in Naira

function ContestantCard({ contestant, index, user, onVoteSuccess, onPowerLikeSuccess, onUserClick }: { contestant: any, index: number, user: any, onVoteSuccess: (id: string, count: number) => void, onPowerLikeSuccess: (id: string) => void, onUserClick: (id: string) => void }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [voteInput, setVoteInput] = useState("1");
  const [isLiking, setIsLiking] = useState(false);
  const voteCount = parseInt(voteInput) || 0;

  const config = {
    reference: (new Date()).getTime().toString(),
    email: user.email,
    amount: (voteCount || 1) * VOTE_COST_NGN * 100, // Amount in kobo
    publicKey: 'pk_test_bcaf17258cd41671d12272479d1196b6223e7fc4',
  };

  const onSuccess = (reference: any) => {
    onVoteSuccess(contestant.id, voteCount || 1);
  };

  const onClose = () => {
    toast.info("Payment cancelled");
  };

  const initializePayment = usePaystackPayment(config);

  const handleFlip = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    const nextState = !isFlipped;
    setIsFlipped(nextState);

    if (nextState && !hasViewed) {
        setHasViewed(true);
        try {
            const contestantRef = doc(db, "users", contestant.id);
            updateDoc(contestantRef, {
                profileViews: increment(1)
            });
        } catch (err) {
            console.error("Failed to count view", err);
        }
    }
  };

  const handlePowerLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (user.uid === contestant.id) { toast.error("You can't power-like yourself!"); return; }
    if ((user.spTokens || 0) < 1) { toast.error("Insufficient SP Tokens (Need 1 SP)"); return; }
    
    setIsLiking(true);
    try {
        // 1. Deduct from Voter + Track GIFT SENT
        await updateDoc(doc(db, "users", user.uid), { 
            spTokens: increment(-1),
            giftsSentWeekly: increment(1)
        });
        // 2. Add to Contestant + Track ENGAGEMENT RECEIVED
        await updateDoc(doc(db, "users", contestant.id), { 
            spTokens: increment(1),
            powerLikesCount: increment(1),
            engagementCountWeekly: increment(1)
        });
        
        // 3. Log Transactions
        const txRef = doc(collection(db, `wallets/${user.uid}/transactions`));
        await setDoc(txRef, {
            type: 'transfer',
            amount: 1,
            to: contestant.id,
            toName: contestant.nickname || contestant.name,
            status: 'Completed',
            timestamp: serverTimestamp()
        });

        const recTxRef = doc(collection(db, `wallets/${contestant.id}/transactions`));
        await setDoc(recTxRef, {
            type: 'reward',
            amount: 0,
            prize: { label: `Power Like from ${user.name}`, value: 1 },
            status: 'Completed',
            timestamp: serverTimestamp()
        });

        onPowerLikeSuccess(contestant.id);
        toast.success("Power Like Sent! +1 SP donated to contestant.");
    } catch (e) {
        toast.error("Failed to send Power Like");
    } finally {
        setIsLiking(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ delay: index * 0.1 }}
      className="perspective-1000"
    >
      <div
        className={cn(
          "relative h-[400px] md:h-[520px] w-full transition-transform duration-700 transform-style-3d",
          isFlipped ? 'rotate-y-180' : ''
        )}
      >
        {/* Front of Card */}
        <Card className="absolute inset-0 bg-white/10 backdrop-blur-md border-white/20 backface-hidden overflow-hidden flex flex-col shadow-2xl antialiased">
          <div className="relative h-[60%] overflow-hidden">
            <button 
                onClick={handleFlip}
                className="absolute top-2 right-2 z-20 p-1.5 md:p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60 text-white transition-all border border-white/10"
            >
                <RotateCw className="w-3 h-3 md:w-4 md:h-4" />
            </button>

            {/* CLICKABLE PICTURE ONLY */}
            <div className="w-full h-full cursor-pointer" onClick={(e) => { e.stopPropagation(); onUserClick(contestant.id); }}>
                {contestant.profileUrl ? (
                  <img src={contestant.profileUrl} alt={contestant.nickname} className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-600/50 to-pink-600/50 flex items-center justify-center text-4xl md:text-6xl">👤</div>
                )}
            </div>
            
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-2 md:p-4 pt-8 pointer-events-none">
                <p className="text-[9px] md:text-[10px] uppercase tracking-widest text-pink-400 font-bold truncate">{contestant.businessType}</p>
            </div>
          </div>
          
          <div className="p-3 md:p-5 flex-1 flex flex-col justify-between">
            <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2 md:mb-3">
                  <h3 className="text-lg md:text-2xl font-black text-white tracking-tight truncate">{contestant.nickname || contestant.name}</h3>
                  <VerifiedBadge user={contestant} />
                </div>
                
                <div className="flex items-center justify-center gap-2 md:gap-4 text-[9px] md:text-[10px] uppercase tracking-tight font-bold text-gray-400 mb-2 md:mb-4 bg-white/5 py-1.5 md:py-2 rounded-full border border-white/5 px-3">
                    <div className="flex items-center gap-1">
                        <span className="text-white text-[10px] md:text-xs font-black leading-none">{contestant.votes || 0}</span>
                        <span className="text-[7px] text-gray-500 font-black">VOTES</span>
                    </div>
                    
                    <button 
                        onClick={handlePowerLike}
                        disabled={isLiking}
                        className={cn(
                            "flex items-center gap-1.5 border-x border-white/10 px-2 md:px-4 transition-all duration-300 group",
                            isLiking ? "animate-pulse scale-110" : "hover:scale-110 active:scale-95"
                        )}
                    >
                        {isLiking ? (
                            <Loader2 className="w-3 h-3 animate-spin text-pink-500" />
                        ) : (
                            <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500/20 group-hover:fill-pink-500 transition-colors" />
                        )}
                        <span className="text-white text-[10px] md:text-xs font-black leading-none">
                            {contestant.powerLikesCount || 0}
                        </span>
                    </button>

                    <div className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-blue-400" />
                        <span className="text-white text-[10px] md:text-xs font-black leading-none">{contestant.profileViews || 0}</span>
                    </div>
                </div>
            </div>

            <div className="space-y-2 md:space-y-4">
                <div className="bg-black/30 p-2 md:p-3 rounded-xl md:rounded-2xl border border-white/5">
                    <div className="flex items-center justify-between mb-1 md:mb-2">
                        <label className="text-[8px] md:text-[10px] uppercase tracking-wider text-gray-400 font-bold">Votes</label>
                        <span className="text-pink-400 font-black text-xs md:text-base">₦{(voteCount || 0) * VOTE_COST_NGN}</span>
                    </div>
                    <Input
                        type="number"
                        min="1"
                        placeholder="1"
                        value={voteInput}
                        onChange={(e) => setVoteInput(e.target.value)}
                        className="h-8 md:h-10 bg-white/5 border-white/10 text-white text-center text-sm md:text-lg font-bold focus:ring-pink-500/50 px-1"
                    />
                </div>

                <Button
                    onClick={(e) => { e.stopPropagation(); if(voteCount < 1) { toast.error("Enter votes"); return; } initializePayment(onSuccess, onClose); }}
                    className="w-full h-9 md:h-12 bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-500 hover:to-orange-500 text-white font-black text-xs md:text-lg shadow-[0_0_20px_rgba(236,72,153,0.4)] transition-all active:scale-[0.98]"
                >
                    VOTE
                </Button>
            </div>
          </div>
        </Card>

        {/* Back of Card */}
        <Card className="absolute inset-0 bg-gradient-to-br from-purple-900/90 to-black/90 backdrop-blur-xl border-white/20 backface-hidden rotate-y-180 overflow-hidden flex flex-col shadow-2xl antialiased">
            <div className="absolute top-2 right-2 z-20">
                <button 
                    onClick={handleFlip}
                    className="p-1.5 md:p-2 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 text-white transition-all border border-white/10"
                >
                    <RotateCw className="w-3 h-3 md:w-4 md:h-4" />
                </button>
            </div>

            <div className="p-4 md:p-8 flex flex-col h-full overflow-y-auto custom-scrollbar">
                <h3 className="text-base md:text-xl font-black text-white mb-4 md:mb-8 border-b border-pink-500/30 pb-2 md:pb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-pink-500" />
                    PROFILE
                </h3>
                
                <div className="space-y-4 md:space-y-6">
                    <div className="group">
                        <span className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] text-pink-400 font-black block mb-0.5">Full Name</span>
                        <div className="flex items-center gap-2">
                          <p className="text-sm md:text-lg text-white font-medium leading-tight">{contestant.fullName || contestant.name}</p>
                          <VerifiedBadge user={contestant} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:gap-6">
                        <div>
                            <span className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] text-pink-400 font-black block mb-0.5">University</span>
                            <p className="text-xs md:text-sm text-white">{contestant.university || "Not Specified"}</p>
                        </div>
                        <div>
                            <span className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] text-pink-400 font-black block mb-0.5">Department</span>
                            <p className="text-xs md:text-sm text-white">{contestant.department || "Not Specified"}</p>
                        </div>
                    </div>

                    <div>
                        <span className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] text-pink-400 font-black block mb-0.5">Business Bio</span>
                        <div className="bg-white/5 rounded-xl p-3 md:p-4 border border-white/5">
                            <p className="text-gray-200 text-xs md:text-sm italic leading-relaxed">
                                "{contestant.bio || "This contestant hasn't shared their story yet."}"
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-white/10">
                        <Button
                            onClick={(e) => {
                                e.stopPropagation();
                                const link = `${window.location.origin}/?ref=${contestant.id}`;
                                navigator.clipboard.writeText(link);
                                toast.success("Profile link copied!");
                            }}
                            variant="outline"
                            className="w-full bg-white/5 border-pink-500/30 text-pink-400 hover:bg-pink-500/10 hover:text-pink-300"
                        >
                            <Share2 className="w-4 h-4 mr-2" />
                            Share Profile
                        </Button>
                    </div>
                </div>
            </div>
        </Card>
      </div>
    </motion.div>
  );
}

export default function ContestantsView({ user, onUserClick }: ContestantsViewProps) {
  const [contestants, setContestants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    fetchContestants();
    const timer = setTimeout(() => setLoading(false), 10000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (contestants.length > 0) {
        const refId = localStorage.getItem('contestantRef');
        if (refId) {
            setTimeout(() => {
                const element = document.getElementById(`contestant-${refId}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setHighlightedId(refId);
                    localStorage.removeItem('contestantRef');
                }
            }, 1000);
        }
    }
  }, [contestants]);

  const fetchContestants = async () => {
    try {
      const q = query(collection(db, "users"), where("role", "==", "contestant"));
      const querySnapshot = await getDocs(q);
      const fetchedContestants = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setContestants(fetchedContestants);
    } catch (error: any) {
      console.error('Failed to fetch contestants:', error);
      toast.error('Failed to load contestants');
    } finally {
      setLoading(false);
    }
  };

  const handleVoteSuccess = async (contestantId: string, votes: number) => {
    try {
      const timestamp = new Date().toISOString();

      // 1. Increment Contestant Votes
      const contestantRef = doc(db, "users", contestantId);
      await updateDoc(contestantRef, {
        votes: increment(votes)
      });

      // 2. Increment Voter's Cast Count
      const voterRef = doc(db, "users", user.uid);
      await updateDoc(voterRef, {
        votesCast: increment(votes),
        lastSeen: timestamp,
        isOnline: true
      });

      // 3. Record Vote Transaction
      await addDoc(collection(db, "votes"), {
        voterId: user.uid,
        contestantId: contestantId,
        count: votes,
        timestamp: timestamp
      });

      setContestants(contestants.map(c => 
        c.id === contestantId ? { ...c, votes: (c.votes || 0) + votes } : c
      ));
      toast.success(`Successfully cast ${votes} votes!`);
    } catch (error) {
      console.error("Error updating votes:", error);
      toast.error('Payment successful but failed to update vote count. Contact support.');
    }
  };

  const handlePowerLikeSuccess = (contestantId: string) => {
    setContestants(contestants.map(c => 
      c.id === contestantId ? { ...c, powerLikesCount: (c.powerLikesCount || 0) + 1 } : c
    ));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-pink-500"></div>
      </div>
    );
  }

  const sortedContestants = [...contestants].sort((a, b) => (b.votes || 0) - (a.votes || 0));

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-purple-950/20 no-scrollbar">
      <HeroSection />
      <div className="max-w-6xl mx-auto p-3 md:p-8">
        <div className="mb-6 md:mb-10 text-center">
          <h2 className="text-2xl md:text-4xl font-black bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-2 md:mb-3 tracking-tighter">
            VOTING ARENA
          </h2>
          <p className="text-xs md:text-base text-gray-400 font-medium">Empower the next generation of student entrepreneurs</p>
        </div>

        {contestants.length === 0 ? (
          <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/5">
            <p className="text-gray-400 text-lg">No contestants have entered the arena yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-8">
            {sortedContestants.map((contestant, index) => (
              <div 
                key={contestant.id} 
                id={`contestant-${contestant.id}`}
                className={cn(
                    "transition-all duration-1000",
                    highlightedId === contestant.id ? "ring-4 ring-pink-500 rounded-xl shadow-[0_0_30px_rgba(236,72,153,0.6)]" : ""
                )}
              >
                <ContestantCard 
                    contestant={contestant}
                    index={index}
                    user={user}
                    onVoteSuccess={handleVoteSuccess}
                    onPowerLikeSuccess={handlePowerLikeSuccess}
                    onUserClick={onUserClick}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
