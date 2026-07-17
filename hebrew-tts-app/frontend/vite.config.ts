import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// הגדרת Vite עבור פרויקט Hebrew TTS
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // פרוקסי מפנה בקשות API לשרת ה-backend
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
