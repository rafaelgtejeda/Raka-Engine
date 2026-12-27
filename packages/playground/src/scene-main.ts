import { PixiTileRenderer, type Tile, type TileView } from "../../graphics/src/index";
import { qualityProfiles } from "../../graphics/src/quality";
import { Player, SceneSession, browserDriver } from "@raka/player";
import { MAX_SCENE_TEXT } from "../../tilemap/src/scene";
import { fitView, pickTile, renderTiles, validatePreview } from "./scene-preview";

async function main(): Promise<void> {
  const host = document.querySelector<HTMLElement>("#scene-game")!;
  const editor = document.querySelector<HTMLTextAreaElement>("#scene-document")!;
  const file = document.querySelector<HTMLInputElement>("#scene-file")!;
  const load = document.querySelector<HTMLButtonElement>("#scene-load")!;
  const status = document.querySelector<HTMLOutputElement>("#scene-status")!;
  const error = document.querySelector<HTMLOutputElement>("#scene-error")!;
  const selection = document.querySelector<HTMLOutputElement>("#scene-selection")!;
  const renderer = await PixiTileRenderer.mount(host, qualityProfiles.medium);
  const session = new SceneSession();
  let tiles: Tile[] = [], view: TileView = { x: 0, y: 0, scale: 1 };
  let dirty = true, fileGeneration = 0;
  const redraw = () => {
    if (!dirty || !host.clientWidth || !host.clientHeight) return;
    tiles = renderTiles(session.tiles());
    view = fitView(tiles, host.clientWidth, host.clientHeight);
    renderer.render(tiles, undefined, view);
    dirty = false;
    status.dataset.rendered = String(tiles.length);
  };
  const player = new Player(session.runtime, browserDriver, redraw);
  const observer = new ResizeObserver(() => { dirty = true; });
  observer.observe(host);
  player.start();

  function importScene(): void {
    try {
      session.replaceJSON(editor.value, validatePreview);
      selection.textContent = "Nenhum tile selecionado.";
      error.textContent = "";
      const count = session.tiles().length;
      status.textContent = `Cena carregada: ${count} tiles`;
      status.dataset.count = String(count);
      dirty = true;
      redraw();
    } catch (cause) {
      error.textContent = `Falha ao importar: ${String(cause)}. A cena anterior foi preservada.`;
    }
  }
  load.addEventListener("click", () => { fileGeneration++; importScene(); });
  file.addEventListener("change", async () => {
    const generation = ++fileGeneration;
    const selected = file.files?.[0];
    if (!selected) return;
    try {
      if (selected.size > MAX_SCENE_TEXT) throw new Error("Arquivo excede 16 MiB");
      const json = await selected.text();
      if (generation !== fileGeneration) return;
      editor.value = json;
      importScene();
    } catch (cause) {
      if (generation === fileGeneration) error.textContent = `Falha ao ler arquivo: ${String(cause)}. A cena anterior foi preservada.`;
    }
  });
  editor.addEventListener("input", () => { fileGeneration++; });
  host.addEventListener("pointerdown", event => {
    const rect = host.getBoundingClientRect();
    const tile = pickTile(tiles, view, event.clientX - rect.left, event.clientY - rect.top);
    selection.textContent = tile
      ? `Tile (${tile.x}, ${tile.y}) · Elevação: ${tile.z} px · Cor: #${tile.color.toString(16).padStart(6, "0")}`
      : "Nenhum tile selecionado.";
  });
  status.textContent = "Nenhuma cena carregada.";
  status.dataset.count = "0";
  load.disabled = false;
  window.addEventListener("pagehide", () => {
    fileGeneration++;
    observer.disconnect();
    player.stop();
    session.clear();
    renderer.dispose();
  }, { once: true });
}
void main().catch(cause => {
  document.querySelector("#scene-error")!.textContent = String(cause);
});
