import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // Ensures relative asset paths so both http:// and file:/// work flawlessly
  server: {
    port: 5173,
    host: true
  }
});
