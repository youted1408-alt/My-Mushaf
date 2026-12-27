import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    // Use relative base paths so dist/ works at any root or subpath (e.g. Free4Talk External App)
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Free4Talk External App packaging:
      // 1) Emits dist/index.htm directly instead of dist/index.html
      // 2) Guarantees public/icon.png is copied to dist/icon.png
      {
        name: 'free4talk-external-app-build',
        apply: 'build',
        generateBundle(_options, bundle): void {
          const htmlAsset = bundle['index.html'];
          if (htmlAsset) {
            htmlAsset.fileName = 'index.htm';
            bundle['index.htm'] = htmlAsset;
            delete bundle['index.html'];
          }
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const htmlPath = path.resolve(distDir, 'index.html');
          const htmPath = path.resolve(distDir, 'index.htm');
          const publicIconPath = path.resolve(rootDir, 'public/icon.png');
          const distIconPath = path.resolve(distDir, 'icon.png');

          if (fs.existsSync(htmlPath)) {
            fs.copyFileSync(htmlPath, htmPath);
            fs.unlinkSync(htmlPath);
          }

          if (fs.existsSync(publicIconPath)) {
            fs.copyFileSync(publicIconPath, distIconPath);
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': rootDir,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
