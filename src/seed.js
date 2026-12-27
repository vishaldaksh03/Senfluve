'use strict';

const fs = require('node:fs');
const {
  openDatabase,
  closeDatabase,
  get,
  all,
  run,
  transaction,
  getSetting,
  setSetting,
  DB_PATH,
} = require('./lib/db');
const { hashPassword } = require('./lib/auth');
const { createProduct, getVariantById, getProductBySlug, getDiscoverySet } = require('./lib/catalog');
const { createOrder } = require('./lib/orders');
const { nowIso } = require('./lib/util');

const SETTINGS = {
  store_name: 'Senfluve',
  store_tagline: 'Eau de parfum, made in Pune.',
  contact_email: 'senfluve@gmail.com',
  contact_phone: '+91 98765 43210',
  address: 'Senfluve Fragrance Studio, 2nd Floor, FC Road, Shivajinagar, Pune, Maharashtra 411005, India',
  grievance_name: 'Meera Kulkarni',
  grievance_email: 'senfluve@gmail.com',
  grievance_phone: '+91 98765 43211',
  shipping_fee: '49',
  free_shipping_threshold: '699',
  founder_story:
    'Senfluve began in Pune with a simple belief: a fine fragrance should feel personal, never precious. What started as a small ritual of blending, testing and re-testing in a Pune studio grew into a collection made for everyday confidence. Today, every Senfluve eau de parfum is imagined, blended and bottled with care in India.',
  about_intro:
    'We make considered eau de parfums for the way you actually live — clear, confident and easy to make your own.',
  announcements: JSON.stringify(['20 ml & 50 ml', 'Made in Pune, India', 'Scents for everyone']),
  hero_slides: JSON.stringify([
    {
      eyebrow: 'The Signature Edit',
      title: 'Quiet luxury, bottled in',
      accent: 'Pune.',
      subtitle:
        'Ten considered eau de parfums, blended for the everyday and the unforgettable. Discover your signature in 20 ml or 50 ml.',
      primary_label: 'Shop the collection',
      primary_link: '/shop',
      secondary_label: 'Find your mood',
      secondary_link: '#moods',
      theme: 'ivory',
      bottle_color: '#C9A96E',
      image: '',
    },
    {
      eyebrow: 'After Dark',
      title: 'For the hours that linger',
      accent: 'long after.',
      subtitle:
        'Warmer, deeper, closer. Meet the fragrances made for candlelit dinners, slow evenings and late drives home.',
      primary_label: 'Shop warm scents',
      primary_link: '/shop?mood=Warm',
      secondary_label: 'Explore woody',
      secondary_link: '/shop?mood=Woody',
      theme: 'dark',
      bottle_color: '#8A6A36',
      image: '',
    },
    {
      eyebrow: 'The Gift Edit',
      title: 'Give them something they’ll wear',
      accent: 'every day.',
      subtitle:
        'Thoughtful bottles, beautifully presented, with two sizes to suit every ritual. A discovery set makes choosing effortless.',
      primary_label: 'Find a gift',
      primary_link: '/shop',
      secondary_label: 'Explore the Discovery Set',
      secondary_link: '/product/discovery-set',
      theme: 'champagne',
      bottle_color: '#B48A54',
      image: '',
    },
  ]),
};

const PRODUCTS = [
  {
    name: 'Demo 1',
    slug: 'demo-1',
    tagline: 'Bright citrus over a soft, salted breeze.',
    description:
      'A clean, luminous opening of bergamot and pink pepper gives way to a gentle heart of jasmine and sea salt. Soft white musk and cedarwood keep it close to the skin — polished, easy and quietly memorable.',
    type: 'perfume',
    mood: 'Fresh',
    for_whom: 'Unisex',
    top_notes: 'Bergamot, Pink Pepper',
    heart_notes: 'Jasmine, Sea Salt',
    base_notes: 'White Musk, Cedarwood',
    longevity: '6–8 hours',
    bottle_color: '#D9B36C',
    badge: 'Bestseller',
    is_bestseller: 1,
    how_to_wear:
      'Spray twice on pulse points — wrists, neck and behind the ears. Let it settle for a minute before rubbing; never rub the wrists together.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 64 },
      { label: '50 ml', ml: 50, price: 699, stock: 42 },
    ],
  },
  {
    name: 'Demo 2',
    slug: 'demo-2',
    tagline: 'A soft rose, lifted by ripe pear.',
    description:
      'Juicy pear and mandarin sparkle at the top before peony and Turkish rose bloom into a graceful floral heart. Blonde woods and musk leave a warm, second-skin finish that feels effortless from morning to evening.',
    type: 'perfume',
    mood: 'Floral',
    for_whom: 'Women',
    top_notes: 'Pear, Mandarin',
    heart_notes: 'Peony, Turkish Rose',
    base_notes: 'Blonde Woods, Musk',
    longevity: '6–8 hours',
    bottle_color: '#E3B7A0',
    badge: 'Bestseller',
    is_bestseller: 1,
    how_to_wear:
      'Mist once over each wrist and once at the base of the throat. For a softer trail, spray into the air and walk through the cloud.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 51 },
      { label: '50 ml', ml: 50, price: 699, stock: 37 },
    ],
  },
  {
    name: 'Demo 3',
    slug: 'demo-3',
    tagline: 'Pepper, vetiver and a clean cedar finish.',
    description:
      'Black pepper and green cardamom open with a crisp, tailored brightness. Vetiver and cedarwood form a composed heart, grounded by amber and oakmoss for a fragrance that feels as sharp as a well-cut jacket.',
    type: 'perfume',
    mood: 'Woody',
    for_whom: 'Men',
    top_notes: 'Black Pepper, Cardamom',
    heart_notes: 'Vetiver, Cedarwood',
    base_notes: 'Amber, Oakmoss',
    longevity: '8–10 hours',
    bottle_color: '#8B6B4A',
    badge: 'Bestseller',
    is_bestseller: 1,
    how_to_wear:
      'Apply to the wrists and the sides of the neck. For a fuller trail, add one spray to the chest of your shirt before dressing.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 58 },
      { label: '50 ml', ml: 50, price: 699, stock: 33 },
    ],
  },
  {
    name: 'Demo 4',
    slug: 'demo-4',
    tagline: 'Saffron and amber, wrapped in warmth.',
    description:
      'Saffron and cinnamon create an immediate glow, while tonka bean and labdanum deepen into a rich, resinous heart. Amber and vanilla linger at the base — an enveloping scent made for slower evenings.',
    type: 'perfume',
    mood: 'Warm',
    for_whom: 'Unisex',
    top_notes: 'Saffron, Cinnamon',
    heart_notes: 'Tonka Bean, Labdanum',
    base_notes: 'Amber, Vanilla',
    longevity: '8–10 hours',
    bottle_color: '#C98A4B',
    badge: 'Bestseller',
    is_bestseller: 1,
    how_to_wear:
      'Spray on pulse points and let the warmth of your skin open the saffron and amber. One or two sprays is plenty for an evening.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 46 },
      { label: '50 ml', ml: 50, price: 699, stock: 29 },
    ],
  },
  {
    name: 'Demo 5',
    slug: 'demo-5',
    tagline: 'Crisp apple and mint with a grounding moss.',
    description:
      'Green apple and cool mint give a bright, just-showered lift. Lavender and geranium keep the heart clean and aromatic, while moss and cedar bring a quiet, earthy finish.',
    type: 'perfume',
    mood: 'Fresh',
    for_whom: 'Men',
    top_notes: 'Green Apple, Mint',
    heart_notes: 'Lavender, Geranium',
    base_notes: 'Moss, Cedar',
    longevity: '5–7 hours',
    bottle_color: '#9FB3A8',
    how_to_wear:
      'Use as your post-shower ritual: spray on the wrists, neck and shoulders. Reapply lightly before heading out in the evening.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 72 },
      { label: '50 ml', ml: 50, price: 699, stock: 48 },
    ],
  },
  {
    name: 'Demo 6',
    slug: 'demo-6',
    tagline: 'Lychee, orange blossom and a veil of musk.',
    description:
      'Lychee and bergamot open sweet and sparkling before orange blossom and freesia add a sunlit floral softness. Sandalwood and white musk round it off with a smooth, creamy warmth.',
    type: 'perfume',
    mood: 'Floral',
    for_whom: 'Women',
    top_notes: 'Lychee, Bergamot',
    heart_notes: 'Orange Blossom, Freesia',
    base_notes: 'Sandalwood, White Musk',
    longevity: '6–8 hours',
    bottle_color: '#D8A7B1',
    how_to_wear:
      'Spray on pulse points after moisturising for a longer trail. Finish with a light mist over the hair from arm’s length.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 44 },
      { label: '50 ml', ml: 50, price: 699, stock: 31 },
    ],
  },
  {
    name: 'Demo 7',
    slug: 'demo-7',
    tagline: 'Green fig leaf over cashmere woods.',
    description:
      'Fig leaf and bergamot lend a fresh, slightly green opening that feels like a walk through a garden after rain. Cashmere woods and iris soften the heart, resting on vetiver and tonka for a smooth, modern finish.',
    type: 'perfume',
    mood: 'Woody',
    for_whom: 'Unisex',
    top_notes: 'Fig Leaf, Bergamot',
    heart_notes: 'Cashmere Woods, Iris',
    base_notes: 'Vetiver, Tonka',
    longevity: '7–9 hours',
    bottle_color: '#A58A6A',
    badge: 'New',
    how_to_wear:
      'Spray once on each wrist and once along the collarbone. The green top notes are brightest in the first hour; the woods stay close for hours after.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 39 },
      { label: '50 ml', ml: 50, price: 699, stock: 4 },
    ],
  },
  {
    name: 'Demo 8',
    slug: 'demo-8',
    tagline: 'Orange blossom, almond and a golden vanilla.',
    description:
      'Bergamot and pink pepper light the way for a creamy heart of orange blossom and almond. Vanilla and sandalwood melt into the skin for a golden, comforting trail.',
    type: 'perfume',
    mood: 'Warm',
    for_whom: 'Women',
    top_notes: 'Bergamot, Pink Pepper',
    heart_notes: 'Orange Blossom, Almond',
    base_notes: 'Vanilla, Sandalwood',
    longevity: '7–9 hours',
    bottle_color: '#D49A6A',
    how_to_wear:
      'Spray on warm pulse points — wrists, inner elbows and behind the knees. A single spray on the hair adds a soft, lasting halo.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 47 },
      { label: '50 ml', ml: 50, price: 699, stock: 26 },
    ],
  },
  {
    name: 'Demo 9',
    slug: 'demo-9',
    tagline: 'Grapefruit, cypress and supple leather.',
    description:
      'Grapefruit and juniper open cool and bracing before cypress and a touch of leather add depth and structure. Patchouli and amberwood leave a confident, mossy-woody signature.',
    type: 'perfume',
    mood: 'Woody',
    for_whom: 'Men',
    top_notes: 'Grapefruit, Juniper',
    heart_notes: 'Cypress, Leather',
    base_notes: 'Patchouli, Amberwood',
    longevity: '8–10 hours',
    bottle_color: '#5E6B5E',
    badge: 'New',
    how_to_wear:
      'Spray on the wrists and neck, then one spray on the shirt or jacket. Best worn in cooler weather or after dark.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 52 },
      { label: '50 ml', ml: 50, price: 699, stock: 35 },
    ],
  },
  {
    name: 'Demo 10',
    slug: 'demo-10',
    tagline: 'Spiced rose, tobacco and a smoky oud.',
    description:
      'Cardamom and blood orange glow at the top, while rose and tobacco deepen the heart with an intoxicating warmth. Oud and benzoin anchor the base — our most dramatic evening scent.',
    type: 'perfume',
    mood: 'Warm',
    for_whom: 'Unisex',
    top_notes: 'Cardamom, Blood Orange',
    heart_notes: 'Rose, Tobacco',
    base_notes: 'Oud, Benzoin',
    longevity: '8–10 hours',
    bottle_color: '#B46B4E',
    how_to_wear:
      'Apply to pulse points and the décolletage. For a more intimate effect, mist into the air and step through; for evenings, layer a second spray on clothing.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 26 },
      { label: '50 ml', ml: 50, price: 699, stock: 0 },
    ],
  },
  {
    name: 'Discovery Set',
    slug: 'discovery-set',
    tagline: 'Five scents. One effortless way to choose.',
    description:
      'Not sure where to begin? The Senfluve Discovery Set brings together five 2 ml sample vials from across the collection — fresh, floral, woody and warm. Wear each one for a few days, find the one that feels most like you, and choose your full size with confidence.',
    type: 'set',
    mood: '',
    for_whom: 'Unisex',
    top_notes: '',
    heart_notes: '',
    base_notes: '',
    longevity: '',
    bottle_color: '#E8D9B8',
    badge: 'Try five scents',
    is_discovery_set: 1,
    image: '/assets/images/discovery-set.jpg',
    how_to_wear:
      'Dab a small amount from one vial onto your wrists each day. Give each scent a full wear before deciding; five vials are enough for several days of discovery.',
    variants: [{ label: '5 × 2 ml', ml: null, price: 299, stock: 120 }],
  },
];

const REVIEWS = [
  {
    slug: 'demo-1',
    author: 'Ananya S.',
    location: 'Pune',
    rating: 5,
    title: 'My new everyday scent',
    body: 'Fresh at first, then it settles into something warm and soft. The 20 ml lives in my work bag and comes everywhere with me.',
    featured: 1,
  },
  {
    slug: 'demo-3',
    author: 'Rohan M.',
    location: 'Mumbai',
    rating: 5,
    title: 'Office-appropriate, never boring',
    body: 'The pepper and woods are sharp in a good way. It feels polished without trying too hard, and I get asked about it every week.',
    featured: 1,
  },
  {
    slug: 'demo-4',
    author: 'Ishita P.',
    location: 'Ahmedabad',
    rating: 5,
    title: 'Evening in a bottle',
    body: 'Rich amber without feeling heavy. Two sprays on the wrists is all I need for dinner and it stays close all night.',
    featured: 1,
  },
  {
    slug: 'demo-2',
    author: 'Sneha J.',
    location: 'Pune',
    rating: 4,
    title: 'Soft, pretty, easy to wear',
    body: 'The peony sits close to the skin and feels very polished for workdays. I would have loved an even bigger bottle.',
    featured: 0,
  },
  {
    slug: 'demo-5',
    author: 'Arjun R.',
    location: 'Hyderabad',
    rating: 4,
    title: 'Clean and green',
    body: 'Exactly the fresh, just-showered feeling I wanted for daytime. The 20 ml is perfect for travel.',
    featured: 0,
  },
  {
    slug: 'demo-6',
    author: 'Priya N.',
    location: 'Bengaluru',
    rating: 5,
    title: 'Pretty without being sweet',
    body: 'The lychee is bright for a minute and then the florals take over. It feels feminine and grown-up.',
    featured: 0,
  },
  {
    slug: 'demo-7',
    author: 'Kabir S.',
    location: 'New Delhi',
    rating: 5,
    title: 'Subtle, woody and expensive-smelling',
    body: 'I usually find woody scents too heavy. This one is green and smooth — easy to wear all day.',
    featured: 0,
  },
  {
    slug: 'demo-8',
    author: 'Meera I.',
    location: 'Chennai',
    rating: 4,
    title: 'Warm and comforting',
    body: 'The orange blossom and vanilla are lovely for evenings out. It layers beautifully with Demo 4 too.',
    featured: 0,
  },
  {
    slug: 'demo-9',
    author: 'Aditya V.',
    location: 'Noida',
    rating: 5,
    title: 'A proper signature',
    body: 'Grapefruit at the start, leather and woods after. It makes a simple shirt-and-jeans day feel considered.',
    featured: 0,
  },
];

const CUSTOMER_ORDERS = [
  {
    days: 28,
    hour: 11,
    minute: 20,
    first_name: 'Ananya',
    last_name: 'Sharma',
    email: 'ananya.sharma@example.com',
    phone: '9822011122',
    address1: '14, Lane 6, Koregaon Park',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-2', '50 ml', 1], ['demo-6', '20 ml', 1]],
  },
  {
    days: 24,
    hour: 17,
    minute: 45,
    first_name: 'Rohan',
    last_name: 'Mehta',
    email: 'rohan.mehta@example.com',
    phone: '9820022233',
    address1: 'B-402, Sea Breeze Apartments, Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
    payment: 'cod',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-3', '50 ml', 1], ['demo-5', '20 ml', 1]],
  },
  {
    days: 20,
    hour: 13,
    minute: 10,
    first_name: 'Aarav',
    last_name: 'Kulkarni',
    email: 'demo@senfluve.com',
    phone: '9876543210',
    address1: 'Senfluve Demo Address, 12 Aundh Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411007',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-1', '50 ml', 1]],
  },
  {
    days: 17,
    hour: 19,
    minute: 5,
    first_name: 'Priya',
    last_name: 'Nair',
    email: 'priya.nair@example.com',
    phone: '9845033344',
    address1: '22, 4th Cross, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    payment: 'cod',
    paymentStatus: 'pending',
    fulfilled: false,
    items: [['demo-8', '20 ml', 1], ['demo-4', '20 ml', 1]],
  },
  {
    days: 14,
    hour: 12,
    minute: 40,
    first_name: 'Kabir',
    last_name: 'Singh',
    email: 'kabir.singh@example.com',
    phone: '9811044455',
    address1: 'C-18, Greater Kailash II',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110048',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: false,
    items: [['demo-9', '50 ml', 1]],
  },
  {
    days: 11,
    hour: 16,
    minute: 15,
    first_name: 'Aarav',
    last_name: 'Kulkarni',
    email: 'demo@senfluve.com',
    phone: '9876543210',
    address1: 'Senfluve Demo Address, 12 Aundh Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411007',
    payment: 'cod',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-4', '50 ml', 1], ['demo-1', '20 ml', 1]],
  },
  {
    days: 9,
    hour: 10,
    minute: 55,
    first_name: 'Ishita',
    last_name: 'Patel',
    email: 'ishita.patel@example.com',
    phone: '9898066677',
    address1: '7, Shanti Kunj, Satellite',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380015',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-2', '20 ml', 2]],
  },
  {
    days: 7,
    hour: 20,
    minute: 20,
    first_name: 'Arjun',
    last_name: 'Rao',
    email: 'arjun.rao@example.com',
    phone: '9949077788',
    address1: 'Flat 302, Lake View Residency, Madhapur',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500081',
    payment: 'cod',
    paymentStatus: 'pending',
    fulfilled: false,
    items: [['demo-7', '50 ml', 1]],
  },
  {
    days: 5,
    hour: 15,
    minute: 30,
    first_name: 'Sneha',
    last_name: 'Joshi',
    email: 'sneha.joshi@example.com',
    phone: '9823088899',
    address1: 'B-12, Rosewood Society, Baner',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411045',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: false,
    items: [['demo-6', '50 ml', 1]],
  },
  {
    days: 4,
    hour: 18,
    minute: 50,
    first_name: 'Aarav',
    last_name: 'Kulkarni',
    email: 'demo@senfluve.com',
    phone: '9876543210',
    address1: 'Senfluve Demo Address, 12 Aundh Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411007',
    payment: 'cod',
    paymentStatus: 'pending',
    fulfilled: false,
    items: [['demo-3', '20 ml', 1]],
  },
  {
    days: 3,
    hour: 11,
    minute: 5,
    first_name: 'Vikram',
    last_name: 'Desai',
    email: 'vikram.desai@example.com',
    phone: '9820099900',
    address1: '501, Palm Springs, Juhu',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400049',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: true,
    items: [['demo-1', '20 ml', 2], ['demo-5', '50 ml', 1]],
  },
  {
    days: 2,
    hour: 14,
    minute: 25,
    first_name: 'Meera',
    last_name: 'Iyer',
    email: 'meera.iyer@example.com',
    phone: '9840077788',
    address1: '18, Kasturi Street, Alwarpet',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600018',
    payment: 'upi',
    paymentStatus: 'paid',
    fulfilled: false,
    items: [['demo-8', '50 ml', 1]],
  },
  {
    days: 1,
    hour: 21,
    minute: 10,
    first_name: 'Aditya',
    last_name: 'Verma',
    email: 'aditya.verma@example.com',
    phone: '9810066677',
    address1: 'A-77, Sector 50',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pincode: '201301',
    payment: 'cod',
    paymentStatus: 'pending',
    fulfilled: false,
    items: [['demo-10', '20 ml', 1], ['demo-9', '20 ml', 1]],
  },
  {
    days: 19,
    hour: 12,
    minute: 0,
    first_name: 'Neha',
    last_name: 'Kapoor',
    email: 'neha.kapoor@example.com',
    phone: '9822012345',
    address1: '6, Glendale Society, Kalyani Nagar',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411006',
    payment: 'upi',
    paymentStatus: 'refunded',
    fulfilled: 'cancelled',
    items: [['demo-2', '50 ml', 1]],
  },
];

function dateDaysAgo(days, hour = 12, minute = 0) {
  const now = new Date();
  const d = new Date(now);
  d.setDate(now.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() > now.getTime()) d.setTime(now.getTime() - 45 * 60 * 1000);
  return d.toISOString();
}

function seedSettings() {
  for (const [key, value] of Object.entries(SETTINGS)) setSetting(key, value);
}

/* Seed logins. Defaults are the documented demo accounts; set ADMIN_EMAIL / ADMIN_PASSWORD
   (and optionally DEMO_EMAIL / DEMO_PASSWORD) in the environment before the first boot to
   start a deployment with your own credentials instead. */
function seedCredentials() {
  const adminEmail = String(process.env.ADMIN_EMAIL || 'admin@senfluve.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin1234';
  const demoEmail = String(process.env.DEMO_EMAIL || 'demo@senfluve.com').trim().toLowerCase();
  const demoPassword = process.env.DEMO_PASSWORD || 'demo1234';
  if (process.env.ADMIN_PASSWORD && adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }
  if (process.env.DEMO_PASSWORD && demoPassword.length < 8) {
    throw new Error('DEMO_PASSWORD must be at least 8 characters long.');
  }
  return { adminEmail, adminPassword, demoEmail, demoPassword };
}

function seedUsers() {
  const now = nowIso();
  const creds = seedCredentials();
  run(
    'INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['Senfluve Admin', creds.adminEmail, '+91 98765 43210', hashPassword(creds.adminPassword), 'admin', now]
  );
  run(
    'INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['Aarav Kulkarni', creds.demoEmail, '9876543210', hashPassword(creds.demoPassword), 'customer', dateDaysAgo(40, 10, 0)]
  );
}

function seedProducts() {
  for (const product of PRODUCTS) createProduct({ ...product, status: 'active' });
}

function seedReviews() {
  const now = Date.now();
  REVIEWS.forEach((review, index) => {
    const product = getProductBySlug(review.slug);
    if (!product) return;
    run(
      `INSERT INTO reviews (product_id, author, location, rating, title, body, status, featured, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
      [
        product.id,
        review.author,
        review.location,
        review.rating,
        review.title,
        review.body,
        review.featured,
        new Date(now - (index * 3 + 2) * 86400000).toISOString(),
      ]
    );
  });
}

function seedOrders() {
  const demoEmail = seedCredentials().demoEmail;
  const demoUser = get('SELECT id FROM users WHERE email = ? COLLATE NOCASE', [demoEmail]);
  for (const order of CUSTOMER_ORDERS) {
    // Orders written for the built-in demo customer follow DEMO_EMAIL when it is overridden.
    const email = order.email === 'demo@senfluve.com' ? demoEmail : order.email;
    const items = order.items.map(([slug, label, quantity]) => {
      const product = getProductBySlug(slug);
      const variant = product.variants.find((v) => v.label === label);
      if (!variant) throw new Error(`Seed variant not found: ${slug} ${label}`);
      return {
        product_id: product.id,
        variant_id: variant.id,
        name: product.name,
        slug: product.slug,
        variant_label: variant.label,
        ml: variant.ml,
        unit_price: variant.price,
        quantity,
        bottle_color: product.bottle_color,
        image: product.cover_image,
      };
    });
    const createdAt = dateDaysAgo(order.days, order.hour, order.minute);
    const orderId = createOrder(
      {
        user_id: email === demoEmail ? demoUser.id : null,
        email,
        phone: order.phone,
        first_name: order.first_name,
        last_name: order.last_name,
        address1: order.address1,
        address2: '',
        city: order.city,
        state: order.state,
        pincode: order.pincode,
        country: 'India',
        notes: '',
        payment_method: order.payment,
        items,
      },
      { decrementStock: false, createdAt, paymentStatus: order.paymentStatus }
    );
    if (order.fulfilled === true) {
      run(
        "UPDATE orders SET fulfillment_status = 'fulfilled', fulfilled_at = ?, tracking_number = ?, updated_at = ? WHERE id = ?",
        [dateDaysAgo(Math.max(0, order.days - 2), 10, 0), 'SFDEMO' + (1000 + orderId), dateDaysAgo(Math.max(0, order.days - 2), 10, 0), orderId]
      );
      insertEvent(orderId, 'fulfilled', 'Order fulfilled and handed to courier', dateDaysAgo(Math.max(0, order.days - 2), 10, 0));
    } else if (order.fulfilled === 'cancelled') {
      run(
        "UPDATE orders SET fulfillment_status = 'cancelled', updated_at = ? WHERE id = ?",
        [dateDaysAgo(order.days - 1, 15, 0), orderId]
      );
      insertEvent(orderId, 'cancelled', 'Order cancelled at customer request · stock restored', dateDaysAgo(order.days - 1, 15, 0));
    }
    if (order.days <= 3 && order.paymentStatus === 'paid') {
      insertEvent(orderId, 'payment', 'Payment confirmed', dateDaysAgo(order.days, Math.min(23, order.hour + 1), 0));
    }
  }
}

function insertEvent(orderId, type, message, createdAt) {
  run('INSERT INTO order_events (order_id, type, message, created_at) VALUES (?, ?, ?, ?)', [
    orderId,
    type,
    message,
    createdAt || nowIso(),
  ]);
}

function seedMessages() {
  const now = Date.now();
  const messages = [
    {
      name: 'Ritika Shah',
      email: 'ritika.shah@example.com',
      phone: '9820055511',
      order_number: '',
      message:
        'Hi Senfluve team, I am looking for a gift for my brother who likes fresh, clean scents. Would Demo 5 or Demo 1 be the better place to start?',
      status: 'new',
      hoursAgo: 5,
    },
    {
      name: 'Nikhil Jain',
      email: 'nikhil.jain@example.com',
      phone: '9811022233',
      order_number: 'SF-1001',
      message: 'Could you share the tracking details for my order? It was marked as fulfilled yesterday.',
      status: 'read',
      hoursAgo: 30,
    },
  ];
  for (const m of messages) {
    run(
      'INSERT INTO contact_messages (name, email, phone, order_number, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [m.name, m.email, m.phone, m.order_number, m.message, m.status, new Date(now - m.hoursAgo * 3600000).toISOString()]
    );
  }
}

function seedSubscribers() {
  const now = Date.now();
  const emails = [
    'ananya.sharma@example.com',
    'rohan.mehta@example.com',
    'priya.nair@example.com',
    'ishita.patel@example.com',
    'kabir.singh@example.com',
    'sneha.joshi@example.com',
  ];
  emails.forEach((email, index) => {
    run('INSERT INTO subscribers (email, created_at) VALUES (?, ?)', [email, new Date(now - (index * 2 + 1) * 86400000).toISOString()]);
  });
}

function seedAll() {
  transaction(() => {
    seedSettings();
    seedUsers();
    seedProducts();
    seedReviews();
    seedOrders();
    seedMessages();
    seedSubscribers();
  });
}

function seedDatabase({ reset = false } = {}) {
  if (reset) {
    closeDatabase();
    for (const suffix of ['', '-wal', '-shm']) {
      try {
        fs.unlinkSync(DB_PATH + suffix);
      } catch {
        /* file may not exist */
      }
    }
  }
  openDatabase();
  const existing = get("SELECT COUNT(*) AS n FROM products");
  if (existing && existing.n > 0 && !reset) return false;
  seedAll();
  return true;
}

function ensureSeeded() {
  openDatabase();
  if (get('SELECT COUNT(*) AS n FROM products').n > 0) return false;
  seedAll();
  return true;
}

module.exports = { seedDatabase, ensureSeeded, SETTINGS };

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  const created = seedDatabase({ reset });
  const counts = {
    products: get('SELECT COUNT(*) AS n FROM products').n,
    variants: get('SELECT COUNT(*) AS n FROM variants').n,
    orders: get('SELECT COUNT(*) AS n FROM orders').n,
    reviews: get('SELECT COUNT(*) AS n FROM reviews').n,
    users: get('SELECT COUNT(*) AS n FROM users').n,
  };
  console.log(created ? 'Database seeded.' : 'Database already contained data; nothing changed. Use --reset to rebuild.');
  console.log(counts);
  const creds = seedCredentials();
  const production = process.env.NODE_ENV === 'production';
  if (process.env.ADMIN_PASSWORD || production) console.log(`Admin login:  ${creds.adminEmail} (password from ADMIN_PASSWORD)`);
  else console.log(`Admin login:  ${creds.adminEmail} / ${creds.adminPassword}`);
  if (process.env.DEMO_PASSWORD || production) console.log(`Customer login (demo customer): ${creds.demoEmail} (password from DEMO_PASSWORD)`);
  else console.log(`Customer login (demo customer): ${creds.demoEmail} / ${creds.demoPassword}`);
}
