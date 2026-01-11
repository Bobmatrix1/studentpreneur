import { Users, Radio, Gift, MessageCircle, Shield, LogOut } from 'lucide-react';
import { Button } from './ui/button';

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isAdmin: boolean;
  onSignOut: () => void;
}

export default function Navigation({ activeTab, onTabChange, isAdmin, onSignOut }: NavigationProps) {
  const navItems = [
    { id: 'contestants', icon: Users, label: 'Vote' },
    { id: 'live', icon: Radio, label: 'Live' },
    { id: 'spin', icon: Gift, label: 'Spin' },
    { id: 'chat', icon: MessageCircle, label: 'Chat' },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  return (
    <div className="bg-gray-900/95 border-t border-gray-800 backdrop-blur-sm">
      <div className="flex items-center justify-around px-2 py-2 max-w-2xl mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all ${
                isActive
                  ? 'text-pink-500 bg-pink-500/10'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'animate-bounce' : ''}`} />
              <span className="text-xs">{item.label}</span>
            </button>
          );
        })}

        <button
          onClick={onSignOut}
          className="flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all text-red-400 hover:text-red-300 hover:bg-red-500/10"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-xs">Exit</span>
        </button>
      </div>
    </div>
  );
}
