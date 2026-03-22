import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Share2, Star, ShieldCheck, Truck, Droplets, Info } from 'lucide-react';
import { products, reviewsData } from '../data/mockData';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ui/ProductCard';
import clsx from 'clsx';

const ProductDetails = () => {
  const { id } = useParams();
  const product = products.find(p => p.id === id) || products[0];
  
  const [selectedSize, setSelectedSize] = useState(Object.keys(product.price)[0]);
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState(product.gallery[0]);
  const [pincode, setPincode] = useState('');
  const [deliveryMsg, setDeliveryMsg] = useState('');
  const [activeTab, setActiveTab] = useState('description');

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const isWished = isInWishlist(product.id);

  const recommended = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMainImage(product.gallery[0]);
    setSelectedSize(Object.keys(product.price)[0]);
    setQuantity(1);
    setDeliveryMsg('');
  }, [product]);

  const checkDelivery = (e) => {
    e.preventDefault();
    if(pincode.length === 6) {
      setDeliveryMsg('Delivery available in 3-5 business days.');
    } else {
      setDeliveryMsg('Please enter a valid 6-digit PIN code.');
    }
  };

  return (
    <div className="bg-black text-cream min-h-screen pb-24">
      {/* Breadcrumbs */}
      <div className="bg-black-light py-4 px-4 border-b border-white/5">
        <div className="max-w-7xl mx-auto flex gap-2 text-xs uppercase tracking-widest text-cream/50">
          <Link to="/" className="hover:text-gold">Home</Link>
          <span>/</span>
          <Link to={`/shop?category=${product.category}`} className="hover:text-gold">{product.category}</Link>
          <span>/</span>
          <span className="text-gold">{product.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-20">
          
          {/* Left: Gallery */}
          <div className="space-y-4">
            <div className="aspect-[4/5] bg-black-light border border-white/10 overflow-hidden relative group">
              <img 
                src={mainImage} 
                alt={product.name} 
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-125 origin-center cursor-zoom-in"
              />
              {product.isNew && <span className="absolute top-4 left-4 bg-gold text-black text-xs font-bold px-3 py-1 uppercase tracking-wider z-10">NEW</span>}
            </div>
            
            <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
              {product.gallery.map((img, idx) => (
                <button 
                  key={idx} 
                  onClick={() => setMainImage(img)}
                  className={clsx(
                    "w-24 h-24 shrink-0 border-2 overflow-hidden transition-all",
                    mainImage === img ? "border-gold" : "border-white/10 hover:border-gold/50"
                  )}
                >
                  <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Product Info */}
          <div className="flex flex-col">
            <h1 className="text-4xl lg:text-5xl font-heading text-cream tracking-wide mb-2">{product.name}</h1>
            <p className="text-cream/50 uppercase tracking-widest text-sm mb-6">{product.subtitle}</p>

            {/* Ratings & Price */}
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center text-gold">
                <Star size={16} fill="currentColor" />
                <span className="ml-1 text-sm">{product.rating}</span>
                <span className="text-cream/40 text-xs ml-2 underline">({product.reviews} reviews)</span>
              </div>
            </div>

            <div className="flex items-end gap-4 mb-8">
              <span className="text-3xl text-gold font-medium tracking-wide">₹{product.price[selectedSize]}</span>
              {product.mrp && product.mrp[selectedSize] && (
                <span className="text-cream/40 line-through text-lg mb-1">₹{product.mrp[selectedSize]}</span>
              )}
              {product.discount > 0 && (
                <span className="text-red-400 text-sm font-medium mb-1.5 ml-2 border border-red-500/20 bg-red-500/10 px-2 py-0.5 rounded-sm">
                  Save {product.discount}%
                </span>
              )}
            </div>

            {/* Selectors */}
            <div className="mb-8">
              <div className="flex justify-between items-end mb-3">
                <span className="uppercase tracking-widest text-sm text-cream/80">Select Size: <span className="text-gold">{selectedSize}</span></span>
              </div>
              <div className="flex flex-wrap gap-4">
                {Object.keys(product.price).map(size => (
                  <button 
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={clsx(
                      "px-6 py-3 border text-sm uppercase tracking-widest transition-all",
                      selectedSize === size ? "border-gold text-gold bg-gold/5" : "border-white/20 text-cream/70 hover:border-cream/80"
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <div className="flex border border-white/20 h-14 sm:w-32">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-10 flex justify-center items-center text-cream/50 hover:text-white">-</button>
                <input type="text" value={quantity} readOnly className="flex-1 bg-transparent text-center focus:outline-none" />
                <button onClick={() => setQuantity(quantity + 1)} className="w-10 flex justify-center items-center text-cream/50 hover:text-white">+</button>
              </div>
              <button 
                onClick={() => addToCart(product, selectedSize, quantity)}
                className="btn-primary flex-1 h-14"
              >
                Add To Cart
              </button>
              <button 
                onClick={() => toggleWishlist(product)}
                className={clsx(
                  "w-14 h-14 shrink-0 flex items-center justify-center border transition-all",
                  isWished ? "border-red-900/80 bg-red-900/10 text-red-500" : "border-white/20 hover:border-gold hover:text-gold"
                )}
              >
                <Heart size={20} fill={isWished ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Delivery Check */}
            <div className="bg-white/5 border border-white/10 p-4 mb-10">
              <div className="flex items-center gap-3 mb-3 text-cream/80">
                <Truck size={18} className="text-gold" />
                <span className="text-sm uppercase tracking-widest">Check Delivery</span>
              </div>
              <form onSubmit={checkDelivery} className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Enter PIN Code" 
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field bg-black py-2"
                />
                <button type="submit" className="btn-secondary py-2 px-4 whitespace-nowrap">Check</button>
              </form>
              {deliveryMsg && <p className="text-xs text-gold mt-2 font-medium">{deliveryMsg}</p>}
            </div>

            {/* Trust Badges Minimal */}
            <div className="grid grid-cols-2 gap-4 text-xs tracking-wide text-cream/70 mb-12 border-b border-white/5 pb-8">
              <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-gold"/> 100% Authentic</div>
              <div className="flex items-center gap-2"><Truck size={16} className="text-gold"/> Free Shipping {`>`} ₹999</div>
            </div>

            {/* Tabs (Description, Notes, Details) */}
            <div className="flex flex-col mt-4">
              <div className="flex gap-8 border-b border-white/10 mb-6 uppercase tracking-widest text-sm">
                <button onClick={() => setActiveTab('description')} className={clsx("pb-2 transition-colors", activeTab === 'description' ? "text-gold border-b border-gold" : "text-cream/50 hover:text-cream")}>Description</button>
                <button onClick={() => setActiveTab('pyramid')} className={clsx("pb-2 transition-colors", activeTab === 'pyramid' ? "text-gold border-b border-gold" : "text-cream/50 hover:text-cream")}>Scent Profile</button>
              </div>

              {activeTab === 'description' && (
                <div className="animate-fade-in text-cream/80 text-sm leading-relaxed space-y-4">
                  <p>{product.description}</p>
                  <div className="mt-6 pt-6 border-t border-white/5">
                    <h4 className="font-heading text-lg text-gold mb-4">Key Ingredients</h4>
                    <ul className="grid grid-cols-2 gap-3">
                      {product.ingredients.map((ing, i) => (
                        <li key={i} className="flex items-center gap-2 text-cream/70">
                          <Droplets size={14} className="text-gold" /> {ing}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'pyramid' && (
                <div className="animate-fade-in flex flex-col items-center gap-6 py-4">
                  <div className="w-full max-w-sm flex text-center">
                    <div className="w-1/3 text-xs uppercase text-cream/50">Top</div>
                    <div className="w-2/3 border-b border-white/10 pb-2 text-sm text-gold">{product.notes.top.join(', ')}</div>
                  </div>
                  <div className="w-full max-w-sm flex text-center">
                    <div className="w-1/3 text-xs uppercase text-cream/50">Heart</div>
                    <div className="w-2/3 border-b border-white/10 pb-2 text-sm text-gold">{product.notes.heart.join(', ')}</div>
                  </div>
                  <div className="w-full max-w-sm flex text-center">
                    <div className="w-1/3 text-xs uppercase text-cream/50">Base</div>
                    <div className="w-2/3 border-b border-white/10 pb-2 text-sm text-gold">{product.notes.base.join(', ')}</div>
                  </div>

                  <div className="w-full max-w-sm grid grid-cols-2 gap-8 mt-6 p-6 border border-white/5 bg-white/5">
                    <div>
                      <div className="text-xs uppercase text-cream/50 mb-2">Longevity</div>
                      <div className="flex gap-1 h-1.5 bg-black">
                        {[...Array(10)].map((_, i) => (
                          <div key={i} className={clsx("flex-1", i < product.longevity ? "bg-gold" : "bg-white/10")}></div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs uppercase text-cream/50 mb-2">Sillage</div>
                      <div className="flex gap-1 h-1.5 bg-black">
                        {[...Array(10)].map((_, i) => (
                          <div key={i} className={clsx("flex-1", i < product.sillage ? "bg-gold" : "bg-white/10")}></div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* You May Also Like */}
        {recommended.length > 0 && (
          <div className="mt-32 pt-16 border-t border-white/10">
            <h2 className="text-3xl font-heading text-center text-cream mb-12">You May Also Like</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {recommended.map(prod => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ProductDetails;
