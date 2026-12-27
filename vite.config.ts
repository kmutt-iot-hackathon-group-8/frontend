import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const api = process.env.API_URL ?? "http://127.0.0.1:3000";

export default defineConfig({
  plugins: [tailwindcss(), react({ babel: { plugins: ["babel-plugin-react-compiler"] } })],
  server: {
    host: true,
    proxy: { "/api": api },
  },
});
