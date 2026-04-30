import { useState } from 'react';
import { motion } from 'motion/react';
import { User, Trophy, Zap, Rocket, Users, Star, Crown, ChevronRight, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';
import { cn } from './ui/utils';

interface ChoicePageProps {
  user: any;
  isEmbed?: boolean;
}

export default function ChoicePage({ user, isEmbed }: ChoicePageProps) {
  const [loading, setLoading] = useState(false);

  const handleChoice = async (role: 'voter' | 'contestant_pending') => {
    setLoading(true);
    const toastId = toast.loading("Initializing your path...");
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        role: role,
        updatedAt: new Date().toISOString()
      });
      toast.success("Path confirmed! Redirecting...", { id: toastId });
    } catch (error) {
      console.error("Error setting role:", error);
      toast.error("Connection error. Please try again.", { id: toastId });
      setLoading(false);
    }
  };

  return (
    <div className={cn(
        "w-full flex items-center justify-center p-4 relative overflow-hidden",
        isEmbed ? "py-12" : "min-h-screen bg-black"
    )}>
      {/* Background Decor */}
      {!isEmbed && (
          <>
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none" />
            <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-blue-600/10 blur-[120px] rounded-full" />
            <div className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] bg-pink-600/10 blur-[120px] rounded-full" />
          </>
      )}

      <div className="max-w-6xl w-full z-10">
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16 space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-2">
            <Zap className="w-3.5 h-3.5 text-pink-500 fill-current" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Identity Selection</span>
          </div>
          <h1 className="text-4xl md:text-7xl font-black italic uppercase tracking-tighter text-white leading-tight pb-2">
            Choose Your <span className="bg-gradient-to-r from-blue-400 via-pink-500 to-orange-500 bg-clip-text text-transparent">Path</span>
          </h1>
          <p className="text-gray-500 font-bold uppercase text-[10px] md:text-sm tracking-[0.3em] max-w-2xl mx-auto">
            Decide how you will dominate the StudentPreneur ecosystem
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 md:gap-12 px-4">
          
          {/* 1. Voter Path */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 100 }}
            whileHover={{ y: -10 }}
            className="relative group"
          >
            <div className="absolute inset-0 bg-blue-600/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <Card 
              onClick={() => !loading && handleChoice('voter')}
              className="h-full bg-zinc-950/50 backdrop-blur-xl border-white/5 group-hover:border-blue-500/50 transition-all cursor-pointer rounded-[3rem] p-10 flex flex-col relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                <Users className="w-40 h-40 text-blue-500" />
              </div>

              <div className="w-20 h-20 rounded-3xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 transition-transform">
                <Star className="w-10 h-10 text-blue-400 fill-current" />
              </div>

              <div className="space-y-4 mb-8 relative z-10">
                <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter">The Power Player</h2>
                <p className="text-gray-500 font-bold text-sm leading-relaxed">
                  The ultimate curator. You decide who wins, earn daily rewards, and influence the future of student brands.
                </p>
              </div>

              <div className="space-y-3 mb-10 flex-1 relative z-10">
                {[
                    { icon: CheckCircle2, label: "Vote & Influence Wins", color: "text-blue-400" },
                    { icon: Zap, label: "Earn Daily SP Tokens", color: "text-blue-400" },
                    { icon: Users, label: "Join the Global Community", color: "text-blue-400" }
                ].map((perk, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                        <perk.icon className={cn("w-4 h-4", perk.color)} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-300">{perk.label}</span>
                    </div>
                ))}
              </div>

              <Button 
                disabled={loading}
                className="w-full h-16 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase italic tracking-widest text-sm rounded-2xl shadow-[0_20px_40px_rgba(37,99,235,0.2)] group-hover:shadow-blue-500/40 transition-all relative z-10"
              >
                I want to Vote <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Card>
          </motion.div>

          {/* 2. Contestant Path */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
            whileHover={{ y: -10 }}
            className="relative group"
          >
            <div className="absolute inset-0 bg-pink-600/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <Card 
              onClick={() => !loading && handleChoice('contestant_pending')}
              className="h-full bg-zinc-950/50 backdrop-blur-xl border-white/5 group-hover:border-pink-500/50 transition-all cursor-pointer rounded-[3rem] p-10 flex flex-col relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <motion.div 
                animate={{ 
                    scale: [1, 1.05, 1],
                    rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 4, repeat: Infinity }}
                className="w-40 h-40 bg-zinc-900 border border-white/10 rounded-[2.5rem] flex items-center justify-center shadow-2xl p-8 mb-4 overflow-hidden"
            >
                <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
            </motion.div>
              </div>

              <div className="w-20 h-20 rounded-3xl bg-pink-600/10 border border-pink-500/20 flex items-center justify-center mb-8 shadow-2xl group-hover:scale-110 transition-transform">
                <Crown className="w-10 h-10 text-pink-500 fill-current" />
              </div>

              <div className="space-y-4 mb-8 relative z-10">
                <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter">The Future CEO</h2>
                <p className="text-gray-500 font-bold text-sm leading-relaxed">
                  The visionary creator. Showcase your business, grow your brand, and compete for funding and massive prizes.
                </p>
              </div>

              <div className="space-y-3 mb-10 flex-1 relative z-10">
                {[
                    { icon: Trophy, label: "Win Funding & Prizes", color: "text-pink-500" },
                    { icon: Rocket, label: "Scale Your Brand Fast", color: "text-pink-500" },
                    { icon: Star, label: "Gain Global Recognition", color: "text-pink-500" }
                ].map((perk, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                        <perk.icon className={cn("w-4 h-4", perk.color)} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-300">{perk.label}</span>
                    </div>
                ))}
              </div>

              <Button 
                disabled={loading}
                className="w-full h-16 bg-pink-600 hover:bg-pink-500 text-white font-black uppercase italic tracking-widest text-sm rounded-2xl shadow-[0_20px_40px_rgba(219,39,119,0.2)] group-hover:shadow-pink-500/40 transition-all relative z-10"
              >
                I want to Join <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Card>
          </motion.div>

        </div>

        <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-center mt-12 text-zinc-600 text-[9px] font-black uppercase tracking-[0.4em]"
        >
            Select your primary role to unlock ecosystem features
        </motion.p>
      </div>
    </div>
  );
}
