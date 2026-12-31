import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const temp = mkdtempSync(join(tmpdir(), "raka-geo-project-"));
const browser = await chromium.launch({ ...(process.env.RAKA_CHROMIUM_PATH?{executablePath:process.env.RAKA_CHROMIUM_PATH}:{}), args: ["--enable-unsafe-swiftshader"] });
const evidence = { cases: [], errors: [] };
try {
  const studio = await browser.newPage({ viewport: { width: 1000, height: 800 }, acceptDownloads: true });
  studio.on("pageerror", e => evidence.errors.push(String(e)));
  await studio.goto("http://127.0.0.1:5174/");
  await studio.getByRole("button", { name: "Carregar exemplo sintético", exact: true }).click();
  await studio.getByLabel("Tiles por chunk", { exact: true }).selectOption("8");
  await studio.getByRole("button", { name: "Gerar prévia geográfica" }).click();
  const studioStatus = studio.locator("#geo-preview-status");
  await studioStatus.waitFor();
  const stats = await studioStatus.evaluate(el => ({
    roads: Number(el.dataset.roads), chunks: Number(el.dataset.chunks), fallbacks: Number(el.dataset.fallbacks),
  }));
  assert.equal(stats.roads, 3);
  assert.equal(stats.fallbacks, 1);
  assert.ok(stats.chunks > 2);
  // Unsaved form edits cannot alter the already generated project snapshot.
  const seedInput = studio.getByLabel("Seed", { exact: true });
  await seedInput.fill("999");
  const [download] = await Promise.all([
    studio.waitForEvent("download"),
    studio.getByRole("button", { name: "Baixar projeto GeoWorld" }).click(),
  ]);
  const path = join(temp, "raka-geoworld.json");
  await download.saveAs(path);
  const project = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(project.format, "raka-geoworld");
  assert.equal(project.version, 1);
  assert.equal(project.options.seed, 317);
  assert.equal(project.options.chunkSize, 8);
  assert.deepEqual(project.options.origin, { lat: 0, lon: 0 });
  assert.equal(project.provenance.kind, "synthetic");
  assert.equal(JSON.parse(project.source).features.length, 3);
  evidence.cases.push({ name: "studio-project-export-snapshot", ...stats, options: project.options, provenance: project.provenance });

  await studio.getByLabel("Importar projeto GeoWorld", { exact: true }).setInputFiles(path);
  await studio.waitForFunction(() => document.querySelector('input[aria-label="Seed"]')?.value === "317");
  assert.equal(await seedInput.inputValue(), "317");
  assert.equal(await studio.getByLabel("Latitude da origem").inputValue(), "0");
  assert.equal(await studio.getByLabel("Tiles por chunk").inputValue(), "8");
  assert.equal(await studioStatus.getAttribute("data-chunks"), String(stats.chunks));
  evidence.cases.push({ name: "studio-project-reopen", chunks: stats.chunks });

  const page = await browser.newPage({ viewport: { width: 900, height: 760 } });
  page.on("pageerror", e => evidence.errors.push(String(e)));
  await page.goto("http://127.0.0.1:5173/geoworld.html");
  const input = page.getByLabel("Arquivo do projeto GeoWorld", { exact: true });
  await page.waitForFunction(() => !document.querySelector("#geo-project-file").disabled);
  await input.setInputFiles(path);
  await page.waitForFunction(() => document.querySelector("#geo-status")?.dataset.rendered === "64");
  const status = page.locator("#geo-status");
  assert.equal(await status.getAttribute("data-roads"), String(stats.roads));
  assert.equal(await status.getAttribute("data-chunks"), String(stats.chunks));
  assert.equal(await status.getAttribute("data-fallbacks"), String(stats.fallbacks));
  assert.match(await page.locator("#geo-source").textContent(), /Exemplo sintético/);
  assert.equal(await page.locator("#geo-coordinate").getAttribute("data-x"), "0");
  assert.equal(await page.locator("#geo-coordinate").getAttribute("data-y"), "0");
  const canvas = page.locator("#geo-game canvas");
  assert.equal(await canvas.count(), 1);
  // For an 8x8 chunk at scale 1, local cell (0,0) is centered on x,
  // 112px above the center of its projected 256px height.
  const rect = await canvas.boundingBox();
  await canvas.click({ position: { x: rect.width / 2, y: rect.height / 2 - 112 } });
  assert.match(await page.locator("#geo-selection").textContent(), /célula \(0, 0\).*asphalt/);
  await page.screenshot({ path: "geoworld-project-dry.png", fullPage: true });
  evidence.cases.push({ name: "player-hydrate-and-select", active: Number(await status.getAttribute("data-active")) });

  const climate = page.locator("#geo-climate");
  await page.getByRole("button", { name: "Chuva (+60 s)", exact: true }).click();
  assert.equal(await climate.getAttribute("data-wetness"), "0.5000");
  await page.waitForTimeout(150);
  await page.screenshot({ path: "geoworld-project-wet.png", fullPage: true });
  const before = await page.locator("#geo-coordinate").textContent();
  const previous = page.getByRole("button", { name: "Chunk anterior", exact: true });
  const following = page.getByRole("button", { name: "Próximo chunk", exact: true });
  const backwards = await previous.isEnabled();
  await (backwards ? previous : following).click();
  assert.notEqual(await page.locator("#geo-coordinate").textContent(), before);
  assert.equal(await climate.getAttribute("data-wetness"), "0.5000");
  await page.getByRole("button", { name: "Sol (+60 s)", exact: true }).click();
  await (backwards ? following : previous).click();
  assert.equal(await page.locator("#geo-coordinate").textContent(), before);
  assert.equal(await climate.getAttribute("data-wetness"), "0.2000");
  evidence.cases.push({ name: "climate-through-chunk-switch", wetnessAfterRain: .5, wetnessAfterSun: .2 });

  // Authored grid aligned to the shared geographic tile coordinate system.
  const waterConfig={version:1,preset:"urban",width:8,height:8,cellMeters:project.options.metersPerTile,flowRate:1,tideAmplitude:0,tidePeriod:120,cells:Array.from({length:64},(_,i)=>({elevation:.01*(i%8),depth:0,infiltration:0,drain:0,boundary:"none",level:0}))};
  await page.getByLabel("Configuração de água (origem no chunk selecionado)",{exact:true}).setInputFiles({name:"water.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(waterConfig))});
  await page.waitForFunction(()=>document.querySelector("#geo-water-status")?.textContent.includes("Água na região"));
  await page.getByRole("button",{name:"Chuva (+60 s)",exact:true}).click();
  const water=page.locator("#geo-water-status");
  const stored=Number(await water.getAttribute("data-stored"));assert.ok(stored>0);
  assert.ok(Math.abs(Number(await water.getAttribute("data-balance")))<1e-6);
  await (backwards?previous:following).click();
  assert.equal(Number(await water.getAttribute("data-stored")),stored);
  await (backwards?following:previous).click();
  await page.screenshot({path:"geoworld-project-water.png",fullPage:true});
  evidence.cases.push({name:"authored-water-shared-weather-and-chunk",stored});
  const preservedWetness=await climate.getAttribute("data-wetness");
  // Invalid documents cannot overwrite the active map or its climate.
  await input.setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from('{"format":"raka-geoworld","version":2}') });
  await page.waitForFunction(() => document.querySelector("#geo-error")?.textContent.includes("preservado"));
  assert.equal(await status.getAttribute("data-roads"), String(stats.roads));
  assert.equal(await climate.getAttribute("data-wetness"), preservedWetness);
  assert.equal(Number(await water.getAttribute("data-stored")),stored);
  evidence.cases.push({ name: "invalid-project-preserves-map-climate" });
  // GeoWorld disaster director operates over the already attached water region.
  await page.getByText("Desastres na região de água",{exact:true}).click();
  await page.getByRole("button",{name:"Agendar desastre",exact:true}).click();
  await page.getByRole("button",{name:"Avançar desastre (+5 s)",exact:true}).click();
  const impact=Number(await water.getAttribute("data-surface-inflow"));
  assert.ok(impact>0);assert.ok(Math.abs(Number(await water.getAttribute("data-balance")))<1e-6);
  assert.equal(await page.locator("#geo-disaster-status").getAttribute("data-elapsed"),"5");
  const afterHazard=Number(await water.getAttribute("data-stored"));
  await (backwards?previous:following).click();
  assert.equal(Number(await water.getAttribute("data-stored")),afterHazard);
  await (backwards?following:previous).click();
  evidence.cases.push({name:"geoworld-disaster-reuses-water-and-chunk",surfaceInflow:impact,stored:afterHazard});
  await page.screenshot({path:"geoworld-project-disaster.png",fullPage:true});
  await input.setInputFiles(path);
  await page.waitForFunction(() => document.querySelector("#geo-climate")?.dataset.wetness === "0.0000");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  assert.equal(await canvas.count(), 1);
  await page.screenshot({ path: "geoworld-project-mobile.png", fullPage: true });
  evidence.cases.push({ name: "mobile-viewport-reload", horizontalOverflow: false });
  // Road infrastructure: Studio authoring, project round-trip, shared Player clock.
  await studio.getByText("Infraestrutura viária (buracos, lombadas, placas e semáforos)",{exact:true}).click();
  await studio.getByRole("button",{name:"Inserir exemplo de elementos"}).click();
  await studio.getByRole("button",{name:"Gerar prévia geográfica"}).click();
  assert.equal(await studio.locator('section[aria-labelledby="geoworld-title"] [role="alert"]').count(),0);
  const [roadsDownload]=await Promise.all([studio.waitForEvent("download"),studio.getByRole("button",{name:"Baixar projeto GeoWorld"}).click()]);
  const roadsPath=join(temp,"roads.json");await roadsDownload.saveAs(roadsPath);
  const roadsProject=JSON.parse(readFileSync(roadsPath,"utf8"));
  assert.equal(roadsProject.options.fixtures.length,9);
  await studio.getByLabel("Importar projeto GeoWorld",{exact:true}).setInputFiles(roadsPath);
  await studio.waitForFunction(()=>document.querySelector('[aria-label="Elementos viários em JSON"]')?.value.includes("semaforo"));
  await page.setViewportSize({width:900,height:760});
  await input.setInputFiles(roadsPath);
  await page.waitForFunction(()=>document.querySelector("#geo-road-status")?.dataset.fixtures==="3");
  // Signals at global (13,0) are in chunk (1,0), which is not the initial chunk.
  for(let i=0;i<stats.chunks;i++){
    if(await page.locator("#geo-coordinate").getAttribute("data-x")==="1" && await page.locator("#geo-coordinate").getAttribute("data-y")==="0")break;
    assert.ok(await following.isEnabled());await following.click();
  }
  const roadStatus=page.locator("#geo-road-status");
  assert.equal(await roadStatus.getAttribute("data-signal-x"),"green");
  assert.ok(Number(await roadStatus.getAttribute("data-surface-details"))>0);
  assert.equal(await roadStatus.getAttribute("data-junction-paint"),"0");
  for(let i=0;i<15;i++)await page.getByRole("button",{name:"Avançar sinalização (+1 s)"}).click();
  assert.equal(await roadStatus.getAttribute("data-signal-x"),"amber");
  await previous.click();await following.click();
  assert.equal(await roadStatus.getAttribute("data-signal-x"),"amber");
  await page.screenshot({path:"geoworld-project-roads.png",fullPage:true});
  evidence.cases.push({name:"road-fixtures-studio-player-chunk-clock",fixtures:9,signal:"amber",surfaceDetails:Number(await roadStatus.getAttribute("data-surface-details")),junctionCenterlines:0});
  // Lighting project authored in Studio, then sampled in the same GeoWorld session.
  await studio.getByText("Postes e iluminação pública",{exact:true}).click();
  await studio.getByRole("button",{name:"Inserir postes sintéticos"}).click();
  await studio.getByRole("button",{name:"Gerar prévia geográfica"}).click();
  assert.equal(await studio.locator('section[aria-labelledby="geoworld-title"] [role="alert"]').count(),0);
  const [lampDownload]=await Promise.all([studio.waitForEvent("download"),studio.getByRole("button",{name:"Baixar projeto GeoWorld"}).click()]);
  const lampPath=join(temp,"lamps.json");await lampDownload.saveAs(lampPath);
  assert.equal(JSON.parse(readFileSync(lampPath,"utf8")).options.streetLamps.length,2);
  await input.setInputFiles(lampPath);
  const lampStatus=page.locator("#geo-lamp-status");
  await page.waitForFunction(()=>document.querySelector("#geo-lamp-status")?.dataset.posts==="2");
  assert.equal(await lampStatus.getAttribute("data-lit"),"0");
  await page.getByLabel("Iluminação",{exact:true}).selectOption("21");
  assert.equal(await lampStatus.getAttribute("data-lit"),"2");
  await page.screenshot({path:"geoworld-project-lamps-night.png",fullPage:true});
  await page.getByLabel("Circuitos ligados",{exact:true}).uncheck();
  assert.equal(await lampStatus.getAttribute("data-lit"),"0");
  await page.getByLabel("Circuitos ligados",{exact:true}).check();
  assert.equal(await lampStatus.getAttribute("data-lit"),"2");
  evidence.cases.push({name:"authored-street-lighting-clock-circuit",posts:2,lights:Number(await lampStatus.getAttribute("data-lights"))});
  // Storm drains: authoring keeps other fixtures, and a single water ledger
  // accounts for the effective (partly clogged) capacity through a failure.
  await studio.getByRole("button",{name:"Acrescentar bueiro sintético"}).click();
  await studio.getByRole("button",{name:"Gerar prévia geográfica"}).click();
  assert.equal(await studio.locator('section[aria-labelledby="geoworld-title"] [role="alert"]').count(),0);
  const [drainDownload]=await Promise.all([studio.waitForEvent("download"),studio.getByRole("button",{name:"Baixar projeto GeoWorld"}).click()]);
  const drainPath=join(temp,"drains.json");await drainDownload.saveAs(drainPath);
  const drainProject=JSON.parse(readFileSync(drainPath,"utf8"));
  assert.equal(drainProject.options.fixtures.length,10);
  assert.equal(drainProject.options.fixtures.find(f=>f.kind==="storm-drain").clogging,.25);
  await input.setInputFiles(drainPath);
  const drainStatus=page.locator("#geo-drain-status");
  await page.waitForFunction(()=>document.querySelector("#geo-drain-status")?.dataset.authored==="1");
  await page.getByLabel("Configuração de água (origem no chunk selecionado)",{exact:true}).setInputFiles({
    name:"drain-water.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...waterConfig,flowRate:0,cells:waterConfig.cells.map(c=>({...c,elevation:0,depth:.1}))}))});
  await page.waitForFunction(()=>document.querySelector("#geo-drain-status")?.dataset.capacity==="15");
  await page.getByLabel("Bueiros operacionais",{exact:true}).uncheck();
  assert.equal(await drainStatus.getAttribute("data-capacity"),"0");
  await page.getByRole("button",{name:"Chuva (+60 s)",exact:true}).click();
  assert.equal(await drainStatus.getAttribute("data-removed"),"0");
  await page.getByLabel("Bueiros operacionais",{exact:true}).check();
  await page.getByRole("button",{name:"Chuva (+60 s)",exact:true}).click();
  const removed=Number(await drainStatus.getAttribute("data-removed"));
  assert.ok(Math.abs(removed-.9)<1e-8);
  assert.ok(Math.abs(Number(await water.getAttribute("data-balance")))<1e-6);
  await previous.click();await following.click();
  assert.equal(Number(await drainStatus.getAttribute("data-removed")),removed);
  await page.screenshot({path:"geoworld-project-drainage.png",fullPage:true});
  evidence.cases.push({name:"road-drainage-single-water-ledger",capacityLitersPerSecond:15,removedCubicMeters:removed,balance:Number(await water.getAttribute("data-balance"))});
  // Real Player + Pixi camera redraw measurement; compare pixels inside the
  // same runner before/during/after movement, not against an approved baseline.
  await page.getByText("Diagnóstico de desempenho",{exact:true}).click();
  const profile=page.locator("#geo-profile-status");
  await page.getByRole("button",{name:"Medir desempenho",exact:true}).click();
  await page.getByRole("button",{name:"Cancelar medição",exact:true}).click();
  assert.equal(await profile.getAttribute("data-state"),"cancelled");
  assert.ok(await page.getByRole("button",{name:"Exportar diagnóstico JSON",exact:true}).isDisabled());
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  await settle();
  const beforeCamera=await canvas.screenshot();
  const elapsedBefore=await climate.getAttribute("data-seconds");
  await page.getByRole("button",{name:"Medir desempenho",exact:true}).click();
  await page.waitForTimeout(500);
  const movingCamera=await canvas.screenshot();
  await page.waitForFunction(()=>document.querySelector("#geo-profile-status")?.dataset.state==="complete",{},{timeout:30000});
  await settle();
  const afterCamera=await canvas.screenshot();
  const pixelDiff=await page.evaluate(async({before,moving,after})=>{
    async function decode(base64){
      const img=new Image();img.src="data:image/png;base64,"+base64;await img.decode();
      const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
      const g=c.getContext("2d");g.drawImage(img,0,0);
      return g.getImageData(0,0,c.width,c.height).data;
    }
    const a=await decode(before),b=await decode(moving),c=await decode(after);
    if(a.length!==b.length||a.length!==c.length)throw new Error("Different canvas capture dimensions");
    let movingPixels=0,resetPixels=0;
    for(let i=0;i<a.length;i+=4){
      if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)movingPixels++;
      if(Math.max(Math.abs(a[i]-c[i]),Math.abs(a[i+1]-c[i+1]),Math.abs(a[i+2]-c[i+2]))>8)resetPixels++;
    }
    return {motionFraction:movingPixels/(a.length/4),resetDifference:resetPixels/(a.length/4)};
  },{before:beforeCamera.toString("base64"),moving:movingCamera.toString("base64"),after:afterCamera.toString("base64")});
  assert.ok(pixelDiff.motionFraction>.001,"Camera movement must produce a visible image change");
  assert.ok(pixelDiff.resetDifference<.005,"Scene must substantially return to its original pixels");
  assert.equal(await climate.getAttribute("data-seconds"),elapsedBefore,"Profiling must not advance climate");
  const [profileDownload]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Exportar diagnóstico JSON",exact:true}).click()]);
  const profilePath=join(temp,"profile.json");await profileDownload.saveAs(profilePath);
  const report=JSON.parse(readFileSync(profilePath,"utf8"));
  assert.equal(report.scenario.seed,317);assert.equal(report.scenario.scenario,"geoworld-camera-redraw");
  assert.equal(report.timings.state,"complete");assert.ok(report.timings.measuredMs>=5000);
  assert.ok(report.timings.totalFrames>0);assert.ok(report.timings.intervals.p95Ms>=report.timings.intervals.p50Ms);
  assert.equal(report.scenario.gpuTimeMs,null);
  evidence.cases.push({name:"geoworld-camera-profile-and-reset",report,pixelDiff});
  writeFileSync("geoworld-project-profile.png",movingCamera);
  await page.screenshot({path:"geoworld-project-profile-result.png",fullPage:true});
  // Authored stacked road project: the existing player imports and checks
  // the same data used by the engine, not hardcoded UI verdicts.
  const levels={nodes:[{id:"a",x:0,y:0,z:0},{id:"b",x:40,y:0,z:0},{id:"c",x:20,y:-20,z:6},{id:"d",x:20,y:20,z:6},
    {id:"e",x:0,y:0,z:-5},{id:"f",x:40,y:0,z:-5}],
    segments:[{id:"road",from:"a",to:"b",kind:"ground",width:6,surface:"asphalt"},{id:"bridge",from:"c",to:"d",kind:"bridge",width:6,surface:"asphalt"},
    {id:"tunnel",from:"e",to:"f",kind:"tunnel",width:6,surface:"asphalt",clearance:4}]};
  await input.setInputFiles({name:"levels.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...project,options:{...project.options,levels}}))});
  await page.waitForFunction(()=>!document.querySelector("#geo-level-panel")?.hidden);
  await page.getByText("Colisão em pontes, rampas e túneis",{exact:true}).click();
  const result=page.locator("#geo-level-result"),verify=page.getByRole("button",{name:"Verificar travessia"});
  await page.getByLabel("Trecho",{exact:true}).selectOption("road");
  await verify.click();assert.equal(await result.getAttribute("data-sweep"),"clear");assert.equal(await result.getAttribute("data-route"),"road");
  await page.getByLabel("Altura (m)",{exact:true}).fill("5.6");
  await page.getByLabel("Comprimento (m)",{exact:true}).fill("10");
  await verify.click();assert.equal(await result.getAttribute("data-sweep"),"blocked");assert.equal(await result.getAttribute("data-route"),"none");
  assert.match(await result.textContent(),/tabuleiro/);
  await page.screenshot({path:"geoworld-project-levels-blocked.png",fullPage:true});
  await page.getByLabel("Trecho",{exact:true}).selectOption("bridge");
  await verify.click();assert.equal(await result.getAttribute("data-sweep"),"clear");
  await page.getByLabel("Trecho",{exact:true}).selectOption("tunnel");
  await verify.click();assert.equal(await result.getAttribute("data-sweep"),"blocked");assert.match(await result.textContent(),/altura livre/);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await page.screenshot({path:"geoworld-project-levels-mobile.png",fullPage:true});
  evidence.cases.push({name:"authored-level-body-sweep-route",carGround:"clear",truckGround:"blocked",truckBridge:"clear",truckTunnel:"blocked",mobileOverflow:false});
  assert.deepEqual(evidence.errors, []);
} finally {
  writeFileSync("geoworld-project-metrics.json", JSON.stringify(evidence, null, 2));
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}

