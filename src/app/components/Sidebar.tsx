import { Home, Users, Radio, Gift, MessageCircle, Shield, LogOut, Rocket, User, Instagram, Facebook, Download, Wallet, Store, ShieldCheck, Trophy, Bell } from 'lucide-react';
import { cn } from './ui/utils';
import { Button } from './ui/button';
import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

interface SidebarProps {
  user: any;
  activeTab: string;
  onTabChange: (tab: string) => void;
  isAdmin: boolean;
  onSignOut: () => void;
  className?: string;
  onCloseMobile?: () => void;
  socials?: any;
}

export function SidebarContent({ user, activeTab, onTabChange, isAdmin, onSignOut, className, onCloseMobile, socials }: SidebarProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      setIsStandalone(true);
    }

    // Android/Chrome Install Prompt
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // iOS Detection
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(ios);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      toast.info("To install on iOS: Tap 'Share' icon below ⬇️ and select 'Add to Home Screen' ➕", { duration: 5000 });
    }
  };

  const navItems = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'landing', icon: Home, label: 'Home' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'feed', icon: Radio, label: 'Feed' },
    { id: 'chat', icon: MessageCircle, label: 'Chat' },
    { id: 'wallet', icon: Wallet, label: 'Wallet' },
    { id: 'contestants', icon: Users, label: 'Vote' },
    { id: 'verification', icon: ShieldCheck, label: 'Get Verified' },
    { id: 'leaderboard', icon: Trophy, label: 'Leaderboard' },
    { id: 'resources', icon: Store, label: 'Resources' },
    { id: 'spin', icon: Gift, label: 'Spin' },
    { id: 'live', icon: Radio, label: 'Live' },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  return (
    <div className={cn("flex flex-col h-full bg-black/60 backdrop-blur-lg border-r border-white/10 shadow-2xl rounded-r-[2rem] overflow-hidden will-change-transform", className)}>
      {/* Logo Area for Desktop */}
      <div className="p-6 flex items-center gap-3 border-b border-white/5">
        <div className="w-10 h-10 bg-zinc-900 border border-white/10 rounded-xl flex items-center justify-center shadow-xl overflow-hidden p-1.5">
          <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
        </div>
        <span className="text-xl font-black bg-gradient-to-r from-pink-400 via-orange-400 to-yellow-400 bg-clip-text text-transparent tracking-tight">
          StudentPreneur
        </span>
      </div>

      {/* Nav Items */}
      <div className="flex-1 py-8 px-4 space-y-3 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => {
                onTabChange(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-[background-color,border-color,color,transform] duration-200 group relative overflow-hidden",
                isActive 
                  ? "bg-white/10 text-white border border-white/10 shadow-[0_0_20px_rgba(236,72,153,0.15)]" 
                  : "text-gray-400 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/5"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-gradient-to-r from-pink-600/20 to-orange-600/20"
                  initial={false}
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <Icon className={cn("w-5 h-5 transition-transform duration-200 relative z-10", isActive ? "text-pink-500 scale-110" : "text-gray-500 group-hover:text-gray-300")} />
              <span className="font-semibold relative z-10">{item.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.8)] relative z-10" />
              )}
            </button>
          );
        })}
      </div>

      {/* Socials & Footer */}
      <div className="p-4 border-t border-white/5 bg-white/[0.02] flex flex-col gap-4">
        
        {/* Download App Button */}
        {!isStandalone && (deferredPrompt || isIOS) && (
            <Button 
                onClick={handleInstallClick}
                variant="outline" 
                className="w-full border-pink-500/20 text-pink-400 hover:bg-pink-500/10 hover:text-pink-300 transition-all mb-2"
            >
                <Download className="w-4 h-4 mr-2" />
                Install App
            </Button>
        )}

        {/* Social Icons */}
        <div className="flex items-center justify-center gap-4">
           {/* X */}
           <a href={socials?.socialX || '#'} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                 <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
           </a>
           {/* Instagram */}
           <a href={socials?.socialInstagram || '#'} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-pink-500 transition-colors">
              <Instagram className="w-4 h-4" />
           </a>
           {/* Facebook */}
           <a href={socials?.socialFacebook || '#'} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-500 transition-colors">
              <Facebook className="w-4 h-4" />
           </a>
           {/* TikTok */}
           <a href={socials?.socialTiktok || '#'} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
           </a>
        </div>

        <Button
          onClick={onSignOut}
          variant="ghost"
          className="w-full justify-center gap-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl py-6"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-bold uppercase tracking-wider text-xs">Sign Out</span>
        </Button>
      </div>
    </div>
  );
}
