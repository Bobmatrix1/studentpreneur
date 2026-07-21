import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Menu, X, ArrowRight, CheckCircle2, Users, Rocket, Building2, 
  Trophy, BookOpen, ShieldCheck, Loader2, Star, Zap, 
  Wallet, MessageSquare, Briefcase, Globe, Sparkles, TrendingUp,
  Heart, Handshake, Users2, Lightbulb, Compass, Target
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Footer from './Footer';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { motion, AnimatePresence } from 'motion/react';
import HeroSection from './HeroSection';

export default function LandingPage({ isTab = false }: { isTab?: boolean }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [content, setContent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "site_content", "main"), (doc) => {
        if (doc.exists()) {
            setContent(doc.data());
        }
        setLoading(false);
    });
    return () => unsub();
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMenuOpen(false);
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-pink-500" /></div>;

  // Fallback defaults if content doesn't exist
  const defaultContent = {
    heroBadgeText: "Empowering the next generation of African entrepreneurs",
    heroTitle_Part1: "Ignite Your",
    heroTitle_Part2: "Startup Journey",
    heroSubtitle: "The ultimate platform for student entrepreneurs to build, compete, and scale their ventures. Get resources, find partners, and win big.",
    aboutTitle: "Our Vision & Mission",
    aboutDesc: "At StudentPreneur, we envision a future where every student with a dream has the tools, network, and capital to transform it into a thriving business. We believe that talent is everywhere, but opportunity is not—and we are here to change that.",
    mission1Title: "Human Empowerment",
    mission1Desc: "We provide mentorship and direct human-led training for sustainable growth, moving beyond just algorithms.",
    mission2Title: "Global Competition",
    mission2Desc: "Sparking innovation through real-world high-stakes pitching contests and investor networking.",
    growthTitle: "Ecosystem Growth",
    growthDesc: "We are expanding across 50+ institutions this year, connecting thousands of students with global investors and corporate partners. Our goal is to launch 1,000+ student-led startups by 2027."
  };
  const c = content ? { ...defaultContent, ...content } : defaultContent;

  return (
    <div className={`min-h-screen bg-black text-white font-sans selection:bg-pink-500/30 no-scrollbar ${isTab ? 'pt-0' : ''}`}>
      {/* Navigation */}
      {!isTab && (
        <nav className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-20 items-center">
              <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-2 shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-transform group-hover:scale-110">
                  <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
                </div>
                <span className="text-xl font-black tracking-tighter text-white">
                  STUDENT<span className="text-pink-500">PRENEUR</span>
                </span>
              </div>

              {/* Desktop Nav */}
              <div className="hidden md:flex items-center gap-8">
                <button onClick={() => scrollToSection('about')} className="text-sm font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-colors">About</button>
                <Link to="/competitions" className="text-sm font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Competitions</Link>
                <button onClick={() => scrollToSection('ecosystem')} className="text-sm font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Ecosystem</button>
                <Link to="/login">
                  <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold uppercase tracking-widest text-[10px]">Login</Button>
                </Link>
                <Link to="/register">
                  <Button className="bg-white text-black hover:bg-gray-200 font-black uppercase tracking-widest text-[10px] px-6 rounded-full shadow-lg shadow-white/10">
                    Join Now
                  </Button>
                </Link>
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-400 hover:text-white">
                  {isMenuOpen ? <X /> : <Menu />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Nav Menu */}
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="md:hidden bg-zinc-950 border-b border-white/10 overflow-hidden"
              >
                <div className="p-6 space-y-4">
                  <button onClick={() => scrollToSection('about')} className="block w-full text-left py-3 text-lg font-bold">About Us</button>
                  <Link to="/competitions" className="block py-3 text-lg font-bold border-t border-white/5">Competitions</Link>
                  <button onClick={() => scrollToSection('ecosystem')} className="block w-full text-left py-3 text-lg font-bold border-t border-white/5">Ecosystem</button>
                  <div className="pt-4 flex flex-col gap-3 border-t border-white/5">
                    <Link to="/login">
                      <Button variant="outline" className="w-full border-white/10 h-12">Login</Button>
                    </Link>
                    <Link to="/register">
                      <Button className="w-full bg-pink-600 h-12">Join Now</Button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      )}

      {/* Hero Section */}
      <section className={`relative ${isTab ? 'pt-10' : 'pt-32'} pb-32 px-4 overflow-hidden`}>
        {/* Background Accents */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-pink-600/10 rounded-full blur-[120px] -z-10 animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-[120px] -z-10 animate-pulse duration-700" />
        
        <div className="max-w-7xl mx-auto text-center relative">
          <div className="mb-12">
            <HeroSection />
          </div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-black mb-8 leading-[0.9] tracking-tighter"
          >
            {c.heroTitle_Part1} <br />
            <span className="bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent">
              {c.heroTitle_Part2}
            </span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-14 leading-relaxed font-medium"
          >
            {c.heroSubtitle}
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-lg mx-auto"
          >
            <Link to="/register" className="w-full sm:w-auto flex justify-center">
              <Button className="w-full sm:w-auto bg-white text-black hover:bg-zinc-200 px-8 py-3.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg transition-transform hover:scale-102 active:scale-98 h-auto">
                Join the Ecosystem <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link to="/competitions" className="w-full sm:w-auto flex justify-center">
              <Button className="w-full sm:w-auto bg-zinc-900 border border-white/10 hover:border-pink-500/30 hover:bg-pink-500/5 text-white px-8 py-3.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all hover:scale-102 active:scale-98 h-auto">
                <Trophy className="mr-2 w-4 h-4 text-pink-500" /> View Competitions
              </Button>
            </Link>
          </motion.div>

          {/* Logo Showcase */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-24 pt-10 border-t border-white/5 overflow-hidden w-full"
          >
            <style dangerouslySetInnerHTML={{ __html: `
              @keyframes marquee-ltr {
                0% { transform: translateX(-50%); }
                100% { transform: translateX(0%); }
              }
              .animate-marquee-ltr {
                display: flex;
                width: max-content;
                animation: marquee-ltr 25s linear infinite;
              }
              .mask-gradient {
                mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
                -webkit-mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
              }
            `}} />
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600 mb-10">Trusted by Visionaries across Nigeria</p>
            <div className="relative w-full overflow-hidden mask-gradient py-2">
              <div className="animate-marquee-ltr flex gap-12 md:gap-24 items-center">
                {['TechHub', 'FutureBank', 'EduGlobal', 'InnoVentures', 'StartupBase'].map((n, idx) => (
                  <div key={`n1-${idx}`} className="flex items-center gap-2 font-black italic text-xl text-zinc-500 shrink-0">{n}</div>
                ))}
                {['TechHub', 'FutureBank', 'EduGlobal', 'InnoVentures', 'StartupBase'].map((n, idx) => (
                  <div key={`n2-${idx}`} className="flex items-center gap-2 font-black italic text-xl text-zinc-500 shrink-0">{n}</div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Ecosystem Preview */}
      <section id="ecosystem" className="py-32 px-4 bg-zinc-950/50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-600/10 border border-pink-500/20 text-pink-500 text-[10px] font-black uppercase tracking-widest">
                <Users2 className="w-3.5 h-3.5" /> Empowering Founders
              </div>
              <h2 className="text-5xl font-black leading-tight tracking-tighter">
                A Collaborative Space <br />
                For The <span className="text-pink-500">Student Founder</span>.
              </h2>
              <p className="text-gray-500 text-lg leading-relaxed">
                StudentPreneur is built for humans, by humans. We bridge the gap between classroom theory and real-world execution through community and mentorship.
              </p>
              
              <div className="grid sm:grid-cols-2 gap-6 pt-6">
                {[
                  { icon: <Users className="text-blue-500" />, title: "Founder Network", desc: "Connect with real co-founders and build lasting startup relationships." },
                  { icon: <Handshake className="text-emerald-500" />, title: "Live Mentorship", desc: "Get direct feedback from experienced industry professionals." },
                  { icon: <Lightbulb className="text-purple-500" />, title: "Innovation Hub", desc: "Turn your ideas into prototypes with our shared resources." },
                  { icon: <Heart className="text-pink-500" />, title: "Social Impact", desc: "Build ventures that solve real problems in your community." }
                ].map((item, i) => (
                  <div key={i} className="space-y-3 p-6 rounded-[2rem] bg-black/40 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                      {item.icon}
                    </div>
                    <h4 className="font-black uppercase text-xs tracking-widest text-white">{item.title}</h4>
                    <p className="text-xs text-zinc-500 leading-relaxed font-medium">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative group">
              <div className="absolute -inset-4 bg-gradient-to-tr from-pink-600 to-orange-600 rounded-[3rem] blur-2xl opacity-10 group-hover:opacity-20 transition-opacity" />
              <div className="relative aspect-[4/5] md:aspect-video rounded-[3rem] bg-zinc-900 border border-white/10 overflow-hidden shadow-2xl flex items-center justify-center p-12 text-center">
                  <div className="space-y-6">
                    <div className="w-20 h-20 bg-pink-600 rounded-3xl mx-auto flex items-center justify-center shadow-[0_0_50px_rgba(219,39,119,0.3)]">
                        <Rocket className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-3xl font-black uppercase tracking-tighter">Experience <br />Innovation</h3>
                    <p className="text-zinc-500 text-sm max-w-xs mx-auto font-medium">Connect your institution today and join the movement of 10,000+ builders.</p>
                    <Link to="/register">
                        <Button className="mt-6 bg-white text-black hover:bg-white hover:text-black font-black uppercase text-[10px] tracking-[0.2em] px-8 h-12 rounded-full border border-transparent transition-all">Explore App</Button>
                    </Link>
                  </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features Section */}
      <section id="features" className="py-32 px-4 relative overflow-hidden bg-black border-t border-white/5">
        <div className="absolute top-1/2 left-1/4 w-[600px] h-[600px] bg-pink-600/5 rounded-full blur-[130px] -z-10 animate-pulse" />
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-sm font-black uppercase tracking-[0.4em] text-pink-500 mb-4">Core Ecosystem Features</h2>
            <p className="text-4xl md:text-5xl font-black tracking-tighter text-white italic uppercase">Built to Launch, Fund, and Scale Student Startups.</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="p-8 rounded-[2rem] bg-zinc-950/80 border border-white/5 hover:border-white/10 hover:bg-zinc-900/50 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-pink-600/10 flex items-center justify-center border border-pink-500/20 text-pink-500">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white">Smart SP Wallet</h3>
              <p className="text-xs text-zinc-500 leading-relaxed font-medium">Track your SP Tokens, make peer-to-peer transfers, and withdraw earnings directly to your bank account with fast payouts.</p>
            </div>
            
            <div className="p-8 rounded-[2rem] bg-zinc-950/80 border border-white/5 hover:border-white/10 hover:bg-zinc-900/50 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center border border-orange-500/20 text-orange-500">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white">Spin to Win Wheel</h3>
              <p className="text-xs text-zinc-500 leading-relaxed font-medium">Create your own spin wheel challenge or participate in active rounds to win weekly SP tokens, gifts, and exclusive perks.</p>
            </div>

            <div className="p-8 rounded-[2rem] bg-zinc-950/80 border border-white/5 hover:border-white/10 hover:bg-zinc-900/50 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-600/10 flex items-center justify-center border border-emerald-500/20 text-emerald-500">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white">Resource Store</h3>
              <p className="text-xs text-zinc-500 leading-relaxed font-medium">Unlock pitch deck templates, marketing toolkits, coding guidelines, and exclusive ebooks designed for young founders.</p>
            </div>

            <div className="p-8 rounded-[2rem] bg-zinc-950/80 border border-white/5 hover:border-white/10 hover:bg-zinc-900/50 transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-500/20 text-blue-500">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white">Pitch Battles</h3>
              <p className="text-xs text-zinc-500 leading-relaxed font-medium">Enter seasonal pitch battles, upload your elevator deck, receive ratings, and pitch live to top African investors for grand prizes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-32 bg-black overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-24 items-center">
            <div className="relative">
                <div className="absolute -left-20 -top-20 text-[10rem] font-black text-white/[0.02] select-none">VISION</div>
                <h2 className="text-4xl md:text-5xl font-black mb-10 tracking-tighter italic">{c.aboutTitle}</h2>
                <p className="text-zinc-500 text-lg mb-10 leading-relaxed font-medium">
                    {c.aboutDesc}
                </p>
                <div className="space-y-8">
                    <div className="flex gap-6 items-start group">
                        <div className="shrink-0 w-14 h-14 rounded-2xl bg-pink-600/10 flex items-center justify-center text-pink-500 border border-pink-500/20 group-hover:bg-pink-600 group-hover:text-white transition-all duration-500">
                            <Compass className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-black text-xl mb-2 uppercase tracking-tight text-white">{c.mission1Title}</h3>
                            <p className="text-zinc-500 text-sm leading-relaxed font-medium">{c.mission1Desc}</p>
                        </div>
                    </div>
                    <div className="flex gap-6 items-start group">
                        <div className="shrink-0 w-14 h-14 rounded-2xl bg-orange-600/10 flex items-center justify-center text-orange-500 border border-orange-500/20 group-hover:bg-orange-600 group-hover:text-white transition-all duration-500">
                            <Target className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-black text-xl mb-2 uppercase tracking-tight text-white">{c.mission2Title}</h3>
                            <p className="text-zinc-500 text-sm leading-relaxed font-medium">{c.mission2Desc}</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="relative">
                <div className="p-12 rounded-[3rem] bg-zinc-950 border border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:rotate-12 transition-transform text-white">
                        <TrendingUp className="w-40 h-40" />
                    </div>
                    <h3 className="text-3xl font-black mb-6 tracking-tighter text-white">{c.growthTitle}</h3>
                    <p className="text-zinc-500 leading-relaxed text-lg italic font-medium">
                        "{c.growthDesc}"
                    </p>
                    <div className="mt-10 pt-10 border-t border-white/5 flex gap-10">
                        <div>
                            <div className="text-3xl font-black text-white italic">50+</div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Institutions</div>
                        </div>
                        <div>
                            <div className="text-3xl font-black text-white italic">1000+</div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Startups Built</div>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Competition Section */}
      <section className="py-32 px-4 relative bg-zinc-950 overflow-hidden">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-pink-600/5 rounded-full blur-[120px] -z-10" />
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-20">
            <div className="max-w-2xl">
                <h2 className="text-5xl md:text-6xl font-black tracking-tighter italic">Competition <br />Season <span className="text-pink-600">02</span></h2>
            </div>
            <Link to="/competitions">
                <Button className="px-8 py-3.5 bg-pink-600 hover:bg-pink-500 text-white font-black uppercase tracking-widest text-xs rounded-xl group h-auto">
                    Enter the Arena <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="p-10 rounded-[3rem] bg-black/40 border border-white/5 hover:border-pink-500/30 transition-all group">
                <div className="flex justify-between items-start mb-8">
                    <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center p-3">
                        <img src="/logo.svg" className="w-full h-full object-contain" />
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600 mb-1">Status</div>
                        <div className="text-xs font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Now
                        </div>
                    </div>
                </div>
                <h3 className="text-3xl font-black mb-4 tracking-tighter group-hover:text-pink-500 transition-colors uppercase italic">National Student Pitch Battle 2026</h3>
                <p className="text-zinc-500 mb-10 font-medium">The most anticipated startup competition for higher institutions in Nigeria.</p>
                <div className="flex justify-between items-center py-6 border-y border-white/5">
                    <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600 mb-1">Grand Prize</div>
                        <div className="text-2xl font-black text-white italic">₦5,000,000</div>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] font-black uppercase tracking-widest text-zinc-600 mb-1">Participants</div>
                        <div className="text-2xl font-black text-white italic">1,200+</div>
                    </div>
                </div>
                <Link to="/register">
                    <Button className="w-full mt-10 h-12 border border-white/10 hover:border-pink-500/50 hover:bg-pink-500/5 font-black uppercase tracking-widest text-[10px] rounded-xl text-white">Register Participant</Button>
                </Link>
            </div>

            <div className="grid grid-rows-2 gap-8">
                <div className="p-8 rounded-[2.5rem] bg-black/40 border border-white/5 flex flex-col justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center text-blue-500 border border-white/5">
                            <Rocket className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-black uppercase tracking-widest text-xs text-white">Innovation Challenge</h4>
                            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Starts June 2026</p>
                        </div>
                    </div>
                    <div className="flex justify-between items-end">
                        <div className="text-2xl font-black italic text-white">₦2,000,000</div>
                        <Link to="/competitions">
                            <Button variant="ghost" className="text-zinc-500 hover:text-white p-0 h-auto font-black uppercase text-[10px] tracking-widest">Learn More</Button>
                        </Link>
                    </div>
                </div>
                <div className="p-8 rounded-[2.5rem] bg-pink-600 border border-white/10 flex flex-col justify-between shadow-2xl shadow-pink-600/20">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-white backdrop-blur-md">
                            <Users className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-black uppercase tracking-widest text-xs text-white">Join the Community</h4>
                            <p className="text-[10px] font-black text-white/50 uppercase tracking-widest">Connect with Founders</p>
                        </div>
                    </div>
                    <Link to="/register">
                         <Button className="w-full bg-white text-black hover:bg-zinc-100 font-black uppercase text-[10px] tracking-widest rounded-xl transition-colors">Apply to Join</Button>
                    </Link>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
       <section className="py-32 px-4 relative overflow-hidden">
         <div className="absolute inset-0 bg-gradient-to-r from-pink-500/5 via-transparent to-orange-500/5 blur-[120px] pointer-events-none" />
         <div className="max-w-7xl mx-auto border border-white/10 rounded-[3rem] p-12 md:p-20 bg-gradient-to-b from-zinc-950 to-black relative overflow-hidden">
           <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5" />
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 relative z-10">
             <div className="space-y-3 flex flex-col items-center justify-center p-6 hover:bg-white/[0.02] rounded-3xl transition-all duration-300">
               <div className="text-6xl md:text-7xl font-black tracking-tighter bg-gradient-to-r from-pink-500 via-red-500 to-orange-500 bg-clip-text text-transparent italic">25,000+</div>
               <div className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Active Entrepreneurs</div>
               <p className="text-xs text-zinc-600 text-center font-medium max-w-[200px]">Students building high-impact startups across the continent.</p>
             </div>
             <div className="space-y-3 flex flex-col items-center justify-center p-6 hover:bg-white/[0.02] rounded-3xl transition-all duration-300 border-y md:border-y-0 md:border-x border-white/5">
               <div className="text-6xl md:text-7xl font-black tracking-tighter bg-gradient-to-r from-orange-500 via-yellow-500 to-amber-500 bg-clip-text text-transparent italic">200+</div>
               <div className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Ventures Launched</div>
               <p className="text-xs text-zinc-600 text-center font-medium max-w-[200px]">Active student-led startups generating revenue and impact.</p>
             </div>
             <div className="space-y-3 flex flex-col items-center justify-center p-6 hover:bg-white/[0.02] rounded-3xl transition-all duration-300">
               <div className="text-6xl md:text-7xl font-black tracking-tighter bg-gradient-to-r from-yellow-500 via-emerald-500 to-teal-500 bg-clip-text text-transparent italic">45+</div>
               <div className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Partner Institutions</div>
               <p className="text-xs text-zinc-600 text-center font-medium max-w-[200px]">Higher education institutions hosting StudentPreneur chapters.</p>
             </div>
           </div>
         </div>
       </section>

      {/* Partners Section */}
       <section className="py-32 px-4 overflow-hidden bg-zinc-950/30">
         <div className="max-w-7xl mx-auto">
           <div className="text-center mb-20">
             <h2 className="text-sm font-black uppercase tracking-[0.5em] text-zinc-600 mb-6">Strategic Alliance</h2>
             <p className="text-4xl font-black tracking-tighter text-white italic uppercase">Collaborating with the <br />Future of African Tech.</p>
           </div>
           <div className="relative w-full overflow-hidden mask-gradient py-4">
             <div className="animate-marquee-ltr flex gap-12 md:gap-24 items-center">
               {['TechHub', 'FutureBank', 'EduGlobal', 'InnoVentures', 'StartupBase'].map((p, idx) => (
                 <div key={`p1-${idx}`} className="flex items-center gap-3 shrink-0">
                   <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center p-2">
                       <Building2 className="w-5 h-5 text-zinc-400" />
                   </div>
                   <span className="text-xl font-black tracking-tight text-white italic">{p}</span>
                 </div>
               ))}
               {['TechHub', 'FutureBank', 'EduGlobal', 'InnoVentures', 'StartupBase'].map((p, idx) => (
                 <div key={`p2-${idx}`} className="flex items-center gap-3 shrink-0">
                   <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center p-2">
                       <Building2 className="w-5 h-5 text-zinc-400" />
                   </div>
                   <span className="text-xl font-black tracking-tight text-white italic">{p}</span>
                 </div>
               ))}
             </div>
           </div>
         </div>
       </section>

      {/* Footer CTA */}
      <section className="py-40 px-4 text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[400px] bg-pink-600/10 rounded-full blur-[150px] -z-10" />
        <div className="max-w-4xl mx-auto space-y-10">
            <h2 className="text-5xl md:text-7xl font-black tracking-tighter leading-tight italic uppercase text-white">Ready to <span className="text-pink-600">Scale</span> Your Vision?</h2>
            <p className="text-zinc-500 text-lg md:text-xl font-medium max-w-2xl mx-auto">Join the largest ecosystem for student entrepreneurs in Nigeria and start building the future today.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6 max-w-lg mx-auto">
                <Link to="/register" className="w-full sm:w-auto flex justify-center">
                    <Button className="w-full sm:w-auto bg-white text-black hover:bg-zinc-200 font-bold uppercase tracking-wider text-xs px-8 py-3.5 h-auto rounded-xl shadow-xl transition-all active:scale-98">Create Account</Button>
                </Link>
                <Link to="/partner" className="w-full sm:w-auto flex justify-center">
                    <Button variant="outline" className="w-full sm:w-auto border-white/20 bg-transparent text-white hover:bg-white hover:text-black font-bold uppercase tracking-wider text-xs px-8 py-3.5 h-auto rounded-xl transition-all active:scale-98">Become a Partner</Button>
                </Link>
            </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
