import { Instagram, Facebook, Mail, Phone, MapPin, Linkedin } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';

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
    <footer className="w-full py-12 px-6 border-t border-white/10 bg-black/40 backdrop-blur-xl shrink-0">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Brand Column */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 border border-white/10 rounded-lg flex items-center justify-center p-1 overflow-hidden">
                <img src="/logo.svg" alt="S" className="w-full h-full object-contain" />
            </div>
            <span className="text-xl font-black bg-gradient-to-r from-pink-400 via-orange-400 to-yellow-400 bg-clip-text text-transparent tracking-tight">
              StudentPreneur
            </span>
          </div>
          <p className="text-xs text-gray-500 font-medium leading-relaxed">
            The #1 platform for African student entrepreneurship. Bridging the gap between the classroom and the boardroom.
          </p>
          <p className="text-xs text-gray-600">
            © {currentYear} All rights reserved.
          </p>
        </div>

        {/* Links Column */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase text-white tracking-widest">Ecosystem</h4>
          <div className="flex flex-col gap-2 text-sm font-medium text-gray-400">
            <a href="#about" className="hover:text-pink-500 transition-colors">About Mission</a>
            <a href="/competitions" className="hover:text-pink-500 transition-colors">Live Arena</a>
            <a href="/register" className="hover:text-pink-500 transition-colors">Join Collective</a>
          </div>
        </div>

        {/* Legal Column */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase text-white tracking-widest">Transparency</h4>
          <div className="flex flex-col gap-2 text-sm font-medium text-gray-400">
            <a href={c.privacyLink || "#"} className="hover:text-pink-500 transition-colors">Privacy Policy</a>
            <a href={c.tosLink || "#"} className="hover:text-pink-500 transition-colors">Terms of Service</a>
            <a href={`mailto:${c.contactEmail || "hello@studentpreneur.site"}`} className="hover:text-pink-500 transition-colors">Contact Support</a>
          </div>
        </div>

        {/* Contact Column */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase text-white tracking-widest">Connect</h4>
          <div className="space-y-3 text-xs text-gray-400">
            {c.contactEmail && (
              <a href={`mailto:${c.contactEmail}`} className="flex items-center gap-2 hover:text-white transition-colors">
                <Mail className="w-3.5 h-3.5 text-pink-500" /> {c.contactEmail}
              </a>
            )}
            {c.contactPhone && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-orange-500" /> {c.contactPhone}
              </div>
            )}
            {(c.officeAddress || c.contactCity) && (
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-blue-500" /> {c.officeAddress}{c.officeAddress && c.contactCity ? ', ' : ''}{c.contactCity}
              </div>
            )}
            
            <div className="flex items-center gap-3 pt-4">
                {c.twitterUrl && (
                    <a href={c.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-white transition-all">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                    </a>
                )}
                {c.instagramUrl && (
                    <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-pink-500 transition-all">
                        <Instagram className="w-4 h-4" />
                    </a>
                )}
                {c.facebookUrl && (
                    <a href={c.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-500 transition-all">
                        <Facebook className="w-4 h-4" />
                    </a>
                )}
                {c.linkedinUrl && (
                    <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-400 transition-all">
                        <Linkedin className="w-4 h-4" />
                    </a>
                )}
                {c.tiktokUrl && (
                    <a href={c.tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-white transition-all">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                        </svg>
                    </a>
                )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}