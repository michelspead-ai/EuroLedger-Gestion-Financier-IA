import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

function isRemotePreviewHmrDisabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.DISABLE_HMR === 'true') return true;
  if (env.DISABLE_HMR === 'false') return false;
  const appUrl = (env.APP_URL || '').toLowerCase();
  return Boolean(env.K_SERVICE) || appUrl.includes('.run.app');
}

export default defineConfig(() => {
  const disableHmr = isRemotePreviewHmrDisabled();

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          id: '/',
          name: 'EuroLedger — Gestão Financeira & Faturas IA',
          short_name: 'EuroLedger',
          description: 'SaaS europeu (RGPD) de gestão financeira, faturas IA, inventário e exportação contábil FEC.',
          theme_color: '#0F172A',
          background_color: '#F8FAFC',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallbackDenylist: [/^\/api\//],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        devOptions: {
          enabled: !disableHmr,
          type: 'module',
        },
      }),
      // When HMR is disabled in the remote Cloud Run / AI Studio preview,
      // Vite 8 still injects /@vite/client which attempts a WebSocket connection
      // to blocked port 24678. Skip only the HMR transport.connect() call without
      // suppressing real application errors or unhandled rejections.
      ...(disableHmr
        ? [
            {
              name: 'disable-remote-hmr-client',
              apply: 'serve' as const,
              transform(code: string, id: string) {
                if (!id.includes('vite/dist/client/client.mjs')) return null;
                const connectCall = 'transport.connect(createHMRHandler(handleMessage));';
                if (!code.includes(connectCall)) return null;
                return {
                  code: code.replace(
                    connectCall,
                    '/* Vite HMR WebSocket disabled in remote preview (server.ws=false) */',
                  ),
                  map: null,
                };
              },
            },
          ]
        : []),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: disableHmr
      ? {
          hmr: false as const,
          ws: false as const,
          watch: null,
        }
      : {
          hmr: true as const,
          watch: {},
        },
  };
});
