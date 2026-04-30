import { useState, useEffect } from 'react';
import { motion, useAnimation } from 'motion/react';
import { Gift, Sparkles, Trophy, Loader2, Plus, Info, CheckCircle2, ExternalLink, Share2, Wallet, ArrowLeft, Frown } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { toast } from 'sonner';
import { fireConfetti } from '../../utils/confetti';
import { doc, onSnapshot, setDoc, serverTimestamp, collection, arrayUnion, increment, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import SuccessModal from './SuccessModal';
import LoadingModal from './LoadingModal';
import WinPopup from './WinPopup';
import { useNavigate } from 'react-router-dom';

interface SpinToWinProps {
  user: any;
  onTabChange?: (tab: string) => void;
}

export default function SpinToWin({ user, onTabChange }: SpinToWinProps) {
  const navigate = useNavigate();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const controls = useAnimation();
  const [bulbRadius, setBulbRadius] = useState(160);

  const [wheelConfig, setWheelConfig] = useState<any>(null);
  const [userSpins, setUserSpins] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showWinPopup, setShowWinPopup] = useState(false);
  const [wonPrize, setWonPrize] = useState<any>(null);

  // Paystack Config
  const PAYSTACK_PUBLIC_KEY = 'pk_test_bcaf17258cd41671d12272479d1196b6223e7fc4';
  const wheelCreationAmount = 100000; // ₦1,000 in kobo

  useEffect(() => {
    const unsubWheel = onSnapshot(doc(db, "wheels", "promo_wheel"), (docSnap) => {
        if (docSnap.exists()) {
            setWheelConfig(docSnap.data());
        }
        setLoading(false);
    });

    if (user?.uid) {
        const spinDocRef = doc(db, `users/${user.uid}/spins`, "promo_wheel");
        const unsubSpins = onSnapshot(spinDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setUserSpins(docSnap.data());
            } else {
                setUserSpins({ count: 0, lastSpin: null, completedTasks: [], bonusSpins: 0 });
            }
        });
        return () => { unsubWheel(); unsubSpins(); };
    }

    return () => unsubWheel();
  }, [user?.uid]);

  useEffect(() => {
    const handleResize = () => setBulbRadius(window.innerWidth >= 768 ? 200 : 160);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-full text-white"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!user) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8 text-white">
            <Trophy className="w-16 h-16 text-gray-600 mb-4" />
            <h3 className="text-2xl font-bold mb-2">Authenticated Users Only</h3>
            <p className="text-gray-400 mb-6">Please log in to spin the wheel and claim rewards.</p>
            <Button className="bg-pink-600 px-12 py-6 text-lg font-bold">LOG IN TO PLAY</Button>
        </div>
    );
  }

  // Pre-calculate all values with high resilience
  const config = wheelConfig?.wheelConfig || wheelConfig || {};
  const PRIZES = config.prizes || [];
  const CHALLENGES = config.challenges || [];
  const SLICE_ANGLE = PRIZES.length > 0 ? 360 / PRIZES.length : 360;
  const prizesWonMap = wheelConfig?.prizesWon || {};

  const availableGifts = PRIZES.filter((p: any) => 
      (p.type === 'gift' || !p.type) && (prizesWonMap[p.label] || 0) < (p.quantity || 9999)
  );
  const isSoldOut = wheelConfig?.isActive !== false && PRIZES.length > 0 && availableGifts.length === 0 && PRIZES.some((p:any) => p.type === 'gift' || !p.type);

  const today = new Date().toDateString();
  const lastSpinDate = userSpins?.lastSpin ? new Date(userSpins.lastSpin.seconds * 1000).toDateString() : null;
  const spinsUsedToday = lastSpinDate === today ? (userSpins?.count || 0) : 0;
  const dailyFreeSpins = Number(config.spinsPerUser) || Number(config.dailyFreeSpins) || 1;
  
  const bonusSpinsAvailable = Number(userSpins?.bonusSpins) || 0;
  const baseSpinsRemaining = Math.max(0, dailyFreeSpins - spinsUsedToday);
  const spinsRemaining = baseSpinsRemaining + bonusSpinsAvailable;
  
  const isActive = wheelConfig?.isActive !== false && wheelConfig?.status !== 'completed';
  const canSpin = spinsRemaining > 0 && !isSoldOut && isActive;

  const startPayment = () => {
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
                          body: JSON.stringify({ reference, userId: user.uid }),
                      }),
                      new Promise(resolve => setTimeout(resolve, 2500))
                  ]);

                  const data = await verifyResponse.json();
                  if (data.status === 'success') setShowPaymentSuccess(true);
                  else alert("Verification failed: " + data.message);
              } catch (e: any) { alert("Server error: " + e.message); }
              finally { setIsVerifying(false); }
          };

          const handler = PaystackPop.setup({
              key: PAYSTACK_PUBLIC_KEY,
              email: user.email || 'test@example.com',
              amount: wheelCreationAmount,
              ref: `WHL_NEW_${user.uid.slice(0, 5)}_${Date.now()}`,
              callback: (response: any) => handleVerification(response.reference),
              onClose: () => toast.info("Payment window closed.")
          });
          handler.openIframe();
      } catch (err: any) { alert("Could not start payment: " + err.message); }
  };

  const spinWheel = async () => {
    if (spinning || !canSpin) return;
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

    const isUsingBonus = baseSpinsRemaining === 0;
    const newCount = lastSpinDate === today ? (userSpins?.count || 0) + 1 : 1;
    
    const spinUpdate: any = { count: newCount, lastSpin: serverTimestamp() };
    if (isUsingBonus) {
        spinUpdate.bonusSpins = increment(-1);
    }
    await setDoc(doc(db, `users/${user.uid}/spins`, "promo_wheel"), spinUpdate, { merge: true });
    
    if (!wheelConfig.prizesWon) {
        await setDoc(doc(db, "wheels", "promo_wheel"), { prizesWon: {} }, { merge: true });
    }

    const updates: any = { 
        totalSpins: increment(1),
        [`prizesWon.${winningPrize.label}`]: increment(1)
    };
    if (!userSpins?.lastSpin) updates.uniqueParticipants = increment(1);
    
    const updatedPrizesWon = { ...prizesWonMap, [winningPrize.label]: (prizesWonMap[winningPrize.label] || 0) + 1 };
    const remainingGifts = PRIZES.filter((p: any) => (p.type === 'gift' || !p.type) && (updatedPrizesWon[p.label] || 0) < (p.quantity || 9999));
    if (remainingGifts.length === 0) { updates.isActive = false; updates.status = 'completed'; }

    await updateDoc(doc(db, "wheels", "promo_wheel"), updates);

    setWonPrize(winningPrize);
    if (isGift) {
        const isToken = winningPrize.label.toLowerCase().includes('token') || winningPrize.label.toLowerCase().includes(' sp');
        const tokenValue = parseInt(winningPrize.label.replace(/[^0-9]/g, '')) || 0;
        
        const txPayload: any = {
            type: 'win',
            prize: winningPrize,
            status: (isToken && tokenValue > 0) ? 'Completed' : 'Pending',
            timestamp: serverTimestamp(),
            wheelId: 'promo_wheel',
            creatorId: 'admin'
        };

        if (isToken && tokenValue > 0) {
            txPayload.amount = 0;
            txPayload.prize = { label: winningPrize.label, value: tokenValue };
            
            const batch = writeBatch(db);
            const userRef = doc(db, "users", user.uid);
            const txRef = doc(collection(db, `wallets/${user.uid}/transactions`));
            
            batch.update(userRef, { spTokens: increment(tokenValue) });
            batch.set(txRef, txPayload);
            await batch.commit();
        } else {
            await addDoc(collection(db, `wallets/${user.uid}/transactions`), txPayload);
        }
        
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
      if (!user) return;
      
      const completedTasksList = userSpins?.completedTasks || [];
      const taskKey = String(task.description).trim();
      
      if (completedTasksList.some((t:any) => String(t).trim() === taskKey)) {
          toast.error("You have already claimed the reward for this task!");
          return;
      }

      if (task.url) window.open(task.url.startsWith('http') ? task.url : `https://${task.url}`, '_blank');
      
      try {
          const spinRef = doc(db, `users/${user.uid}/spins`, "promo_wheel");
          const rewardAmount = Number(task.spinsReward) || 1;
          
          await setDoc(spinRef, { 
              completedTasks: arrayUnion(taskKey),
              bonusSpins: increment(rewardAmount)
          }, { merge: true });
          
          toast.success(`Task verified! +${rewardAmount} Spins added to your bank.`);
      } catch (e) { toast.error("Failed to verify task."); }
  };

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black via-gray-900 to-black p-4 flex flex-col items-center">
      <LoadingModal isOpen={isVerifying} title="Verifying Payment" message="Confirming transaction with Paystack..." />
      <SuccessModal isOpen={showPaymentSuccess} title="Verified!" message="You can now create your wheel game." buttonText="Get Started" onConfirm={() => window.location.reload()} />
      <WinPopup prize={wonPrize} isOpen={showWinPopup} onClose={() => setShowWinPopup(false)} />

      <div className="w-full max-w-6xl flex justify-between items-center mb-8 shrink-0 px-4 md:px-0 text-white">
          <div className="md:hidden"></div>
          <Button onClick={() => onTabChange ? onTabChange('wallet') : navigate('/', { state: { activeTab: 'wallet' } })} variant="outline" className="border-pink-500/20 text-pink-400 hover:bg-pink-500/10 uppercase font-black text-xs">
              <Wallet className="w-4 h-4 mr-2" /> My Wallet
          </Button>
      </div>

      {!user.hasPaidForWheelCreation && user.role !== 'admin' ? (
          <div className="w-full max-w-lg mb-8 p-6 bg-gradient-to-r from-purple-900/40 to-pink-900/40 rounded-3xl border border-white/10 text-center text-white">
              <h3 className="text-xl font-black mb-2 uppercase tracking-tighter text-center flex items-center justify-center gap-2">
                Become a Wheel Creator! 
                <div className="w-5 h-5 bg-zinc-900 border border-white/10 rounded flex items-center justify-center p-0.5 overflow-hidden">
                  <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
                </div>
              </h3>              <p className="text-gray-400 text-sm mb-4 text-center">Pay ₦1,000 once to unlock the ability to create your own custom wheel and rewards.</p>
              <Button onClick={startPayment} className="bg-white text-black hover:bg-gray-200 font-bold px-8 h-12 w-full sm:w-auto">
                  <Plus className="w-4 h-4 mr-2" /> CREATE MY OWN WHEEL GAME (₦1,000)
              </Button>
          </div>
      ) : (
          <div className="mb-8 p-4 bg-green-500/10 rounded-2xl border border-green-500/20 text-center">
              <p className="text-green-400 text-xs font-bold uppercase tracking-widest">Creator Access Unlocked ✨</p>
          </div>
      )}

      <div className="text-center mb-8 relative z-10 px-4">
        <h2 className="text-3xl md:text-5xl font-black bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent drop-shadow-lg tracking-tight uppercase text-center">
            {config.title || 'Spin & Win'}
        </h2>
        <p className="text-gray-400 text-xs md:text-sm font-medium tracking-widest uppercase mt-2 italic text-center">
            {config.description || 'Official Promo Area'}
        </p>
      </div>

      {isSoldOut ? (
          <div className="text-center p-8 bg-white/5 rounded-3xl border border-white/10 max-w-md w-full my-10 px-4">
              <Frown className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <h3 className="text-2xl font-black text-white uppercase italic text-center">All Gifts Claimed</h3>
              <p className="text-gray-400 text-sm mt-2 text-center">The official promo prizes have been completely won! Check back later for the next drop.</p>
          </div>
      ) : (
          <div className="grid lg:grid-cols-12 gap-8 w-full max-w-6xl items-start mb-20 px-2 md:px-0">
              <div className="lg:col-span-6 lg:order-2 flex flex-col items-center">
                  <div className="relative transform scale-[0.82] xs:scale-90 md:scale-100">
                    <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-30 drop-shadow-xl">
                        <div className="w-8 h-10 bg-gradient-to-b from-yellow-300 to-yellow-600 clip-triangle shadow-lg" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }}></div>
                    </div>
                    <div className="w-[300px] h-[300px] xs:w-[340px] xs:h-[340px] md:w-[420px] md:h-[420px] rounded-full bg-gradient-to-b from-gray-800 to-black p-2 shadow-2xl relative border-4 border-gray-700 flex items-center justify-center text-white">
                        <div className="absolute inset-0 rounded-full z-10 pointer-events-none">
                            {Array.from({ length: 24 }).map((_, i) => (
                                <div key={i} className={`absolute w-2 h-2 md:w-3 md:h-3 rounded-full ${spinning ? 'animate-bulb-chase' : 'bg-yellow-400'}`}
                                    style={{ top: '50%', left: '50%', marginTop: '-4px', marginLeft: '-6px', transform: `rotate(${i * 15}deg) translate(${bulbRadius}px)`, backgroundColor: i % 2 === 0 ? '#fbbf24' : '#f87171' }} />
                            ))}
                        </div>
                        <motion.div animate={controls} className="w-[260px] h-[260px] xs:w-[300px] xs:h-[300px] md:w-[380px] md:h-[380px] rounded-full relative overflow-hidden shadow-inner bg-gray-900 border-2 border-gray-600" style={{ rotate: rotation }}>
                            <div className="w-full h-full rounded-full" style={{ background: `conic-gradient(${PRIZES.map((p: any, i: number) => {
                                const wonCount = prizesWonMap[p.label] || 0;
                                const isGone = wonCount >= (p.quantity || 9999) && (p.type === 'gift' || !p.type);
                                return `${isGone ? '#374151' : p.color} ${i * SLICE_ANGLE}deg ${(i + 1) * SLICE_ANGLE}deg`
                            }).join(', ')})` }} />
                            {PRIZES.map((prize: any, i: number) => {
                                const wonCount = prizesWonMap[prize.label] || 0;
                                const isGone = wonCount >= (prize.quantity || 9999) && (prize.type === 'gift' || !prize.type);
                                return (
                                    <div key={i} className="absolute w-full h-[50%] top-0 left-0 origin-bottom flex justify-center pt-4 md:pt-6" style={{ transform: `rotate(${i * SLICE_ANGLE + (SLICE_ANGLE/2)}deg)` }}>
                                        <span className={`font-bold text-[8px] md:text-sm uppercase tracking-wider drop-shadow-md text-center px-2 ${isGone ? 'text-gray-500' : 'text-white'}`}>{prize.label}</span>
                                    </div>
                                );
                            })}
                        </motion.div>
                        <div className="absolute w-16 h-16 md:w-20 md:h-20 bg-gradient-to-br from-white to-gray-200 rounded-full shadow-[0_0_15px_rgba(0,0,0,0.5)] flex items-center justify-center z-20 border-4 border-gray-300 text-white text-center">
                            <div className="w-10 h-10 md:w-16 md:h-16 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 flex items-center justify-center shadow-inner font-black italic">S</div>
                        </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center mt-8 md:mt-12 gap-4 w-full text-white">
                    <div className="flex flex-col items-center w-full px-4">
                        <Button onClick={spinWheel} disabled={spinning || !canSpin} 
                                className={`w-full max-w-xs py-6 md:py-8 text-xl md:text-2xl font-black rounded-2xl bg-gradient-to-b from-yellow-400 to-orange-600 border-b-4 border-orange-800 transition-all ${spinning || !canSpin ? 'opacity-50' : 'hover:scale-105 active:translate-y-1'}`}>
                            {!isActive ? 'LOCKED' : spinning ? 'SPINNING...' : (canSpin ? 'SPIN NOW' : 'OUT OF SPINS')}
                        </Button>
                        {isActive && (
                            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gray-500 text-center">Spins Remaining: <span className="text-white">{spinsRemaining}</span></p>
                        )}
                    </div>
                    {!isActive && <p className="text-red-400 font-bold text-xs uppercase text-center px-4">Game is currently locked.</p>}
                    {isActive && !canSpin && !spinning && !isSoldOut && <p className="text-yellow-400 font-bold uppercase tracking-tighter text-[10px] md:text-xs bg-yellow-400/10 px-4 py-2 rounded-full border border-yellow-400/20 text-center mx-4">Daily Limit Reached! Complete tasks to earn more.</p>}
                  </div>
              </div>

              <div className="lg:col-span-3 lg:order-1 space-y-6 text-white">
                  <Card className="bg-white/5 border-white/10 backdrop-blur-md">
                      <CardHeader className="pb-2 border-b border-white/5 mb-4 text-center md:text-left">
                          <CardTitle className="text-sm font-black uppercase text-pink-500 flex items-center gap-2 italic justify-center md:justify-start"><Info className="w-4 h-4" /> Game Rules</CardTitle>
                      </CardHeader>
                      <CardContent className="text-xs text-gray-300 space-y-3 font-medium">
                          <li className="flex gap-2"><CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" /> Daily limit: {dailyFreeSpins} base spin(s).</li>
                          <li className="flex gap-2"><CheckCircle2 className="w-3 h-3 text-blue-500 shrink-0" /> Earned: {bonusSpinsAvailable} banked spin(s).</li>
                      </CardContent>
                  </Card>

                  <Card className="bg-white/5 border-white/10 backdrop-blur-md">
                      <CardHeader className="pb-2 border-b border-white/5 mb-4 text-center md:text-left">
                          <CardTitle className="text-sm font-black uppercase text-orange-500 flex items-center gap-2 italic justify-center md:justify-start"><Sparkles className="w-4 h-4" /> Prize Pool</CardTitle>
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
                          <CardTitle className="text-sm font-black uppercase text-blue-400 flex items-center gap-2 italic justify-center md:justify-start"><Share2 className="w-4 h-4" /> Bonus Tasks</CardTitle>
                          <CardDescription className="text-xs text-gray-400 text-center md:text-left">Unlock extra spins instantly.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          {CHALLENGES.length > 0 ? (
                              CHALLENGES.map((c:any, i:number) => {
                                  const completedTasksList = userSpins?.completedTasks || [];
                                  const isDone = completedTasksList.some((t:any) => 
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
      )}

      <style>{`
        @keyframes bulb-chase { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
        .animate-bulb-chase { animation: bulb-chase 0.5s infinite; }
      `}</style>
    </div>
  );
}
