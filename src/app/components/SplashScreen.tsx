import { motion } from 'motion/react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-black via-purple-900 to-pink-900">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse"
          }}
          className="text-6xl mb-4"
        >
          🚀
        </motion.div>
        <h1 className="text-5xl font-extrabold bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent">
          StudentPreneur
        </h1>
        <p className="text-gray-300 mt-2 text-lg">The Future of Student Competition</p>
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="mt-6"
        >
          <div className="inline-block h-2 w-2 rounded-full bg-pink-500 mx-1"></div>
          <div className="inline-block h-2 w-2 rounded-full bg-orange-500 mx-1"></div>
          <div className="inline-block h-2 w-2 rounded-full bg-yellow-500 mx-1"></div>
        </motion.div>
      </motion.div>
    </div>
  );
}
