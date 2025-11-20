import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@jko/docid-verifier': path.resolve(__dirname, '../../src/index.ts'),
      },
    },
    optimizeDeps: {
      exclude: ['@jko/docid-verifier'],
    },
    publicDir: 'public',
    server: {
      fs: {
        allow: ['..'],
      },
    },
    define: {
      'import.meta.env.VITE_APP_MODE': JSON.stringify(mode === 'auto' ? 'auto' : 'manual'),
    },
  };
});



