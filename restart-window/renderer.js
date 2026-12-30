// FreeLens 2.x. Only read the host's data. No Kubernetes requests.
import { DEFAULT, MAX, Settings } from "./settings.js";

const { React, Mobx, MobxReact } = globalThis.FreelensExtensionApi;
const h = React.createElement;
const choices = [
  [5, "5 minutes"], [15, "15 minutes"], [30, "30 minutes"], [60, "1 hour"],
  [180, "3 hours"], [360, "6 hours"], [720, "12 hours"], [DEFAULT, "24 hours (default)"],
  [2880, "2 days"], [10080, "7 days"], [-1, "Always (FreeLens default)"], [0, "Never"],
];
const custom = n => !choices.some(([v]) => v === n);

function preference(settings) {
  const Input = MobxReact.observer(function Lookback() {
    const current = settings.minutes.get();
    const [editing, edit] = React.useState(false);
    const [draft, setDraft] = React.useState("");
    const showCustom = editing || custom(current);
    const apply = minutes => {
      settings.fromStore({ minutes });
      edit(false);
    };
    return h("div", { className: "restart-window-controls" },
      h("select", {
        "aria-label": "Restart lookback",
        value: showCustom ? "custom" : String(current),
        onChange: e => {
          const value = e.target.value;
          if (value !== "custom") return apply(Number(value));
          setDraft(String(current > 0 ? current : DEFAULT));
          edit(true);
        },
      }, ...choices.map(([v, label]) => h("option", { key: v, value: v }, label)),
      h("option", { value: "custom" }, "Custom…")),
      showCustom && h(React.Fragment, null,
        h("input", {
          type: "number", min: 1, max: MAX, step: 1, "aria-label": "Lookback in minutes",
          value: editing ? draft : String(current),
          onChange: e => { setDraft(e.target.value); edit(true); },
        }), "minutes",
        h("button", {
          type: "button", disabled: !editing || !Number.isInteger(+draft) || +draft < 1 || +draft > MAX,
          onClick: () => apply(+draft),
        }, "Apply")));
  });
  return {
    id: "restart-window-lookback", title: "Restart lookback",
    components: { Input, Hint: () => h("span", null,
      "Highlight restarts in the Pods table for this long after startup. Applies to all clusters. Custom values accept 1–525600 minutes.") },
  };
}


const MARK = "data-fl-stable";
const SELECTOR = ".Pods .TableRow .StatusBrick.restarted";

// Internal React bridge. StatusBrick is keyed by container.name.
// TableRow is a class component. Use its live props, not a potentially
// outdated alternate fiber's memoizedProps, especially on virtualized rows.
function stable(el, now, minutes) {
  const prop = Object.keys(el).find(k => k.startsWith("__reactFiber$"));
  if (!prop) return false;
  let fiber = el[prop];
  const keys = new Set();
  for (let i = 0; fiber && i < 40; ++i, fiber = fiber.return) {
    const pod = fiber.stateNode?.props?.sortItem;
    if (typeof pod?.getContainerStatuses === "function" &&
        typeof pod?.getAllContainersWithType === "function") {
      const containers = pod.getAllContainersWithType();
      const matches = containers.filter(c => keys.has(c.name));
      if (matches.length !== 1) return false;
      const status = pod.getContainerStatuses().find(s => s.name === matches[0].name);
      if (!status?.ready || !(status.restartCount > 0)) return false;
      const start = Date.parse(status.state?.running?.startedAt);
      return Number.isFinite(start) && start > 0 && now - start >= minutes * 60000;
    }
    if (fiber.key != null) keys.add(fiber.key);
  }
  return false;
}

export default class RestartWindow extends globalThis.FreelensExtensionApi.Renderer.LensExtension {
  settings = new Settings();
  appPreferences = [preference(this.settings)];

  onActivate() {
    if (this.stopWindow) return;
    this.settings.loadExtension(this);
    let pending = null;
    const update = () => {
      pending = null;
      const minutes = this.settings.minutes.get();
      const now = Date.now();
      for (const el of document.querySelectorAll(SELECTOR + ",[" + MARK + "]")) {
        let hide = false;
        try { hide = el.matches(SELECTOR) && (minutes === 0 || (minutes > 0 && stable(el, now, minutes))); }
        catch { /* Leave the native warning visible on incompatible builds. */ }
        el.toggleAttribute(MARK, hide);
      }
    };
    const observer = new MutationObserver(records => {
      if (pending === null && records.some(r =>
        r.target.nodeType === 1 && (r.target.closest(".Pods") ||
        [...r.addedNodes].some(n => n.nodeType === 1 && (n.matches(".Pods") || n.querySelector(".Pods"))))
      )) pending = setTimeout(update, 100);
    });
    observer.observe(document.documentElement, {
      subtree: true, childList: true, attributes: true, attributeFilter: ["class"]
    });
    // Covers same-class restarts and the lookback boundary without DOM mutations.
    const timer = setInterval(() => { if (pending === null) update(); }, 5000);
    const dispose = Mobx.reaction(() => this.settings.minutes.get(), () => {
      clearTimeout(pending);
      update();
    });
    this.stopWindow = () => {
      dispose();
      observer.disconnect();
      clearTimeout(pending);
      clearInterval(timer);
      document.querySelectorAll("[" + MARK + "]").forEach(el => el.removeAttribute(MARK));
      this.stopWindow = null;
    };
    update();
  }
  onDeactivate() { this.stopWindow?.(); }
}
