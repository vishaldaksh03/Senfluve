import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

// Layout Components
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AnnouncementBar from './components/layout/AnnouncementBar';
import FloatingWhatsApp from './components/layout/FloatingWhatsApp';
import CookieBanner from './components/layout/CookieBanner';

// Lazy Load Pages
const Home = React.lazy(() => import('./pages/Home'));
const Shop = React.lazy(() => import('./pages/Shop'));
const ProductDetails = React.lazy(() => import('./pages/ProductDetails'));
const Collections = React.lazy(() => import('./pages/Collections'));
const Cart = React.lazy(() => import('./pages/Cart'));
const Checkout = React.lazy(() => import('./pages/Checkout'));
const OrderConfirmation = React.lazy(() => import('./pages/OrderConfirmation'));
const OrderTracking = React.lazy(() => import('./pages/OrderTracking'));
const Account = React.lazy(() => import('./pages/Account'));
const Gifting = React.lazy(() => import('./pages/Gifting'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));

// Loading Fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-black">
    <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin"></div>
  </div>
);

function App() {
  return (
    <div className="flex flex-col min-h-screen bg-black text-cream selection:bg-gold selection:text-black">
      <AnnouncementBar />
      <Header />
      
      <main className="flex-grow flex flex-col pt-[104px]">
        {/* pt-[104px] offsets Announcement (32px) + Header (72px) */}
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/track-order" element={<OrderTracking />} />
            <Route path="/account" element={<Account />} />
            <Route path="/gifting" element={<Gifting />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      <FloatingWhatsApp />
      <CookieBanner />
    </div>
  );
}

export default App;
