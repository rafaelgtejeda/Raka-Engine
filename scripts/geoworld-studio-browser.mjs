import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
const evidence = { cases: [], errors: [] };
try {
  const page = await browser.newPage({viewport:{width:1100,height:900}});
  page.on("pageerror",error=>evidence.errors.push(String(error)));
  await page.goto("http://127.0.0.1:5174/");
  const run = page.getByRole("button",{name:"Gerar prévia geográfica"});
  const status = page.locator("#geo-preview-status");
  await page.getByRole("button",{name:"Carregar exemplo sintético"}).click();
  await run.click();
  await status.waitFor();
  const stats = async () => status.evaluate(el=>({format:el.dataset.format,roads:Number(el.dataset.roads),chunks:Number(el.dataset.chunks),fallbacks:Number(el.dataset.fallbacks)}));
  const geojson = await stats();
  assert.equal(geojson.format,"geojson");
  assert.equal(geojson.roads,3);
  assert.ok(geojson.chunks>2);
  assert.equal(geojson.fallbacks,1);
  const coordinate = page.locator("#geo-chunk-coordinate");
  const before = await coordinate.textContent();
  await page.getByRole("button",{name:"Próximo chunk"}).click();
  assert.notEqual(await coordinate.textContent(),before);
  assert.ok(await page.locator('[data-road="true"]').count()>0);
  evidence.cases.push({name:"geojson-and-chunks",...geojson});
  await page.screenshot({path:"geoworld-studio-geojson.png",fullPage:true});

  // Exercise the real local-file control, with a small synthetic Overpass payload.
  const osm = {elements:[{type:"way",id:101,tags:{highway:"track",surface:"ground"},geometry:[{lat:-21.4,lon:-48.5},{lat:-21.4,lon:-48.497}]}]};
  await page.getByLabel("Arquivo geográfico").setInputFiles({name:"fixture-overpass.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(osm))});
  const editor = page.getByLabel("GeoJSON ou Overpass JSON",{exact:true});
  await page.waitForFunction(()=>Array.from(document.querySelectorAll("textarea")).some(el=>el.value.includes('"elements"')));
  await run.click();
  await page.waitForFunction(()=>document.querySelector("#geo-preview-status")?.dataset.format==="overpass");
  const overpass = await stats();
  assert.equal(overpass.roads,1);
  assert.equal(overpass.fallbacks,0);
  assert.ok(overpass.chunks>1);
  assert.equal(await page.getByRole("link",{name:"© OpenStreetMap contributors"}).count(),1);
  evidence.cases.push({name:"overpass-local-file",...overpass});
  await page.screenshot({path:"geoworld-studio-overpass.png",fullPage:true});

  await editor.fill("{}");
  await run.click();
  await page.getByRole("alert").waitFor();
  assert.match(await page.getByRole("alert").textContent(),/prévia anterior foi preservada/);
  assert.deepEqual(await stats(),overpass);
  evidence.cases.push({name:"invalid-document-preserves-preview"});
  // Existing tile editor still exports a version-1 scene.
  await page.locator('button[title="0,0"]').click();
  await page.getByRole("button",{name:"Exportar JSON",exact:true}).click();
  const scene = JSON.parse(await page.locator("textarea").first().inputValue());
  assert.equal(scene.version,1);
  assert.equal(scene.tiles.length,1);
  evidence.cases.push({name:"existing-scene-editor-regression"});
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("button",{name:"Carregar exemplo sintético"}).click();
  await run.click();
  assert.equal(await stats().then(v=>v.format),"geojson");
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  assert.equal(overflow,false,"Studio viewport should not horizontally overflow");
  await page.screenshot({path:"geoworld-studio-mobile.png",fullPage:true});
  evidence.cases.push({name:"mobile-viewport",horizontalOverflow:overflow});
  assert.deepEqual(evidence.errors,[]);
} finally {
  writeFileSync("geoworld-studio-metrics.json",JSON.stringify(evidence,null,2));
  await browser.close();
}
