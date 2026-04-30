import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, X, Smartphone, Globe, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // 1. Check if already installed
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    // 2. Android/Chrome Detection
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!standalone) setIsVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // 3. iOS Detection
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(ios);
    
    // If iOS and not standalone, show prompt after a short delay
    if (ios && !standalone) {
        const hasDismissed = localStorage.getItem('pwa-prompt-dismissed');
        // The user said "show each time the page refresh if user hasn't installed", 
        // but for iOS we might want a slight delay for better UX
        setTimeout(() => setIsVisible(true), 2000);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsVisible(false);
      }
    } else if (isIOS) {
      toast.info("To install: Tap 'Share' ⬆️ and select 'Add to Home Screen' ➕", { 
        duration: 5000,
        position: 'top-center'
      });
    }
  };

  if (isStandalone || !isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-20 left-4 right-4 z-[70] md:left-auto md:right-8 md:bottom-8 md:w-80"
      >
        <div className="bg-zinc-950 border border-white/10 rounded-[2rem] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-600 via-blue-600 to-purple-600" />
          
          <button 
            onClick={() => setIsVisible(false)}
            className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 transition-colors text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center p-3 shadow-2xl">
              <img src="/logo.svg" alt="SP" className="w-full h-full object-contain" />
            </div>
            
            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase italic tracking-tight text-white">Install Ecosystem App</h3>
              <p className="text-[10px] text-zinc-500 font-bold uppercase leading-relaxed">
                Add StudentPreneur to your home screen for the full mobile experience.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full py-2">
                {[
                    { icon: Smartphone, label: "FAST" },
                    { icon: ShieldCheck, label: "SECURE" },
                    { icon: Globe, label: "OFFLINE" }
                ].map((item, i) => (
                    <div key={i} className="flex flex-col items-center gap-1 opacity-40">
                        <item.icon className="w-3 h-3 text-white" />
                        <span className="text-[7px] font-black text-white">{item.label}</span>
                    </div>
                ))}
            </div>

            <Button 
                onClick={handleInstall}
                className="w-full h-12 bg-white text-black hover:bg-zinc-200 font-black uppercase tracking-widest rounded-xl text-xs"
            >
                <Download className="w-4 h-4 mr-2" />
                Install Now
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
