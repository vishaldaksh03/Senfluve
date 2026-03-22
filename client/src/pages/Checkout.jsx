import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUser } from '../context/UserContext';
import { Lock, CreditCard, Wallet, Truck, ChevronRight, Check } from 'lucide-react';
import clsx from 'clsx';

const Checkout = () => {
  const { cart, subtotal, discountAmount, delivery, gst, total, clearCart } = useCart();
  const { user } = useUser();
  const navigate = useNavigate();

  const [step, setStep] = useState('address'); // address, payment
  const [addressFormData, setAddressFormData] = useState({
    name: user?.name || '',
    phone: '',
    email: user?.email || '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    pincode: ''
  });
  
  const [selectedAddress, setSelectedAddress] = useState(user?.addresses?.[0]?.id || null);
  const [deliverySlot, setDeliverySlot] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('card'); // card, upi, netbanking, cod, emi

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!user) {
      navigate('/account');
    } else if (cart.length === 0) {
      navigate('/cart');
    }
  }, [user, cart.length, navigate]);

  const handleAddressSubmit = (e) => {
    e.preventDefault();
    setStep('payment');
    window.scrollTo(0, 0);
  };

  const handlePlaceOrder = async () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    const orderAddress = `${addressFormData.address1}, ${addressFormData.city}, ${addressFormData.state} - ${addressFormData.pincode}`;

    if (paymentMethod === 'cod') {
      try {
        const orderData = {
          items: cart,
          address: orderAddress,
          paymentMethod: 'COD',
          total: total
        };
        const res = await fetch('http://localhost:3000/api/orders', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userInfo.token}`
          },
          body: JSON.stringify(orderData)
        });
        const data = await res.json();
        clearCart();
        navigate('/order-confirmation', { state: { orderId: data._id, total, deliverySlot } });
      } catch (err) { console.error(err); }
      return;
    }

    // Razorpay Integration
    try {
      const res = await fetch('http://localhost:3000/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: total })
      });
      const order = await res.json();

      const options = {
        key: 'your_key_here', // Use VITE_RAZORPAY_KEY from env in production
        amount: order.amount,
        currency: 'INR',
        name: 'ABC Perfumes',
        description: 'Premium Fragrances',
        order_id: order.id,
        handler: async function (response) {
          const orderData = {
            items: cart,
            address: orderAddress,
            paymentMethod: 'Razorpay',
            paymentResult: {
              id: response.razorpay_payment_id,
              status: 'success',
              update_time: new Date().toISOString()
            },
            isPaid: true,
            paidAt: new Date(),
            total: total
          };
          const dbRes = await fetch('http://localhost:3000/api/orders', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              Authorization: `Bearer ${userInfo.token}`
            },
            body: JSON.stringify(orderData)
          });
          const dbData = await dbRes.json();
          clearCart();
          navigate('/order-confirmation', { state: { orderId: dbData._id, total, deliverySlot } });
        },
        prefill: {
          name: addressFormData.name,
          email: addressFormData.email,
          contact: addressFormData.phone
        },
        theme: { color: '#D4AF37' }
      };
      
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response){
        alert(response.error.description);
      });
      rzp.open();
    } catch (err) { console.error(err); }
  };

  if (cart.length === 0) return null;

  return (
    <div className="bg-black text-cream min-h-screen border-t border-white/5 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Stepper */}
        <div className="flex items-center justify-center gap-2 md:gap-4 mb-12 text-xs md:text-sm uppercase tracking-widest font-medium">
          <span className="text-gold cursor-pointer" onClick={() => navigate('/cart')}>Cart</span>
          <ChevronRight size={16} className="text-white/20" />
          <span className={clsx(step === 'address' || step === 'payment' ? "text-gold" : "text-cream/50")}>Address</span>
          <ChevronRight size={16} className="text-white/20" />
          <span className={clsx(step === 'payment' ? "text-gold" : "text-cream/50")}>Payment</span>
          <ChevronRight size={16} className="text-white/20" />
          <span className="text-cream/50">Done</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Main Form Area */}
          <div className="flex-1">
            
            {/* ADDRESS STEP */}
            {step === 'address' && (
              <div className="animate-fade-in">
                <h2 className="text-2xl font-heading text-cream mb-6 uppercase tracking-wider">Shipping Address</h2>
                
                {user && user.addresses.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-sm uppercase tracking-widest text-cream/70 mb-4 border-b border-white/10 pb-2">Saved Addresses</h3>
                    <div className="grid gap-4">
                      {user.addresses.map(addr => (
                        <div 
                          key={addr.id}
                          onClick={() => setSelectedAddress(addr.id)}
                          className={clsx(
                            "p-4 border cursor-pointer transition-colors relative",
                            selectedAddress === addr.id ? "border-gold bg-gold/5" : "border-white/10 hover:border-white/30"
                          )}
                        >
                          <div className="font-medium mb-1">{addr.name} - {addr.phone}</div>
                          <div className="text-cream/60 text-sm leading-relaxed">
                            {addr.address}, {addr.city}, {addr.state} - {addr.pin}
                          </div>
                          {selectedAddress === addr.id && <Check size={18} className="absolute top-4 right-4 text-gold" />}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-10">
                  <h3 className="text-sm uppercase tracking-widest text-cream/70 mb-4 border-b border-white/10 pb-2">
                    {user && user.addresses.length > 0 ? "Or add new address" : "Enter delivery details"}
                  </h3>
                  <form id="addressForm" onSubmit={handleAddressSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" placeholder="Full Name" required className="input-field col-span-1" />
                    <input type="tel" placeholder="Phone Number" required className="input-field col-span-1" />
                    <input type="email" placeholder="Email Address" required className="input-field md:col-span-2" />
                    <input type="text" placeholder="Address Line 1" required className="input-field md:col-span-2" />
                    <input type="text" placeholder="Address Line 2 (Optional)" className="input-field md:col-span-2" />
                    <input type="text" placeholder="City" required className="input-field col-span-1" />
                    <div className="grid grid-cols-2 gap-4 col-span-1">
                      <select required className="input-field bg-black text-cream appearance-none">
                        <option value="" disabled selected>State</option>
                        <option value="MH">Maharashtra</option>
                        <option value="DL">Delhi</option>
                        <option value="KA">Karnataka</option>
                        <option value="TN">Tamil Nadu</option>
                      </select>
                      <input type="text" placeholder="PIN Code" required className="input-field" />
                    </div>
                  </form>
                </div>

                <div className="mb-10">
                  <h3 className="text-sm uppercase tracking-widest text-cream/70 mb-4 border-b border-white/10 pb-2">Delivery Method</h3>
                  <div className="space-y-3">
                    <label className={clsx("flex items-center justify-between p-4 border cursor-pointer transition-colors", deliverySlot === 'standard' ? "border-gold bg-gold/5" : "border-white/10")}>
                      <div className="flex items-center gap-3">
                        <input type="radio" name="delivery" checked={deliverySlot === 'standard'} onChange={() => setDeliverySlot('standard')} className="accent-gold w-4 h-4" />
                        <div>
                          <div className="font-medium">Standard Delivery</div>
                          <div className="text-xs text-cream/50 mt-1">3-5 Business Days</div>
                        </div>
                      </div>
                      <span className="text-sm">Free</span>
                    </label>
                    <label className={clsx("flex items-center justify-between p-4 border cursor-pointer transition-colors", deliverySlot === 'express' ? "border-gold bg-gold/5" : "border-white/10")}>
                      <div className="flex items-center gap-3">
                        <input type="radio" name="delivery" checked={deliverySlot === 'express'} onChange={() => setDeliverySlot('express')} className="accent-gold w-4 h-4" />
                        <div>
                          <div className="font-medium">Express Courier</div>
                          <div className="text-xs text-cream/50 mt-1">1-2 Business Days</div>
                        </div>
                      </div>
                      <span className="text-sm">₹250</span>
                    </label>
                  </div>
                </div>

                <button form="addressForm" type="submit" className="btn-primary w-full h-14 tracking-widest flex items-center justify-center gap-2">
                  Continue to Payment <ChevronRight size={18} />
                </button>
              </div>
            )}

            {/* PAYMENT STEP */}
            {step === 'payment' && (
              <div className="animate-fade-in">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-heading text-cream uppercase tracking-wider">Payment</h2>
                  <button onClick={() => setStep('address')} className="text-xs text-gold uppercase tracking-widest hover:underline underline-offset-4">Edit Address</button>
                </div>

                <div className="bg-white text-black p-6 rounded-md mb-8">
                  {/* Razorpay Mock Header */}
                  <div className="flex justify-between items-center border-b border-gray-200 pb-4 mb-6">
                    <div className="font-heading font-bold text-xl tracking-widest text-[#0a0a0a]">SENFLUVE</div>
                    <div className="text-right">
                      <div className="text-xs text-gray-500 uppercase">Amount</div>
                      <div className="font-bold text-lg">₹{total.toLocaleString('en-IN', {maximumFractionDigits: 0})}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 min-h-[400px]">
                    {/* Payment Sidebar */}
                    <div className="md:col-span-1 border-r border-gray-200 pr-4 space-y-2">
                      <button onClick={() => setPaymentMethod('card')} className={clsx("w-full text-left px-3 py-3 text-sm font-medium rounded transition-colors", paymentMethod === 'card' ? "bg-blue-50 text-blue-600" : "hover:bg-gray-50")}>Card</button>
                      <button onClick={() => setPaymentMethod('upi')} className={clsx("w-full text-left px-3 py-3 text-sm font-medium rounded transition-colors", paymentMethod === 'upi' ? "bg-blue-50 text-blue-600" : "hover:bg-gray-50")}>UPI / QR</button>
                      <button onClick={() => setPaymentMethod('netbanking')} className={clsx("w-full text-left px-3 py-3 text-sm font-medium rounded transition-colors", paymentMethod === 'netbanking' ? "bg-blue-50 text-blue-600" : "hover:bg-gray-50")}>Netbanking</button>
                      <button onClick={() => setPaymentMethod('cod')} className={clsx("w-full text-left px-3 py-3 text-sm font-medium rounded transition-colors", paymentMethod === 'cod' ? "bg-blue-50 text-blue-600" : "hover:bg-gray-50")}>Pay on Delivery</button>
                      {total > 2000 && (
                        <button onClick={() => setPaymentMethod('emi')} className={clsx("w-full text-left px-3 py-3 text-sm font-medium rounded transition-colors", paymentMethod === 'emi' ? "bg-blue-50 text-blue-600" : "hover:bg-gray-50")}>EMI</button>
                      )}
                    </div>

                    {/* Payment Forms */}
                    <div className="md:col-span-3 pl-0 md:pl-6 pt-6 md:pt-0">
                      
                      {paymentMethod === 'card' && (
                        <div className="animate-fade-in space-y-4">
                          <h3 className="font-medium text-gray-800 mb-4">Enter Card Details</h3>
                          <input type="text" placeholder="Card Number" className="w-full border border-gray-300 p-3 rounded text-sm focus:outline-none focus:border-blue-500" />
                          <div className="grid grid-cols-2 gap-4">
                            <input type="text" placeholder="Expiry (MM/YY)" className="w-full border border-gray-300 p-3 rounded text-sm focus:outline-none focus:border-blue-500" />
                            <input type="password" placeholder="CVV" maxLength={4} className="w-full border border-gray-300 p-3 rounded text-sm focus:outline-none focus:border-blue-500" />
                          </div>
                          <input type="text" placeholder="Name on Card" className="w-full border border-gray-300 p-3 rounded text-sm focus:outline-none focus:border-blue-500" />
                          <div className="flex items-center gap-2 mt-4 text-xs text-gray-500">
                            <Lock size={12} /> Your card details are securely encrypted
                          </div>
                        </div>
                      )}

                      {paymentMethod === 'upi' && (
                        <div className="animate-fade-in text-center flex flex-col items-center pt-8">
                          <h3 className="font-medium text-gray-800 mb-6">Scan QR with any UPI App</h3>
                          <div className="w-48 h-48 bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300 mb-6">
                            <span className="text-gray-400 font-bold tracking-widest text-2xl opacity-30 uppercase">Scan Me</span>
                          </div>
                          <div className="w-full max-w-xs flex flex-col">
                            <span className="text-xs text-gray-500 mb-2">Or enter UPI ID</span>
                            <div className="flex">
                              <input type="text" placeholder="username@bank" className="flex-1 border border-gray-300 p-2 text-sm rounded-l focus:outline-none focus:border-blue-500" />
                              <button className="bg-blue-600 text-white px-4 text-sm font-medium rounded-r">Verify</button>
                            </div>
                          </div>
                        </div>
                      )}

                      {paymentMethod === 'netbanking' && (
                        <div className="animate-fade-in space-y-6">
                          <h3 className="font-medium text-gray-800 mb-4">Select Your Bank</h3>
                          <select className="w-full border border-gray-300 p-3 rounded text-sm focus:outline-none focus:border-blue-500 bg-white">
                            <option value="">Choose Bank</option>
                            <option value="hdfc">HDFC Bank</option>
                            <option value="icici">ICICI Bank</option>
                            <option value="sbi">State Bank of India</option>
                            <option value="axis">Axis Bank</option>
                            <option value="kotak">Kotak Mahindra</option>
                          </select>
                        </div>
                      )}

                      {paymentMethod === 'cod' && (
                        <div className="animate-fade-in flex flex-col items-center justify-center pt-16 text-center">
                          <Wallet size={48} className="text-gray-300 mb-4" />
                          <h3 className="font-medium text-gray-800 mb-2">Cash on Delivery</h3>
                          <p className="text-sm text-gray-600 max-w-xs">Pay with cash or UPI when your order arrives. Please keep exact change ready.</p>
                        </div>
                      )}

                      {paymentMethod === 'emi' && (
                        <div className="animate-fade-in space-y-4">
                          <h3 className="font-medium text-gray-800 mb-4">Choose EMI Plan</h3>
                          <div className="border border-gray-200 rounded divide-y divide-gray-200">
                            {[3, 6, 9].map(months => (
                              <label key={months} className="flex justify-between items-center p-4 hover:bg-gray-50 cursor-pointer">
                                <div className="flex items-center gap-3">
                                  <input type="radio" name="emi" className="accent-blue-600" />
                                  <span className="text-sm font-medium">{months} Months</span>
                                </div>
                                <span className="text-sm text-gray-600">₹{Math.ceil(total/months)}/mo</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                  
                  {/* Razorpay Footer */}
                  <div className="border-t border-gray-200 mt-8 pt-4 flex justify-end">
                    <button 
                      onClick={handlePlaceOrder}
                      className="bg-[#3399cc] text-white hover:bg-[#2b88b6] transition-colors py-3 px-8 rounded font-medium shadow-md flex items-center gap-2"
                    >
                      <Lock size={16} /> Pay ₹{total.toLocaleString('en-IN', {maximumFractionDigits: 0})}
                    </button>
                  </div>
                </div>

                <div className="text-center">
                  <span className="text-xs text-cream/30 uppercase tracking-widest">Secured by Razorpay</span>
                </div>
              </div>
            )}
            
          </div>

          {/* Sidebar Order Summary */}
          <div className="lg:w-[350px]">
            <div className="bg-black-light border border-white/10 p-6 sticky top-32">
              <h3 className="font-heading text-lg text-cream mb-6 tracking-wide border-b border-white/10 pb-4">In Your Bag</h3>
              
              <div className="max-h-[300px] overflow-y-auto pr-2 mb-6 custom-scrollbar divide-y divide-white/5 border-b border-white/10">
                {cart.map(item => (
                  <div key={`${item.id}-${item.size}`} className="py-4 flex gap-4">
                    <div className="w-16 h-20 bg-black shrink-0 border border-white/5">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-heading text-sm text-cream mb-1">{item.name}</h4>
                      <p className="text-[10px] text-cream/50 uppercase tracking-widest mb-1">{item.size} • Qty {item.qty}</p>
                      <p className="text-gold text-xs">₹{(item.selectedPrice * item.qty).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 text-sm mb-6 pb-6 border-b border-white/10">
                <div className="flex justify-between text-cream/70"><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                {discountAmount > 0 && <div className="flex justify-between text-green-400"><span>Discount</span><span>-₹{discountAmount.toLocaleString('en-IN')}</span></div>}
                <div className="flex justify-between text-cream/70"><span>GST</span><span>₹{gst.toLocaleString('en-IN', {maximumFractionDigits:0})}</span></div>
                <div className="flex justify-between text-cream/70"><span>Delivery</span><span>{delivery === 0 ? 'Free' : `₹${delivery}`}</span></div>
              </div>

              <div className="flex justify-between items-center text-lg font-medium text-cream mb-2">
                <span>Total</span>
                <span className="text-gold">₹{total.toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Checkout;
