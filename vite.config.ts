import {defineConfig} from 'vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import {ViteMinifyPlugin} from "vite-plugin-minify";

export default defineConfig({
  plugins: [
    basicSsl(),
    ViteMinifyPlugin({
      collapseWhitespace: true,
      removeComments: true,
    }),
  ],
  server: {
    https: true,
  },
  build: {
    cssMinify: 'esbuild',
    minify: 'terser',
    terserOptions: {
      mangle: {
        toplevel: true,
      },
    },
  },
})
