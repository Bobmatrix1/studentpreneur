import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gift, X, Wallet, Frown, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';

interface WinPopupProps {
  prize: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function WinPopup({ prize, isOpen, onClose }: WinPopupProps) {
  const navigate = useNavigate();
  if (!isOpen || !prize) return null;

  const isGift = prize.type === 'gift' || !prize.type;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.5, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 50 }}
          className="relative w-full max-w-sm bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-2xl shadow-2xl p-6 text-center overflow-hidden"
        >
          {/* Background Glow */}
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 ${isGift ? 'bg-pink-500/20' : 'bg-gray-500/10'} rounded-full blur-[100px] pointer-events-none`} />

          <div className="relative z-10 flex flex-col items-center">
            {isGift ? (
                <div className="w-20 h-20 bg-gradient-to-tr from-pink-500 to-orange-500 rounded-full flex items-center justify-center mb-4 shadow-lg animate-bounce">
                    <Gift className="w-10 h-10 text-white" />
                </div>
            ) : (
                <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-4 shadow-lg">
                    <Frown className="w-10 h-10 text-gray-400" />
                </div>
            )}

            <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-2">
              {isGift ? 'Congratulations!' : 'Better Luck Next Time'}
            </h2>
            <p className="text-gray-400 text-sm mb-6">
                {isGift ? 'You have won:' : 'You landed on:'}
            </p>

            <div className={`bg-white/10 border ${isGift ? 'border-pink-500/30' : 'border-white/5'} rounded-xl p-4 w-full mb-6`}>
              <p className={`text-2xl font-bold uppercase ${isGift ? 'text-pink-400' : 'text-gray-400'}`}>{prize.label}</p>
            </div>

            {isGift ? (
                <>
                    <p className="text-xs text-green-400 font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Wallet className="w-4 h-4" /> Check your wallet to claim
                    </p>
                    <div className="flex flex-col gap-2 w-full">
                        <Button onClick={onClose} className="w-full bg-pink-600 hover:bg-pink-700 text-white font-black uppercase tracking-widest">
                            Awesome!
                        </Button>
                        <Button onClick={() => navigate('/', { state: { activeTab: 'wallet' } })} variant="ghost" className="text-xs text-gray-500 hover:text-white uppercase font-black">
                            Go to Wallet <ArrowRight className="w-3 h-3 ml-1"/>
                        </Button>
                    </div>
                </>
            ) : (
                <Button onClick={onClose} className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold uppercase tracking-widest">
                    Try Again
                </Button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}