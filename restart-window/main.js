import { Settings } from "./settings.js";

export default class RestartWindowMain extends globalThis.FreelensExtensionApi.Main.LensExtension {
  settings = new Settings();
  onActivate() { this.settings.loadExtension(this); }
}
