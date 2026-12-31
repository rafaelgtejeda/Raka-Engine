import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const browser = await chromium.launch({ ...(process.env.RAKA_CHROMIUM_PATH ? { executablePath: process.env.RAKA_CHROMIUM_PATH } : {}), args: ["--enable-unsafe-swiftshader"] });
const metrics = { samples: [], errors: [] };
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => metrics.errors.push(String(error)));
  await page.goto("http://127.0.0.1:5173/");
  const status = page.locator("#road-status");
  const climate = page.getByLabel("Clima", { exact: true });
  await page.waitForFunction(() => document.querySelector("#road-status")?.dataset.wetness === "0.0000");
  const read = async (phase) => {
    const values = await status.evaluate(el => ({ wetness: Number(el.dataset.wetness), mud: Number(el.dataset.mud), grip: Number(el.dataset.grip) }));
    const result = { phase, ...values };
    metrics.samples.push(result);
    assert.ok(Object.values(values).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    await page.screenshot({ path: `world-browser-${phase}.png` });
    return result;
  };
  const clear = await read("dry");
  assert.equal(clear.wetness, 0);
  assert.equal(clear.mud, 0);
  assert.equal(clear.grip, 1);
  await climate.selectOption("rain");
  await page.waitForFunction(() => Number(document.querySelector("#road-status")?.dataset.wetness) > .25 && Number(document.querySelector("#road-status")?.dataset.mud) > .02, {}, { timeout: 30000 });
  const wet = await read("wet");
  assert.ok(wet.grip < clear.grip);
  await climate.selectOption("clear");
  await page.waitForTimeout(3000);
  const dryingStart = await status.evaluate(el => Number(el.dataset.wetness));
  await page.waitForFunction(start => Number(document.querySelector("#road-status")?.dataset.wetness) < start - .05, dryingStart, { timeout: 30000 });
  const drying = await read("drying");
  assert.ok(drying.wetness < dryingStart);
  assert.equal(await page.locator("#game canvas").count(), 1);
  // Existing click-to-move must continue working with geographic road tiles.
  await page.locator("#game canvas").click({ position: { x: 450, y: 112 } });
  await page.waitForFunction(() => document.querySelector("#status")?.textContent === "Rota encontrada");
  // Direct diagnostic uses the actual fixed-step player, not a mock animation.
  const obstruction=page.getByLabel("Interditar passagem");
  const movement=page.locator("#movement-status");
  const traverse=page.getByRole("button",{name:"Testar travessia"});
  await obstruction.check();
  await traverse.click();
  await page.waitForFunction(()=>document.querySelector("#movement-status")?.dataset.state==="blocked");
  const stopped=await movement.evaluate(el=>({x:Number(el.dataset.x),y:Number(el.dataset.y)}));
  assert.equal(stopped.x,1);assert.ok(stopped.y>=2&&stopped.y<2.27,"Body entered blocked tile");
  await page.screenshot({path:"world-browser-collision-blocked.png",fullPage:true});
  await obstruction.uncheck();
  await traverse.click();
  await page.waitForFunction(()=>document.querySelector("#movement-status")?.dataset.state==="arrived");
  const arrived=await movement.evaluate(el=>({x:Number(el.dataset.x),y:Number(el.dataset.y)}));
  assert.deepEqual(arrived,{x:1,y:5});
  metrics.collision={stopped,arrived};
  await page.screenshot({path:"world-browser-collision-cleared.png",fullPage:true});
  // A centreline at x=1.35 never enters tile x=2, but a .22 half-width
  // overlaps it. Compare the real runtime volume and legacy point modes.
  await page.getByLabel("Cenário de colisão").selectOption("side");
  await obstruction.check();
  await traverse.click();
  await page.waitForFunction(()=>document.querySelector("#movement-status")?.dataset.state==="blocked");
  const sideStopped=await movement.evaluate(el=>({x:Number(el.dataset.x),y:Number(el.dataset.y)}));
  assert.equal(sideStopped.x,1.35);assert.ok(sideStopped.y>=2&&sideStopped.y<2.27);
  await page.screenshot({path:"world-browser-volume-side.png",fullPage:true});
  await page.getByLabel("Tipo de colisão").selectOption("point");
  await traverse.click();
  await page.waitForFunction(()=>document.querySelector("#movement-status")?.dataset.state==="arrived");
  const pointArrived=await movement.evaluate(el=>({x:Number(el.dataset.x),y:Number(el.dataset.y)}));
  assert.deepEqual(pointArrived,{x:1.35,y:5});
  metrics.volumeComparison={sideStopped,pointArrived,halfWidth:.22,halfDepth:.23};
  await page.screenshot({path:"world-browser-point-side.png",fullPage:true});
  const dyn=page.locator("#dynamic-collision-status"),run=page.getByRole("button",{name:"Testar cruzamento de corpos"});
  await run.click();await page.waitForFunction(()=>document.querySelector("#dynamic-collision-status")?.dataset.state==="blocked");
  const crossing=await dyn.evaluate(el=>({...el.dataset}));assert.equal(crossing.aX,"6");assert.equal(crossing.aY,"4");assert.equal(crossing.bX,"5");assert.equal(crossing.bY,"3");
  await page.screenshot({path:"world-browser-dynamic-crossing.png",fullPage:true});
  await page.getByLabel("Nível das entidades").selectOption("stacked");await run.click();
  await page.waitForFunction(()=>document.querySelector("#dynamic-collision-status")?.dataset.state==="clear");
  const stacked=await dyn.evaluate(el=>({...el.dataset}));assert.equal(stacked.aX,"6");assert.equal(stacked.aY,"4");assert.equal(stacked.bX,"5");assert.equal(stacked.bY,"5");
  await page.screenshot({path:"world-browser-dynamic-stacked.png",fullPage:true});
  metrics.dynamic={crossing,stacked};
  // Real traffic scenario: shared signal clock, wet pavement, crossing and completion.
  await page.goto("http://127.0.0.1:5173/trafego.html");
  const traffic=page.locator("#traffic-status"),five=page.getByRole("button",{name:"Avançar 5 s"});
  await page.waitForFunction(()=>Number(document.querySelector("#traffic-status")?.dataset.rendered)>100);
  await page.getByLabel("Chuva",{exact:true}).check();
  await page.getByLabel("Travessia ocupada").check();
  await five.click();
  const trafficRed=await traffic.evaluate(el=>({...el.dataset}));
  assert.equal(trafficRed.elapsed,"5");assert.equal(trafficRed.signalY,"red");
  assert.ok(Math.abs(Number(trafficRed.southDistance)-32.55)<1e-6);assert.equal(trafficRed.southSpeed,"0");
  assert.ok(Number(trafficRed.wetness)>0);
  await page.screenshot({path:"world-browser-traffic-red.png",fullPage:true});
  await page.getByLabel("Travessia ocupada").uncheck();await five.click();
  const trafficGreen=await traffic.evaluate(el=>({...el.dataset}));
  assert.ok(Number(trafficGreen.southDistance)>Number(trafficRed.southDistance));
  await page.screenshot({path:"world-browser-traffic-released.png",fullPage:true});
  for(let i=0;i<12;i++)await five.click();
  const trafficEnd=await traffic.evaluate(el=>({...el.dataset}));assert.equal(trafficEnd.arrived,"4");assert.equal(trafficEnd.active,"0");
  metrics.traffic={trafficRed,trafficGreen,trafficEnd};
  await page.getByRole("button",{name:"Reiniciar"}).click();assert.equal(await traffic.getAttribute("data-active"),"4");
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:"world-browser-traffic-mobile.png",fullPage:true});
  assert.deepEqual(metrics.errors, []);
} finally {
  writeFileSync("world-browser-metrics.json", JSON.stringify(metrics, null, 2));
  await browser.close();
}
