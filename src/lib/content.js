'use strict';

const { all, getSetting, setSetting, getJsonSetting } = require('./db');
const { safeJsonParse, toInt } = require('./util');

const DEFAULT_ANNOUNCEMENTS = ['20 ml & 50 ml', 'Made in Pune, India', 'Scents for everyone'];

const DEFAULT_HERO_SLIDES = [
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
];

function parseListSetting(key, fallback) {
  const raw = getSetting(key, '');
  if (!raw) return fallback;
  const parsed = safeJsonParse(raw, null);
  return Array.isArray(parsed) ? parsed : fallback;
}

function getSiteSettings() {
  return {
    store_name: getSetting('store_name', 'Senfluve'),
    store_tagline: getSetting('store_tagline', 'Eau de parfum, made in Pune.'),
    contact_email: getSetting('contact_email', 'senfluve@gmail.com'),
    contact_phone: getSetting('contact_phone', '+91 98765 43210'),
    address: getSetting(
      'address',
      'Senfluve Fragrance Studio, 2nd Floor, FC Road, Shivajinagar, Pune, Maharashtra 411005, India'
    ),
    grievance_name: getSetting('grievance_name', 'Meera Kulkarni'),
    grievance_email: getSetting('grievance_email', 'senfluve@gmail.com'),
    grievance_phone: getSetting('grievance_phone', '+91 98765 43211'),
    founder_story: getSetting(
      'founder_story',
      'Senfluve began in Pune with a simple belief: a fine fragrance should feel personal, never precious. What started as a small ritual of blending, testing and re-testing in a Pune studio grew into a collection made for everyday confidence. Today, every Senfluve eau de parfum is imagined, blended and bottled with care in India.'
    ),
    about_intro: getSetting(
      'about_intro',
      'We make considered eau de parfums for the way you actually live — clear, confident and easy to make your own.'
    ),
    announcements: parseListSetting('announcements', DEFAULT_ANNOUNCEMENTS),
    hero_slides: parseListSetting('hero_slides', DEFAULT_HERO_SLIDES),
    shipping_fee: Math.max(0, toInt(getSetting('shipping_fee', '49'), 49)),
    free_shipping_threshold: Math.max(0, toInt(getSetting('free_shipping_threshold', '699'), 699)),
  };
}

const EDITABLE_SETTING_KEYS = [
  'store_tagline',
  'contact_email',
  'contact_phone',
  'address',
  'grievance_name',
  'grievance_email',
  'grievance_phone',
  'founder_story',
  'about_intro',
  'shipping_fee',
  'free_shipping_threshold',
  'announcements',
  'hero_slides',
];

function updateSiteSettings(patch) {
  for (const key of EDITABLE_SETTING_KEYS) {
    if (patch[key] === undefined) continue;
    if (key === 'announcements' || key === 'hero_slides') {
      setSetting(key, JSON.stringify(patch[key]));
    } else {
      setSetting(key, String(patch[key]));
    }
  }
  return getSiteSettings();
}

function getAllSettingsRaw() {
  const rows = all('SELECT key, value FROM settings');
  const map = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

/* Public URL of the store (e.g. https://senfluve.com), used for canonical links, JSON-LD,
   robots.txt and the sitemap. When unset, callers fall back to the request's own host. */
function getSiteUrl() {
  const configured = String(process.env.SITE_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  // On Render, RENDER_EXTERNAL_URL is the service's built-in https://<name>.onrender.com URL.
  const renderUrl = String(process.env.RENDER_EXTERNAL_URL || '').trim();
  return renderUrl.replace(/\/+$/, '');
}

/* Demo credential hints (storefront account page + admin sign-in page) are shown in local
   development and hidden when NODE_ENV=production unless SHOW_DEMO_CREDENTIALS=1. */
function showDemoCredentials() {
  return process.env.NODE_ENV !== 'production' || process.env.SHOW_DEMO_CREDENTIALS === '1';
}

module.exports = {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_HERO_SLIDES,
  getSiteSettings,
  updateSiteSettings,
  getAllSettingsRaw,
  getSiteUrl,
  showDemoCredentials,
};
