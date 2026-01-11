import { Instagram, Facebook } from 'lucide-react';

interface FooterProps {
  socials?: any;
}

export default function Footer({ socials }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full py-8 px-6 border-t border-white/10 bg-black/40 backdrop-blur-xl shrink-0">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Left Side: Copyright & Tagline */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2">
          <div>
            <span className="text-xl font-black bg-gradient-to-r from-pink-400 via-orange-400 to-yellow-400 bg-clip-text text-transparent tracking-tight">
              StudentPreneur
            </span>
          </div>
          <p className="text-sm text-gray-400 font-medium">
            © {currentYear} All rights reserved.
          </p>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest">
            Empowering the next generation
          </p>
        </div>

        {/* Middle: Links */}
        <div className="flex items-center gap-6 text-sm font-medium text-gray-400">
          <a href="#" className="hover:text-white transition-colors">About</a>
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Terms</a>
          <a href="#" className="hover:text-white transition-colors">Contact</a>
        </div>

        {/* Right Side: Social Icons */}
        <div className="flex items-center gap-4">
          {/* X (Twitter) */}
          <a href={socials?.socialX || '#'} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          {/* Instagram */}
          <a href={socials?.socialInstagram || '#'} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-pink-500 hover:bg-pink-500/10 transition-all">
            <Instagram className="w-5 h-5" />
          </a>

          {/* Facebook */}
          <a href={socials?.socialFacebook || '#'} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-500/10 transition-all">
            <Facebook className="w-5 h-5" />
          </a>

          {/* TikTok */}
          <a href={socials?.socialTiktok || '#'} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white hover:bg-black transition-all">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}