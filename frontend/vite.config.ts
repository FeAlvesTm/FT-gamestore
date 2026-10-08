import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Força o Vite a usar estritamente a mesma instância do React para todas as libs
    dedupe: ["react", "react-dom"],
  },
});
