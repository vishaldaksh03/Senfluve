export const products = [
  {
    id: "p1",
    name: "Aura",
    subtitle: "Eau de Parfum",
    description: "A luminous, clean profile created for a light, everyday scent. Perfect for any occasion.",
    category: "Light/Everyday",
    price: { "50ml": 499, "100ml": 799 },
    mrp: { "50ml": 999, "100ml": 1499 },
    discount: 50,
    rating: 4.8,
    reviews: 124,
    inStock: true,
    isNew: false,
    bestseller: true,
    sillage: 7,
    longevity: 7,
    notes: {
      top: ["Citrus", "Lily"],
      heart: ["White Tea"],
      base: ["White Musk"]
    },
    ingredients: ["Citrus", "White Musk"],
    image: "/images/aura.png",
    gallery: [
      "/images/aura.png"
    ]
  },
  {
    id: "p2",
    name: "Midnight Silk",
    subtitle: "Extrait de Parfum",
    description: "A deep, rich composition tailored for a heavy, evening scent. Bold, mysterious, and unforgettable.",
    category: "Heavy/Evening",
    price: { "50ml": 499, "100ml": 799 },
    mrp: { "50ml": 899, "100ml": 1299 },
    discount: 44,
    rating: 4.9,
    reviews: 89,
    inStock: true,
    isNew: true,
    bestseller: true,
    sillage: 10,
    longevity: 9,
    notes: {
      top: ["Blackberry", "Incense"],
      heart: ["Dark Orchid", "Patchouli"],
      base: ["Vanilla", "Sandalwood"]
    },
    ingredients: ["Patchouli", "Vanilla", "Sandalwood"],
    image: "/images/midnight-silk.png",
    gallery: [
      "/images/midnight-silk.png"
    ]
  },
  {
    id: "p3",
    name: "Dawn Dew",
    subtitle: "Eau de Parfum",
    description: "An invigorating blend for your fresh/green Olivene scent. Uplifting and energizing.",
    category: "Fresh/Green",
    price: { "50ml": 499, "100ml": 799 },
    mrp: null,
    discount: 0,
    rating: 4.7,
    reviews: 210,
    inStock: true,
    isNew: false,
    bestseller: true,
    sillage: 7,
    longevity: 8,
    notes: {
      top: ["Bergamot", "Green Leaves"],
      heart: ["Olivene", "Green Tea"],
      base: ["Vetiver"]
    },
    ingredients: ["Olivene", "Vetiver", "Bergamot"],
    image: "/images/dawn-dew.png",
    gallery: [
      "/images/dawn-dew.png"
    ]
  },
  {
    id: "p4",
    name: "Eternal Bloom",
    subtitle: "Eau de Parfum",
    description: "A lush, romantic bouquet for your Rosy/Jasmine scents. Feminine, elegant, and timeless.",
    category: "Rosy/Jasmine",
    price: { "50ml": 499, "100ml": 799 },
    mrp: { "50ml": 999, "100ml": 1599 },
    discount: 50,
    rating: 4.9,
    reviews: 42,
    inStock: true,
    isNew: true,
    bestseller: true,
    sillage: 8,
    longevity: 8,
    notes: {
      top: ["Pink Pepper"],
      heart: ["Rose", "Jasmine"],
      base: ["Amber", "Musk"]
    },
    ingredients: ["Rose", "Jasmine", "Amber"],
    image: "/images/eternal-bloom.png",
    gallery: [
      "/images/eternal-bloom.png"
    ]
  }
];

export const reviewsData = [
  { id: 1, name: "Aarav Sharma", city: "Mumbai", rating: 5, date: "Oct 12, 2025", text: "Oud Royale is hands down the best perfume I've ever owned. The longevity is insane.", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" },
  { id: 2, name: "Priya Patel", city: "Delhi", rating: 5, date: "Sep 28, 2025", text: "Midnight Rose feels so luxurious. The packaging is absolutely premium.", image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150" },
  { id: 3, name: "Rohan Desai", city: "Bangalore", rating: 4, date: "Nov 01, 2025", text: "Mysore Sandal is very authentic. Nostalgic and calming. Sillage could be a bit stronger.", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150" },
  { id: 4, name: "Ananya Singh", city: "Pune", rating: 5, date: "Nov 15, 2025", text: "I keep getting compliments on Velvet Vanilla. The sweet yet woody balance is perfect.", image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150" },
  { id: 5, name: "Varun Verma", city: "Hyderabad", rating: 5, date: "Dec 05, 2025", text: "Spiced Cedar is my new signature scent. Worth every rupee.", image: null }
];
