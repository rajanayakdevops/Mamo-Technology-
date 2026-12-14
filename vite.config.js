import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward all /api/* requests to the Express backend
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on("error", (err) => {
            console.error("[vite proxy error]", err.message);
          });
        },
      },
    },
  },
  build: {
    // Raise warning threshold — pdf.worker is intentionally large
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          "vendor-react": ["react", "react-dom"],
          // Charts — heavy, rarely changes
          "vendor-recharts": ["recharts"],
          // PDF generation
          "vendor-pdf": ["jspdf", "html2canvas"],
          // Supabase client
          "vendor-supabase": ["@supabase/supabase-js"],
          // Icons
          "vendor-icons": ["lucide-react"],
        },
      },
    },
  },
});
