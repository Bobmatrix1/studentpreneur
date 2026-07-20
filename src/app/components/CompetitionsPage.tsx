import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Trophy, Calendar, Users, ArrowRight, Star, Clock, 
  Zap, ShieldCheck, Rocket, ChevronLeft, Globe, 
  Sparkles, TrendingUp, Medal, Target
} from 'lucide-react';
import { motion } from 'motion/react';
import Footer from './Footer';

export default function CompetitionsPage() {
  const ongoingCompetitions = [
    { 
        id: 1, 
        title: 'National Student Pitch Battle 2026', 
        date: 'Ends May 30, 2026', 
        prize: '₦5,000,000', 
        participants: '1,200+',
        category: 'Startup Battle',
        image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80'
    },
    { 
        id: 2, 
        title: 'Agri-Innovation Hackathon', 
        date: 'Ends June 15, 2026', 
        prize: '₦2,000,000', 
        participants: '450+',
        category: 'Food Security',
        image: 'https://images.unsplash.com/photo-1595841696677-6489ff3f8cd1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80'
    }
  ];

  const pastCompetitions = [
    { id: 3, title: 'Campus Founders Cup 2025', date: 'Dec 2025', winner: 'Eco-Brick Solutions', prize: '₦1,000,000' },
    { id: 4, title: 'HealthTech Sprint', date: 'Oct 2025', winner: 'LifeLine AI', prize: '₦500,000' },
    { id: 5, title: 'Edu-Tech Summit', date: 'Aug 2025', winner: 'StudyBuddy', prize: '₦750,000' },
    { id: 6, title: 'Clean Energy Hack', date: 'June 2025', winner: 'SolarGrid', prize: '₦1,200,000' }
  ];

  return (
    <div className="min-h-screen bg-black text-white selection:bg-pink-500/30 overflow-x-hidden">
      {/* Navigation Padding */}
      <div className="pt-24 pb-20 px-4">
        
        {/* Back to Home */}
        <Link to="/" className="fixed top-8 left-8 z-50 flex items-center gap-2 text-gray-500 hover:text-white transition-all group font-black uppercase text-[10px] tracking-widest">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/20 transition-all shadow-2xl">
                <ChevronLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
            </div>
            <span className="opacity-0 group-hover:opacity-100 transition-opacity">Return to System</span>
        </Link>

        <div className="max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="text-center mb-32 relative">
              <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-96 h-96 bg-pink-600/10 rounded-full blur-[120px] -z-10" />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-zinc-900/50 border border-white/10 text-pink-500 text-xs font-black uppercase tracking-[0.3em] mb-10 shadow-2xl"
              >
                <Trophy className="w-4 h-4" />
                <span>Global Arena</span>
              </motion.div>
              
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter mb-8 leading-[0.85]"
              >
                Battle for <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500">The Future.</span>
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-gray-500 text-xl font-bold uppercase tracking-widest max-w-2xl mx-auto leading-relaxed"
              >
                Show the world what your startup can do. Compete for high-stakes funding, elite mentorship, and ecosystem glory.
              </motion.p>
          </div>

          {/* Ongoing Section */}
          <section className="mb-40">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 px-4">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-pink-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(219,39,119,0.5)] rotate-12">
                            <Zap className="w-6 h-6" />
                        </div>
                        <h2 className="text-3xl font-black italic uppercase tracking-tight">Active Battles</h2>
                    </div>
                    <p className="text-zinc-600 font-bold uppercase text-[10px] tracking-[0.4em] ml-1">Season 01: The Emergence</p>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-500 font-black uppercase text-[10px] tracking-widest bg-emerald-500/5 px-4 py-2 rounded-full border border-emerald-500/10">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Now
                  </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-12">
                  {ongoingCompetitions.map((comp, i) => (
                      <motion.div 
                        key={comp.id}
                        initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="group relative bg-zinc-950 rounded-[3rem] border border-white/5 overflow-hidden transition-all duration-500 hover:border-pink-500/30 hover:shadow-[0_0_80px_rgba(219,39,119,0.1)]"
                      >
                          <div className="aspect-video relative overflow-hidden">
                              <img src={comp.image} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 grayscale-[50%] group-hover:grayscale-0" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                              <div className="absolute top-6 left-6">
                                  <Badge className="bg-pink-600 text-white font-black uppercase tracking-widest text-[10px] h-8 px-4 border-none shadow-2xl">
                                      {comp.category}
                                  </Badge>
                              </div>
                              <div className="absolute bottom-6 left-6 right-6">
                                  <h3 className="text-4xl font-black italic uppercase tracking-tighter text-white leading-tight group-hover:text-pink-500 transition-colors">
                                      {comp.title}
                                  </h3>
                              </div>
                          </div>
                          
                          <div className="p-10 space-y-8">
                              <div className="grid grid-cols-2 gap-10">
                                  <div className="space-y-2">
                                      <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-2">
                                          <Calendar className="w-3 h-3" /> Timeline
                                      </div>
                                      <div className="text-lg font-black text-white italic">{comp.date}</div>
                                  </div>
                                  <div className="space-y-2 text-right">
                                      <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-2 justify-end">
                                          <Users className="w-3 h-3" /> Participants
                                      </div>
                                      <div className="text-lg font-black text-white italic">{comp.participants}</div>
                                  </div>
                              </div>

                              <div className="p-8 rounded-[2rem] bg-white/5 border border-white/5 group-hover:bg-white/[0.07] transition-all relative overflow-hidden">
                                  <div className="absolute top-0 right-0 p-4 opacity-5">
                                      <Trophy className="w-20 h-20" />
                                  </div>
                                  <div className="relative z-10">
                                      <div className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500 mb-2">Funding Pool</div>
                                      <div className="text-5xl font-black bg-gradient-to-r from-white via-white to-pink-500 bg-clip-text text-transparent italic tracking-tighter">
                                          {comp.prize}
                                      </div>
                                  </div>
                              </div>

                              <Link to="/register" className="block">
                                  <Button className="w-full h-16 bg-white text-black hover:bg-zinc-200 font-black uppercase tracking-widest text-xs rounded-2xl group/btn shadow-2xl">
                                      ENTER THE ARENA <ArrowRight className="ml-3 w-5 h-5 group-hover/btn:translate-x-2 transition-transform" />
                                  </Button>
                              </Link>
                          </div>
                      </motion.div>
                  ))}
              </div>
          </section>

          {/* Past Highlights Redesigned */}
          <section className="mb-40">
              <div className="text-center mb-20">
                  <div className="inline-flex items-center gap-3 mb-6">
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                      <h2 className="text-2xl font-black italic uppercase tracking-widest text-zinc-500">Hall of Fame</h2>
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                  </div>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {pastCompetitions.map((comp) => (
                      <div key={comp.id} className="bg-zinc-950/50 rounded-3xl p-8 border border-white/5 group hover:bg-zinc-900 transition-all duration-500 hover:-translate-y-2">
                          <div className="flex justify-between items-start mb-6">
                              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center text-zinc-600 group-hover:text-pink-500 group-hover:border-pink-500/20 transition-all">
                                  <Medal className="w-6 h-6" />
                              </div>
                              <span className="text-[10px] font-black text-zinc-700 uppercase tracking-widest">{comp.date}</span>
                          </div>
                          <h4 className="font-black italic uppercase tracking-tighter text-lg text-white mb-6 group-hover:text-pink-500 transition-colors leading-tight">{comp.title}</h4>
                          <div className="space-y-6 pt-6 border-t border-white/5">
                              <div>
                                  <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-1">Champion</div>
                                  <div className="text-sm font-black text-white uppercase italic">{comp.winner}</div>
                              </div>
                              <div>
                                  <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-1">Impact Award</div>
                                  <div className="text-sm font-black text-pink-500 italic">{comp.prize}</div>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          </section>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 border-y border-white/5 py-20 mb-40">
              {[
                  { label: "Total Funding", val: "₦25M+", icon: <Target className="text-pink-500" /> },
                  { label: "Alumni Startups", val: "85+", icon: <Rocket className="text-blue-500" /> },
                  { label: "Corporate Judges", val: "40+", icon: <ShieldCheck className="text-orange-500" /> },
                  { label: "Growth Nodes", val: "12", icon: <Globe className="text-emerald-500" /> }
              ].map((s, i) => (
                  <div key={i} className="text-center space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 mx-auto flex items-center justify-center">
                          {s.icon}
                      </div>
                      <div>
                          <div className="text-3xl font-black italic tracking-tighter">{s.val}</div>
                          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 mt-1">{s.label}</div>
                      </div>
                  </div>
              ))}
          </div>

          {/* CTA Section */}
          <section className="text-center py-20 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-pink-600/10 to-blue-600/10 rounded-[4rem] blur-3xl" />
                <div className="relative z-10 space-y-10">
                    <Sparkles className="w-12 h-12 text-yellow-500 mx-auto animate-pulse" />
                    <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-white">Your Legacy <br />Starts Here.</h2>
                    <p className="text-zinc-500 text-lg font-bold uppercase tracking-widest max-w-xl mx-auto">Don't just watch from the sidelines. Build something great and claim your spot in the arena.</p>
                    <Link to="/register">
                        <Button className="h-20 px-16 bg-white text-black hover:bg-zinc-200 text-lg font-black uppercase italic tracking-[0.2em] rounded-[2rem] shadow-2xl transition-all active:scale-95 border-b-[10px] border-zinc-300">
                            Register Now
                        </Button>
                    </Link>
                </div>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
