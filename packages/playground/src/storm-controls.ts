import { defaultStormConfig, lightningPath, StormSimulation, validateStormConfig, type StormEvent, type StormPoint, type StormVisual } from "@raka/weather";
import { WebThunderAudio } from "@raka/audio-spatial";
import type { SkyLightning } from "../../graphics/src/contracts";

/** Browser adapter. Game units are metres; demo maps each isometric tile to 10m. */
export class StormControls {
  private simulation = new StormSimulation();
  private audio = new WebThunderAudio();
  private strikes = 0; private thunders = 0; private audible = 0;
  private lastEvent: StormEvent | null = null;
  private lastDelay = 0;
  private importToken = 0;
  private disposed = false;
  private readonly root = document.createElement("section");
  private readonly reduced = document.createElement("input");
  private readonly sound = document.createElement("button");
  private readonly feedback = document.createElement("output");
  private readonly status = document.createElement("output");
  private readonly summary = document.createElement("output");
  private readonly seed = document.createElement("input");
  private readonly inputFile = document.createElement("input");
  private currentConfig = validateStormConfig(defaultStormConfig);
  constructor(insertBefore: HTMLElement) {
    this.root.id = "storm-controls";
    this.root.setAttribute("aria-label", "Sistema de tempestades");
    this.root.style.cssText = "display:grid;gap:8px;padding:12px;margin:8px 0;background:#24334a;border-radius:8px;max-width:100%;box-sizing:border-box";
    const title = document.createElement("strong"); title.textContent = "RAKA Weather — Tempestades";
    const controls = document.createElement("div"); controls.style.cssText = "display:flex;gap:12px;flex-wrap:wrap;align-items:center";
    const label = (text: string, input: HTMLElement) => { const item = document.createElement("label"); item.append(text + " ", input); return item; };
    this.reduced.type = "checkbox"; this.reduced.checked = true; this.reduced.setAttribute("aria-label", "Reduzir flashes");
    this.sound.type = "button"; this.sound.textContent = "Ativar trovões"; this.sound.setAttribute("aria-pressed", "false");
    this.sound.addEventListener("click", () => void this.toggleSound());
    const volume = document.createElement("input"); volume.type = "range"; volume.min = "0"; volume.max = "1"; volume.step = ".05"; volume.value = ".5"; volume.setAttribute("aria-label", "Volume dos trovões"); volume.addEventListener("input", () => this.audio.setVolume(Number(volume.value)));
    this.seed.type = "number"; this.seed.min = "0"; this.seed.max = "4294967295"; this.seed.step = "1"; this.seed.value = String(this.currentConfig.seed); this.seed.style.width = "9ch"; this.seed.setAttribute("aria-label", "Seed da tempestade");
    const restart = document.createElement("button"); restart.type = "button"; restart.textContent = "Reiniciar tempestade"; restart.addEventListener("click", () => { try { if (!this.seed.value) throw new RangeError("Seed inválida"); ++this.importToken; this.reset({ ...this.currentConfig, seed: Number(this.seed.value) }); this.feedback.value = "Simulação reiniciada."; } catch (error) { this.feedback.value = String(error); } });
    this.inputFile.type = "file"; this.inputFile.accept = ".json,application/json"; this.inputFile.setAttribute("aria-label", "Importar tempestade do Studio"); this.inputFile.style.maxWidth = "100%";
    this.inputFile.addEventListener("change", () => void this.import());
    this.feedback.id = "storm-feedback"; this.status.id = "storm-status"; this.summary.id = "storm-event"; this.summary.setAttribute("aria-live", "polite");
    controls.append(label("Reduzir flashes", this.reduced), this.sound, label("Volume", volume), label("Seed", this.seed), restart, label("Importar configuração", this.inputFile));
    this.root.append(title, controls, this.feedback, this.status, this.summary); insertBefore.before(this.root);
  }
  private async toggleSound() {
    if (this.disposed) return;
    if (this.audio.enabled) { this.audio.mute(); this.updateSoundButton(); return; }
    this.sound.disabled = true;
    const enabled = await this.audio.enable();
    if (this.disposed) return;
    this.sound.disabled = false; this.updateSoundButton();
    if (!enabled) this.feedback.value = "Áudio indisponível neste navegador.";
  }
  private updateSoundButton() { this.sound.textContent = this.audio.enabled ? "Silenciar trovões" : "Ativar trovões"; this.sound.setAttribute("aria-pressed", String(this.audio.enabled)); }
  private reset(config: unknown) {
    const parsed = validateStormConfig(config), simulation = new StormSimulation(parsed);
    this.audio.stopVoices(); this.currentConfig = parsed; this.simulation = simulation; this.strikes = 0; this.thunders = 0; this.audible = 0; this.lastEvent = null; this.lastDelay = 0; this.seed.value = String(parsed.seed);
    this.summary.value = "Aguardando eventos da tempestade.";
  }
  private async import() {
    const file = this.inputFile.files?.[0]; this.inputFile.value = "";
    if (!file) return;
    const token = ++this.importToken;
    try {
      if (file.size > 32768) throw new RangeError("Arquivo de tempestade muito grande");
      const parsed = JSON.parse(await file.text());
      if (this.disposed || token !== this.importToken) return;
      this.reset(parsed); this.feedback.value = "Configuração importada.";
    } catch (error) { if (!this.disposed && token === this.importToken) this.feedback.value = `Importação rejeitada: ${String(error)}`; }
  }
  advance(dt: number, intensity: number, listener: StormPoint) {
    for (const event of this.simulation.advance(dt, intensity, listener)) {
      this.lastEvent = event;
      if (event.type === "lightning") { this.strikes++; this.summary.value = `Raio #${event.id} — ${Math.round(event.distanceMeters)} m; trovão em ${(event.thunderAt - event.at).toFixed(2)} s, se audível.`; }
      else { this.thunders++; this.lastDelay = event.at-event.strikeAt; if (this.audio.play(event)) this.audible++; this.summary.value = `Trovão #${event.id} — ${(event.at-event.strikeAt).toFixed(2)} s após o raio.`; }
    }
  }
  visual(listener: StormPoint): { state: StormVisual; bolt?: SkyLightning } {
    const state = this.simulation.visual(this.reduced.checked);
    const data = this.status.dataset;
    data.strikes = String(this.strikes); data.thunders = String(this.thunders); data.audible = String(this.audible); data.pending = String(state.pendingThunder);
    data.intensity = state.intensity.toFixed(4); data.flash = state.flash.toFixed(5); data.gust = state.gust.toFixed(4); data.seed = String(this.currentConfig.seed);
    data.delay = this.lastDelay.toFixed(5); data.bolt = String(state.boltOpacity > 0); data.audio = String(this.audio.enabled); data.lastEvent = this.lastEvent?.type ?? "none";
    this.status.value = `Raios: ${this.strikes} | Trovões: ${this.thunders} | Em espera: ${state.pendingThunder} | Rajadas: ${Math.round(state.gust*100)}%`;
    if (state.boltOpacity > 0 && state.lastStrike) return { state, bolt: { points: lightningPath(state.lastStrike, listener), alpha: state.boltOpacity } };
    return { state };
  }
  dispose() { if (this.disposed) return; this.disposed = true; this.importToken++; void this.audio.dispose().catch(() => undefined); this.root.remove(); }
}
