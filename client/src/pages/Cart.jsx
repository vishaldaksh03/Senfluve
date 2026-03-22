import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShieldCheck, Truck, RefreshCcw, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { products } from '../data/mockData';
import ProductCard from '../components/ui/ProductCard';
import { useUser } from '../context/UserContext';

const Cart = () => {
  const { cart, removeFromCart, updateQuantity, applyCoupon, coupon, subtotal, discountAmount, delivery, gst, total } = useCart();
  const [couponInput, setCouponInput] = useState(coupon.code || '');
  const [couponError, setCouponError] = useState('');
  const navigate = useNavigate();
  const { user } = useUser();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!user) {
      navigate('/account');
    }
  }, [user, navigate]);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const success = applyCoupon(couponInput);
    if (!success) {
      setCouponError('Invalid or expired coupon code');
    } else {
      setCouponError('');
    }
  };

  const handleRemoveCoupon = () => {
    setCouponInput('');
    setCouponError('');
    applyCoupon('');
  };

  const recommended = products.filter(p => p.bestseller && !cart.find(c => c.id === p.id)).slice(0, 4);

  if (cart.length === 0) {
    return (
      <div className="bg-black text-cream flex-1 py-32 px-4 flex flex-col items-center justify-center border-t border-white/5">
        <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
          <Tag size={40} className="text-gold/50" />
        </div>
        <h2 className="text-3xl font-heading text-cream mb-4 tracking-wider">Your Cart is Empty</h2>
        <p className="text-cream/50 mb-8 max-w-md text-center">Looks like you haven't added any of our masterful creations to your cart yet.</p>
        <Link to="/shop" className="btn-primary">Explore Collections</Link>
      </div>
    );
  }

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <h1 className="text-3xl lg:text-4xl font-heading text-gold mb-12 uppercase tracking-widest pl-2 border-l-2 border-gold">Shopping Bag</h1>

        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Cart Items */}
          <div className="flex-1">
            <div className="hidden sm:grid grid-cols-12 gap-4 pb-4 border-b border-white/10 text-xs uppercase tracking-widest text-cream/50">
              <div className="col-span-6">Product</div>
              <div className="col-span-3 text-center">Quantity</div>
              <div className="col-span-3 text-right">Total</div>
            </div>

            <div className="divide-y divide-white/10">
              {cart.map(item => (
                <div key={`${item.id}-${item.size}`} className="py-6 flex flex-col sm:grid sm:grid-cols-12 gap-4 items-center">
                  
                  <div className="col-span-6 flex gap-4 w-full">
                    <Link to={`/product/${item.id}`} className="w-24 h-32 shrink-0 bg-black-light group overflow-hidden border border-white/5">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-700" />
                    </Link>
                    <div className="flex flex-col justify-center">
                      <h3 className="font-heading text-lg text-cream hover:text-gold transition-colors">
                        <Link to={`/product/${item.id}`}>{item.name}</Link>
                      </h3>
                      <p className="text-xs text-cream/50 uppercase tracking-widest mb-2">{item.subtitle}</p>
                      <p className="text-xs text-gold font-medium mb-3 border border-gold/30 px-2 py-0.5 w-fit rounded-sm bg-gold/5">SIZE: {item.size}</p>
                      <button 
                        onClick={() => removeFromCart(item.id, item.size)}
                        className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 w-fit uppercase tracking-widest"
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    </div>
                  </div>

                  <div className="col-span-3 flex justify-between sm:justify-center items-center w-full mt-4 sm:mt-0">
                    <span className="sm:hidden text-xs uppercase tracking-widest text-cream/50">Quantity:</span>
                    <div className="flex border border-white/20 h-10 w-24">
                      <button onClick={() => updateQuantity(item.id, item.size, item.qty - 1)} className="w-8 flex justify-center items-center text-cream/50 hover:text-white">-</button>
                      <input type="text" value={item.qty} readOnly className="flex-1 bg-transparent text-center text-sm focus:outline-none" />
                      <button onClick={() => updateQuantity(item.id, item.size, item.qty + 1)} className="w-8 flex justify-center items-center text-cream/50 hover:text-white">+</button>
                    </div>
                  </div>

                  <div className="col-span-3 flex justify-between sm:justify-end items-center w-full mt-2 sm:mt-0 font-medium tracking-wide">
                    <span className="sm:hidden text-xs uppercase tracking-widest text-cream/50">Total:</span>
                    ₹{(item.selectedPrice * item.qty).toLocaleString('en-IN')}
                  </div>

                </div>
              ))}
            </div>
            
            <div className="mt-8 flex justify-between items-center border-t border-white/10 pt-6">
              <Link to="/shop" className="text-sm uppercase tracking-widest border-b border-white hover:border-gold hover:text-gold transition-colors pb-1">Continue Shopping</Link>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:w-96 flex flex-col">
            <div className="bg-black-light border border-white/10 p-6 sm:p-8 sticky top-32">
              <h2 className="text-xl font-heading text-gold mb-6 uppercase tracking-wider border-b border-white/10 pb-4">Order Summary</h2>
              
              <div className="space-y-4 text-sm mb-6 border-b border-white/10 pb-6">
                <div className="flex justify-between">
                  <span className="text-cream/70">Subtotal ({cart.reduce((a,c)=>a+c.qty,0)} items)</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                
                {discountAmount > 0 && (
                  <div className="flex justify-between text-green-400">
                    <span>Discount ({coupon.code})</span>
                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-cream/70">Estimated GST (18%)</span>
                  <span>₹{gst.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-cream/70">Shipping</span>
                  <span className={delivery === 0 ? "text-green-400 uppercase text-xs font-bold tracking-widest" : ""}>
                    {delivery === 0 ? 'Free' : `₹${delivery}`}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center mb-8 text-xl font-medium">
                <span>Total</span>
                <span className="text-gold">₹{total.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
              </div>

              {/* Coupon Form */}
              <div className="mb-8">
                {coupon.discount > 0 ? (
                  <div className="bg-green-900/20 border border-green-500/30 p-3 flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                      <Tag size={16} className="text-green-400" />
                      <span className="text-green-400 font-medium tracking-wide">{coupon.code} applied</span>
                    </div>
                    <button onClick={handleRemoveCoupon} className="text-cream/50 hover:text-cream"><Trash2 size={14}/></button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon}>
                    <label className="block text-xs uppercase tracking-widest text-cream/50 mb-2">Gift Card or Coupon (SENFLUVE10, FIRST15)</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="input-field py-2 text-sm uppercase"
                        placeholder="ENTER CODE"
                      />
                      <button type="submit" className="btn-secondary py-2 px-4 text-xs font-bold">Apply</button>
                    </div>
                    {couponError && <p className="text-xs text-red-400 mt-2">{couponError}</p>}
                  </form>
                )}
              </div>

              <button 
                onClick={() => navigate('/checkout')}
                className="btn-primary w-full h-14 text-sm flex justify-center items-center gap-2 group mb-6"
              >
                Proceed to Checkout
              </button>

              {/* Trust Badges */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/5 pt-6">
                <div className="flex items-center gap-3 text-cream/60 text-xs tracking-wide">
                  <ShieldCheck size={16} className="text-gold shrink-0"/> <span>Secure 256-bit encrypted checkout</span>
                </div>
                <div className="flex items-center gap-3 text-cream/60 text-xs tracking-wide">
                  <RefreshCcw size={16} className="text-gold shrink-0"/> <span>7-day easy return policy</span>
                </div>
                <div className="flex items-center gap-3 text-cream/60 text-xs tracking-wide">
                  <Truck size={16} className="text-gold shrink-0"/> <span>Free insured delivery across India</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upsell */}
        {recommended.length > 0 && (
          <div className="mt-24 border-t border-white/10 pt-16">
            <h2 className="text-2xl font-heading text-cream mb-8 uppercase tracking-widest">Complete Your Collection</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {recommended.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Cart;
