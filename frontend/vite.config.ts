import { defineConfig } from "vite";

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    lib: {
      entry: "src/events-map.ts",
      formats: ["es"],
    },
  },
  server: {
    port: 3000,
  },
});
