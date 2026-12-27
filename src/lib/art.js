'use strict';

const { escapeHtml } = require('./util');

function normalizeHex(hex, fallback = '#C9A96E') {
  let value = String(hex || '').trim();
  if (!/^#?[0-9a-fA-F]{6}$/.test(value)) return fallback;
  if (!value.startsWith('#')) value = '#' + value;
  return value.toLowerCase();
}

function hexToRgb(hex) {
  const value = normalizeHex(hex).slice(1);
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const to = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function mix(hex, target, amount) {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  return rgbToHex({
    r: a.r + (b.r - a.r) * amount,
    g: a.g + (b.g - a.g) * amount,
    b: a.b + (b.b - a.b) * amount,
  });
}

function lighten(hex, amount) {
  return mix(hex, '#ffffff', amount);
}

function darken(hex, amount) {
  return mix(hex, '#121110', amount);
}

function bottleDrawing({ color, name, sizeLabel = '50 ML', uid = 'b' }) {
  const c = normalizeHex(color);
  const light = lighten(c, 0.42);
  const deep = darken(c, 0.28);
  const nameText = String(name || 'Senfluve');
  const nameSize = nameText.length > 13 ? 19 : nameText.length > 9 ? 23 : 29;
  return `
  <defs>
    <linearGradient id="${uid}-cap" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9A7A45"/><stop offset="0.28" stop-color="#E9D5AA"/><stop offset="0.55" stop-color="#C9A96E"/><stop offset="0.8" stop-color="#A8844D"/><stop offset="1" stop-color="#7C5D31"/>
    </linearGradient>
    <linearGradient id="${uid}-collar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#7C5D31"/><stop offset="0.5" stop-color="#E1C892"/><stop offset="1" stop-color="#94713D"/>
    </linearGradient>
    <linearGradient id="${uid}-liquid" x1="0" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="${light}"/><stop offset="0.48" stop-color="${c}"/><stop offset="1" stop-color="${deep}"/>
    </linearGradient>
    <linearGradient id="${uid}-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.58"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="0.8" stop-color="${light}" stop-opacity="0.26"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.45"/>
    </linearGradient>
    <linearGradient id="${uid}-label" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FCF9F3"/><stop offset="1" stop-color="#F0E9DC"/>
    </linearGradient>
    <clipPath id="${uid}-body-clip"><rect x="95" y="190" width="210" height="322" rx="44"/></clipPath>
    <filter id="${uid}-shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
    <filter id="${uid}-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <ellipse cx="200" cy="527" rx="118" ry="20" fill="#121110" opacity="0.22" filter="url(#${uid}-shadow)"/>
  <ellipse cx="200" cy="526" rx="75" ry="11" fill="#121110" opacity="0.2" filter="url(#${uid}-soft)"/>
  <!-- neck -->
  <rect x="168" y="150" width="64" height="50" rx="14" fill="${light}" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2"/>
  <!-- body glass -->
  <rect x="95" y="190" width="210" height="322" rx="44" fill="${c}" fill-opacity="0.18"/>
  <g clip-path="url(#${uid}-body-clip)">
    <rect x="95" y="268" width="210" height="250" fill="url(#${uid}-liquid)"/>
    <path d="M95 272 C 135 258, 168 286, 210 272 S 278 264, 305 274 L 305 300 L 95 300 Z" fill="${light}" opacity="0.55"/>
    <rect x="95" y="190" width="210" height="326" fill="url(#${uid}-glass)"/>
    <rect x="110" y="214" width="15" height="212" rx="7.5" fill="#ffffff" opacity="0.42"/>
    <rect x="130" y="214" width="4" height="128" rx="2" fill="#ffffff" opacity="0.28"/>
    <rect x="270" y="226" width="5" height="190" rx="2.5" fill="#ffffff" opacity="0.18"/>
    <path d="M95 464 C 130 486, 270 486, 305 464 L 305 512 L 95 512 Z" fill="#ffffff" opacity="0.14"/>
    <rect x="97" y="192" width="206" height="318" rx="42" fill="none" stroke="#ffffff" stroke-opacity="0.72" stroke-width="2.5"/>
  </g>
  <!-- glass bottom base -->
  <path d="M112 500 C 140 514, 260 514, 288 500" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>
  <!-- collar + cap -->
  <rect x="159" y="140" width="82" height="28" rx="7" fill="url(#${uid}-collar)"/>
  <rect x="159" y="160" width="82" height="3" fill="#6c502a" opacity="0.35"/>
  <rect x="148" y="58" width="104" height="88" rx="14" fill="url(#${uid}-cap)"/>
  <rect x="148" y="58" width="104" height="88" rx="14" fill="none" stroke="#ffffff" stroke-opacity="0.35"/>
  <rect x="160" y="68" width="11" height="62" rx="5.5" fill="#ffffff" opacity="0.34"/>
  <rect x="154" y="126" width="92" height="3" rx="1.5" fill="#6c502a" opacity="0.35"/>
  <rect x="178" y="50" width="44" height="12" rx="6" fill="url(#${uid}-cap)"/>
  <!-- label -->
  <rect x="128" y="308" width="144" height="146" rx="2" fill="url(#${uid}-label)" stroke="#8A6A36" stroke-opacity="0.4" stroke-width="1"/>
  <rect x="135" y="315" width="130" height="132" fill="none" stroke="#8A6A36" stroke-opacity="0.35" stroke-width="0.8"/>
  <text x="200" y="337" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="700" letter-spacing="3.2" fill="#121110">SENFLUVE</text>
  <line x1="172" y1="347" x2="228" y2="347" stroke="#8A6A36" stroke-width="0.8"/>
  <text x="200" y="381" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${nameSize}" fill="#121110">${escapeHtml(nameText)}</text>
  <text x="200" y="401" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="7.8" letter-spacing="2.2" fill="#5E574E">EAU DE PARFUM</text>
  <line x1="182" y1="416" x2="218" y2="416" stroke="#C9A96E" stroke-width="1"/>
  <text x="200" y="437" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="1.8" fill="#121110">${escapeHtml(String(sizeLabel).toUpperCase())}</text>
  `;
}

function vialSetDrawing({ uid = 'set' }) {
  const vials = [0, 1, 2, 3, 4]
    .map((i) => {
      const x = 136 + i * 68;
      const y = 360 - (i % 2) * 18;
      const colors = ['#D9B36C', '#E3B7A0', '#8B6B4A', '#C98A4B', '#9FB3A8'];
      return `
      <g transform="translate(${x} ${y})">
        <ellipse cx="28" cy="172" rx="24" ry="7" fill="#121110" opacity="0.2" filter="url(#${uid}-soft)"/>
        <rect x="9" y="34" width="38" height="132" rx="10" fill="${colors[i]}" fill-opacity="0.36" stroke="#ffffff" stroke-opacity="0.75" stroke-width="2"/>
        <rect x="12" y="86" width="32" height="76" rx="8" fill="${colors[i]}"/>
        <rect x="14" y="44" width="7" height="78" rx="3.5" fill="#ffffff" opacity="0.45"/>
        <rect x="10" y="24" width="36" height="16" rx="4" fill="url(#${uid}-gold)"/>
        <rect x="15" y="2" width="26" height="26" rx="5" fill="url(#${uid}-gold)"/>
        <rect x="19" y="7" width="5" height="16" rx="2.5" fill="#ffffff" opacity="0.3"/>
        <rect x="12" y="98" width="32" height="44" fill="#FBF8F2" opacity="0.93"/>
        <text x="28" y="116" text-anchor="middle" font-family="Georgia, serif" font-size="17" fill="#121110">0${i + 1}</text>
        <text x="28" y="129" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.8" letter-spacing="0.9" fill="#5E574E">SENFLUVE</text>
      </g>`;
    })
    .join('');

  return `
  <defs>
    <linearGradient id="${uid}-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9A7A45"/><stop offset="0.5" stop-color="#E9D5AA"/><stop offset="1" stop-color="#8A6A36"/></linearGradient>
    <linearGradient id="${uid}-box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f1c18"/><stop offset="1" stop-color="#0f0e0c"/></linearGradient>
    <filter id="${uid}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <ellipse cx="400" cy="760" rx="300" ry="42" fill="#121110" opacity="0.16" filter="url(#${uid}-soft)"/>
  <rect x="94" y="400" width="612" height="340" rx="10" fill="url(#${uid}-box)"/>
  <rect x="94" y="400" width="612" height="340" rx="10" fill="none" stroke="#C9A96E" stroke-opacity="0.5" stroke-width="2"/>
  <rect x="116" y="422" width="568" height="296" rx="4" fill="#E8D9B8" fill-opacity="0.12" stroke="#C9A96E" stroke-opacity="0.35"/>
  ${vials}
  <text x="400" y="702" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" letter-spacing="6" fill="#E8D9B8">THE DISCOVERY SET</text>
  `;
}

function bottleSvg(product, viewInput = 1) {
  const view = [1, 2, 3].includes(Number(viewInput)) ? Number(viewInput) : 1;
  const color = normalizeHex(product.bottle_color);
  const name = product.name || 'Senfluve';
  const type = product.type || 'perfume';
  const parent = type === 'set' ? 'setbg' : 'scentbg';
  const dark = mix(color, '#121110', 0.68);
  const light = mix(color, '#FBF8F2', 0.72);
  const uid = `p${view}`;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const labels = variants.map((v) => v.label);
  const bigLabel = labels.find((l) => /50/.test(l)) || labels[labels.length - 1] || '50 ml';
  const smallLabel = labels.find((l) => /20/.test(l)) || labels[0] || '20 ml';

  let content = '';
  if (type === 'set') {
    content = vialSetDrawing({ uid });
  } else if (view === 3) {
    content = `
      <circle cx="620" cy="330" r="230" fill="${color}" opacity="0.2"/>
      <rect x="0" y="770" width="800" height="230" fill="${dark}" opacity="0.1"/>
      <rect x="68" y="700" width="300" height="96" rx="4" fill="${light}" opacity="0.85"/>
      <rect x="430" y="740" width="280" height="66" rx="4" fill="${light}" opacity="0.7"/>
      <g transform="translate(80 28) scale(1.34)">${bottleDrawing({ color, name, sizeLabel: bigLabel, uid: `${uid}a` })}</g>
      <g transform="translate(400 190) scale(1.02)">${bottleDrawing({ color, name, sizeLabel: smallLabel, uid: `${uid}b` })}</g>
    `;
  } else {
    const rotation = view === 2 ? `rotate(-7 200 280)` : '';
    content = `
      <g transform="translate(110 84) scale(1.45)"><g ${rotation ? `transform="${rotation}"` : ''}>${bottleDrawing({ color, name, sizeLabel: bigLabel, uid })}</g></g>
    `;
  }

  const background = type === 'set'
    ? `<rect width="800" height="1000" fill="url(#${parent})"/>
       <circle cx="400" cy="380" r="310" fill="#C9A96E" opacity="0.12"/>
       <path d="M0 720 C 200 670, 600 670, 800 720 L 800 1000 L 0 1000 Z" fill="#E8D9B8" opacity="0.2"/>`
    : view === 1
      ? `<rect width="800" height="1000" fill="url(#${parent})"/>
         <circle cx="565" cy="290" r="255" fill="${color}" opacity="0.2"/>
         <circle cx="565" cy="290" r="255" fill="none" stroke="${dark}" stroke-opacity="0.16"/>
         <path d="M0 760 C 220 690, 540 700, 800 780 L 800 1000 L 0 1000 Z" fill="${color}" opacity="0.18"/>
         <path d="M0 835 C 230 760, 560 790, 800 860 L 800 1000 L 0 1000 Z" fill="${light}" opacity="0.55"/>
         <rect x="56" y="70" width="70" height="1" fill="${dark}" opacity="0.35"/>
         <text x="56" y="104" font-family="Georgia, serif" font-style="italic" font-size="26" fill="${dark}" opacity="0.55">Eau de parfum</text>`
      : view === 2
        ? `<rect width="800" height="1000" fill="url(#${parent})"/>
           <circle cx="250" cy="300" r="270" fill="${light}" opacity="0.6"/>
           <circle cx="620" cy="650" r="240" fill="${color}" opacity="0.22"/>
           <path d="M-40 690 C 160 560, 300 600, 420 760 C 530 900, 700 900, 860 720 L 860 1000 L -40 1000 Z" fill="${color}" opacity="0.34"/>
           <path d="M-40 790 C 180 640, 330 700, 450 850 C 570 980, 710 940, 860 810 L 860 1000 L -40 1000 Z" fill="${dark}" opacity="0.18"/>
           <path d="M630 90 C 700 250, 680 420, 590 540" fill="none" stroke="${dark}" stroke-opacity="0.2" stroke-width="1.2"/>
           <circle cx="690" cy="160" r="5" fill="${dark}" opacity="0.25"/>`
        : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-label="${escapeHtml(name)} demo product image">
  <defs>
    <linearGradient id="${parent}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${light}"/><stop offset="0.55" stop-color="${mix(color, '#F5F0E7', 0.82)}"/><stop offset="1" stop-color="${mix(color, '#E8D9B8', 0.5)}"/>
    </linearGradient>
  </defs>
  ${background}
  ${content}
</svg>`;
}

function heroBottleSvg(color, uid = 'hero', sizeLabel = '50 ML', name = 'Senfluve') {
  return `<svg class="hero-bottle-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" role="img" aria-label="Senfluve eau de parfum bottle illustration">
    ${bottleDrawing({ color: normalizeHex(color), name, sizeLabel, uid })}
  </svg>`;
}

const MOOD_ART = {
  Fresh: { bg1: '#EEF3EE', bg2: '#CFE0D5', main: '#8FA99A', deep: '#3F5B4C', accent: '#DDE8C9', label: 'Fresh' },
  Woody: { bg1: '#F4EEE6', bg2: '#E2D5C4', main: '#8B6B4A', deep: '#4A3524', accent: '#D9C4A7', label: 'Woody' },
  Floral: { bg1: '#FAF0ED', bg2: '#F0D6D2', main: '#C48F92', deep: '#7B4E53', accent: '#F3D9D1', label: 'Floral' },
  Warm: { bg1: '#FAF0E1', bg2: '#F1D6B7', main: '#C98A4B', deep: '#794A24', accent: '#E8C797', label: 'Warm' },
};

function moodSvg(mood = 'Fresh') {
  const c = MOOD_ART[mood] || MOOD_ART.Fresh;
  const gradId = `mood-${mood.toLowerCase()}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 560" role="img" aria-label="${escapeHtml(c.label)} mood fragrance illustration">
  <defs>
    <linearGradient id="${gradId}-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient>
    <linearGradient id="${gradId}-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset=".45" stop-color="${lighten(c.main, 0.4)}" stop-opacity=".55"/><stop offset="1" stop-color="${c.main}" stop-opacity=".9"/></linearGradient>
    <linearGradient id="${gradId}-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A6A36"/><stop offset=".5" stop-color="#E9D5AA"/><stop offset="1" stop-color="#94713D"/></linearGradient>
    <filter id="${gradId}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="${gradId}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="420" height="560" fill="url(#${gradId}-bg)"/>
  <circle cx="330" cy="130" r="125" fill="${c.accent}" opacity=".8"/>
  <circle cx="80" cy="420" r="150" fill="${c.main}" opacity=".16"/>
  <path d="M0 470 C 110 420, 230 440, 420 380 L 420 560 L 0 560 Z" fill="${c.deep}" opacity=".12"/>
  <!-- main bottle -->
  <ellipse cx="238" cy="502" rx="110" ry="18" fill="${c.deep}" opacity=".25" filter="url(#${gradId}-blur)"/>
  <rect x="207" y="112" width="62" height="44" rx="10" fill="url(#${gradId}-gold)"/>
  <rect x="198" y="86" width="80" height="52" rx="11" fill="url(#${gradId}-gold)"/>
  <rect x="210" y="92" width="10" height="36" rx="5" fill="#ffffff" opacity=".32"/>
  <rect x="214" y="148" width="48" height="24" rx="6" fill="${c.deep}" opacity=".14"/>
  <rect x="152" y="166" width="172" height="322" rx="58" fill="${c.main}" fill-opacity=".2" stroke="#ffffff" stroke-opacity=".75" stroke-width="3"/>
  <rect x="157" y="256" width="162" height="226" rx="50" fill="url(#${gradId}-glass)"/>
  <path d="M157 258 C 190 244, 225 268, 255 256 S 300 250, 319 260 L 319 300 L 157 300 Z" fill="${lighten(c.main, 0.45)}" opacity=".7"/>
  <rect x="170" y="194" width="14" height="192" rx="7" fill="#ffffff" opacity=".38"/>
  <rect x="194" y="320" width="112" height="112" rx="2" fill="#FBF8F2" opacity=".94" stroke="#8A6A36" stroke-opacity=".45"/>
  <rect x="200" y="326" width="100" height="100" fill="none" stroke="#8A6A36" stroke-opacity=".3" stroke-width=".8"/>
  <text x="250" y="350" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="700" letter-spacing="2.6" fill="#121110">SENFLUVE</text>
  <line x1="226" y1="360" x2="274" y2="360" stroke="#C9A96E" stroke-width=".8"/>
  <text x="250" y="389" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="23" fill="#121110">${escapeHtml(c.label)}</text>
  <text x="250" y="410" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="6.5" letter-spacing="1.8" fill="#5E574E">EAU DE PARFUM</text>
  <!-- outer ring + leaf -->
  <circle cx="56" cy="286" r="74" fill="none" stroke="${c.deep}" stroke-opacity=".25"/>
  <circle cx="56" cy="286" r="94" fill="none" stroke="${c.deep}" stroke-opacity=".12"/>
  <path d="M24 180 C 66 168, 92 188, 92 218 C 66 240, 30 228, 24 180 Z" fill="${c.main}" opacity=".55"/>
  <path d="M24 180 C 46 200, 64 216, 88 214" fill="none" stroke="${c.bg1}" stroke-width="1.4" opacity=".7"/>
  <circle cx="348" cy="322" r="7" fill="${c.accent}"/>
  <circle cx="372" cy="290" r="4" fill="${c.main}" opacity=".6"/>
</svg>`;
}

module.exports = { normalizeHex, bottleSvg, bottleDrawing, heroBottleSvg, vialSetDrawing, moodSvg, lighten, darken, mix };
