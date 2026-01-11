import { useState, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../utils/firebase';

export default function HeroSection() {
  const [slides, setSlides] = useState<any[]>([]);
  const [emblaRef] = useEmblaCarousel({ loop: true }, [Autoplay({ delay: 5000 })]);

  useEffect(() => {
    const fetchSlides = async () => {
      try {
        const q = query(collection(db, "hero_content"), where("active", "==", true));
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        // If no data, use mock for demo
        if (data.length === 0) {
            setSlides([
                { id: '1', type: 'image', url: 'https://images.unsplash.com/photo-1531297461136-82lw9z1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80', link: '#', title: 'Empowering Students' },
                { id: '2', type: 'image', url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80', link: '#', title: 'Join the Movement' }
            ]);
        } else {
            setSlides(data);
        }
      } catch (error) {
        console.error("Failed to fetch hero slides", error);
      }
    };
    fetchSlides();
  }, []);

  if (slides.length === 0) return null;

  return (
    <div className="max-w-6xl mx-auto px-3 md:px-8 pt-6 pb-2">
      <div className="overflow-hidden rounded-2xl md:rounded-3xl border border-white/10 shadow-2xl relative group/slider" ref={emblaRef}>
        <div className="flex">
          {slides.map((slide) => (
            <div key={slide.id} className="flex-[0_0_100%] min-w-0 relative aspect-[16/9] md:aspect-[21/8]">
              <a 
                href={slide.link} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="block w-full h-full relative cursor-pointer"
              >
                {slide.type === 'video' ? (
                  <video 
                    src={slide.url} 
                    autoPlay 
                    muted 
                    loop 
                    playsInline 
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  <img 
                    src={slide.url} 
                    alt="Featured" 
                    className="w-full h-full object-cover" 
                  />
                )}
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-40" />
                
                {/* Content Overlay */}
                <div className="absolute bottom-0 left-0 p-4 md:p-8 w-full">
                    {slide.title && (
                        <h3 className="text-white font-black text-xl md:text-3xl mb-3 md:mb-5 drop-shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                            {slide.title}
                        </h3>
                    )}
                    <span className="inline-flex items-center gap-2 text-pink-400 font-bold text-xs md:text-sm uppercase tracking-widest bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-pink-500/30">
                        Tap to View
                    </span>
                </div>
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
