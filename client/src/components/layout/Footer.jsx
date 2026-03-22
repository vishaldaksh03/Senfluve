import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Youtube, Droplets, ShieldCheck, Truck, RefreshCcw } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-black-light border-t border-white/5 pt-16 pb-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Trust Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16 pb-16 border-b border-white/5 text-center">
          <div className="flex flex-col items-center">
            <Droplets className="text-gold mb-3" size={32} />
            <h4 className="text-sm font-semibold tracking-wide uppercase">Pure Ingredients</h4>
            <p className="text-xs text-cream/60 mt-2">Ethically sourced from India</p>
          </div>
          <div className="flex flex-col items-center">
            <ShieldCheck className="text-gold mb-3" size={32} />
            <h4 className="text-sm font-semibold tracking-wide uppercase">100% Authentic</h4>
            <p className="text-xs text-cream/60 mt-2">Direct from the perfumery</p>
          </div>
          <div className="flex flex-col items-center">
            <Truck className="text-gold mb-3" size={32} />
            <h4 className="text-sm font-semibold tracking-wide uppercase">Free Shipping</h4>
            <p className="text-xs text-cream/60 mt-2">On orders above ₹999</p>
          </div>
          <div className="flex flex-col items-center">
            <RefreshCcw className="text-gold mb-3" size={32} />
            <h4 className="text-sm font-semibold tracking-wide uppercase">Easy Returns</h4>
            <p className="text-xs text-cream/60 mt-2">7-day hassle-free policy</p>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <h3 className="text-2xl font-heading font-semibold text-cream tracking-wide">SENFLUVE</h3>
            <p className="text-sm text-cream/70 leading-relaxed pr-4">
              Premium Indian Perfumery, Crafted for the Bold. Experience the luxury of scents born in India, built for the world.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 rounded-full border border-white/20 flex flex-center items-center justify-center text-cream hover:border-gold hover:text-gold transition-all">
                <Instagram size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-white/20 flex flex-center items-center justify-center text-cream hover:border-gold hover:text-gold transition-all">
                <Facebook size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-white/20 flex flex-center items-center justify-center text-cream hover:border-gold hover:text-gold transition-all">
                <Youtube size={18} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-gold text-sm font-bold uppercase tracking-widest mb-6">Shop</h4>
            <ul className="space-y-4 text-sm text-cream/70">
              <li><Link to="/shop" className="hover:text-cream transition-colors">All Products</Link></li>
              <li><Link to="/shop?sort=bestselling" className="hover:text-cream transition-colors">Bestsellers</Link></li>
              <li><Link to="/collections" className="hover:text-cream transition-colors">Collections</Link></li>
              <li><Link to="/gifting" className="hover:text-cream transition-colors">Corporate Gifting</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-gold text-sm font-bold uppercase tracking-widest mb-6">Support</h4>
            <ul className="space-y-4 text-sm text-cream/70">
              <li><Link to="/contact" className="hover:text-cream transition-colors">Contact Us</Link></li>
              <li><Link to="/contact" className="hover:text-cream transition-colors">FAQs</Link></li>
              <li><Link to="/track-order" className="hover:text-cream transition-colors">Track Order</Link></li>
              <li><Link to="/privacy" className="hover:text-cream transition-colors">Privacy Policy</Link></li>
              <li><Link to="/refund" className="hover:text-cream transition-colors">Refund Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-gold text-sm font-bold uppercase tracking-widest mb-6">Join The Club</h4>
            <p className="text-sm text-cream/70 mb-4">Subscribe to receive updates, access to exclusive deals, and more.</p>
            <form className="flex flex-col space-y-3">
              <input type="email" placeholder="Enter your email address" className="input-field" required />
              <button type="submit" className="btn-primary w-full text-center">Subscribe</button>
            </form>
          </div>
        </div>

        {/* Copyright & Payments */}
        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-cream/50">&copy; {new Date().getFullYear()} Senfluve Perfumery. All Rights Reserved.</p>
          <div className="flex items-center space-x-4">
            <div className="text-xs px-2 py-1 border border-white/10 rounded text-cream/60">UPI</div>
            <div className="text-xs px-2 py-1 border border-white/10 rounded text-cream/60">VISA</div>
            <div className="text-xs px-2 py-1 border border-white/10 rounded text-cream/60">MASTERCARD</div>
            <div className="text-[10px] px-2 py-1 bg-white text-black font-bold flex items-center gap-1 rounded tracking-wide">
              <span>MADE IN INDIA</span> <span>🇮🇳</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
