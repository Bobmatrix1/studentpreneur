import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, getDoc, collection, serverTimestamp, setDoc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Loader2, Gift, Sparkles, Trophy, Info, Share2, ShieldCheck, CheckCircle2, ExternalLink, Frown, Wallet, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { motion, useAnimation } from 'motion/react';
import { fireConfetti } from '../../utils/confetti';
import AuthPage from './AuthPage';
import WinPopup from './WinPopup';

interface WheelPageProps {
  user: any;
  onSignOut: () => void;
}

export default function WheelPage({ user, onSignOut }: WheelPageProps) {
  const { wheelId } = useParams<{ wheelId: string }>();
  const navigate = useNavigate();
  const [wheelConfig, setWheelConfig] = useState<any>(null);
  const [creatorDetails, setCreatorDetails] = useState<any>(null);
  const [userSpins, setUserSpins] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const controls = useAnimation();
  const [bulbRadius, setBulbRadius] = useState(160);
  const [showWinPopup, setShowWinPopup] = useState(false);
  const [wonPrize, setWonPrize] = useState<any>(null);

  // Deep linking persistence
  useEffect(() => {
    if (!user && wheelId) {
      localStorage.setItem('redirectAfterLogin', `/wheel/${wheelId}`);
    } else if (user && localStorage.getItem('redirectAfterLogin')) {
      const target = localStorage.getItem('redirectAfterLogin');
      localStorage.removeItem('redirectAfterLogin');
      if (target !== window.location.pathname) {
          navigate(target as string);
      }
    }
  }, [user, wheelId, navigate]);

  useEffect(() => {
    if (!wheelId) {
      setLoading(false);
      return;
    }

    const unsubWheel = onSnapshot(doc(db, "wheels", wheelId), async (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const isActive = data.status === 'active' || data.status === 'approved';
        const isOwner = user?.uid === data.creatorId;
        const isAdmin = user?.role === 'admin';

        if (!isActive && !isAdmin && !isOwner) {
            setWheelConfig({ error: "waiting_approval" });
        } else {
            setWheelConfig(data);
            if (data.creatorId) {
                const creatorSnap = await getDoc(doc(db, "users", data.creatorId));
                if (creatorSnap.exists()) setCreatorDetails(creatorSnap.data());
            }
        }
      } else {
        setWheelConfig({ error: "not_found" });
      }
      setLoading(false);
    });

    let unsubSpins: () => void = () => {};
    if (user && wheelId) {
      const spinDocRef = doc(db, `users/${user.uid}/spins`, wheelId);
      unsubSpins = onSnapshot(spinDocRef, (docSnap) => {
        if (docSnap.exists()) {
            setUserSpins(docSnap.data());
        } else {
            setUserSpins({ count: 0, lastSpin: null, completedTasks: [], bonusSpins: 0 });
        }
      });
    }

    return () => { unsubWheel(); unsubSpins(); };
  }, [wheelId, user]);

  useEffect(() => {
    const handleResize = () => setBulbRadius(window.innerWidth >= 768 ? 200 : 160);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!user) return <AuthPage />;
  if (loading) return <div className="flex items-center justify-center h-screen bg-black text-white"><Loader2 className="w-10 h-10 animate-spin text-pink-500" /></div>;

  if (wheelConfig?.error === "waiting_approval") {
      return (
          <div className="flex flex-col items-center justify-center h-screen bg-black text-center p-8 text-white">
              <ShieldCheck className="w-20 h-20 text-orange-500 mb-4 animate-pulse" />
              <h3 className="text-3xl font-black mb-2 uppercase italic">Awaiting Approval</h3>
              <p className="text-gray-400 max-w-md">This game is currently being verified. Check back soon!</p>
              <Button onClick={() => navigate('/')} className="mt-8 bg-white text-black font-bold">GO TO HOME</Button>
          </div>
      );
  }

  if (wheelConfig?.error === "not_found") {
      return (
          <div className="flex flex-col items-center justify-center h-screen bg-black text-center p-8 text-white">
              <Trophy className="w-20 h-20 text-gray-700 mb-4" />
              <h3 className="text-3xl font-black mb-2 uppercase italic">Game Not Found</h3>
              <Button onClick={() => navigate('/')} className="mt-8 bg-white text-black font-bold">GO TO HOME</Button>
          </div>
      );
  }

  const PRIZES = wheelConfig?.wheelConfig?.prizes || [];
  const CHALLENGES = wheelConfig?.wheelConfig?.challenges || [];
  const SLICE_ANGLE = PRIZES.length > 0 ? 360 / PRIZES.length : 360;
  const prizesWonMap = wheelConfig?.prizesWon || {};

  // Check Game Over State
  const availableGifts = PRIZES.filter((p: any) => 
      (p.type === 'gift' || !p.type) && (prizesWonMap[p.label] || 0) < (p.quantity || 9999)
  );
  const isSoldOut = availableGifts.length === 0 && PRIZES.some((p:any) => p.type === 'gift' || !p.type);

  // Spin Logic Calculation
  const today = new Date().toDateString();
  const lastSpinDate = userSpins?.lastSpin ? new Date(userSpins.lastSpin.seconds * 1000).toDateString() : null;
  const spinsUsedToday = lastSpinDate === today ? (userSpins.count || 0) : 0;
  const dailyFreeSpins = parseInt(wheelConfig?.wheelConfig?.spinsPerUser) || 1;
  
  // Persistent Bonus System
  const bonusSpinsAvailable = Number(userSpins?.bonusSpins) || 0;
  const baseSpinsRemaining = Math.max(0, dailyFreeSpins - spinsUsedToday);
  const spinsRemaining = baseSpinsRemaining + bonusSpinsAvailable;
  
  const canSpin = spinsRemaining > 0 && !isSoldOut;

  const spinWheel = async () => {
    if (spinning || !canSpin || !wheelId) return;
    setSpinning(true);
    setWonPrize(null);

    const availableIndices = PRIZES.map((p: any, i: number) => {
        const wonCount = prizesWonMap[p.label] || 0;
        const totalQty = p.quantity || 9999;
        if (wonCount >= totalQty && (p.type === 'gift' || !p.type)) return -1;
        return i;
    }).filter((i: number) => i !== -1);

    if (availableIndices.length === 0) {
        toast.error("All rewards have been claimed!");
        setSpinning(false);
        return;
    }

    const totalWeight = availableIndices.reduce((acc: number, idx: number) => acc + (Number(PRIZES[idx].weight) || 1), 0);
    let random = Math.random() * totalWeight;
    let winnerIndex = -1;

    for (const idx of availableIndices) {
        random -= (Number(PRIZES[idx].weight) || 1);
        if (random < 0) { winnerIndex = idx; break; }
    }
    if (winnerIndex === -1) winnerIndex = availableIndices[availableIndices.length - 1];

    const winningPrize = PRIZES[winnerIndex];
    const isGift = winningPrize.type === 'gift' || !winningPrize.type;

    const sliceCenterAngle = (winnerIndex * SLICE_ANGLE) + (SLICE_ANGLE / 2);
    const rounds = Math.floor(rotation / 360) + 5;
    const targetRotation = (rounds * 360) + (360 - sliceCenterAngle);

    await controls.start({ rotate: targetRotation, transition: { duration: 5, ease: [0.15, 0.25, 0.15, 1] }});

    // Update User Stats (Banked Consumption)
    const isUsingBonus = baseSpinsRemaining === 0;
    const newCount = lastSpinDate === today ? (userSpins.count || 0) + 1 : 1;
    
    const spinUpdate: any = { count: newCount, lastSpin: serverTimestamp() };
    if (isUsingBonus) {
        spinUpdate.bonusSpins = increment(-1);
    }
    await setDoc(doc(db, `users/${user.uid}/spins`, wheelId), spinUpdate, { merge: true });
    
    if (!wheelConfig.prizesWon) {
        await setDoc(doc(db, "wheels", wheelId), { prizesWon: {} }, { merge: true });
    }
    const updates: any = { 
        totalSpins: increment(1),
        [`prizesWon.${winningPrize.label}`]: increment(1)
    };
    if (!userSpins?.lastSpin) updates.uniqueParticipants = increment(1);
    
    // Check if this was the last gift
    const updatedPrizesWon = { ...prizesWonMap, [winningPrize.label]: (prizesWonMap[winningPrize.label] || 0) + 1 };
    const remainingGifts = PRIZES.filter((p: any) => 
        (p.type === 'gift' || !p.type) && (updatedPrizesWon[p.label] || 0) < (p.quantity || 9999)
    );
    if (remainingGifts.length === 0) {
        updates.status = 'completed';
        updates.isActive = false;
    }

    await updateDoc(doc(db, "wheels", wheelId), updates);

    setWonPrize(winningPrize);
    if (isGift) {
        await setDoc(doc(collection(db, `wallets/${user.uid}/transactions`)), {
            type: 'win', prize: winningPrize, status: 'Pending', timestamp: serverTimestamp(), wheelId, creatorId: wheelConfig.creatorId
        });
        fireConfetti();
        setTimeout(() => setShowWinPopup(true), 3000);
    } else {
        if (navigator.vibrate) navigator.vibrate(200);
        setTimeout(() => setShowWinPopup(true), 1000);
    }

    setRotation(targetRotation);
    setSpinning(false);
  };

  const handleCompleteTask = async (task: any) => {
      if (!wheelId || !user) return;
      
      const completedTasks = userSpins?.completedTasks || [];
      const taskKey = String(task.description).trim();
      
      if (completedTasks.some((t:any) => String(t).trim() === taskKey)) {
          toast.error("Reward already claimed!");
          return;
      }

      if (task.url) window.open(task.url.startsWith('http') ? task.url : `https://${task.url}`, '_blank');
      
      try {
          const spinRef = doc(db, `users/${user.uid}/spins`, wheelId);
          const rewardAmount = Number(task.spinsReward) || 1;
          
          await setDoc(spinRef, { 
              completedTasks: arrayUnion(taskKey),
              bonusSpins: increment(rewardAmount)
          }, { merge: true });
          
          toast.success(`Task verified! +${rewardAmount} Spins added.`);
      } catch (e) { toast.error("Failed to verify task."); }
  };

  if (isSoldOut) {
      return (
          <div className="flex flex-col items-center justify-center h-screen bg-black text-center p-8 text-white px-4">
              <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-6">
                <Gift className="w-12 h-12 text-gray-600" />
              </div>
              <h3 className="text-4xl font-black mb-2 uppercase italic tracking-tighter">MISSION COMPLETED</h3>
              <p className="text-gray-400 max-w-sm mb-8">All gifts for this game have been claimed by players. Stay tuned for the next drop!</p>
              <div className="flex flex-col gap-3 w-full max-w-xs text-white">
                <Button onClick={() => navigate('/wallet')} className="bg-pink-600 font-bold uppercase tracking-widest h-14"><Wallet className="w-4 h-4 mr-2"/> My Wallet</Button>
                <Button onClick={() => navigate('/')} variant="ghost" className="text-gray-500 font-bold uppercase tracking-widest">Back to Home</Button>
              </div>
          </div>
      );
  }

  return (
    <div className="h-full min-h-screen overflow-y-auto bg-gradient-to-b from-black via-gray-900 to-black p-4 flex flex-col items-center">
      <WinPopup prize={wonPrize} isOpen={showWinPopup} onClose={() => setShowWinPopup(false)} />
      
      <div className="w-full max-w-6xl flex justify-between items-center mb-8 shrink-0">
          <Button onClick={() => navigate('/')} variant="ghost" className="text-gray-400 hover:text-white uppercase font-black text-xs px-0">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <Button onClick={() => navigate('/', { state: { activeTab: 'wallet' } })} variant="outline" className="border-pink-500/20 text-pink-400 hover:bg-pink-500/10 uppercase font-black text-xs">
              <Wallet className="w-4 h-4 mr-2" /> My Wallet
          </Button>
      </div>

      <div className="w-full max-w-4xl flex flex-col items-center text-center mt-6 mb-10 space-y-4">
          <div className="p-1 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 shadow-lg shadow-pink-500/20">
              <div className="px-6 py-2 bg-black rounded-full text-white">
                  <span className="text-xs font-black tracking-widest uppercase italic text-white">
                      {wheelConfig?.creatorDetails?.brandName || 'OFFICIAL GAME'}
                  </span>
              </div>
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter drop-shadow-2xl text-center">
              {wheelConfig?.wheelConfig?.title}
          </h1>
          <p className="text-gray-400 text-sm md:text-base max-w-lg italic font-medium text-center">
              "{wheelConfig?.wheelConfig?.description || 'Spin the wheel to win exciting prizes!'}"
          </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 w-full max-w-6xl items-start mb-20 px-2 md:px-0">
          
          <div className="lg:col-span-6 lg:order-2 flex flex-col items-center">
              <div className="relative transform scale-[0.82] xs:scale-90 md:scale-110">
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-30 drop-shadow-xl">
                    <div className="w-8 h-10 bg-gradient-to-b from-yellow-300 to-yellow-600" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }}></div>
                </div>
                <div className="w-[300px] h-[300px] xs:w-[340px] xs:h-[340px] md:w-[400px] md:h-[400px] rounded-full bg-gradient-to-b from-gray-800 to-black p-2 shadow-2xl relative border-4 border-gray-700 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full z-10 pointer-events-none">
                        {Array.from({ length: 24 }).map((_, i) => (
                            <div key={i} className={`absolute w-2 h-2 md:w-3 md:h-3 rounded-full ${spinning ? 'animate-bulb-chase' : 'bg-yellow-400'}`}
                                style={{ top: '50%', left: '50%', marginTop: '-4px', marginLeft: '-6px', transform: `rotate(${i * 15}deg) translate(${bulbRadius}px)`, backgroundColor: i % 2 === 0 ? '#fbbf24' : '#f87171' }} />
                        ))}
                    </div>
                    <motion.div animate={controls} className="w-[260px] h-[260px] xs:w-[300px] xs:h-[300px] md:w-[360px] md:h-[360px] rounded-full relative overflow-hidden shadow-inner bg-gray-900 border-2 border-gray-600" style={{ rotate: rotation }}>
                        <div className="w-full h-full rounded-full" style={{ background: `conic-gradient(${PRIZES.map((p: any, i: number) => {
                            const wonCount = prizesWonMap[p.label] || 0;
                            const isGone = wonCount >= (p.quantity || 9999) && (p.type === 'gift' || !p.type);
                            return `${isGone ? '#374151' : p.color} ${i * SLICE_ANGLE}deg ${(i + 1) * SLICE_ANGLE}deg`
                        }).join(', ')})` }} />
                        {PRIZES.map((prize: any, i: number) => {
                            const isGone = (prizesWonMap[prize.label]||0) >= (prize.quantity||0) && (prize.type === 'gift' || !prize.type);
                            return (
                                <div key={i} className="absolute w-full h-[50%] top-0 left-0 origin-bottom flex justify-center pt-4 md:pt-6" style={{ transform: `rotate(${i * SLICE_ANGLE + (SLICE_ANGLE/2)}deg)` }}>
                                    <span className={`font-bold text-[8px] md:text-sm uppercase tracking-wider drop-shadow-md text-center px-2 ${ isGone ? 'text-gray-500' : 'text-white' }`}>{prize.label}</span>
                                </div>
                            );
                        })}
                    </motion.div>
                    <div className="absolute w-12 h-12 md:w-20 md:h-20 bg-gradient-to-br from-white to-gray-200 rounded-full shadow-2xl flex items-center justify-center z-20 border-4 border-gray-300 text-white">
                        <div className="w-10 h-10 md:w-16 md:h-16 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 flex items-center justify-center shadow-inner font-black italic">S</div>
                    </div>
                </div>
              </div>

              <div className="flex flex-col items-center mt-8 md:mt-12 space-y-4 w-full px-4 text-white">
                  <div className="flex flex-col items-center w-full">
                      <Button onClick={spinWheel} disabled={spinning || !canSpin} 
                              className={`w-full max-w-xs py-6 md:py-8 text-xl md:text-2xl font-black rounded-2xl bg-gradient-to-b from-yellow-400 to-orange-600 border-b-4 border-orange-800 transition-all ${spinning || !canSpin ? 'opacity-50' : 'hover:scale-105 active:translate-y-1'}`}>
                          {spinning ? 'SPINNING...' : (canSpin ? 'SPIN NOW' : 'OUT OF SPINS')}
                      </Button>
                      <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gray-500 text-center">
                          Spins Remaining: <span className="text-white">{spinsRemaining}</span>
                      </p>
                  </div>
                  {!canSpin && !spinning && <p className="text-yellow-400 font-bold uppercase tracking-tighter text-[10px] md:text-xs bg-yellow-400/10 px-4 py-2 rounded-full border border-yellow-400/20 text-center mx-4">Daily Limit Reached! Complete tasks to earn more.</p>}
              </div>
          </div>

          <div className="lg:col-span-3 lg:order-1 space-y-6 text-white">
              <Card className="bg-white/5 border-white/10 backdrop-blur-md">
                  <CardHeader className="pb-2 border-b border-white/5 mb-4 text-center md:text-left">
                      <CardTitle className="text-sm font-black uppercase text-pink-500 flex items-center gap-2 italic justify-center md:justify-start">
                          <Info className="w-4 h-4" /> Game Rules
                      </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-gray-300 space-y-3 font-medium">
                      <li className="flex gap-2"><CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" /> Daily limit: {dailyFreeSpins} base spin(s).</li>
                      <li className="flex gap-2 ml-4 text-gray-500"><CheckCircle2 className="w-3 h-3 text-blue-500 shrink-0" /> Banked: {bonusSpinsAvailable} earned spin(s).</li>
                  </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10 backdrop-blur-md">
                  <CardHeader className="pb-2 border-b border-white/5 mb-4 text-center md:text-left">
                      <CardTitle className="text-sm font-black uppercase text-orange-500 flex items-center gap-2 italic justify-center md:justify-start">
                          <Sparkles className="w-4 h-4" /> Prize Pool
                      </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                      {PRIZES.filter((p:any) => p.type === 'gift' || !p.type).map((p:any, i:number) => {
                          const wonCount = prizesWonMap[p.label] || 0;
                          const isGone = wonCount >= (p.quantity || 9999);
                          return (
                              <div key={i} className={`flex justify-between items-center text-[10px] uppercase font-bold p-2 rounded border ${isGone ? 'bg-gray-800/50 border-gray-800 text-gray-500' : 'bg-white/5 border-white/5 text-white'}`}>
                                  <span className={isGone ? 'line-through' : ''}>{p.label}</span>
                                  {isGone ? <Badge variant="secondary" className="text-[8px]">SOLD OUT</Badge> : <Badge className="bg-orange-500/20 text-orange-400 text-[8px] border-none">{Math.max(0, (p.quantity || 9999) - wonCount)} LEFT</Badge>}
                              </div>
                          );
                      })}
                  </CardContent>
              </Card>
          </div>

          <div className="lg:col-span-3 lg:order-3 space-y-6 text-white">
              <Card className="bg-white/5 border-white/10 backdrop-blur-md">
                  <CardHeader className="pb-2 border-b border-white/5 mb-4 text-center md:text-left">
                      <CardTitle className="text-sm font-black uppercase text-blue-400 flex items-center gap-2 italic justify-center md:justify-start">
                          <Share2 className="w-4 h-4" /> Tasks & Bonus
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-400 text-center md:text-left">Complete tasks to unlock extra spins.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      {CHALLENGES.length > 0 ? (
                          CHALLENGES.map((c:any, i:number) => {
                              const isDone = (userSpins?.completedTasks || []).some((t:any) => 
                                  String(t).trim() === String(c.description).trim()
                              );
                              return (
                                  <div key={i} className={`space-y-3 p-4 rounded-xl border ${isDone ? 'bg-green-900/10 border-green-500/30' : 'bg-white/5 border-white/5'}`}>
                                      <div className="flex justify-between items-start">
                                          <p className="text-xs text-gray-200 font-bold uppercase leading-tight">{c.description}</p>
                                          <Badge className={isDone ? 'bg-green-500 text-black' : 'bg-blue-500 text-white'}>+{c.spinsReward} SPINS</Badge>
                                      </div>
                                      <Button onClick={() => handleCompleteTask(c)} disabled={isDone} variant={isDone ? "outline" : "default"} size="sm" className={`w-full text-[10px] h-8 font-bold uppercase ${isDone ? 'text-green-500 border-green-500/30 bg-transparent' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                                          {isDone ? <><CheckCircle2 className="w-3 h-3 mr-2" /> COMPLETED</> : <><ExternalLink className="w-3 h-3 mr-2" /> COMPLETE TASK</>}
                                      </Button>
                                  </div>
                              );
                          })
                      ) : (
                          <p className="text-xs text-gray-500 italic text-center py-4 text-white">No bonus tasks available.</p>
                      )}
                  </CardContent>
              </Card>
          </div>
      </div>
      <style>{`@keyframes bulb-chase { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }.animate-bulb-chase { animation: bulb-chase 0.5s infinite; }`}</style>
    </div>
  );
}
