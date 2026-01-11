import { motion } from 'motion/react';
import { Loader2, ShieldCheck } from 'lucide-react';

interface LoadingModalProps {
  isOpen: boolean;
  title: string;
  message: string;
}

export default function LoadingModal({ isOpen, title, message }: LoadingModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative bg-gray-900 border border-blue-500/20 p-10 rounded-[2.5rem] max-w-sm w-full text-center shadow-2xl overflow-hidden"
      >
        {/* Animated Glow */}
        <motion.div 
            animate={{ 
                opacity: [0.1, 0.2, 0.1],
                scale: [1, 1.2, 1]
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute -top-24 -left-24 w-64 h-64 bg-blue-500/20 rounded-full blur-[80px]" 
        />
        
        <div className="relative z-10 flex flex-col items-center">
          <div className="relative mb-8">
              <Loader2 className="w-16 h-16 text-blue-500 animate-spin" />
              <ShieldCheck className="w-6 h-6 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          
          <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-3">
              {title}
          </h3>
          <p className="text-gray-400 text-sm leading-relaxed">
              {message}
          </p>
          
          <div className="mt-8 flex gap-1">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
