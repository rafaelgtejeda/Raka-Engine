import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import {readFileSync} from "node:fs";
const version=JSON.parse(readFileSync(new URL("../../package.json",import.meta.url),"utf8")).version;
export default defineConfig({
  define:{__RAKA_BUILD_VERSION__:JSON.stringify(version),__RAKA_BUILD_COMMIT__:JSON.stringify(process.env.RAKA_BUILD_COMMIT??process.env.GITHUB_SHA??"local-unidentified")},
  build:{rollupOptions:{input:{
    main:fileURLToPath(new URL("./index.html",import.meta.url)),
    brincadeiras:fileURLToPath(new URL("./brincadeiras.html",import.meta.url)),
    biomas:fileURLToPath(new URL("./biomas.html",import.meta.url)),
    desastres:fileURLToPath(new URL("./desastres.html",import.meta.url)),
    agua:fileURLToPath(new URL("./agua.html",import.meta.url)),
    scene:fileURLToPath(new URL("./scene.html",import.meta.url)),
    geoworld:fileURLToPath(new URL("./geoworld.html",import.meta.url)),
    trafego:fileURLToPath(new URL("./trafego.html",import.meta.url))
  }}}
});

