// Renders the app icon (public/icon.svg) to PNGs. Run: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

// A bold, tilted dumbbell in electric lime on graphite, with a soft glow.
// Everything sits inside the central 60% so Android's round/squircle masks never clip it.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="72%" cy="22%" r="95%">
      <stop offset="0" stop-color="#232812"/>
      <stop offset="0.55" stop-color="#121310"/>
      <stop offset="1" stop-color="#09090b"/>
    </radialGradient>
    <linearGradient id="lime" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e2ff79"/>
      <stop offset="1" stop-color="#b4ea1c"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="rotate(-32 256 256)">
    <g opacity="0.55" filter="url(#glow)">
      <rect x="150" y="236" width="212" height="40" rx="14" fill="#c8f53c"/>
      <rect x="128" y="166" width="58" height="180" rx="20" fill="#c8f53c"/>
      <rect x="326" y="166" width="58" height="180" rx="20" fill="#c8f53c"/>
    </g>
    <rect x="170" y="238" width="172" height="36" rx="12" fill="url(#lime)"/>
    <rect x="86" y="196" width="40" height="120" rx="15" fill="url(#lime)"/>
    <rect x="386" y="196" width="40" height="120" rx="15" fill="url(#lime)"/>
    <rect x="130" y="160" width="56" height="192" rx="19" fill="url(#lime)"/>
    <rect x="326" y="160" width="56" height="192" rx="19" fill="url(#lime)"/>
    <rect x="130" y="160" width="56" height="192" rx="19" fill="url(#shine)"/>
    <rect x="326" y="160" width="56" height="192" rx="19" fill="url(#shine)"/>
    <rect x="86" y="196" width="40" height="120" rx="15" fill="url(#shine)"/>
    <rect x="386" y="196" width="40" height="120" rx="15" fill="url(#shine)"/>
  </g>
</svg>`;

writeFileSync('public/icon.svg', svg);
const src = Buffer.from(readFileSync('public/icon.svg'));
for (const size of [192, 512]) await sharp(src).resize(size, size).png().toFile(`public/icon-${size}.png`);
await sharp(src).resize(180, 180).png().toFile('public/apple-touch-icon.png');
console.log('icons written');
