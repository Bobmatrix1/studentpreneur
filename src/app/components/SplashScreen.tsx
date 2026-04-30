import { motion } from 'motion/react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-pink-600/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-blue-600/20 rounded-full blur-[120px] animate-pulse delay-1000" />
      
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative flex flex-col items-center"
      >
        {/* Logo Container */}
        <div className="relative mb-12">
            <motion.div
                animate={{ 
                    rotate: 360,
                    scale: [1, 1.05, 1]
                }}
                transition={{ 
                    rotate: { duration: 20, repeat: Infinity, ease: "linear" },
                    scale: { duration: 4, repeat: Infinity, ease: "easeInOut" }
                }}
                className="absolute inset-0 bg-gradient-to-tr from-pink-600 via-blue-600 to-purple-600 rounded-[2.5rem] blur-2xl opacity-40"
            />
            <motion.div 
                className="relative w-32 h-32 md:w-40 md:h-40 bg-zinc-900 border border-white/10 rounded-[2.5rem] p-6 shadow-2xl flex items-center justify-center overflow-hidden"
                whileHover={{ scale: 1.05 }}
            >
                <img 
                    src="/logo.svg" 
                    alt="StudentPreneur" 
                    className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(219,39,119,0.3)]"
                />
            </motion.div>
        </div>

        {/* Text Brand */}
        <div className="text-center space-y-4">
            <motion.h1 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white"
            >
                Student<span className="text-pink-600">Preneur</span>
            </motion.h1>
            <motion.p 
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-[10px] md:text-xs font-black uppercase tracking-[0.5em] text-zinc-500"
            >
                The Ecosystem for Builders
            </motion.p>
        </div>

        {/* Loading Bar */}
        <div className="mt-16 w-48 h-1 bg-zinc-900 rounded-full overflow-hidden border border-white/5">
            <motion.div 
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
                className="w-full h-full bg-gradient-to-r from-transparent via-pink-600 to-transparent shadow-[0_0_10px_rgba(219,39,119,0.5)]"
            />
        </div>
      </motion.div>

      {/* Bottom Footer Info */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-12 flex items-center gap-4 text-[8px] font-black text-zinc-700 uppercase tracking-widest"
      >
        <span>Secure</span>
        <div className="w-1 h-1 rounded-full bg-zinc-800" />
        <span>Decentralized</span>
        <div className="w-1 h-1 rounded-full bg-zinc-800" />
        <span>Powered by Vision</span>
      </motion.div>
    </div>
  );
}
