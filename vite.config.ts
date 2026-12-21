import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the build works under a GitHub Pages project path
// (https://<user>.github.io/<repo>/) as well as at a domain root.
export default defineConfig({
  plugins: [react()],
  base: './',
});
