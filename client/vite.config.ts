import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    fs: { allow: ['.', '../shared', '../node_modules/zod'] },
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
});
