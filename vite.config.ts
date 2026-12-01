import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' agar hasil build bisa di-host di mana saja (GitHub Pages, Vercel, Netlify)
export default defineConfig({
  base: './',
  plugins: [react()],
});
