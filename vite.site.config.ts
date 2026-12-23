// Builds the public website in site/. The extension itself uses vite.config.ts.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import path from 'path';

export default defineConfig({
  root: path.resolve(__dirname, 'site'),
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  css: { postcss: { plugins: [tailwindcss({ config: path.resolve(__dirname, 'site/tailwind.config.ts') }), autoprefixer()] } },
  server: { port: 8090 },
  build: { outDir: '../site-dist', emptyOutDir: true },
});
