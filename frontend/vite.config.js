import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'art/*.webp'],
      manifest: {
        name: 'Mall Bites Canteen',
        short_name: 'Mall Bites',
        description: 'Order chai, snacks and lunch from the mall canteen',
        theme_color: '#fbd472',
        background_color: '#fdf8ec',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp,png,woff2}'],
        runtimeCaching: [
          {
            // Only public data is cached for offline use, never orders or Khata details
            urlPattern: ({ url }) => /\/api\/(menu|settings)$/.test(url.pathname),
            handler: 'NetworkFirst',
            method: 'GET',
            options: { cacheName: 'public-api', networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
  server: { port: 5173 },
})
