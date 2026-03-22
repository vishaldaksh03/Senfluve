import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ui/ProductCard';
import { Link, useNavigate } from 'react-router-dom';
import { User as UserIcon, LogOut, Package, Heart, MapPin, Award, Trash2 } from 'lucide-react';
import clsx from 'clsx';

const Account = () => {
  const { user, login, register, logout, addAddress, loading, error } = useUser();
  const { wishlist } = useWishlist();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('orders');

  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoginView) {
      await login(email, password);
    } else {
      await register(name, email, password);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="bg-black text-cream min-h-screen flex items-center justify-center py-24 px-4 border-t border-white/5">
        <div className="max-w-md w-full bg-black-light border border-white/10 p-8 shadow-2xl">
          <h1 className="text-3xl font-heading text-gold mb-2 text-center uppercase tracking-widest">
            {isLoginView ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-center text-cream/50 mb-6 text-sm">
            {isLoginView ? 'Welcome back to Senfluve' : 'Join the Senfluve Society'}
          </p>
          
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            {!isLoginView && (
              <div>
                <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your Name" 
                  className="input-field" 
                  required 
                />
              </div>
            )}
            <div>
              <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@example.com" 
                className="input-field" 
                required 
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-cream/50 mb-2 block">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="input-field" 
                required 
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full tracking-widest uppercase">
              {loading ? 'Processing...' : (isLoginView ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <div className="text-center mt-4 border-t border-white/10 pt-4">
            <button 
              type="button" 
              onClick={() => { setIsLoginView(!isLoginView); setError(null); }} 
              className="text-xs text-cream/70 hover:text-gold uppercase tracking-widest transition-colors"
            >
              {isLoginView ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 py-12">
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row gap-12">
        
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0">
          <div className="bg-black-light border border-white/10 p-6 mb-6 text-center">
            <div className="w-16 h-16 bg-gold/10 text-gold rounded-full flex items-center justify-center mx-auto mb-4 border border-gold/30">
              <UserIcon size={32} />
            </div>
            <h2 className="text-xl font-heading text-cream mb-1">{user.name}</h2>
            <p className="text-xs text-cream/50 mb-4">{user.email}</p>
            <div className="inline-block bg-gold/10 border border-gold/20 px-3 py-1 text-gold text-xs font-bold uppercase tracking-widest rounded-sm">
              <Award size={12} className="inline mr-1" /> {user.loyaltyPoints} PTS
            </div>
          </div>

          <nav className="flex flex-col space-y-1">
            {[
              { id: 'orders', label: 'My Orders', icon: <Package size={18} /> },
              { id: 'wishlist', label: 'Wishlist', icon: <Heart size={18} /> },
              { id: 'addresses', label: 'Addresses', icon: <MapPin size={18} /> },
              { id: 'loyalty', label: 'Senfluve Society', icon: <Award size={18} /> },
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  "flex items-center gap-3 px-4 py-3 text-sm tracking-widest uppercase transition-colors text-left",
                  activeTab === tab.id ? "bg-gold/10 text-gold border-l-2 border-gold" : "text-cream/60 hover:text-cream hover:bg-white/5 border-l-2 border-transparent"
                )}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
            <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-sm tracking-widest uppercase text-red-400 hover:bg-red-400/10 border-l-2 border-transparent transition-colors text-left w-full mt-4">
              <LogOut size={18} /> Sign Out
            </button>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1">
          <div className="animate-fade-in">
            
            {activeTab === 'orders' && (
              <div>
                <h2 className="text-2xl font-heading text-gold mb-6 uppercase tracking-widest">Order History</h2>
                {user.orders.length > 0 ? (
                  <div className="space-y-4">
                    {user.orders.map(order => (
                      <div key={order.id} className="bg-black-light border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <p className="text-xs text-cream/50 uppercase tracking-widest mb-1">Order Placed: {order.date}</p>
                          <h4 className="text-lg font-medium text-cream mb-1">{order.id}</h4>
                          <span className={clsx(
                            "text-xs px-2 py-1 uppercase tracking-widest rounded-sm font-bold",
                            order.status === 'Delivered' ? "bg-green-400/10 text-green-400 border border-green-400/20" : "bg-gold/10 text-gold border border-gold/20"
                          )}>{order.status}</span>
                          {order.trackingUrl && (
                            <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="block mt-3 text-[10px] text-gold uppercase tracking-widest hover:underline underline-offset-4 border border-gold/30 w-fit px-2 py-1">
                              Track via Shiprocket
                            </a>
                          )}
                        </div>
                        <div className="flex flex-col md:items-end gap-3 w-full md:w-auto">
                          <p className="text-xl font-medium tracking-wide">₹{order.total.toLocaleString('en-IN')}</p>
                          <div className="flex gap-2 w-full">
                            <Link to={`/track-order?id=${order.id}`} className="btn-secondary py-1.5 px-3 text-[10px] w-1/2 md:w-auto text-center">Track</Link>
                            <button className="btn-primary py-1.5 px-3 text-[10px] w-1/2 md:w-auto text-center">Reorder</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-cream/50 py-12 text-center border border-white/5 border-dashed">You haven't placed any orders yet.</p>
                )}
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div>
                <h2 className="text-2xl font-heading text-gold mb-6 uppercase tracking-widest">Your Wishlist</h2>
                {wishlist.length > 0 ? (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlist.map(prod => (
                      <ProductCard key={prod.id} product={prod} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 border border-white/5 border-dashed">
                    <Heart size={48} className="text-white/10 mx-auto mb-4" />
                    <p className="text-cream/50 mb-6">Your wishlist is currently empty.</p>
                    <Link to="/shop" className="btn-secondary">Explore Scents</Link>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'addresses' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-heading text-gold uppercase tracking-widest">Saved Addresses</h2>
                  <button className="btn-secondary py-2 px-4 text-xs">+ Add New</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {user.addresses.map(addr => (
                    <div key={addr.id} className="bg-black-light border border-white/10 p-6 relative group">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-heading text-lg text-cream">{addr.name}</h4>
                        <button className="text-red-400/50 hover:text-red-400"><Trash2 size={16} /></button>
                      </div>
                      <p className="text-cream/60 text-sm leading-relaxed mb-4">
                        {addr.address}<br/>
                        {addr.city}, {addr.state} - {addr.pin}
                      </p>
                      <p className="text-cream/60 text-sm">Phone: {addr.phone}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'loyalty' && (
              <div>
                <h2 className="text-2xl font-heading text-gold mb-6 uppercase tracking-widest">Senfluve Society</h2>
                <div className="bg-gradient-to-br from-gold/20 via-black-light to-black border border-gold/30 p-8 mb-8 relative overflow-hidden">
                  <Award size={120} className="absolute -right-10 -bottom-10 text-gold/10" />
                  <p className="text-sm uppercase tracking-widest text-gold mb-2 font-medium">Current Balance</p>
                  <h3 className="text-5xl font-heading text-cream mb-2">{user.loyaltyPoints}</h3>
                  <p className="text-sm text-cream/70">Points</p>
                  
                  <div className="mt-8 pt-6 border-t border-gold/20">
                    <p className="text-xs tracking-widest text-cream/80 leading-relaxed uppercase">
                      Earn 1 point for every ₹10 spent. Redeem points on your next purchase (100 points = ₹100).
                    </p>
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
};

export default Account;
