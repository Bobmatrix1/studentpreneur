import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Trophy, Calendar, Users, ArrowRight, Star, Clock } from 'lucide-react';

export default function CompetitionsPage() {
  const ongoingCompetitions = [
    { id: 1, title: 'National Student Pitch Battle 2026', date: 'Ends May 30, 2026', prize: '₦5,000,000', participants: '1,200+' },
    { id: 2, title: 'Tech-Innovation Challenge', date: 'Ends June 15, 2026', prize: '₦2,000,000', participants: '450+' }
  ];

  const pastCompetitions = [
    { id: 3, title: 'Campus Founders Cup 2025', date: 'Dec 2025', winner: 'Eco-Brick Solutions', prize: '₦1,000,000' },
    { id: 4, title: 'Agro-Tech Hackathon', date: 'Oct 2025', winner: 'FarmConnect', prize: '₦500,000' }
  ];

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-black mb-4">Competitions</h1>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">Battle for funding, mentorship, and glory. Show the world what your startup can do.</p>
        </div>

        {/* Ongoing Section */}
        <section className="mb-20">
            <div className="flex items-center gap-3 mb-8">
                <div className="p-2 rounded-lg bg-pink-600">
                    <Trophy className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold">Ongoing Competitions</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
                {ongoingCompetitions.map((comp) => (
                    <div key={comp.id} className="group relative bg-zinc-900 rounded-3xl p-8 border border-white/10 overflow-hidden hover:border-pink-500/50 transition-all hover:scale-[1.02]">
                        <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Trophy className="w-24 h-24" />
                        </div>
                        <div className="relative z-10">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-600 text-[10px] font-bold uppercase tracking-widest mb-4">
                                <Star className="w-3 h-3 fill-current" /> Live Now
                            </div>
                            <h3 className="text-2xl font-black mb-4 leading-tight">{comp.title}</h3>
                            <div className="flex flex-wrap gap-6 text-sm text-gray-400 mb-8">
                                <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {comp.date}</div>
                                <div className="flex items-center gap-2"><Users className="w-4 h-4" /> {comp.participants} Participants</div>
                            </div>
                            <div className="p-4 rounded-2xl bg-black/50 border border-white/5 mb-8">
                                <div className="text-xs text-gray-500 uppercase font-bold mb-1">Grand Prize</div>
                                <div className="text-2xl font-black text-pink-500">{comp.prize}</div>
                            </div>
                            <Link to="/register">
                                <Button className="w-full h-12 bg-pink-600 hover:bg-pink-500 font-bold group">
                                    Register to Enter <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </section>

        {/* Past Section */}
        <section>
            <div className="flex items-center gap-3 mb-8">
                <div className="p-2 rounded-lg bg-zinc-800 text-gray-400">
                    <Clock className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold">Past Highlights</h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {pastCompetitions.map((comp) => (
                    <div key={comp.id} className="bg-zinc-900/50 rounded-2xl p-6 border border-white/5 opacity-80 hover:opacity-100 transition-opacity">
                        <h4 className="font-bold mb-2 truncate">{comp.title}</h4>
                        <p className="text-xs text-gray-500 mb-4">{comp.date}</p>
                        <div className="space-y-2">
                            <div className="text-xs">
                                <span className="text-gray-500">Winner:</span>
                                <div className="font-medium text-pink-500 truncate">{comp.winner}</div>
                            </div>
                            <div className="text-xs">
                                <span className="text-gray-500">Prize:</span>
                                <div className="font-medium">{comp.prize}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>

        <div className="mt-20 text-center">
            <Link to="/" className="text-gray-500 hover:text-white underline">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
