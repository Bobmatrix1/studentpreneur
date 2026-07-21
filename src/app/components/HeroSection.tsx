import { useState, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';
import { Button } from './ui/button';

const HERO_SLIDES_CACHE_KEY = 'sp_hero_slides_cache';

const getCachedSlides = () => {
  try {
    const cached = localStorage.getItem(HERO_SLIDES_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return [];
};

export default function HeroSection() {
  const [slides, setSlides] = useState<any[]>(getCachedSlides);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [Autoplay({ delay: 6000, stopOnInteraction: false })]);

  useEffect(() => {
    const fetchSlides = async () => {
      try {
        const q = query(collection(db, "hero_content"), where("active", "==", true));
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (data.length > 0) {
          setSlides(data);
          localStorage.setItem(HERO_SLIDES_CACHE_KEY, JSON.stringify(data));
        }
      } catch (error) {
        console.error("Failed to fetch hero slides", error);
      }
    };
    fetchSlides();
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaApi.on('select', onSelect);
    return () => { emblaApi.off('select', onSelect); };
  }, [emblaApi]);

  if (slides.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6 pb-6 relative">
        <div className="overflow-hidden rounded-[2rem] md:rounded-[3rem] border border-white/5 relative bg-zinc-900/40 animate-pulse aspect-[16/10] md:aspect-[21/9] lg:aspect-[21/7] flex items-end p-8">
          <div className="space-y-3 w-full max-w-lg">
            <div className="h-8 bg-white/10 rounded-xl w-3/4" />
            <div className="h-4 bg-white/5 rounded-lg w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6 pb-6 relative group/hero">
      <div className="overflow-hidden rounded-[2rem] md:rounded-[3rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative bg-zinc-950" ref={emblaRef}>
        <div className="flex">
          {slides.map((slide, index) => (
            <div key={slide.id} className="flex-[0_0_100%] min-w-0 relative aspect-[16/10] md:aspect-[21/9] lg:aspect-[21/7]">
              <div className="w-full h-full relative overflow-hidden">
                {slide.type === 'video' ? (
                  <video src={slide.url} autoPlay muted loop playsInline className="w-full h-full object-cover scale-105" />
                ) : (
                  <img 
                    src={slide.url} 
                    alt="Featured" 
                    loading="eager"
                    // @ts-ignore
                    fetchpriority="high"
                    className="w-full h-full object-cover scale-105 transition-transform duration-10000 hover:scale-110" 
                  />
                )}
                
                {/* Gradient Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                
                {/* Content Overlay */}
                <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-12 lg:p-16">
                    <AnimatePresence mode="wait">
                      {selectedIndex === index && (
                        <motion.div
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -15 }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                          className="max-w-2xl"
                        >
                            <h3 className="text-white font-black text-2xl md:text-4xl lg:text-5xl leading-tight tracking-tighter drop-shadow-2xl italic uppercase">
                                {slide.title}
                            </h3>
                        </motion.div>
                      )}
                    </AnimatePresence>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        <button 
          onClick={() => emblaApi?.scrollPrev()}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/5 flex items-center justify-center text-white opacity-0 group-hover/hero:opacity-100 transition-all hover:bg-white hover:text-black z-20 hidden md:flex"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button 
          onClick={() => emblaApi?.scrollNext()}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/5 flex items-center justify-center text-white opacity-0 group-hover/hero:opacity-100 transition-all hover:bg-white hover:text-black z-20 hidden md:flex"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Progress Indicators */}
        <div className="absolute bottom-6 right-8 md:right-16 flex items-center gap-3 z-20">
          {slides.map((_, i) => (
            <button 
                key={i} 
                onClick={() => emblaApi?.scrollTo(i)}
                className={`transition-all duration-500 rounded-full ${selectedIndex === i ? 'w-10 h-1.5 bg-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.5)]' : 'w-2 h-1.5 bg-white/20 hover:bg-white/40'}`} 
            />
          ))}
        </div>
      </div>
    </div>
  );
}
