import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
const metrics={games:[],checks:[],errors:[]};
try {
 const studio=await browser.newPage({viewport:{width:1100,height:900},acceptDownloads:true});
 studio.on("pageerror",error=>metrics.errors.push(String(error)));
 await studio.goto("http://127.0.0.1:5174/");
 await studio.locator("#studio-play-template").selectOption("rolima");
 const downloadPromise=studio.waitForEvent("download");
 await studio.getByRole("button",{name:"Baixar configuração da brincadeira"}).click();
 const download=await downloadPromise;
 assert.equal(download.suggestedFilename(),"raka-rolima.json");
 const config=await studio.locator("#studio-play-json").inputValue();
 assert.equal(JSON.parse(config).id,"rolima");
 await studio.screenshot({path:"brazilian-play-studio.png",fullPage:true});
 metrics.checks.push("studio-export");

 const page=await browser.newPage({viewport:{width:1100,height:800}});
 page.on("pageerror",error=>metrics.errors.push(String(error)));
 await page.goto("http://127.0.0.1:5173/brincadeiras.html");
 const select=page.locator("#game-select"), status=page.locator("#game-status");
 const ids=await select.locator("option").evaluateAll(options=>options.map(o=>o.value));
 assert.equal(ids.length,14);
 const turn=()=>page.locator("#turns").textContent();
 for(const id of ids){
  await select.selectOption(id);
  await page.waitForFunction(id=>document.querySelector("#game-status")?.dataset.id===id,id);
  if((await turn()).split("/")[0]!=="0")await page.getByRole("button",{name:"Iniciar partida"}).click();
  await page.locator("#actions button").first().click();
  assert.equal((await turn()).split("/")[0],"1");
  assert.ok(await page.locator("#game-title").textContent());
  metrics.games.push(id);
 }
 await select.selectOption("amarelinha");
 await page.getByRole("button",{name:"Salto duplo",exact:true}).click();
 assert.equal(await page.locator("#score").textContent(),"0/8");
 for(const name of ["Salto simples","Salto simples","Salto duplo","Salto simples","Salto duplo","Salto simples","Salto duplo","Salto simples"]){
  await page.getByRole("button",{name,exact:true}).click();
 }
 assert.equal(await status.getAttribute("data-status"),"won");
 await page.getByRole("button",{name:"Salvar",exact:true}).click();
 await select.selectOption("pipa");
 await page.getByRole("button",{name:"Restaurar",exact:true}).click();
 assert.equal(await status.getAttribute("data-id"),"amarelinha");
 assert.equal(await status.getAttribute("data-status"),"won");
 metrics.checks.push("play-win-save-restore");
 await select.selectOption("pipa");
 await page.locator("#actions button").first().focus();
 await page.keyboard.press("1");
 assert.equal((await turn()).split("/")[0],"1");
 await page.screenshot({path:"brazilian-play-pipa.png",fullPage:true});
 metrics.checks.push("keyboard-pipa");
 await page.locator("#import-play").setInputFiles({name:"raka-rolima.json",mimeType:"application/json",buffer:Buffer.from(config)});
 await page.waitForFunction(()=>document.querySelector("#game-status")?.dataset.id==="rolima");
 assert.equal(await turn(),"0/24");
 await page.getByRole("button",{name:"Frear",exact:true}).click();
 assert.equal((await turn()).split("/")[0],"1");
 await page.locator("#import-play").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});
 await page.waitForFunction(()=>document.querySelector("#config-status")?.dataset.error==="true");
 assert.equal(await status.getAttribute("data-id"),"rolima");
 assert.equal((await turn()).split("/")[0],"1");
 metrics.checks.push("studio-import-and-invalid-file");
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 await page.getByRole("button",{name:"Seguir",exact:true}).click();
 assert.equal((await turn()).split("/")[0],"2");
 await page.screenshot({path:"brazilian-play-rolima-mobile.png",fullPage:true});
 metrics.checks.push("mobile-responsive-controls");
 assert.deepEqual(metrics.errors,[]);
} finally {
 writeFileSync("brazilian-play-metrics.json",JSON.stringify(metrics,null,2));await browser.close();
}
