import React, { useState } from 'react';
import { Gift, Plus } from 'lucide-react';
import { products } from '../data/mockData';
import ProductCard from '../components/ui/ProductCard';

const Gifting = () => {
  const [activeTab, setActiveTab] = useState('sets');
  const [selectedForBox, setSelectedForBox] = useState([]);
  const [giftMessage, setGiftMessage] = useState('');

  const giftSets = products.filter(p => !p.isNew).slice(0, 3); // Just dummy selection for sets
  const availableForBox = products.slice(0, 6);

  const toggleSelectForBox = (prod) => {
    if (selectedForBox.includes(prod.id)) {
      setSelectedForBox(prev => prev.filter(id => id !== prod.id));
    } else {
      if (selectedForBox.length < 3) {
        setSelectedForBox(prev => [...prev, prod.id]);
      }
    }
  };

  return (
    <div className="bg-black text-cream min-h-screen">
      
      {/* Hero */}
      <section className="relative h-[60vh] min-h-[400px] flex items-center justify-center">
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1595532542520-21b8fd6a2e41?auto=format&fit=crop&q=80&w=1920" 
            alt="Corporate Gifting" 
            className="w-full h-full object-cover opacity-60 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
        </div>
        <div className="relative z-10 text-center px-4 max-w-3xl mx-auto animate-slide-up">
          <Gift size={48} className="text-gold mx-auto mb-6" />
          <h1 className="text-5xl md:text-6xl font-heading mb-4 tracking-wide">Gift the Luxury of Scent</h1>
          <p className="text-lg text-cream/80 font-light">
            Elegantly packaged olfactory experiences, ready to express your deepest gratitude.
          </p>
        </div>
      </section>

      {/* Navigation */}
      <div className="bg-black-light border-y border-white/5 sticky top-[72px] z-30">
        <div className="max-w-7xl mx-auto px-4 flex justify-center gap-8">
          <button 
            onClick={() => setActiveTab('sets')}
            className={`py-4 uppercase tracking-widest text-sm font-medium border-b-2 transition-colors ${activeTab === 'sets' ? 'border-gold text-gold' : 'border-transparent text-cream/50 hover:text-cream'}`}
          >
            Curated Sets
          </button>
          <button 
            onClick={() => setActiveTab('custom')}
            className={`py-4 uppercase tracking-widest text-sm font-medium border-b-2 transition-colors ${activeTab === 'custom' ? 'border-gold text-gold' : 'border-transparent text-cream/50 hover:text-cream'}`}
          >
            Build a Box
          </button>
          <button 
            onClick={() => setActiveTab('corporate')}
            className={`py-4 uppercase tracking-widest text-sm font-medium border-b-2 transition-colors ${activeTab === 'corporate' ? 'border-gold text-gold' : 'border-transparent text-cream/50 hover:text-cream'}`}
          >
            Corporate
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-16">
        
        {/* Curated Sets tab */}
        {activeTab === 'sets' && (
          <div className="animate-fade-in">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-heading text-gold mb-3">Master Parfumeur Sets</h2>
              <p className="text-cream/60">Ready-to-gift collections featuring our most beloved creations.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {giftSets.map((prod, i) => (
                <div key={i} className="group cursor-pointer">
                  <div className="aspect-[4/5] bg-black-light border border-white/5 mb-6 overflow-hidden relative">
                    <img src={prod.image} alt={prod.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80" />
                    <div className="absolute top-4 right-4 bg-gold text-black font-bold uppercase tracking-widest text-[10px] px-2 py-1 z-10">Gift Wrapped</div>
                  </div>
                  <h3 className="font-heading text-2xl text-cream mb-2 text-center group-hover:text-gold transition-colors">{prod.name} Explorer Set</h3>
                  <div className="flex justify-center gap-4 text-sm font-medium items-center mb-6">
                    <span className="text-gold">₹{(prod.price['50ml'] * 3 * 0.8).toLocaleString('en-IN')}</span>
                    <span className="line-through text-cream/30">₹{(prod.price['50ml'] * 3).toLocaleString('en-IN')}</span>
                  </div>
                  <button className="btn-secondary w-full">Add Set to Bag</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Build a Box tab */}
        {activeTab === 'custom' && (
          <div className="animate-fade-in flex flex-col lg:flex-row gap-16">
            <div className="flex-1">
              <h2 className="text-3xl font-heading text-gold mb-3">Curate Your Bespoke Box</h2>
              <p className="text-cream/60 mb-8">Select any 3 scents to create a personalized discovery set. Hand-packed in our signature velvet-lined wooden box.</p>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                {availableForBox.map(prod => (
                  <div 
                    key={prod.id} 
                    onClick={() => toggleSelectForBox(prod)}
                    className={`border p-4 cursor-pointer transition-all text-center group ${selectedForBox.includes(prod.id) ? 'border-gold bg-gold/5' : 'border-white/10 hover:border-gold/50 bg-black-light'}`}
                  >
                    <img src={prod.image} className="w-20 h-20 mx-auto object-cover rounded-full mb-3 shadow-[0_0_15px_rgba(0,0,0,0.5)] group-hover:scale-110 transition-transform" alt={prod.name}/>
                    <h4 className="text-sm font-medium leading-tight mb-1">{prod.name}</h4>
                    <p className="text-[10px] uppercase tracking-widest text-cream/50 mb-3">15ml Travel</p>
                    <button className={`w-6 h-6 rounded-full border flex items-center justify-center mx-auto ${selectedForBox.includes(prod.id) ? 'bg-gold border-gold text-black' : 'border-white/30 text-white/30'}`}>
                      {selectedForBox.includes(prod.id) ? '✓' : <Plus size={14}/>}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full lg:w-96 shrink-0">
              <div className="bg-black-light border border-white/10 p-8 sticky top-32">
                <h3 className="font-heading text-xl text-cream mb-6 tracking-wide border-b border-white/10 pb-4">Your Custom Box</h3>
                
                <div className="flex gap-4 mb-8 justify-center">
                  {[0, 1, 2].map(slot => (
                    <div key={slot} className={`w-16 h-24 border flex items-center justify-center bg-black ${selectedForBox[slot] ? 'border-gold' : 'border-white/10 border-dashed'}`}>
                      {selectedForBox[slot] ? (
                        <div className="font-heading text-gold text-2xl">{slot + 1}</div>
                      ) : (
                        <div className="text-white/20 text-xl font-light">?</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mb-6">
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Personalized Message Card (Optional)</label>
                  <textarea 
                    rows="3" 
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Write a heartfelt note..." 
                    className="input-field resize-none text-sm"
                  ></textarea>
                </div>

                <div className="flex justify-between items-center text-lg font-medium text-cream mb-6 border-t border-white/10 pt-4">
                  <span>Box Total</span>
                  <span className="text-gold">₹3,999</span>
                </div>

                <button 
                  disabled={selectedForBox.length !== 3} 
                  className="btn-primary w-full h-14"
                >
                  {selectedForBox.length === 3 ? 'Add to Cart' : `Select ${3 - selectedForBox.length} More Scents`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Corporate tab */}
        {activeTab === 'corporate' && (
          <div className="animate-fade-in max-w-2xl mx-auto bg-black-light border border-white/10 p-10 md:p-16">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-heading text-gold mb-4">Corporate & Wedding Gifting</h2>
              <p className="text-cream/70 text-sm leading-relaxed">
                Elevate your corporate gifting or celebrate your special day with our bespoke perfumery services. Enjoy exclusive pricing on bulk orders above 20 units.
              </p>
            </div>
            
            <form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Name</label>
                  <input type="text" className="input-field" required />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Company / Event Name</label>
                  <input type="text" className="input-field" required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Email</label>
                  <input type="email" className="input-field" required />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Phone</label>
                  <input type="tel" className="input-field" required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Estimated Quantity</label>
                  <select className="input-field bg-black-light cursor-pointer">
                    <option>20 - 50</option>
                    <option>51 - 100</option>
                    <option>100 - 500</option>
                    <option>500+</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Target Date</label>
                  <input type="date" className="input-field text-cream/70" />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Additional Details</label>
                <textarea rows="4" className="input-field resize-none" placeholder="Tell us about your requirements..."></textarea>
              </div>
              <button type="submit" className="btn-primary w-full tracking-widest mt-4">Submit Inquiry</button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};

export default Gifting;
