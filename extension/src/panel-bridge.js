// Adaptador del panel que Chromium ejecuta junto a la página.
(() => {
  const WAAS = (window.WAAS ||= {});
  const pending = new Map();
  const notify = (action, data) => window.postMessage({ waasPanel: true, action, data }, location.origin);
  function request(action, value) {
    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("La extensión no respondió: " + action));
      }, 180000);
      pending.set(id, ({ data, error }) => {
        clearTimeout(timer);
        if (error) reject(new Error(error));
        else resolve(data);
      });
      notify(action, { id, value });
    });
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== location.origin) return;
    const message = event.data;
    if (message?.waasBridge !== true) return;
    if (message.action === "togglePanel") WAAS.togglePanel?.();
    if (message.action === "openPanel") WAAS.openPanel?.();
    if (message.action === "language") WAAS.syncLang?.(message.data);
    if (message.action === "response") {
      const complete = pending.get(message.id);
      pending.delete(message.id);
      complete?.(message);
    }
  });

  WAAS.bridge = {
    log: entry => notify("log", entry),
    getLog: async () => null,
    openLog: async () => notify("openLog"),
    panelMounted: () => notify("panelMounted"),
    getLanguage: () => notify("getLanguage"),
    setLanguage: lang => notify("setLanguage", lang),
    encodeM4a: (pcm, bitrate) => request("encodeM4a", { pcm, bitrate }),
    encodeOpus: (chans, bitrate) => request("encodeOpus", { chans, bitrate }),
  };
})();
