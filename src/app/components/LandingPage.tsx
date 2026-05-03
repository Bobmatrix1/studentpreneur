import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Menu, X, ArrowRight, CheckCircle2, Users, Rocket, Building2, Trophy, BookOpen, Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, ShieldCheck, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import Footer from './Footer';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';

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
  const c = content || {
    heroBadgeText: "Empowering the next generation of African entrepreneurs",
    heroTitle_Part1: "Ignite Your",
    heroTitle_Part2: "Startup Journey",
    heroSubtitle: "The ultimate platform for student entrepreneurs to build, compete, and scale their ventures. Get resources, find partners, and win big.",
    aboutTitle: "Our Vision & Mission",
    aboutDesc: "At StudentPreneur, we envision a future where every student with a dream has the tools, network, and capital to transform it into a thriving business.",
    mission1Title: "Empowerment",
    mission1Desc: "Providing resources and training for sustainable growth.",
    mission2Title: "Competition",
    mission2Desc: "Sparking innovation through high-stakes pitching contests.",
    growthTitle: "Growth & Outlook",
    growthDesc: "We are expanding across 50+ institutions this year, connecting thousands of students with global investors and corporate partners. Our goal is to launch 1,000+ student-led startups by 2027."
  };

  return (
    <div className={`min-h-screen bg-black text-white font-sans selection:bg-pink-500/30 ${isTab ? 'pt-0' : ''}`}>
      {/* Navigation */}
      {!isTab && (
        <nav className="fixed top-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-20 items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-zinc-900 border border-white/10 rounded-lg flex items-center justify-center p-1 overflow-hidden">
                  <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
                </div>
                <span className="text-2xl font-black bg-gradient-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">
                  StudentPreneur
                </span>
              </div>

              {/* Desktop Nav */}
              <div className="hidden md:flex items-center gap-8">
                <button onClick={() => scrollToSection('about')} className="text-gray-300 hover:text-white transition-colors">About Us</button>
                <Link to="/competitions" className="text-gray-300 hover:text-white transition-colors">Competitions</Link>
                <button onClick={() => scrollToSection('how-it-works')} className="text-gray-300 hover:text-white transition-colors">How it Works</button>
                <Link to="/login">
                  <Button variant="ghost" className="text-white hover:bg-white/10">Login</Button>
                </Link>
                <Link to="/register">
                  <Button className="bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-500 hover:to-orange-500 text-white border-none px-6">
                    Join Now
                  </Button>
                </Link>
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
                  {isMenuOpen ? <X /> : <Menu />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Nav Menu */}
          {isMenuOpen && (
            <div className="md:hidden bg-black border-b border-white/10 p-4 space-y-4 animate-in slide-in-from-top duration-300">
              <button onClick={() => scrollToSection('about')} className="block w-full text-left px-4 py-2 hover:bg-white/5 rounded-lg">About Us</button>
              <Link to="/competitions" className="block px-4 py-2 hover:bg-white/5 rounded-lg">Competitions</Link>
              <button onClick={() => scrollToSection('how-it-works')} className="block w-full text-left px-4 py-2 hover:bg-white/5 rounded-lg">How it Works</button>
              <div className="pt-4 flex flex-col gap-2">
                <Link to="/login" className="w-full">
                  <Button variant="outline" className="w-full border-white/10">Login</Button>
                </Link>
                <Link to="/register" className="w-full">
                  <Button className="w-full bg-pink-600">Join Now</Button>
                </Link>
              </div>
            </div>
          )}
        </nav>
      )}

      {/* Hero Section */}
      <section className={`relative ${isTab ? 'pt-10' : 'pt-32'} pb-20 px-4 overflow-hidden`}>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-pink-900/20 to-transparent -z-10" />
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-pink-400 text-sm font-medium mb-8 animate-bounce">
            <div className="w-5 h-5 bg-zinc-900 border border-white/10 rounded-sm flex items-center justify-center overflow-hidden p-0.5">
              <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
            </div>
            <span>{c.heroBadgeText}</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            {c.heroTitle_Part1} <span className="bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent">{c.heroTitle_Part2}</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-12">
            {c.heroSubtitle}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto bg-pink-600 hover:bg-pink-500 text-white px-8 h-14 text-lg">
                Register or Login <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link to="/partner" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-white/20 hover:border-pink-500/50 hover:bg-pink-500/5 hover:text-pink-500 h-14 text-lg px-8 transition-all">
                Partner with Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-bold mb-6">{c.aboutTitle}</h2>
              <p className="text-gray-400 text-lg mb-6">
                {c.aboutDesc}
              </p>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="shrink-0 w-12 h-12 rounded-xl bg-pink-600/20 flex items-center justify-center text-pink-500">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-1">{c.mission1Title}</h3>
                    <p className="text-gray-400">{c.mission1Desc}</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="shrink-0 w-12 h-12 rounded-xl bg-orange-600/20 flex items-center justify-center text-orange-500">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-1">{c.mission2Title}</h3>
                    <p className="text-gray-400">{c.mission2Desc}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-pink-900/40 to-orange-900/40 p-8 rounded-3xl border border-white/10">
              <h3 className="text-2xl font-bold mb-4">{c.growthTitle}</h3>
              <p className="text-gray-300 leading-relaxed">
                {c.growthDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What We Do */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">What We Do</h2>
            <p className="text-gray-400">The ecosystem built specifically for the academic entrepreneur.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Building2 />, title: "Startup Incubation", desc: "We provide the infrastructure for students to test and build their MVPs." },
              { icon: <Users />, title: "Peer Networking", desc: "Connect with co-founders and early adopters within your campus and beyond." },
              { icon: <BookOpen />, title: "Resource Library", desc: "Access premium ebooks, templates, and courses to sharpen your business skills." },
              { icon: <ShieldCheck />, title: "Account Verification", desc: "Get verified for ₦1,000 to unlock prioritized posts, a blue badge, and 10% store discounts." },
              { icon: <Trophy />, title: "Impact Leaderboard", desc: "Compete for the top spot. Weekly winners get featured on this home page and win massive SP Token boosts." }
            ].map((item, i) => (
              <div key={i} className="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-pink-500/50 transition-colors group">
                <div className="w-14 h-14 rounded-xl bg-pink-600/10 flex items-center justify-center text-pink-500 mb-6 group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                <p className="text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-zinc-950 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-gray-400">Five steps to greatness.</p>
          </div>
          <div className="grid md:grid-cols-5 gap-4">
            {[
              { step: "01", title: "Register", desc: "Join as a student or partner." },
              { step: "02", title: "Build", desc: "List your venture and progress." },
              { step: "03", title: "Compete", desc: "Enter pitch battles and win votes." },
              { step: "04", title: "Grow", desc: "Access tokens, funding and mentorship." },
              { step: "05", title: "Impact", desc: "Scale your business to the world." }
            ].map((item, i) => (
              <div key={i} className="relative p-6 text-center">
                <div className="text-4xl font-black text-white/10 mb-4">{item.step}</div>
                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-24 px-4 bg-gradient-to-r from-pink-600 to-orange-600">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <div>
              <div className="text-6xl font-black mb-2">5,000+</div>
              <div className="text-white/80 font-medium">Student Entrepreneurs</div>
            </div>
            <div>
              <div className="text-6xl font-black mb-2">200+</div>
              <div className="text-white/80 font-medium">Startups Launched</div>
            </div>
            <div>
              <div className="text-6xl font-black mb-2">45+</div>
              <div className="text-white/80 font-medium">Partner Institutions</div>
            </div>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Our Partners & Sponsors</h2>
            <p className="text-gray-400">Collaborating with the best to build the future.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-12 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all">
            {/* Placeholder Partner Logos */}
            {['TechCorp', 'UnivBank', 'FutureFund', 'GlobalEdu', 'StartHub'].map((p) => (
              <div key={p} className="flex items-center gap-2">
                <Building2 className="w-8 h-8" />
                <span className="text-2xl font-bold tracking-tight">{p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
