import { useState } from 'react';
import { motion } from 'motion/react';
import { User, Trophy } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { toast } from 'sonner';

interface ChoicePageProps {
  user: any;
}

export default function ChoicePage({ user }: ChoicePageProps) {
  const [loading, setLoading] = useState(false);

  const handleChoice = async (role: 'voter' | 'contestant_pending') => {
    setLoading(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        role: role
      });
      // The parent App component will detect the role change and redirect
    } catch (error) {
      console.error("Error setting role:", error);
      toast.error("Failed to save choice");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-black via-purple-950 to-black p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-6xl font-extrabold bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-4">
            Choose Your Path
          </h1>
          <p className="text-xl text-gray-400">How will you participate in StudentPreneur?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Voter Card */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="h-full bg-gray-900/50 border-gray-800 hover:border-pink-500/50 transition-all cursor-pointer group"
              onClick={() => !loading && handleChoice('voter')}
            >
              <div className="p-8 flex flex-col items-center text-center h-full">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <User className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Voter</h2>
                <p className="text-gray-400 mb-8 flex-1">
                  Browse contestants, watch live pitches, and cast your votes to help decide the next big student entrepreneur.
                </p>
                <Button 
                  disabled={loading}
                  className="w-full bg-pink-600 hover:bg-pink-700 text-lg py-6"
                >
                  Join as Voter
                </Button>
              </div>
            </Card>
          </motion.div>

          {/* Contestant Card */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="h-full bg-gray-900/50 border-gray-800 hover:border-orange-500/50 transition-all cursor-pointer group"
              onClick={() => !loading && handleChoice('contestant_pending')}
            >
              <div className="p-8 flex flex-col items-center text-center h-full">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-orange-500 to-yellow-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Trophy className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Contestant</h2>
                <p className="text-gray-400 mb-8 flex-1">
                  Showcase your business idea, compete in live challenges, and win prizes and funding for your startup.
                </p>
                <Button 
                  disabled={loading}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-lg py-6"
                >
                  Register as Contestant
                </Button>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
