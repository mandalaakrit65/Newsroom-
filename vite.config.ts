import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          news_home: path.resolve(__dirname, 'news-website/index.html'),
          news_article: path.resolve(__dirname, 'news-website/article.html'),
          news_bookmarks: path.resolve(__dirname, 'news-website/bookmarks.html'),
          news_categories: path.resolve(__dirname, 'news-website/categories.html'),
          news_about: path.resolve(__dirname, 'news-website/about.html'),
          news_privacy: path.resolve(__dirname, 'news-website/privacy.html'),
          news_contact: path.resolve(__dirname, 'news-website/contact.html'),
          news_search: path.resolve(__dirname, 'news-website/search.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
