import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';

interface SuccessModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  buttonText: string;
  onConfirm: () => void;
}

export default function SuccessModal({ isOpen, title, message, buttonText, onConfirm }: SuccessModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative bg-gray-900 border border-green-500/20 p-8 rounded-[2rem] max-w-sm w-full text-center shadow-2xl overflow-hidden"
        >
          {/* Glow Effect */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-green-500/10 rounded-full blur-[80px]" />
          
          <div className="relative z-10">
            <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/20">
                <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
            
            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-2">
                {title}
            </h3>
            <p className="text-gray-400 text-sm mb-8 leading-relaxed">
                {message}
            </p>
            
            <Button 
                onClick={onConfirm} 
                className="w-full h-14 bg-green-600 hover:bg-green-700 text-white font-black uppercase tracking-widest shadow-lg shadow-green-600/20 transition-all active:scale-95"
            >
                {buttonText}
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
