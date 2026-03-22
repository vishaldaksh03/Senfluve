import React, { useEffect } from 'react';
import { Leaf, Droplets } from 'lucide-react';

const About = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-black text-cream min-h-screen">
      
      {/* Editorial Hero */}
      <section className="relative h-[80vh] min-h-[500px] flex items-center justify-center">
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&q=80&w=1920" 
            alt="Senfluve Heritage" 
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/50"></div>
        </div>
        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto animate-slide-up">
          <span className="text-gold text-xs uppercase tracking-widest font-bold mb-4 block">Our Heritage</span>
          <h1 className="text-5xl md:text-7xl font-heading mb-6 tracking-wide">Born in India.<br/>Built for the World.</h1>
        </div>
      </section>

      {/* Founder Note */}
      <section className="py-24 px-4 bg-black">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="lg:w-1/2 relative">
            <div className="aspect-[3/4] max-w-md mx-auto relative border p-4 border-white/10">
              <img 
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=800" 
                alt="Founder" 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
              />
            </div>
          </div>
          <div className="lg:w-1/2 text-center lg:text-left">
            <h2 className="text-3xl font-heading text-gold mb-8">A Note from the Founder</h2>
            <p className="text-cream/80 text-lg leading-relaxed mb-6 font-light">
              "India has an unparalleled olfactory heritage that spans millennia. Yet, modern luxury perfumery has largely looked West. I founded Senfluve with a singular vision: to revive the ancient Indian art of attar-making, elevate it with contemporary Parisian techniques, and present it to the world."
            </p>
            <p className="text-cream/80 text-lg leading-relaxed mb-8 font-light">
              "Every bottle of Senfluve is a testament to the artisans who distill our oud, the farmers who hand-pick our roses at dawn, and the uncompromising pursuit of absolute purity."
            </p>
            <div className="font-heading text-2xl text-cream tracking-widest signature-font">Arya Sen</div>
            <div className="text-xs uppercase tracking-widest text-cream/50 mt-2">Founder & Master Parfumeur</div>
          </div>
        </div>
      </section>

      {/* Craftsmanship */}
      <section className="py-24 px-4 bg-black-light border-y border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-heading text-gold mb-16">The Art of Distillation</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full border border-gold flex items-center justify-center text-gold mb-6">01</div>
              <h3 className="text-xl font-medium tracking-wide mb-3">Sourcing</h3>
              <p className="text-cream/60 text-sm leading-relaxed">We scour the Indian subcontinent for the rarest botanicals, forming direct partnerships with multi-generational farming families.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full border border-gold flex items-center justify-center text-gold mb-6">02</div>
              <h3 className="text-xl font-medium tracking-wide mb-3">Extraction</h3>
              <p className="text-cream/60 text-sm leading-relaxed">Using traditional copper degs (stills) alongside modern supercritical CO2 extraction to capture the absolute truest scent profile.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full border border-gold flex items-center justify-center text-gold mb-6">03</div>
              <h3 className="text-xl font-medium tracking-wide mb-3">Maturation</h3>
              <p className="text-cream/60 text-sm leading-relaxed">Our pure extraits are aged in darkened cellars for a minimum of 6 months, allowing the complex notes to flawlessly harmonize.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-24 px-4 bg-black">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl text-center font-heading text-cream mb-16">Our Journey</h2>
          <div className="relative border-l border-white/10 ml-4 md:ml-1/2 space-y-16">
            {[
              { year: '2015', text: 'Senfluve is born in a small atelier in Grasse, France, bridging Indian roots with French methodology.' },
              { year: '2018', text: 'Launch of our first signature scent, "Oud Royale", which sells out entirely in 48 hours.' },
              { year: '2021', text: 'Opening of the flagship Senfluve boutique in Mumbai.' },
              { year: '2025', text: 'Recognized globally as a pioneer in sustainable, ultra-premium Indian perfumery.' }
            ].map((ev, i) => (
              <div key={i} className="relative pl-12 md:pl-0 md:w-1/2 md:odd:pr-12 md:even:ml-auto md:even:pl-12">
                <div className={`absolute top-0 w-4 h-4 rounded-full bg-gold ${i % 2 === 0 ? 'md:right-[-8px]' : 'md:left-[-8px]'} left-[-8px] border-4 border-black`}></div>
                <h3 className="text-3xl font-heading text-gold mb-2">{ev.year}</h3>
                <p className="text-cream/70 text-sm">{ev.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sustainability Pledge */}
      <section className="py-24 px-4 bg-gradient-to-t from-black-light to-black border-t border-white/5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <Leaf size={48} className="text-gold mb-6" />
            <h2 className="text-4xl font-heading text-cream mb-6">Our Pledge to the Earth</h2>
            <p className="text-cream/70 leading-relaxed mb-6">
              True luxury does not come at the cost of our planet. Senfluve operates on a strict zero-compromise sustainability framework.
            </p>
            <ul className="space-y-4 text-cream/80 text-sm">
              <li className="flex items-center gap-3"><Droplets size={16} className="text-gold" /> Ethically harvested Mysore Sandalwood with replanting initiatives.</li>
              <li className="flex items-center gap-3"><Droplets size={16} className="text-gold" /> 100% recyclable glass bottles and biodegradable velvet packaging.</li>
              <li className="flex items-center gap-3"><Droplets size={16} className="text-gold" /> Cruelty-free and vegan formulations.</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400" className="w-full aspect-[3/4] object-cover mt-8" alt="Nature" />
            <img src="https://images.unsplash.com/photo-1582211594533-67b8a1610978?auto=format&fit=crop&q=80&w=400" className="w-full aspect-[3/4] object-cover" alt="Nature" />
          </div>
        </div>
      </section>

    </div>
  );
};

export default About;
