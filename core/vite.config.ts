import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      'specifyjs/hooks': path.resolve(__dirname, 'src/hooks/index.ts'),
      'specifyjs/dom': path.resolve(__dirname, 'src/dom/index.ts'),
      'specifyjs/server': path.resolve(__dirname, 'src/server/index.ts'),
      'specifyjs': path.resolve(__dirname, 'src/index.ts'),
    },
  },
  server: {
    port: 3000,
  },
});
