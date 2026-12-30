// FreeLens 2.x. Only read the host's data. No Kubernetes requests.
const DAY = 86400000;
const MARK = "data-fl-stable-24h";
const SELECTOR = ".Pods .TableRow .StatusBrick.restarted";

// Internal React bridge. StatusBrick is keyed by container.name.
// TableRow is a class component. Use its live props, not a potentially
// outdated alternate fiber's memoizedProps, especially on virtualized rows.
function stable(el, now) {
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
      return Number.isFinite(start) && start > 0 && now - start >= DAY;
    }
    if (fiber.key != null) keys.add(fiber.key);
  }
  return false;
}

export default class RestartWindow extends globalThis.FreelensExtensionApi.Renderer.LensExtension {
  onActivate() {
    if (this.stopWindow) return;
    let pending = null;
    const update = () => {
      pending = null;
      const now = Date.now();
      for (const el of document.querySelectorAll(SELECTOR + ",[" + MARK + "]")) {
        let hide = false;
        try { hide = el.matches(SELECTOR) && stable(el, now); }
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
    // Covers same-class restarts and the 24h boundary without DOM mutations.
    const timer = setInterval(() => { if (pending === null) update(); }, 5000);
    this.stopWindow = () => {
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
