import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, ShoppingBag, Heart, User, Menu, X, ChevronRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import clsx from 'clsx';

const MegaMenu = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="absolute top-full left-0 w-full bg-black/95 backdrop-blur-md border-t border-white/10 shadow-2xl py-8 px-12 z-40" onMouseLeave={onClose}>
      <div className="max-w-7xl mx-auto grid grid-cols-4 gap-8">
        <div>
          <h3 className="text-gold font-heading text-xl mb-4">Categories</h3>
          <ul className="space-y-3 text-cream/80 text-sm">
            <li><Link to="/shop?category=Woody" className="hover:text-gold transition-colors block">Woody Collection</Link></li>
            <li><Link to="/shop?category=Floral" className="hover:text-gold transition-colors block">Floral Collection</Link></li>
            <li><Link to="/shop?category=Oriental" className="hover:text-gold transition-colors block">Oriental Nights</Link></li>
            <li><Link to="/shop?category=Fresh" className="hover:text-gold transition-colors block">Fresh Aqua</Link></li>
            <li><Link to="/shop?category=Unisex" className="hover:text-gold transition-colors block">Unisex Signature</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-gold font-heading text-xl mb-4">Featured</h3>
          <ul className="space-y-3 text-cream/80 text-sm">
            <li><Link to="/shop?sort=bestselling" className="hover:text-gold transition-colors block">Bestsellers</Link></li>
            <li><Link to="/shop?sort=new" className="hover:text-gold transition-colors block">New Arrivals</Link></li>
            <li><Link to="/shop?category=LimitedEdition" className="hover:text-gold transition-colors block">Limited Editions</Link></li>
            <li><Link to="/gifting" className="hover:text-gold transition-colors block">Gift Sets & Hampers</Link></li>
          </ul>
        </div>
        <div className="col-span-2">
          <div className="relative h-full min-h-[200px] overflow-hidden group cursor-pointer">
            <img src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=800" alt="Featured Oud" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/40 flex flex-col justify-center items-center text-center p-6 border border-white/10 m-2">
              <h4 className="font-heading text-2xl text-cream mb-2 tracking-wider">The Royal Oud Collection</h4>
              <Link to="/collections/oud" className="text-gold uppercase text-xs tracking-widest hover:underline underline-offset-4">Explore Now</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const location = useLocation();

  const cartTotalItems = cart.reduce((total, item) => total + item.qty, 0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMegaMenuOpen(false);
  }, [location]);

  return (
    <>
      <header className={clsx(
        "fixed top-8 w-full z-40 transition-all duration-300 border-b border-white/5",
        isScrolled ? "bg-black/90 backdrop-blur-md py-4" : "bg-black/50 backdrop-blur-sm py-5"
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          
          {/* Mobile Menu Toggle */}
          <button className="lg:hidden text-cream" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu size={24} />
          </button>

          {/* Logo */}
          <Link to="/" className="text-2xl md:text-3xl font-heading font-semibold tracking-wider text-cream flex items-center">
            SENFLUVE<span className="text-gold text-xs align-top ml-1 mt-1">®</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            <div 
              className="relative py-2"
              onMouseEnter={() => setIsMegaMenuOpen(true)}
            >
              <button className="text-sm uppercase tracking-widest text-cream hover:text-gold transition-colors font-medium">
                Shop
              </button>
            </div>
            <Link to="/collections" className="text-sm uppercase tracking-widest text-cream hover:text-gold transition-colors font-medium">Collections</Link>
            <Link to="/gifting" className="text-sm uppercase tracking-widest text-cream hover:text-gold transition-colors font-medium">Gifting</Link>
            <Link to="/about" className="text-sm uppercase tracking-widest text-cream hover:text-gold transition-colors font-medium">Our Story</Link>
          </nav>

          {/* Icons */}
          <div className="flex items-center space-x-4 md:space-x-6">
            <button className="text-cream hover:text-gold transition-colors hidden sm:block">
              <Search size={20} />
            </button>
            <Link to="/account" className="text-cream hover:text-gold transition-colors hidden sm:block">
              <User size={20} />
            </Link>
            <Link to="/account" className="text-cream hover:text-gold transition-colors relative">
              <Heart size={20} />
              {wishlist.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-gold text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link to="/cart" className="text-cream hover:text-gold transition-colors relative">
              <ShoppingBag size={20} />
              {cartTotalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-gold text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartTotalItems}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mega Menu Portal */}
        <div className="hidden lg:block">
          <MegaMenu isOpen={isMegaMenuOpen} onClose={() => setIsMegaMenuOpen(false)} />
        </div>
      </header>

      {/* Mobile Menu Sidebar */}
      <div className={clsx(
        "fixed inset-0 z-50 bg-black/95 backdrop-blur-xl transition-transform duration-300 lg:hidden",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex justify-between items-center border-b border-white/10">
          <span className="text-xl font-heading text-gold tracking-widest">MENU</span>
          <button onClick={() => setIsMobileMenuOpen(false)} className="text-cream"><X size={24} /></button>
        </div>
        <div className="p-6 space-y-6">
          <Link to="/shop" className="flex items-center justify-between text-lg uppercase tracking-wider border-b border-white/5 pb-4">Shop All <ChevronRight size={16} className="text-gold" /></Link>
          <Link to="/collections" className="flex items-center justify-between text-lg uppercase tracking-wider border-b border-white/5 pb-4">Collections <ChevronRight size={16} className="text-gold" /></Link>
          <Link to="/gifting" className="flex items-center justify-between text-lg uppercase tracking-wider border-b border-white/5 pb-4">Gifting <ChevronRight size={16} className="text-gold" /></Link>
          <Link to="/about" className="flex items-center justify-between text-lg uppercase tracking-wider border-b border-white/5 pb-4">Our Story <ChevronRight size={16} className="text-gold" /></Link>
        </div>
      </div>
    </>
  );
};

export default Header;
