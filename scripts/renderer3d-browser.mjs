import {chromium} from "playwright";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"],...(process.env.RAKA_CHROMIUM?{executablePath:process.env.RAKA_CHROMIUM}:{})});
const metrics={errors:[]};
try{
 const page=await browser.newPage({viewport:{width:800,height:760},deviceScaleFactor:1});
 page.on("pageerror",e=>metrics.errors.push(String(e)));
 await page.goto("http://127.0.0.1:5173/renderer3d-smoke.html");
 await page.waitForFunction(()=>document.querySelector("#result")?.dataset.status);
 const result=await page.locator("#result").textContent();
 assert.equal(await page.locator("#result").getAttribute("data-status"),"ready",result);
 const data=JSON.parse(result);Object.assign(metrics,data);
 await page.screenshot({path:"renderer3d-browser.png"});
 assert.equal(data.error,0);
 assert.deepEqual(data.levels,[0,6]);
 assert.deepEqual(data.forward,data.reverse,"depth test must be independent of submit order");
 assert.ok(data.forward[0]>data.forward[1],"upper red deck must occlude ground");
 assert.ok(data.lowerOnly[1]>data.lowerOnly[0],"ground visible outside crossing");
 assert.ok(data.upperOnly[0]>data.upperOnly[1],"upper deck visible outside crossing");
 assert.ok(data.wetRoughness<data.dryRoughness);
 assert.notDeepEqual(data.wetPixel,data.dryPixel,"climate-derived factors change GPU output");
 assert.deepEqual(metrics.errors,[]);
}finally{writeFileSync("renderer3d-browser-metrics.json",JSON.stringify(metrics,null,2));await browser.close();}
