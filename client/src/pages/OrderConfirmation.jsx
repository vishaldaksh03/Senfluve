import React, { useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Truck, Package, MessageSquare } from 'lucide-react';
import { products } from '../data/mockData';
import ProductCard from '../components/ui/ProductCard';

const OrderConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { orderId, total, deliverySlot } = location.state || { orderId: 'SFV12345678', total: 0, deliverySlot: 'standard' };

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!location.state) {
      navigate('/shop');
    }
  }, [location.state, navigate]);

  const recommended = products.filter(p => p.isNew).slice(0, 4);

  const getEstDate = () => {
    const days = deliverySlot === 'express' ? 2 : 5;
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
  };

  const whatsappText = `Hi! I just purchased some amazing luxury perfumes from Senfluve. Order ID: ${orderId}`;
  const whatsappLink = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  if (!location.state) return null;

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 pb-24 pt-12">
      <div className="max-w-4xl mx-auto px-4 text-center">
        
        {/* Success Icon */}
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 rounded-full bg-gold/10 flex items-center justify-center animate-fade-in">
            <CheckCircle size={64} className="text-gold" />
          </div>
        </div>

        <h1 className="text-4xl md:text-5xl font-heading text-cream mb-4 tracking-wider animate-slide-up">Order Confirmed</h1>
        <p className="text-lg text-cream/70 mb-8 max-w-xl mx-auto leading-relaxed animate-slide-up opacity-0" style={{animationDelay: '0.2s'}}>
          Thank you for choosing Senfluve. Your luxury olfactory experience is being prepared by our master artisans.
        </p>

        {/* Order Details Card */}
        <div className="bg-black-light border border-white/10 p-8 text-left mb-12 animate-slide-up opacity-0 max-w-2xl mx-auto" style={{animationDelay: '0.4s'}}>
          <div className="grid grid-cols-2 gap-8 divide-x divide-white/10">
            <div>
              <span className="text-xs uppercase tracking-widest text-cream/50 mb-1 block">Order Number</span>
              <span className="text-lg font-medium text-gold">{orderId}</span>
            </div>
            <div className="pl-8">
              <span className="text-xs uppercase tracking-widest text-cream/50 mb-1 block">Total Amount</span>
              <span className="text-lg font-medium tracking-wide">₹{total.toLocaleString('en-IN')}</span>
            </div>
          </div>
          
          <div className="border-t border-white/10 mt-8 pt-8 grid grid-cols-2 gap-8 divide-x divide-white/10">
            <div>
              <span className="text-xs uppercase tracking-widest text-cream/50 mb-2 flex items-center gap-2"><Truck size={14}/> Delivery Method</span>
              <span className="text-sm tracking-wide capitalize">{deliverySlot} Delivery</span>
            </div>
            <div className="pl-8">
              <span className="text-xs uppercase tracking-widest text-cream/50 mb-2 flex items-center gap-2"><Package size={14}/> Estimated Arrival</span>
              <span className="text-sm tracking-wide text-green-400 font-medium">{getEstDate()}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-24 animate-slide-up opacity-0" style={{animationDelay: '0.6s'}}>
          <Link to={`/track-order?id=${orderId}`} className="btn-primary min-w-[200px] text-center">Track Order</Link>
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="btn-secondary min-w-[200px] text-center flex items-center justify-center gap-2">
            <MessageSquare size={16} /> Share via WhatsApp
          </a>
        </div>

      </div>

      {/* Recommendations */}
      <div className="max-w-7xl mx-auto px-4 border-t border-white/10 pt-16">
        <h2 className="text-2xl font-heading text-center text-cream mb-12 uppercase tracking-widest">Discover New Arrivals</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {recommended.map(prod => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>

    </div>
  );
};

export default OrderConfirmation;
