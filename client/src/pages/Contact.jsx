import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin, MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';

const Contact = () => {
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const faqs = [
    { q: "Do you ship internationally?", a: "Currently, we only ship pan-India. We are working diligently to bring Senfluve to international markets by late 2026." },
    { q: "What is your return and refund policy?", a: "We offer a strict 7-day return policy for unopened and sealed products. Due to hygiene reasons, opened perfumes cannot be returned or refunded." },
    { q: "Are your perfumes authentic and pure?", a: "Absolutely. Senfluve uses the highest concentration of Parfum (up to 30%) and pure botanical extracts sourced directly from Indian farms." },
    { q: "Is Cash on Delivery (COD) available?", a: "Yes, COD is available for all orders across India." },
    { q: "Do you offer bespoke corporate gifting?", a: "Yes, we specialize in luxury corporate and wedding gifting. Please visit our Gifting page to submit an inquiry." },
    { q: "How long does delivery take?", a: "Standard delivery takes 3-5 business days. Express shipping takes 1-2 business days depending on your pincode." },
    { q: "Are Senfluve products cruelty-free?", a: "Yes, all Senfluve formulations are 100% cruelty-free and vegan." },
    { q: "How should I store my perfume?", a: "Keep your perfume in a cool, dark place away from direct sunlight and extreme temperatures to preserve its integrity over time." }
  ];

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 pb-24">
      
      {/* Header */}
      <div className="bg-black-light py-20 px-4 text-center border-b border-white/5">
        <h1 className="text-4xl md:text-5xl font-heading text-gold mb-6 uppercase tracking-widest animate-slide-up">Concierge</h1>
        <p className="max-w-xl mx-auto text-cream/70 text-sm animate-slide-up" style={{animationDelay: "0.1s"}}>
          Whether you require assistance with an order, scent recommendations, or bespoke gifting, the Senfluve team is at your service.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 xl:gap-24">
          
          {/* Contact Form & Info */}
          <div>
            <h2 className="text-2xl font-heading text-cream mb-8">Get In Touch</h2>
            <form className="space-y-6 mb-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Full Name</label>
                  <input type="text" className="input-field" required />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Email Address</label>
                  <input type="email" className="input-field" required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Phone Number</label>
                  <input type="tel" className="input-field" />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Order ID (Optional)</label>
                  <input type="text" className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Your Message</label>
                <textarea rows="5" className="input-field resize-none" required></textarea>
              </div>
              <button type="submit" className="btn-primary w-full md:w-auto min-w-[200px] tracking-widest">Send Message</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-white/10 pt-12">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold shrink-0 bg-gold/5">
                  <Mail size={20} />
                </div>
                <div>
                  <h4 className="font-medium tracking-wide mb-1">Email Us</h4>
                  <a href="mailto:concierge@senfluve.com" className="text-sm text-cream/70 hover:text-gold transition-colors">concierge@senfluve.com</a>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold shrink-0 bg-gold/5">
                  <Phone size={20} />
                </div>
                <div>
                  <h4 className="font-medium tracking-wide mb-1">Call Us</h4>
                  <a href="tel:+919876543210" className="text-sm text-cream/70 hover:text-gold transition-colors">+91 98765 43210</a>
                  <p className="text-[10px] text-cream/40 mt-1 uppercase tracking-widest">Mon-Sat, 10 AM - 7 PM</p>
                </div>
              </div>
              <div className="flex gap-4 md:col-span-2">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold shrink-0 bg-gold/5">
                  <MessageCircle size={20} />
                </div>
                <div>
                  <h4 className="font-medium tracking-wide mb-1">WhatsApp Chat</h4>
                  <a href="https://wa.me/919876543210" target="_blank" rel="noopener noreferrer" className="text-sm text-cream/70 hover:text-gold transition-colors">Chat with an Expert</a>
                </div>
              </div>
            </div>
          </div>

          {/* Map & FAQs */}
          <div className="flex flex-col gap-12">
            
            {/* Map */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <MapPin className="text-gold" size={24} />
                <h2 className="text-2xl font-heading text-cream">Our Atelier</h2>
              </div>
              <div className="border border-white/10 p-1 rounded-sm bg-white/5 mb-4 relative h-[300px] group">
                <div className="absolute inset-0 bg-black/50 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <span className="bg-black/80 px-4 py-2 text-sm text-gold tracking-widest uppercase border border-gold/50 backdrop-blur">Dummy Map Overlay</span>
                </div>
                <iframe 
                  title="Senfluve Location"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15082.385584855018!2d72.822296!3d19.076090!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7c97f346053b7%3A0xacf72f56793d190a!2sBandra%20West%2C%20Mumbai%2C%20Maharashtra!5e0!3m2!1sen!2sin!4v1680000000000!5m2!1sen!2sin" 
                  width="100%" 
                  height="100%" 
                  style={{ border: 0, filter: 'grayscale(100%) invert(100%) opacity(0.8)' }} 
                  loading="lazy" 
                  referrerPolicy="no-referrer-when-downgrade"
                ></iframe>
              </div>
              <p className="text-sm text-cream/70 leading-relaxed">
                Senfluve Fragrances Pvt. Ltd.<br/>
                Level 4, The Palladium, Senapati Bapat Marg,<br/>
                Lower Parel, Mumbai - 400013, Maharashtra, India.
              </p>
            </div>

            {/* FAQs */}
            <div className="bg-black-light border border-white/10 p-8">
              <h2 className="text-2xl font-heading text-gold mb-8">Frequently Asked Questions</h2>
              <div className="divide-y divide-white/10 border-t border-white/10">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="py-4">
                    <button 
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="flex justify-between items-center w-full text-left text-cream hover:text-gold transition-colors"
                    >
                      <span className="font-medium pr-8">{faq.q}</span>
                      {openFaq === idx ? <ChevronUp size={18} className="text-gold shrink-0"/> : <ChevronDown size={18} className="shrink-0"/>}
                    </button>
                    <div className={clsx("overflow-hidden transition-all duration-300", openFaq === idx ? "max-h-40 mt-3" : "max-h-0")}>
                      <p className="text-sm text-cream/60 leading-relaxed">{faq.a}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Contact;
