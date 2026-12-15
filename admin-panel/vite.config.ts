import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 800, // Firebase (sign-in + database) is one file of ~700 kB, cached after the first visit
    // libraries in their own files: browsers keep them cached between updates of the panel
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('xlsx')) return 'xlsx';
          // Storage and server functions stay in their own files: they load only when used
          if (/[\\/]@?firebase[\\/](storage|functions)/.test(id)) return;
          if (id.includes('firebase')) return 'firebase';
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) return 'react';
          if (id.includes('lucide-react')) return 'icons';
        },
      },
    },
  },
})
