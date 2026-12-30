const { Common, Mobx } = globalThis.FreelensExtensionApi;

export const DEFAULT = 1440;
export const MAX = 525600;
export const valid = value => Number.isInteger(value) && value >= -1 && value <= MAX;

// Minutes, with -1 for the original FreeLens behavior and 0 for no restart outline.
export class Settings extends Common.Store.ExtensionStore {
  minutes = Mobx.observable.box(DEFAULT);
  constructor() {
    super({ configName: "restart-window", defaults: { minutes: DEFAULT } });
  }
  fromStore(data) {
    Mobx.runInAction(() => this.minutes.set(valid(data?.minutes) ? data.minutes : DEFAULT));
  }
  toJSON() { return { minutes: this.minutes.get() }; }
}
