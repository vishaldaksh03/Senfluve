import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';
import { Package, ShoppingBag, Plus, Save } from 'lucide-react';
import clsx from 'clsx';

const AdminDashboard = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Product Form state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', category: 'Men', description: '', image: ''
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!user || user.role !== 'admin') {
      navigate('/account');
    } else {
      fetchData();
    }
  }, [user, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Products
      const prodRes = await fetch('http://localhost:3000/api/products');
      const prodData = await prodRes.json();
      setProducts(prodData);

      // Fetch Orders (Admin Only)
      const userInfo = JSON.parse(localStorage.getItem('userInfo'));
      const ordRes = await fetch('http://localhost:3000/api/orders/admin/all', {
        headers: { Authorization: `Bearer ${userInfo.token}` }
      });
      const ordData = await ordRes.json();
      setOrders(ordData);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    
    // We strictly enforce 50ml (499) and 100ml (799) pricing logic
    const payload = {
      ...newProduct,
      variants: [
        { size: '50ml', price: 499, stock: 100 },
        { size: '100ml', price: 799, stock: 100 }
      ]
    };

    try {
      const res = await fetch('http://localhost:3000/api/products/admin/add', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowAddProduct(false);
        setNewProduct({ name: '', category: 'Men', description: '', image: '' });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    try {
      const res = await fetch(`http://localhost:3000/api/orders/admin/${orderId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchData(); // Refresh UI
      }
    } catch(err) {
      console.error(err);
    }
  };

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 py-12">
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row gap-12">
        
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0">
          <div className="bg-black-light border border-white/10 p-6 mb-6 text-center">
            <h2 className="text-xl font-heading text-gold mb-1 uppercase tracking-widest">Admin Portal</h2>
            <p className="text-xs text-cream/50 mb-4">{user.email}</p>
          </div>

          <nav className="flex flex-col space-y-1">
            <button 
              onClick={() => setActiveTab('products')}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 text-sm tracking-widest uppercase transition-colors text-left",
                activeTab === 'products' ? "bg-gold/10 text-gold border-l-2 border-gold" : "text-cream/60 hover:text-cream hover:bg-white/5 border-l-2 border-transparent"
              )}
            >
              <Package size={18} /> Catalog
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 text-sm tracking-widest uppercase transition-colors text-left",
                activeTab === 'orders' ? "bg-gold/10 text-gold border-l-2 border-gold" : "text-cream/60 hover:text-cream hover:bg-white/5 border-l-2 border-transparent"
              )}
            >
              <ShoppingBag size={18} /> Orders
            </button>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1">
          {loading ? (
             <div className="flex justify-center p-12"><div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin"></div></div>
          ) : (
            <div className="animate-fade-in">
              
              {/* PRODUCTS TAB */}
              {activeTab === 'products' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-heading text-gold uppercase tracking-widest">Inventory Management</h2>
                    <button onClick={() => setShowAddProduct(!showAddProduct)} className="btn-secondary py-2 px-4 text-xs flex items-center gap-2">
                       {showAddProduct ? 'Cancel' : <><Plus size={14}/> Add Product</>}
                    </button>
                  </div>

                  {showAddProduct && (
                    <div className="bg-black-light border border-white/10 p-6 mb-8">
                      <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Create New Perfume</h3>
                      <form onSubmit={handleCreateProduct} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" placeholder="Product Name" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="input-field col-span-1" required />
                        <select value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} className="input-field col-span-1 bg-black">
                           <option value="Men">Men</option>
                           <option value="Women">Women</option>
                           <option value="Unisex">Unisex</option>
                           <option value="Luxury">Luxury</option>
                        </select>
                        <input type="text" placeholder="Image URL" value={newProduct.image} onChange={e => setNewProduct({...newProduct, image: e.target.value})} className="input-field md:col-span-2" required />
                        <textarea placeholder="Description" value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} className="input-field md:col-span-2 h-24" required />
                        <div className="md:col-span-2 p-4 border border-white/5 bg-white/5 text-xs text-cream/70 uppercase tracking-widest">Note: Prices are strictly fixed at ₹499 (50ml) and ₹799 (100ml)</div>
                        <button type="submit" className="btn-primary md:col-span-2 tracking-widest uppercase flex items-center justify-center gap-2"><Save size={16}/> Save Product</button>
                      </form>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map(prod => (
                      <div key={prod._id} className="bg-black-light border border-white/10 p-4 relative group">
                        <img src={prod.image || 'https://via.placeholder.com/150'} alt={prod.name} className="w-full h-40 object-cover mb-4" />
                        <span className="absolute top-6 left-6 bg-gold text-black text-[10px] font-bold px-2 py-0.5 uppercase tracking-widest">{prod.category}</span>
                        <h4 className="font-heading text-lg text-cream mb-1">{prod.name}</h4>
                        <p className="text-xs text-cream/50 mb-3 line-clamp-2">{prod.description}</p>
                        <div className="flex gap-2">
                           <span className="text-[10px] bg-white/5 px-2 py-1 border border-white/10">50ml (₹499)</span>
                           <span className="text-[10px] bg-white/5 px-2 py-1 border border-white/10">100ml (₹799)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div>
                  <h2 className="text-2xl font-heading text-gold mb-6 uppercase tracking-widest">Order Fulfillment</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse border border-white/10 text-sm">
                      <thead className="bg-black-light border-b border-white/10 uppercase tracking-widest text-[10px] text-cream/50">
                        <tr>
                          <th className="p-4">Order ID / Date</th>
                          <th className="p-4">Customer</th>
                          <th className="p-4">Items / Total</th>
                          <th className="p-4">Status & Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {orders.map(order => (
                          <tr key={order._id} className="hover:bg-white/5 transition-colors">
                            <td className="p-4">
                              <div className="font-heading text-gold mb-1">{order._id.slice(-6).toUpperCase()}</div>
                              <div className="text-xs text-cream/50">{new Date(order.createdAt).toLocaleDateString()}</div>
                            </td>
                            <td className="p-4">
                              <div className="font-medium">{order.user?.name || order.customerName}</div>
                              <div className="text-xs text-cream/50">{order.user?.email}</div>
                              <div className="text-xs mt-1 text-cream/70 line-clamp-1">{order.address}</div>
                            </td>
                            <td className="p-4">
                              <div className="text-xs text-cream/70 mb-1">{order.items.length} items</div>
                              <div className="font-medium text-gold">₹{order.total?.toLocaleString('en-IN')}</div>
                            </td>
                            <td className="p-4 flex flex-col gap-2">
                              <select 
                                value={order.status} 
                                onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                                className={clsx(
                                  "text-xs px-2 py-1 uppercase tracking-widest rounded-sm font-bold bg-transparent border cursor-pointer",
                                  order.status === 'Delivered' ? "text-green-400 border-green-400/20 bg-green-400/10" : "text-gold border-gold/20 bg-gold/10"
                                )}
                              >
                                <option className="bg-black text-white" value="Placed">Placed</option>
                                <option className="bg-black text-white" value="Processing">Processing</option>
                                <option className="bg-black text-white" value="Shipped">Shipped</option>
                                <option className="bg-black text-white" value="Delivered">Delivered</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
