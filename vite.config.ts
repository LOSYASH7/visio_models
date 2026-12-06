import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
  build: {
    // TensorFlow.js грузится отдельным чанком только на вкладке распознавания
    chunkSizeWarningLimit: 1500,
  },
})
