import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  build:{rollupOptions:{input:{
    main:fileURLToPath(new URL("./index.html",import.meta.url)),
    brincadeiras:fileURLToPath(new URL("./brincadeiras.html",import.meta.url)),
    biomas:fileURLToPath(new URL("./biomas.html",import.meta.url)),
    desastres:fileURLToPath(new URL("./desastres.html",import.meta.url)),
    agua:fileURLToPath(new URL("./agua.html",import.meta.url)),
    scene:fileURLToPath(new URL("./scene.html",import.meta.url)),
    geoworld:fileURLToPath(new URL("./geoworld.html",import.meta.url))
  }}}
});
