import { Radio, Trophy, Flame } from 'lucide-react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface LiveArenaProps {
  user: any;
}

export default function LiveArena({ user }: LiveArenaProps) {
  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-red-950/20">
      <div className="max-w-6xl mx-auto p-4">
        <div className="mb-6">
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent mb-2">
            Live Arena
          </h2>
          <p className="text-gray-400">Watch livestreams and engage</p>
        </div>

        {/* Live Stream Placeholder */}
        <Card className="bg-gray-900/50 border-gray-800 p-6 mb-6">
          <div className="aspect-video bg-gradient-to-br from-red-900 to-purple-900 rounded-lg flex items-center justify-center mb-4">
            <div className="text-center">
              <Radio className="w-16 h-16 text-red-500 mx-auto mb-4 animate-pulse" />
              <h3 className="text-2xl font-bold text-white mb-2">No Live Streams</h3>
              <p className="text-gray-400">Check back soon for live events!</p>
              <Badge className="mt-4 bg-red-500/20 text-red-500 border-red-500">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse mr-2"></span>
                Waiting for Stream
              </Badge>
            </div>
          </div>
        </Card>

        {/* Leaderboard */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-gray-900/50 border-gray-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-6 h-6 text-yellow-500" />
              <h3 className="text-xl font-bold text-white">Top Voters</h3>
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((rank) => (
                <div key={rank} className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    rank === 1 ? 'bg-yellow-500 text-black' :
                    rank === 2 ? 'bg-gray-400 text-black' :
                    'bg-orange-600 text-white'
                  }`}>
                    #{rank}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">User {rank}</p>
                    <p className="text-sm text-gray-400">{1000 - (rank * 100)} votes cast</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-gray-900/50 border-gray-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-6 h-6 text-orange-500" />
              <h3 className="text-xl font-bold text-white">Trending Now</h3>
            </div>
            <div className="space-y-3">
              <div className="p-3 bg-gradient-to-r from-pink-900/30 to-purple-900/30 rounded-lg border border-pink-500/30">
                <p className="text-white font-medium mb-1">🔥 Voting Competition</p>
                <p className="text-sm text-gray-400">3.2K active voters</p>
              </div>
              <div className="p-3 bg-gradient-to-r from-orange-900/30 to-yellow-900/30 rounded-lg border border-orange-500/30">
                <p className="text-white font-medium mb-1">🎯 Challenge Event</p>
                <p className="text-sm text-gray-400">Starting soon</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}