import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const temp = mkdtempSync(join(tmpdir(), "raka-scene-"));
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
});
const evidence = { cases: [], errors: [] };
try {
  const studio = await browser.newPage({ viewport: { width: 900, height: 760 }, acceptDownloads: true });
  studio.on("pageerror", e => evidence.errors.push(String(e)));
  await studio.goto("http://127.0.0.1:5174/");
  await studio.getByLabel("Elevação").fill("24");
  await studio.locator('button[title="0,0"]').click();
  await studio.getByRole("button", { name: "Exportar JSON", exact: true }).click();
  const json = await studio.getByLabel("JSON da cena").inputValue();
  const scene = JSON.parse(json);
  assert.deepEqual(scene, { version: 1, tiles: [{ x: 0, y: 0, z: 24, color: 0x70a66d }] });
  const [download] = await Promise.all([
    studio.waitForEvent("download"),
    studio.getByRole("button", { name: "Baixar cena JSON", exact: true }).click(),
  ]);
  const path = join(temp, "raka-scene.json");
  await download.saveAs(path);
  assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), scene);
  evidence.cases.push({ name: "studio-export-download", tiles: scene.tiles });

  const page = await browser.newPage({ viewport: { width: 900, height: 760 } });
  page.on("pageerror", e => evidence.errors.push(String(e)));
  await page.goto("http://127.0.0.1:5173/scene.html");
  await page.getByRole("button", { name: "Carregar cena" }).waitFor();
  await page.waitForFunction(() => !document.querySelector("#scene-load").disabled);
  await page.getByLabel("Arquivo da cena").setInputFiles(path);
  await page.waitForFunction(() => document.querySelector("#scene-status")?.dataset.rendered === "1");
  const canvas = page.locator("#scene-game canvas");
  assert.equal(await canvas.count(), 1);
  // A single positive-height tile fits at scale 1; its top center is 12px
  // above the viewport center because the 24px walls extend below the face.
  const rect = await canvas.boundingBox();
  await canvas.click({ position: { x: rect.width / 2, y: rect.height / 2 - 12 } });
  assert.match(await page.locator("#scene-selection").textContent(), /Tile \(0, 0\) · Elevação: 24 px · Cor: #70a66d/);
  await page.screenshot({ path: "scene-browser-desktop.png", fullPage: true });
  evidence.cases.push({ name: "player-render-selection", rendered: 1, elevation: 24 });

  const editor = page.getByLabel("JSON da cena");
  const load = page.getByRole("button", { name: "Carregar cena" });
  await editor.fill('{"version":2,"tiles":[]}');
  await load.click();
  assert.match(await page.getByRole("alert").textContent(), /cena anterior foi preservada/);
  assert.equal(await page.locator("#scene-status").getAttribute("data-count"), "1");
  const replacement = { version: 1, tiles: [
    { x: -3, y: 2, z: -4, color: 0x4488cc },
    { x: 1, y: 0, z: 48, color: 0xffaa33 },
    { x: 0, y: 0, z: 0, color: 0x66aa55 },
  ] };
  await editor.fill(JSON.stringify(replacement));
  await load.click();
  await page.waitForFunction(() => document.querySelector("#scene-status")?.dataset.rendered === "3");
  assert.equal(await page.getByRole("alert").textContent(), "");
  evidence.cases.push({ name: "reject-invalid-then-replace", rendered: 3 });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  assert.equal(await canvas.count(), 1);
  await page.screenshot({ path: "scene-browser-mobile.png", fullPage: true });
  evidence.cases.push({ name: "mobile-viewport", horizontalOverflow: false });
  assert.deepEqual(evidence.errors, []);
} finally {
  writeFileSync("scene-browser-metrics.json", JSON.stringify(evidence, null, 2));
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}
