import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Share2, ThumbsUp, Eye, Copy, Trophy } from 'lucide-react';
import { toast } from 'sonner';

interface ContestantProfileProps {
  user: any;
}

export default function ContestantProfile({ user }: ContestantProfileProps) {
  const [profile, setProfile] = useState<any>(user);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "users", user.uid), (doc) => {
      if (doc.exists()) setProfile({ ...doc.data(), uid: doc.id });
    });
    return () => unsub();
  }, [user.uid]);

  const shareLink = `${window.location.origin}/?ref=${user.uid}`;

  const copyLink = () => {
    navigator.clipboard.writeText(shareLink);
    toast.success("Link copied to clipboard!");
  };

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-b from-black to-purple-950/20 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="text-center md:text-left">
          <h2 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-2">
            My Contestant Dashboard
          </h2>
          <p className="text-gray-400">Track your performance and share your profile</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-gradient-to-br from-pink-900/20 to-purple-900/20 border-pink-500/20">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-pink-400 font-bold uppercase tracking-wider mb-1">Total Votes</p>
                <p className="text-4xl font-black text-white">{profile.votes || 0}</p>
              </div>
              <div className="p-4 bg-pink-500/10 rounded-full">
                <ThumbsUp className="w-8 h-8 text-pink-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/20">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-400 font-bold uppercase tracking-wider mb-1">Profile Views</p>
                <p className="text-4xl font-black text-white">{profile.profileViews || 0}</p>
              </div>
              <div className="p-4 bg-blue-500/10 rounded-full">
                <Eye className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Share Section */}
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-orange-500" />
              Share Your Campaign
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-400 text-sm">
              Share this link with your friends and followers. When they click it, they'll be taken directly to your card to vote!
            </p>
            
            <div className="flex gap-2">
              <div className="flex-1 bg-black/50 border border-gray-700 rounded-lg px-4 py-3 text-gray-300 font-mono text-sm truncate">
                {shareLink}
              </div>
              <Button onClick={copyLink} className="bg-orange-600 hover:bg-orange-700">
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <Button onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: `Vote for ${profile.nickname || profile.name}`,
                  text: `Vote for me in the StudentPreneur competition!`,
                  url: shareLink
                }).catch(console.error);
              } else {
                copyLink();
              }
            }} className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/10">
              <Share2 className="w-4 h-4 mr-2" />
              Share via...
            </Button>
          </CardContent>
        </Card>

        {/* Profile Preview */}
        <div>
          <h3 className="text-xl font-bold text-white mb-4">Profile Details</h3>
          <Card className="bg-gray-900/50 border-gray-800 p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-800 flex-shrink-0 border-2 border-pink-500">
                {profile.profileUrl ? (
                  <img src={profile.profileUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">👤</div>
                )}
              </div>
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-gray-500 uppercase">Full Name</label>
                    <p className="text-white font-medium">{profile.fullName || profile.name}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase">Nickname</label>
                    <p className="text-white font-medium">{profile.nickname}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase">University</label>
                    <p className="text-white font-medium">{profile.university}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase">Business</label>
                    <p className="text-white font-medium">{profile.businessType}</p>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase">Bio</label>
                  <p className="text-gray-300 italic">"{profile.bio}"</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
