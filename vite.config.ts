import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'lucide-react'],
          passages_elementary: [
            './src/data/passages/batch_01.json',
            './src/data/passages/batch_02.json',
            './src/data/passages/batch_03.json',
          ],
          passages_middle: [
            './src/data/passages/batch_04.json',
            './src/data/passages/batch_05.json',
            './src/data/passages/batch_06.json',
          ],
          passages_high: [
            './src/data/passages/batch_07.json',
            './src/data/passages/batch_08.json',
            './src/data/passages/batch_09.json',
            './src/data/passages/batch_10.json',
          ],
          drills: [
            './src/data/drills/drills_elementary.json',
            './src/data/drills/drills_middle.json',
            './src/data/drills/drills_high.json',
          ],
        },
      },
    },
  },
});
