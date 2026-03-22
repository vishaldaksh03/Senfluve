import React, { useState, useEffect } from 'react';

const messages = [
  "Free Shipping Above ₹999",
  "COD Available on All Orders",
  "Get 10% Off Your First Order - Code: SENFLUVE10"
];

const AnnouncementBar = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % messages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-gold text-black h-8 flex items-center justify-center fixed top-0 w-full z-50 text-xs sm:text-sm font-medium tracking-wide">
      <div className="animate-fade-in text-center px-4" key={currentIndex}>
        {messages[currentIndex]}
      </div>
    </div>
  );
};

export default AnnouncementBar;
