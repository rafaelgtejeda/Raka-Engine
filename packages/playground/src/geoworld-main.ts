import { PixiTileRenderer, type Tile, type TileView } from "../../graphics/src/index";
import { qualityProfiles } from "../../graphics/src/quality";
import { Player, GeoWorldSession, browserDriver, type ActiveRoadCell } from "@raka/player";
import { MAX_GEO_PROJECT_FILE, type RoadWeather } from "@raka/world";
import { fitView, pickTile } from "./scene-preview";
import { roadColor } from "./road-demo";

const cellKey = (x: number, y: number) => `${x}:${y}`;
async function main(): Promise<void> {
  const host = document.querySelector<HTMLElement>("#geo-game")!;
  const file = document.querySelector<HTMLInputElement>("#geo-project-file")!;
  const error = document.querySelector<HTMLOutputElement>("#geo-error")!;
  const status = document.querySelector<HTMLOutputElement>("#geo-status")!;
  const source = document.querySelector<HTMLElement>("#geo-source")!;
  const osm = document.querySelector<HTMLAnchorElement>("#geo-osm")!;
  const coordinate = document.querySelector<HTMLOutputElement>("#geo-coordinate")!;
  const climate = document.querySelector<HTMLOutputElement>("#geo-climate")!;
  const selection = document.querySelector<HTMLOutputElement>("#geo-selection")!;
  const prev = document.querySelector<HTMLButtonElement>("#geo-prev")!;
  const next = document.querySelector<HTMLButtonElement>("#geo-next")!;
  const rain = document.querySelector<HTMLButtonElement>("#geo-rain")!;
  const sun = document.querySelector<HTMLButtonElement>("#geo-sun")!;
  const renderer = await PixiTileRenderer.mount(host, qualityProfiles.medium);
  const session = new GeoWorldSession();
  let dirty = true, generation = 0, elapsed = 0;
  let tiles: Tile[] = [], roadCells = new Map<string, ActiveRoadCell>();
  let view: TileView = { x: 0, y: 0, scale: 1 };
  let selected: string | undefined;

  function updateSelection(): void {
    const cell = selected && roadCells.get(selected);
    selection.textContent = cell ? `Via ${cell.roadId} · célula (${cell.x}, ${cell.y}) · material ${cell.surface} · molhamento ${Math.round(cell.condition.wetness * 100)}% · aderência ${Math.round(cell.condition.grip * 100)}%` : "Selecione uma célula de via.";
  }

  function update(): void {
    const info = session.info();
    if (!info) return;
    const active = session.activeCells();
    status.dataset.roads = String(info.roads);
    status.dataset.chunks = String(info.chunks);
    status.dataset.cells = String(info.totalCells);
    status.dataset.active = String(active.length);
    status.dataset.fallbacks = String(info.fallbacks);
    status.textContent = `${info.roads} vias/partes · ${info.chunks} chunks · ${info.totalCells} células de via · ${info.metersPerTile} m/tile · ${info.fallbacks} materiais padrão`;
    source.textContent = `${info.provenance.label} · ${info.provenance.kind === "synthetic" ? "dados sintéticos declarados" : "fonte externa"} · origem ${info.origin.lat}, ${info.origin.lon} · licença: ${info.provenance.license || "não informada"} · atribuição declarada: ${info.provenance.attribution || "não informada"}`;
    osm.hidden = !info.attribution;
    coordinate.textContent = `(${info.coordinate.x}, ${info.coordinate.y}) · ${info.selected + 1}/${info.chunks}`;
    coordinate.dataset.x = String(info.coordinate.x);
    coordinate.dataset.y = String(info.coordinate.y);
    prev.disabled = info.selected === 0;
    next.disabled = info.selected === info.chunks - 1;
    rain.disabled = sun.disabled = false;
    const average = active.reduce((sum, cell) => sum + cell.condition.wetness, 0) / Math.max(1, active.length);
    climate.dataset.wetness = average.toFixed(4);
    climate.dataset.seconds = String(elapsed);
    climate.textContent = `Molhamento médio das vias do chunk: ${Math.round(average * 100)}% · ${elapsed} s simulados. Cor diagnóstica, não medição física.`;
    roadCells = new Map(active.map(cell => [cellKey(cell.x, cell.y), cell]));
    const x0 = info.coordinate.x * info.chunkSize, y0 = info.coordinate.y * info.chunkSize;
    // Local coordinates prevent loss of GPU precision far from the map origin.
    tiles = Array.from({ length: info.chunkSize ** 2 }, (_, i) => {
      const x = i % info.chunkSize, y = Math.floor(i / info.chunkSize);
      const cell = roadCells.get(cellKey(x + x0, y + y0));
      return { x, y, z: 0, color: cell ? roadColor(cell, cell.condition) : 0x35455a };
    });
    updateSelection();
    dirty = true;
  }

  const redraw = () => {
    if (!dirty || !host.clientWidth || !host.clientHeight) return;
    view = fitView(tiles, host.clientWidth, host.clientHeight);
    renderer.render(tiles, undefined, view);
    status.dataset.rendered = String(tiles.length);
    dirty = false;
  };
  const player = new Player(session.runtime, browserDriver, redraw);
  const resize = new ResizeObserver(() => { dirty = true; });
  resize.observe(host);
  player.start();

  file.addEventListener("change", async () => {
    const id = ++generation;
    const selectedFile = file.files?.[0];
    if (!selectedFile) return;
    file.value = "";
    try {
      if (selectedFile.size > MAX_GEO_PROJECT_FILE) throw new RangeError("Arquivo excede 32 MiB");
      const json = await selectedFile.text();
      if (id !== generation) return;
      session.replaceJSON(json);
      selected = undefined;
      elapsed = 0;
      error.textContent = "";
      update();
    } catch (cause) {
      if (id === generation) error.textContent = `Falha ao importar: ${String(cause)}. O mapa anterior foi preservado.`;
    }
  });
  const navigate = (delta: number) => {
    const info = session.info();
    if (!info) return;
    session.selectChunk(info.selected + delta);
    selected = undefined;
    update();
  };
  prev.addEventListener("click", () => navigate(-1));
  next.addEventListener("click", () => navigate(1));
  const advance = (weather: RoadWeather) => {
    session.advanceClimate(weather, 60);
    elapsed += 60;
    update();
  };
  rain.addEventListener("click", () => advance({ rain: 1, sun: 0, temperatureC: 18 }));
  sun.addEventListener("click", () => advance({ rain: 0, sun: 1, temperatureC: 26 }));
  host.addEventListener("pointerdown", event => {
    const info = session.info();
    if (!info) return;
    const rect = host.getBoundingClientRect();
    // The canvas is inside the 1px host border.
    const tile = pickTile(tiles, view, event.clientX - rect.left - host.clientLeft, event.clientY - rect.top - host.clientTop);
    selected = tile ? cellKey(tile.x + info.coordinate.x * info.chunkSize, tile.y + info.coordinate.y * info.chunkSize) : undefined;
    updateSelection();
  });
  status.textContent = "Nenhum projeto carregado.";
  file.disabled = false;
  window.addEventListener("pagehide", () => {
    generation++;
    resize.disconnect();
    player.stop();
    session.clear();
    renderer.dispose();
  }, { once: true });
}
void main().catch(cause => { document.querySelector("#geo-error")!.textContent = String(cause); });
