import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

const Collections = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const collections = [
    {
      id: "aura",
      name: "Aura",
      desc: "A luminous, clean profile created for a light, everyday scent. Perfect for any occasion.",
      category: "Light/Everyday",
      img: "/images/aura.png"
    },
    {
      id: "midnight-silk",
      name: "Midnight Silk",
      desc: "A deep, rich composition tailored for a heavy, evening scent. Bold, mysterious, and unforgettable.",
      category: "Heavy/Evening",
      img: "/images/midnight-silk.png"
    },
    {
      id: "dawn-dew",
      name: "Dawn Dew",
      desc: "An invigorating blend for your fresh/green Olivene scent. Uplifting and energizing.",
      category: "Fresh/Green",
      img: "/images/dawn-dew.png"
    },
    {
      id: "eternal-bloom",
      name: "Eternal Bloom",
      desc: "A lush, romantic bouquet for your Rosy/Jasmine scents. Feminine, elegant, and timeless.",
      category: "Rosy/Jasmine",
      img: "/images/eternal-bloom.png"
    }
  ];

  return (
    <div className="bg-black text-cream min-h-screen">
      
      {/* Editorial Hero */}
      <section className="relative h-[80vh] min-h-[500px] flex items-center justify-center">
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=1920" 
            alt="Signature Collections" 
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/50"></div>
        </div>
        <div className="relative z-10 text-center px-4 max-w-3xl mx-auto animate-slide-up">
          <span className="text-gold text-xs uppercase tracking-widest font-bold mb-4 block">The Senfluve Masterpieces</span>
          <h1 className="text-5xl md:text-7xl font-heading mb-6 tracking-wide">Signature Collections</h1>
          <p className="text-lg text-cream/80 max-w-xl mx-auto font-light leading-relaxed">
            Curated olfactory experiences crafted from the world's most precious natural ingredients. Find your signature scent.
          </p>
        </div>
      </section>

      {/* Grid Collections */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {collections.map((col, i) => (
              <Link to={`/shop?category=${encodeURIComponent(col.category)}`} key={col.id} className="group flex flex-col items-center text-center">
                <div className="w-full aspect-[4/5] bg-black-light overflow-hidden mb-8 relative border border-white/5 group-hover:border-gold/30 transition-colors">
                  <img 
                    src={col.img} 
                    alt={col.name} 
                    className="w-full h-full object-cover object-top transition-transform duration-1000 group-hover:scale-110 opacity-80 group-hover:opacity-100"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 to-transparent translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <span className="text-gold text-xs uppercase tracking-widest bg-black/50 px-3 py-1 backdrop-blur">Explore Collection</span>
                  </div>
                </div>
                <h2 className="text-3xl font-heading text-cream mb-3 group-hover:text-gold transition-colors">{col.name}</h2>
                <p className="text-cream/60 max-w-sm px-4">{col.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Seasonal Feature Editorial */}
      <section className="bg-black-light border-y border-white/5 py-24 px-4">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="lg:w-1/2 order-2 lg:order-1 flex justify-center">
            <div className="relative w-full max-w-md aspect-[3/4] border p-4 border-white/20">
              <img 
                src="https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&q=80&w=800" 
                alt="Autumn Edition" 
                className="w-full h-full object-cover filter grayscale hover:grayscale-0 transition-all duration-1000"
              />
              <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-gold text-black flex items-center justify-center rounded-full font-heading text-xl shadow-2xl rotate-12 indent-0 z-10">
                New
              </div>
            </div>
          </div>
          <div className="lg:w-1/2 order-1 lg:order-2">
            <span className="text-gold uppercase tracking-widest text-xs font-bold mb-4 block">Seasonal Spotlight</span>
            <h2 className="text-5xl md:text-6xl font-heading text-cream mb-6">The Monsoon Reserve</h2>
            <p className="text-cream/70 text-lg leading-relaxed mb-8">
              Inspired by the scent of baked Indian earth quenching its thirst with the first monsoon rain. We captured the elusive 'Mitti Attar' and blended it with wild vetiver and damp woods. Intense, petrichor-rich, and incredibly soulful.
            </p>
            <Link to="/product/p8" className="btn-primary">Discover Wild Vetiver</Link>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Collections;
