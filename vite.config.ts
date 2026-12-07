
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  return {
    // GitHub Pages repository deployment
    base: process.env.GITHUB_ACTIONS === 'true'
      ? '/FFITDEMO/'
      : '/',

    plugins: [
      react(),
      tailwindcss(),

      // Preserve unbundled source assets in production.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',

        closeBundle() {
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(
            distDir,
            'src/assets'
          );

          if (
            fs.existsSync(distDir) &&
            fs.existsSync(srcAssets)
          ) {
            fs.mkdirSync(path.dirname(distAssets), {
              recursive: true
            });

            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true
            });
          }
        }
      }
    ],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.')
      }
    },

    server: {
      // Preserve AI Studio HMR behavior.
      hmr: process.env.DISABLE_HMR !== 'true',

      // Disable file watching during agent edits.
      watch: process.env.DISABLE_HMR === 'true'
        ? null
        : {}
    }
  };
});
