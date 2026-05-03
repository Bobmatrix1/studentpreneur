import { useState, useEffect, useMemo } from 'react';
import { collection, query, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Trophy, TrendingUp, Users, Zap, Medal, Crown, Star, UserPlus, MessageSquare, Gift } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { motion, AnimatePresence } from 'motion/react';
import VerifiedBadge from './VerifiedBadge';
import { cn } from './ui/utils';
import { Button } from './ui/button';

interface LeaderboardProps {
  user: any;
  onUserClick: (userId: string) => void;
}

export default function Leaderboard({ user, onUserClick }: LeaderboardProps) {
  const [view, setView] = useState<'contestants' | 'supporters' | 'referrers' | 'engaged' | 'gifters' | 'institutions'>('contestants');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [displayLimit, setDisplayLimit] = useState(23); // Top 3 + 20 others

  useEffect(() => {
    const q = query(collection(db, "users"));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Reset pagination when switching views
  useEffect(() => {
    setDisplayLimit(23);
  }, [view]);

  const getMetricLabel = (v: typeof view) => {
    if (v === 'referrers') return 'Referrals';
    if (v === 'engaged') return 'Interactions';
    if (v === 'gifters') return 'Gifts Sent';
    if (v === 'institutions') return 'Activity Score';
    return 'Impact Points';
  };

  const rankedData = useMemo(() => {
    if (view === 'institutions') {
      const schoolStats: Record<string, any> = {};
      users.forEach(u => {
        if (!u.institution) return;
        const school = u.institution.trim();
        if (!schoolStats[school]) {
          schoolStats[school] = { 
            id: school, 
            name: school, 
            isInstitution: true,
            impactScore: 0, 
            userCount: 0 
          };
        }
        // Score: Engagements (1pt) + Referrals (10pts) + Gifts (5pts)
        const activity = (u.engagementCountWeekly || 0) + (u.referralCountWeekly || 0) * 10 + (u.giftsSentWeekly || 0) * 5;
        schoolStats[school].impactScore += activity;
        schoolStats[school].userCount += 1;
      });
      return Object.values(schoolStats).sort((a, b) => b.impactScore - a.impactScore);
    }

    const processed = users.map(u => {
      let score = 0;
      if (view === 'referrers') {
          score = u.referralCountWeekly || 0;
      } else if (view === 'engaged') {
          score = u.engagementCountWeekly || 0;
      } else if (view === 'gifters') {
          score = u.giftsSentWeekly || 0;
      } else if (u.role === 'contestant') {
        const socialImpact = ((u.likesGiven || 0) * 1) + ((u.commentsGiven || 0) * 2) + ((u.sharesGiven || 0) * 5) + (u.echoesGiven || 0);
        const tokenImpact = (((u.spentTokens || 0) + (u.receivedTokens || 0)) / 10);
        score = ((u.votes || 0) * 10) + ((u.profileViews || 0) * 2) + tokenImpact + socialImpact;
      } else {
        const socialImpact = ((u.likesGiven || 0) * 1) + ((u.commentsGiven || 0) * 2) + ((u.sharesGiven || 0) * 5) + (u.echoesGiven || 0);
        const tokenImpact = (((u.spentTokens || 0) + (u.receivedTokens || 0)) / 10);
        score = ((u.votesCast || 0) * 5) + tokenImpact + socialImpact;
      }

      // Apply verification boost (only for impact score)
      if (u.isVerified && !['referrers', 'engaged', 'gifters'].includes(view)) {
          score = score * 1.2;
      }

      return { ...u, impactScore: Math.floor(score) };
    });

    let filtered = processed;
    if (view === 'contestants') {
        filtered = processed.filter(u => u.role === 'contestant');
    } else if (view === 'supporters') {
        filtered = processed.filter(u => u.role !== 'contestant' && u.impactScore > 0);
    } else if (view === 'referrers') {
        filtered = processed.filter(u => (u.referralCountWeekly || 0) > 0);
    } else if (view === 'engaged') {
        filtered = processed.filter(u => u.impactScore > 0);
    } else if (view === 'gifters') {
        filtered = processed.filter(u => u.impactScore > 0);
    }

    return filtered.sort((a, b) => b.impactScore - a.impactScore);
  }, [users, view]);

  const top3 = rankedData.slice(0, 3);
  const others = rankedData.slice(3, displayLimit);
  const hasMore = rankedData.length > displayLimit;
  const userRank = rankedData.findIndex(u => u.id === user.uid) + 1;
  const currentUserData = rankedData[userRank - 1];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-pink-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black no-scrollbar overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none !important; } 
        .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }
        * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
        *::-webkit-scrollbar { display: none !important; }
      `}} />
      
      <div className="p-4 sm:p-6 pb-2 space-y-6 shrink-0">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter flex items-center justify-center gap-3 text-white">
            <Trophy className="text-yellow-500 w-8 h-8 sm:w-10 sm:h-10" />
            Impact Arena
          </h1>
          <p className="text-gray-500 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em]">Where Builders & Believers Compete</p>
        </div>

        <Tabs value={view} onValueChange={(v: any) => setView(v)} className="w-full">
          <div className="overflow-x-auto no-scrollbar pb-2">
              <TabsList className="inline-flex w-max bg-zinc-900 h-10 sm:h-12 p-1 border border-white/5 rounded-xl gap-1">
                <TabsTrigger value="contestants" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Contestants</TabsTrigger>
                <TabsTrigger value="supporters" className="data-[state=active]:bg-pink-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Supporters</TabsTrigger>
                <TabsTrigger value="institutions" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Institutions</TabsTrigger>
                <TabsTrigger value="referrers" className="data-[state=active]:bg-orange-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Referrals</TabsTrigger>
                <TabsTrigger value="gifters" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Gifters</TabsTrigger>
                <TabsTrigger value="engaged" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-black uppercase text-[8px] sm:text-[10px] px-4 rounded-lg">Engaged</TabsTrigger>
              </TabsList>
          </div>
        </Tabs>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-32 no-scrollbar">
        <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none !important; } .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }`}} />
        
        {view === 'contestants' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-pink-500/10 border-pink-500/20">
                <p className="text-pink-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    🏆 0 Impact Points? Start sharing your profile! Get votes and views to climb the ranks and win weekly rewards.
                </p>
            </motion.div>
        )}

        {view === 'supporters' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-blue-500/10 border-blue-500/20">
                <p className="text-blue-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    ✨ SUPPORT BUILDERS TO GROW! <br/>
                    Vote (+5 pts) • Move Tokens (+1 pt per 10 SP) • Like (+1 pt) • Comment (+2 pts) • Share (+5 pts)
                </p>
            </motion.div>
        )}

        {view === 'institutions' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-purple-500/10 border-purple-500/20">
                <p className="text-purple-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    🏫 Which school builds the best? This ranks the most active institutions based on user engagement, referrals, and gifts this week.
                </p>
            </motion.div>
        )}

        {view === 'referrers' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-orange-500/10 border-orange-500/20">
                <p className="text-orange-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    🎁 Get 50 SP for every friend who joins! The Top 3 referrers of the week win an extra 100 SP token.
                </p>
            </motion.div>
        )}

        {view === 'gifters' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-emerald-500/10 border-emerald-500/20">
                <p className="text-emerald-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    💚 Support the community! Send Power Likes and gifts to others. The Top 3 Gifters win 100 SP tokens every week.
                </p>
            </motion.div>
        )}

        {view === 'engaged' && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl border mb-6 text-center bg-blue-500/10 border-blue-500/20">
                <p className="text-blue-500 text-[9px] font-black uppercase tracking-widest leading-relaxed">
                    👑 BECOME A COMMUNITY LEADER! <br/>
                    Like (+1 pt) • Comment (+2 pts) • Share (+5 pts) • Gift (+1 pt per 10 SP)
                </p>
            </motion.div>
        )}

        {/* Podium */}
        {top3.length > 0 ? (
          <div className="flex justify-center items-end gap-2 sm:gap-8 mt-12 mb-16 h-64">
            {/* 2nd Place */}
            {top3[1] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col items-center flex-1 max-w-[100px] sm:max-w-[120px] cursor-pointer"
                onClick={() => !top3[1].isInstitution && onUserClick(top3[1].id)}
              >
                <div className="relative mb-2">
                  <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full border-4 border-zinc-400 overflow-hidden bg-zinc-800 flex items-center justify-center">
                    {top3[1].isInstitution ? <Lucide.Building2 className="w-8 h-8 text-zinc-400" /> : (top3[1].profileUrl ? <img src={top3[1].profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xl">🥈</div>)}
                  </div>
                  <div className="absolute -bottom-2 -right-1 bg-zinc-400 text-black font-black text-[10px] px-2 py-0.5 rounded-full">#2</div>
                </div>
                <div className="text-center w-full">
                    <p className="text-white font-bold text-[10px] sm:text-xs truncate mb-1">{top3[1].isInstitution ? top3[1].name : (top3[1].nickname || top3[1].name)}</p>
                    <p className="text-zinc-400 font-black text-[9px]">{top3[1].impactScore} {getMetricLabel(view).toUpperCase()}</p>
                </div>
                <div className="w-full h-20 sm:h-24 bg-gradient-to-t from-zinc-800 to-zinc-600 rounded-t-xl mt-2 flex items-center justify-center shadow-[0_0_20px_rgba(113,113,122,0.2)]">
                    <Medal className="text-zinc-300 w-6 h-6 sm:w-8 sm:h-8 opacity-20" />
                </div>
              </motion.div>
            )}

            {/* 1st Place */}
            {top3[0] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center flex-1 max-w-[120px] sm:max-w-[140px] z-10 cursor-pointer"
                onClick={() => !top3[0].isInstitution && onUserClick(top3[0].id)}
              >
                <motion.div 
                    animate={{ rotate: [0, -5, 5, 0] }}
                    transition={{ repeat: Infinity, duration: 4 }}
                    className="relative mb-3"
                >
                  <Crown className="absolute -top-6 sm:-top-8 left-1/2 -translate-x-1/2 w-8 h-8 sm:w-10 sm:h-10 text-yellow-500 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                  <div className="w-18 h-18 sm:w-24 sm:h-24 rounded-full border-4 border-yellow-500 overflow-hidden bg-zinc-800 shadow-[0_0_30px_rgba(234,179,8,0.3)] flex items-center justify-center">
                    {top3[0].isInstitution ? <Lucide.Building2 className="w-10 h-10 text-yellow-500" /> : (top3[0].profileUrl ? <img src={top3[0].profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-2xl sm:text-3xl">🥇</div>)}
                  </div>
                  <div className="absolute -bottom-2 -right-1 bg-yellow-500 text-black font-black text-xs px-3 py-0.5 rounded-full shadow-lg">#1</div>
                </motion.div>
                <div className="text-center w-full">
                    <div className="flex items-center justify-center gap-1 mb-1">
                        <p className="text-white font-black text-xs sm:text-sm truncate">{top3[0].isInstitution ? top3[0].name : (top3[0].nickname || top3[0].name)}</p>
                        {!top3[0].isInstitution && <VerifiedBadge user={top3[0]} size={14} />}
                    </div>
                    <p className="text-yellow-500 font-black text-[10px] sm:text-xs">{top3[0].impactScore} {getMetricLabel(view).toUpperCase()}</p>
                </div>
                <div className="w-full h-28 sm:h-32 bg-gradient-to-t from-yellow-700 to-yellow-500 rounded-t-xl mt-2 flex items-center justify-center shadow-[0_0_40px_rgba(234,179,8,0.3)]">
                    <Trophy className="text-yellow-200 w-8 h-8 sm:w-10 sm:h-10 opacity-20" />
                </div>
              </motion.div>
            )}

            {/* 3rd Place */}
            {top3[2] && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col items-center flex-1 max-w-[100px] sm:max-w-[120px] cursor-pointer"
                onClick={() => !top3[2].isInstitution && onUserClick(top3[2].id)}
              >
                <div className="relative mb-2">
                  <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full border-4 border-orange-700/50 overflow-hidden bg-zinc-800 flex items-center justify-center">
                    {top3[2].isInstitution ? <Lucide.Building2 className="w-8 h-8 text-orange-700" /> : (top3[2].profileUrl ? <img src={top3[2].profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xl">🥉</div>)}
                  </div>
                  <div className="absolute -bottom-2 -right-1 bg-orange-700 text-white font-black text-[10px] px-2 py-0.5 rounded-full">#3</div>
                </div>
                <div className="text-center w-full">
                    <p className="text-white font-bold text-[10px] sm:text-xs truncate mb-1">{top3[2].isInstitution ? top3[2].name : (top3[2].nickname || top3[2].name)}</p>
                    <p className="text-orange-700 font-black text-[9px]">{top3[2].impactScore} {getMetricLabel(view).toUpperCase()}</p>
                </div>
                <div className="w-full h-16 sm:h-20 bg-gradient-to-t from-orange-950 to-orange-800 rounded-t-xl mt-2 flex items-center justify-center shadow-[0_0_20px_rgba(194,65,12,0.2)]">
                    <Medal className="text-orange-400 w-6 h-6 sm:w-8 sm:h-8 opacity-20" />
                </div>
              </motion.div>
            )}
          </div>
        ) : (
          <div className="text-center py-20 opacity-40">
            <Trophy className="w-16 h-16 mx-auto mb-4 text-zinc-800" />
            <p className="font-black uppercase tracking-widest text-xs">Waiting for competition data...</p>
          </div>
        )}

        {/* Others List */}
        <div className="space-y-3">
          {others.map((u, i) => (
            <motion.div
              key={u.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => !u.isInstitution && onUserClick(u.id)}
              className={cn(
                "flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer",
                u.id === user.uid ? "bg-pink-600/10 border-pink-500/50 shadow-[0_0_20px_rgba(219,39,119,0.1)]" : "bg-white/5 border-white/5 hover:bg-white/10"
              )}
            >
              <div className="flex items-center gap-4">
                <span className="text-xs font-black text-gray-600 w-5">#{i + 4}</span>
                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden border border-white/10 flex items-center justify-center">
                  {u.isInstitution ? <Lucide.Building2 className="w-5 h-5 text-gray-400" /> : (u.profileUrl ? <img src={u.profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-sm">👤</div>)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-white font-bold text-sm">{u.isInstitution ? u.name : (u.nickname || u.name)}</p>
                    {!u.isInstitution && <VerifiedBadge user={u} size={12} />}
                  </div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                    {u.isInstitution ? `${u.userCount} Active Builders` : (u.role === 'contestant' ? (u.businessType || 'Contestant') : (u.institution || 'Supporter'))}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={cn("font-black text-sm", u.id === user.uid ? "text-pink-500" : "text-white")}>{u.impactScore}</p>
                <div className="flex items-center gap-1 text-[9px] text-gray-600 font-bold uppercase justify-end">
                    {view === 'referrers' ? <UserPlus className="w-2 h-2" /> : view === 'engaged' ? <MessageSquare className="w-2 h-2" /> : view === 'gifters' ? <Gift className="w-2 h-2" /> : view === 'institutions' ? <TrendingUp className="w-2 h-2" /> : <Zap className="w-2 h-2" />} 
                    {getMetricLabel(view)}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Load More Button */}
        {hasMore && (
            <div className="mt-8 mb-12 flex justify-center">
                <Button 
                    variant="ghost" 
                    onClick={() => setDisplayLimit(prev => prev + 20)}
                    className="text-pink-500 font-black uppercase tracking-widest text-[10px] hover:bg-pink-600/10 h-10 px-8 rounded-xl border border-pink-500/20"
                >
                    Load More Rankings
                </Button>
            </div>
        )}
      </div>

      {/* Floating Personal Rank */}
      {userRank > 30 && currentUserData && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-40 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-zinc-900 border border-pink-500/50 rounded-2xl p-4 shadow-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="text-pink-500 font-black">#{userRank}</span>
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10">
                        {user.profileUrl ? <img src={user.profileUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs">👤</div>}
                    </div>
                    <div>
                        <p className="text-white font-bold text-xs uppercase tracking-widest">Your Ranking</p>
                        <p className="text-[10px] text-gray-500 font-black italic">Keep grinding for the top!</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-pink-500 font-black text-sm">{currentUserData.impactScore}</p>
                    <p className="text-[8px] text-gray-600 font-bold uppercase">{getMetricLabel(view)}</p>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
