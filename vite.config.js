import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: mode === 'singlefile' ? [viteSingleFile()] : [],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: 'app.html'
    }
  }
}));
