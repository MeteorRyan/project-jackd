import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      // 'prompt' lets main.tsx hold an update until no workout is in progress.
      registerType: 'prompt',
      includeAssets: ['icon-192.png', 'icon-512.png', 'sw-notify.js'],
      manifest: {
        name: 'Jackd',
        short_name: 'Jackd',
        description: 'Simple offline workout tracker',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0c0d10',
        theme_color: '#0c0d10',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg}'], importScripts: ['sw-notify.js'] },
    }),
  ],
});
