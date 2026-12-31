import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Three.js alone is over the default warning size. It is loaded separately, after the text.
  build: { chunkSizeWarningLimit: 800 },
});
