import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://notyce.systems",
  vite: {
    build: {
      // Oldest supported browsers. The build adds vendor prefixes and a
      // light-dark() fallback for them.
      cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
    },
  },
});
