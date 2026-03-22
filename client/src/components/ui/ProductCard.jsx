import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Eye } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import clsx from 'clsx';

const ProductCard = ({ product }) => {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const defaultSize = Object.keys(product.price)[0];
  const isWished = isInWishlist(product.id);

  return (
    <div className="group relative flex flex-col pt-4">
      {/* Badges */}
      <div className="absolute top-6 left-2 z-10 flex flex-col gap-2">
        {product.discount > 0 && (
          <span className="bg-red-900/80 text-cream text-[10px] font-bold px-2 py-1 uppercase tracking-wider">
            {product.discount}% OFF
          </span>
        )}
        {product.isNew && (
          <span className="bg-gold text-black text-[10px] font-bold px-2 py-1 uppercase tracking-wider">
            NEW
          </span>
        )}
      </div>

      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-black-light mb-4">
        <Link to={`/product/${product.id}`}>
          <img 
            src={product.image} 
            alt={product.name} 
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        </Link>
        
        {/* Hover Actions */}
        <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 bg-gradient-to-t from-black/80 to-transparent flex justify-center gap-3">
          <button 
            onClick={() => addToCart(product, defaultSize, 1)}
            className="w-10 h-10 bg-gold text-black flex items-center justify-center hover:bg-white transition-colors"
            title="Add to Cart"
          >
            <ShoppingBag size={18} />
          </button>
          <Link 
            to={`/product/${product.id}`}
            className="w-10 h-10 bg-white/10 backdrop-blur text-cream flex items-center justify-center hover:bg-gold hover:text-black transition-colors"
            title="Quick View"
          >
            <Eye size={18} />
          </Link>
          <button 
            onClick={() => toggleWishlist(product)}
            className={clsx(
              "w-10 h-10 flex items-center justify-center transition-colors backdrop-blur",
              isWished ? "bg-red-900/80 text-white" : "bg-white/10 text-cream hover:bg-red-900/80 hover:text-white"
            )}
            title="Wishlist"
          >
            <Heart size={18} fill={isWished ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-grow text-center">
        <h3 className="font-heading text-lg font-medium text-cream tracking-wide mb-1">
          <Link to={`/product/${product.id}`} className="hover:text-gold transition-colors">
            {product.name}
          </Link>
        </h3>
        <p className="text-cream/50 text-xs tracking-widest uppercase mb-3">{product.subtitle}</p>
        
        <div className="mt-auto flex items-center justify-center gap-3">
          <span className="text-gold font-medium">₹{product.price[defaultSize]}</span>
          {product.mrp && product.mrp[defaultSize] && (
            <span className="text-cream/40 line-through text-sm">₹{product.mrp[defaultSize]}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
