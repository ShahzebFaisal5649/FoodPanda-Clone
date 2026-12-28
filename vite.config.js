import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In development the API runs inside Vite, backed by PGlite unless DATABASE_URL is set.
const api = () => ({
  name: 'zestrun-api',
  configureServer(server) {
    process.env.PGLITE_DIR ??= '.pglite';
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/api/')) return next();
      const { nodeHandler } = await server.ssrLoadModule('/server/app.js');
      return nodeHandler(req, res);
    });
  },
});

export default defineConfig({
  plugins: [tailwindcss(), react(), api()],
  server: { port: 4130 },
  build: { chunkSizeWarningLimit: 900 },
})
