import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Droplets, Sparkles, Star } from 'lucide-react';
import { products, reviewsData } from '../data/mockData';
import ProductCard from '../components/ui/ProductCard';

const Home = () => {
  const bestsellers = products.filter(p => p.bestseller).slice(0, 6);

  const categories = [
    { name: 'Light/Everyday', image: '/images/aura.png' },
    { name: 'Heavy/Evening', image: '/images/midnight-silk.png' },
    { name: 'Fresh/Green', image: '/images/dawn-dew.png' },
    { name: 'Rosy/Jasmine', image: '/images/eternal-bloom.png' }
  ];

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/combined.png"
            alt="Luxury Perfumes"
            className="w-full h-full object-cover object-top opacity-100 animate-fade-in"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto animate-slide-up">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-heading text-cream tracking-wider mb-6">Wear Your Story</h1>
          <p className="text-lg md:text-xl text-cream/90 font-light mb-10 max-w-2xl mx-auto tracking-wide">
            Premium Indian Perfumery, Crafted for the Bold. Experience the luxury of pure ingredients and master craftsmanship.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link to="/collections" className="btn-primary">Explore Collection</Link>
            <Link to="/shop" className="btn-secondary text-cream border-cream hover:bg-cream hover:text-black">Shop Now</Link>
          </div>
        </div>
      </section>

      {/* Marquee Strip */}
      <div className="bg-gold text-black py-4 overflow-hidden border-y border-white/10">
        <div className="whitespace-nowrap animate-[marquee_20s_linear_infinite] inline-block font-medium tracking-widest uppercase text-sm">
          Free Shipping Above ₹999 &nbsp; • &nbsp; COD Available &nbsp; • &nbsp; Pan-India Delivery &nbsp; • &nbsp; 100% Authentic &nbsp; • &nbsp; Luxury Gifting Available &nbsp; • &nbsp;
          Free Shipping Above ₹999 &nbsp; • &nbsp; COD Available &nbsp; • &nbsp; Pan-India Delivery &nbsp; • &nbsp; 100% Authentic &nbsp; • &nbsp; Luxury Gifting Available &nbsp; • &nbsp;
        </div>
      </div>

      {/* Featured Collections */}
      <section className="py-24 px-4 bg-black-light">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-heading text-gold mb-3">Signature Collections</h2>
              <p className="text-cream/60">Discover the essence of our master perfumers.</p>
            </div>
            <Link to="/collections" className="hidden md:block uppercase tracking-widest text-sm text-gold hover:text-cream transition-colors border-b border-gold hover:border-cream pb-1">
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat, idx) => (
              <Link to={`/shop?category=${encodeURIComponent(cat.name)}`} key={idx} className="group relative aspect-[4/5] overflow-hidden bg-black flex items-end">
                <img
                  src={cat.image}
                  alt={`${cat.name} Collection`}
                  className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-1000 group-hover:scale-110 opacity-70 group-hover:opacity-50"
                />
                <div className="relative p-8 w-full border border-white/0 group-hover:border-white/10 m-4 transition-colors">
                  <h3 className="font-heading text-xl text-cream mb-2">{cat.name}</h3>
                  <span className="text-gold text-xs uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300 inline-block translate-y-2 group-hover:translate-y-0">Explore {'>'}</span>
                </div>
              </Link>
            ))}
          </div>
          <Link to="/collections" className="mt-8 block text-center md:hidden uppercase tracking-widest text-sm text-gold">View All Collections</Link>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="py-24 px-4 bg-black">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading text-gold mb-3">Most Loved Scents</h2>
            <p className="text-cream/60 max-w-2xl mx-auto">Our highly acclaimed fragrances, renowned for their unforgettable sillage and purity.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-x-4 gap-y-12">
            {bestsellers.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Brand Story Split */}
      <section className="bg-black-light border-y border-white/5">
        <div className="flex flex-col lg:flex-row">
          <div className="lg:w-1/2 p-12 lg:p-24 flex flex-col justify-center animate-slide-up">
            <span className="text-gold text-sm tracking-widest uppercase mb-4">Our Heritage</span>
            <h2 className="text-3xl md:text-5xl font-heading leading-tight mb-8">Born in India. <br /><span className="text-white/50">Built for the World.</span></h2>
            <p className="text-cream/70 leading-relaxed mb-10 text-lg">
              Senfluve bridges the ancient traditions of Indian attar-making with modern Parisian perfumery techniques. We source only the rarest botanicals from the valleys of Kashmir to the forests of Mysore, ensuring every drop tells a story of pure luxury.
            </p>
            <Link to="/about" className="btn-secondary w-fit text-sm">Read Our Story</Link>
          </div>
          <div className="lg:w-1/2 min-h-[400px] lg:min-h-full relative overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?auto=format&fit=crop&q=80&w=1200"
              alt="Brand Heritage"
              className="absolute inset-0 w-full h-full object-cover hover:scale-105 transition-transform duration-1000"
            />
          </div>
        </div>
      </section>

      {/* How It Works & Craftsmanship */}
      <section className="py-24 px-4 bg-black overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gold/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
            {/* Steps */}
            <div>
              <h2 className="text-3xl font-heading text-gold mb-12">The Senfluve Experience</h2>
              <div className="space-y-12">
                {[
                  { title: "Choose Your Scent", desc: "Explore our curated collections of pure parfum extracts." },
                  { title: "Place Your Order", desc: "Secure checkout with complimentary luxury packaging." },
                  { title: "Delivered to Your Door", desc: "Fully insured, pan-India delivery within 3-5 business days." }
                ].map((step, i) => (
                  <div key={i} className="flex gap-6 group">
                    <div className="w-12 h-12 rounded-full border border-gold flex items-center justify-center text-gold font-heading text-xl shrink-0 group-hover:bg-gold group-hover:text-black transition-colors">
                      {i + 1}
                    </div>
                    <div>
                      <h4 className="text-xl font-medium tracking-wide mb-2">{step.title}</h4>
                      <p className="text-cream/60">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ingredients */}
            <div className="glass-card p-12">
              <h3 className="text-2xl font-heading text-cream mb-8">Purest Botanicals</h3>
              <div className="space-y-6">
                {[
                  { icon: <Droplets />, name: "Aged Himalayan Oud", desc: "Rich, deeply resinous and complex." },
                  { icon: <Leaf />, name: "Mysore Sandalwood", desc: "Creamy, smooth and eternally grounding." },
                  { icon: <Sparkles />, name: "Kashmiri Saffron", desc: "The red gold of perfumery, adding a spicy warmth." }
                ].map((ing, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border border-white/5 hover:border-gold/30 transition-colors bg-white/5">
                    <div className="text-gold">{ing.icon}</div>
                    <div>
                      <h4 className="font-medium tracking-wide">{ing.name}</h4>
                      <p className="text-xs text-cream/50 mt-1">{ing.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/about" className="uppercase tracking-widest text-gold text-xs mt-8 inline-block hover:underline underline-offset-4">Learn about our ingredients</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="py-24 px-4 bg-black-light border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading text-gold mb-3">Whispers of Luxury</h2>
            <p className="text-cream/60">What our discerning clientele says about us.</p>
          </div>

          <div className="flex overflow-x-auto pb-8 gap-6 snap-x hide-scrollbar">
            {reviewsData.map(review => (
              <div key={review.id} className="glass-card p-8 min-w-[320px] max-w-[400px] snap-center shrink-0 flex flex-col justify-between">
                <div>
                  <div className="flex text-gold mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} fill={i < review.rating ? 'currentColor' : 'none'} className={i >= review.rating ? 'opacity-30' : ''} />
                    ))}
                  </div>
                  <p className="text-cream/80 text-lg leading-relaxed italic mb-8">"{review.text}"</p>
                </div>
                <div className="flex items-center gap-4 border-t border-white/10 pt-6">
                  {review.image ? (
                    <img src={review.image} alt={review.name} className="w-12 h-12 rounded-full object-cover border border-white/20" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center text-gold font-heading">{review.name.charAt(0)}</div>
                  )}
                  <div>
                    <h5 className="font-medium tracking-wide">{review.name}</h5>
                    <p className="text-xs text-cream/50">{review.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>



    </div>
  );
};

export default Home;
