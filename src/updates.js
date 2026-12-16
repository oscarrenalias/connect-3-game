let registration;
let changed = false;

export function applyAtMenu() {
  if (
    document.hidden ||
    document.body.inert ||
    !document.querySelector("#hall.title-screen")
  )
    return;
  if (changed) location.reload();
  else registration?.waiting?.postMessage("activate-at-menu");
}

export async function watchReleases() {
  if (!("serviceWorker" in navigator)) return;
  const workers = navigator.serviceWorker;
  let previous = workers.controller;
  workers.addEventListener("controllerchange", () => {
    // The first installation claims the current page without restarting it.
    if (previous) changed = true;
    previous = workers.controller;
    applyAtMenu();
  });
  registration = await workers.register("./sw.js", { updateViaCache: "none" });
  function observe() {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") applyAtMenu();
    });
  }
  registration.addEventListener("updatefound", observe);
  observe();
  function check() {
    if (document.hidden) return;
    applyAtMenu();
    if (navigator.onLine && !registration.installing && !registration.waiting)
      registration.update().catch(() => {});
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  setInterval(check, 30 * 60 * 1000);
  check();
}
