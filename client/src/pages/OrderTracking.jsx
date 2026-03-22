import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Package, Truck, CheckCircle2, Home, Search, Phone } from 'lucide-react';
import clsx from 'clsx';

const OrderTracking = () => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialOrderId = queryParams.get('id') || '';

  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState('');
  const [isTracking, setIsTracking] = useState(!!initialOrderId);
  
  // Dummy State 0: placed, 1: confirmed, 2: packed, 3: shipped, 4: out, 5: delivered
  const currentStep = 3; 

  const handleTrack = (e) => {
    e.preventDefault();
    if (orderId && phone) {
      setIsTracking(true);
    }
  };

  const steps = [
    { label: 'Order Confirmed', date: 'Oct 12, 10:30 AM', icon: <CheckCircle2 size={24} /> },
    { label: 'Packed', date: 'Oct 12, 04:15 PM', icon: <Package size={24} /> },
    { label: 'Shipped', date: 'Oct 13, 09:00 AM', icon: <Truck size={24} /> },
    { label: 'Out for Delivery', date: 'Pending', icon: <Truck size={24} /> },
    { label: 'Delivered', date: 'Pending', icon: <Home size={24} /> }
  ];

  return (
    <div className="bg-black text-cream min-h-screen pb-24 pt-12 border-t border-white/5">
      <div className="max-w-4xl mx-auto px-4">
        
        <div className="text-center mb-12">
          <h1 className="text-4xl font-heading text-gold mb-4 uppercase tracking-widest">Track Your Order</h1>
          <p className="text-cream/70 text-sm max-w-lg mx-auto">Follow your Senfluve package from our master atelier directly to your doorstep.</p>
        </div>

        {!isTracking ? (
          <div className="bg-black-light border border-white/10 p-8 max-w-md mx-auto">
            <form onSubmit={handleTrack} className="flex flex-col gap-6">
              <div>
                <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Order ID</label>
                <input 
                  type="text" 
                  required 
                  value={orderId} 
                  onChange={(e) => setOrderId(e.target.value)} 
                  placeholder="e.g. SFV12345678" 
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Phone Number</label>
                <input 
                  type="tel" 
                  required 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  placeholder="Registered mobile number" 
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 mt-4">
                <Search size={18} /> Track Package
              </button>
            </form>
          </div>
        ) : (
          <div className="animate-fade-in space-y-8">
            
            {/* Summary Banner */}
            <div className="bg-black-light border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-cream/50 block mb-1">Order Number</span>
                <span className="text-xl font-medium text-gold">{orderId || 'SFV98765432'}</span>
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-cream/50 block mb-1">Estimated Delivery</span>
                <span className="text-lg font-medium text-green-400">Arriving Tomorrow</span>
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-cream/50 block mb-1">Courier Partner</span>
                <span className="text-sm font-medium tracking-wide">BlueDart - AWB: 8472910471</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Stepper Timeline */}
              <div className="bg-black-light border border-white/10 p-8">
                <h3 className="font-heading text-xl text-gold mb-8 tracking-wide border-b border-white/10 pb-4">Tracking History</h3>
                
                <div className="relative border-l-2 border-white/10 ml-6 space-y-10">
                  {steps.map((step, idx) => (
                    <div key={idx} className="relative pl-8">
                      {/* Icon Bubble */}
                      <div className={clsx(
                        "absolute -left-5 top-0 w-10 h-10 rounded-full flex items-center justify-center border-4 border-black-light z-10 transition-colors",
                        idx < currentStep ? "bg-gold text-black" : idx === currentStep ? "bg-white text-black ring-4 ring-gold/30" : "bg-black-light text-white/30 border-white/20"
                      )}>
                        {step.icon}
                      </div>
                      
                      {/* Content */}
                      <div className={clsx(idx <= currentStep ? "opacity-100" : "opacity-40")}>
                        <h4 className="text-lg font-medium tracking-wide mb-1">{step.label}</h4>
                        <p className="text-xs text-cream/50 uppercase tracking-widest">{step.date}</p>
                        
                        {idx === currentStep && (
                          <div className="mt-3 text-sm text-cream/80 bg-white/5 p-3 border border-white/5">
                            Your package has departed the regional sorting facility and is in transit to your city.
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mock Map */}
              <div className="flex flex-col gap-6">
                <div className="bg-white/5 border border-white/10 p-2 h-[400px] relative overflow-hidden group">
                  <div className="absolute inset-0 bg-black/50 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="bg-black/80 px-4 py-2 text-sm text-gold tracking-widest uppercase border border-gold/50 backdrop-blur">Interactive Map Disabled in Dummy</span>
                  </div>
                  <iframe 
                    title="Tracking Map"
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3770.8143242012!2d72.82229621489115!3d19.071378887090885!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7c97f346053b7%3A0xacf72f56793d190a!2sMumbai%2C%20Maharashtra!5e0!3m2!1sen!2sin!4v1680000000000!5m2!1sen!2sin" 
                    width="100%" 
                    height="100%" 
                    style={{ border: 0, filter: 'grayscale(100%) invert(100%) opacity(0.8)' }} 
                    loading="lazy" 
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                </div>

                <button className="btn-secondary w-full py-4 flex items-center justify-center gap-2">
                  <Phone size={18} /> Contact Support
                </button>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderTracking;
