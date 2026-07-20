import { Instagram, Facebook, Mail, Phone, MapPin, Linkedin } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { Link } from 'react-router-dom';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [content, setContent] = useState<any>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "site_content", "main"), (doc) => {
        if (doc.exists()) setContent(doc.data());
    });
    return () => unsub();
  }, []);

  const c = content || {};

  return (
    <footer className="w-full py-20 px-6 border-t border-white/5 bg-black relative overflow-hidden shrink-0">
      {/* Background Accent */}
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-pink-600/5 rounded-full blur-[100px] -z-10" />
      
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16 md:gap-10">
            
            {/* Brand Column */}
            <div className="flex flex-col gap-6 md:col-span-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-2 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                    <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
                </div>
                <span className="text-xl font-black tracking-tighter text-white uppercase italic">
                  Student<span className="text-pink-500">Preneur</span>
                </span>
              </div>
              <p className="text-sm text-gray-500 font-medium leading-relaxed max-w-xs">
                The leading digital infrastructure for the next generation of African startup founders. Built to scale student innovation from campus to the world.
              </p>
              <div className="flex items-center gap-4">
                    {c.twitterUrl && (
                        <a href={c.twitterUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-800 transition-all">
                            <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                        </a>
                    )}
                    {c.instagramUrl && (
                        <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-500 hover:text-pink-500 hover:bg-zinc-800 transition-all">
                            <Instagram className="w-4 h-4" />
                        </a>
                    )}
                    {c.facebookUrl && (
                        <a href={c.facebookUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-500 hover:text-blue-500 hover:bg-zinc-800 transition-all">
                            <Facebook className="w-4 h-4" />
                        </a>
                    )}
                    {c.linkedinUrl && (
                        <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-500 hover:text-blue-400 hover:bg-zinc-800 transition-all">
                            <Linkedin className="w-4 h-4" />
                        </a>
                    )}
              </div>
            </div>

            {/* Links Column */}
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.3em]">Platform</h4>
              <div className="flex flex-col gap-4 text-xs font-black uppercase tracking-widest text-zinc-400">
                <a href="#about" className="hover:text-white transition-colors">Vision & Mission</a>
                <Link to="/competitions" className="hover:text-white transition-colors">Live Arena</Link>
                <Link to="/register" className="hover:text-white transition-colors">Join Ecosystem</Link>
                <Link to="/partner" className="hover:text-white transition-colors">Sponsorships</Link>
              </div>
            </div>

            {/* Legal Column */}
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.3em]">Governance</h4>
              <div className="flex flex-col gap-4 text-xs font-black uppercase tracking-widest text-zinc-400">
                <a href={c.privacyLink || "#"} className="hover:text-white transition-colors">Privacy Charter</a>
                <a href={c.tosLink || "#"} className="hover:text-white transition-colors">User Agreement</a>
                <a href={`mailto:${c.contactEmail || "hello@studentpreneur.site"}`} className="hover:text-white transition-colors">Ethical Guidelines</a>
                <Link to="/verification" className="hover:text-white transition-colors">Verification</Link>
              </div>
            </div>

            {/* Contact Column */}
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.3em]">Inquiries</h4>
              <div className="space-y-4 text-xs font-bold text-zinc-400">
                {c.contactEmail && (
                  <a href={`mailto:${c.contactEmail}`} className="flex items-center gap-3 hover:text-white transition-colors group">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Mail className="w-3.5 h-3.5 text-pink-500" />
                    </div>
                    {c.contactEmail}
                  </a>
                )}
                {c.contactPhone && (
                  <div className="flex items-center gap-3 hover:text-white transition-colors group">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Phone className="w-3.5 h-3.5 text-orange-500" />
                    </div>
                    {c.contactPhone}
                  </div>
                )}
                {(c.officeAddress || c.contactCity) && (
                  <div className="flex items-center gap-3 hover:text-white transition-colors group">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <MapPin className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <span className="leading-relaxed">
                        {c.officeAddress}{c.officeAddress && c.contactCity ? ', ' : ''}{c.contactCity}
                    </span>
                  </div>
                )}
              </div>
            </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 text-center md:text-left">
              © {currentYear} StudentPreneur Global Ecosystem. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">
                <span className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> System Online
                </span>
                <span className="flex items-center gap-2">
                    Region: West Africa
                </span>
            </div>
        </div>
      </div>
    </footer>
  );
}
