import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('senfluve_cookie_consent');
    if (!consent) {
      setTimeout(() => setIsVisible(true), 2000);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem('senfluve_cookie_consent', 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 w-full bg-black-light border-t border-gold text-cream p-4 z-[60] shadow-2xl animate-fade-in">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm">
          <p>We use cookies to elevate your shopping experience, analyze site traffic, and personalize the luxury content you see. By continuing to explore Senfluve, you consent to our use of cookies.</p>
        </div>
        <div className="flex items-center space-x-4 shrink-0">
          <button onClick={acceptCookies} className="btn-primary text-xs py-2 px-4 whitespace-nowrap min-w-[120px]">
            ACCEPT
          </button>
          <button onClick={() => setIsVisible(false)} className="text-cream/50 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
