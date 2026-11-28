import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Meri Dukaan',
        short_name: 'Meri Dukaan',
        description: 'Meri Dukaan Billing, Stock, Return/Exchange & Khata PWA',
        theme_color: '#ff7a00',
        background_color: '#f4f5f9',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/'
      }
    })
  ]
});
