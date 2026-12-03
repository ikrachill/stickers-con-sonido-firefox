// Servicios del panel en el contexto aislado de la extension.
(() => {
  const WAAS = (window.WAAS ||= {});
  const MAX_ENTRIES = 5000;
  let queue = [];
  let timer;
  let writing = Promise.resolve();

  function flush() {
    clearTimeout(timer);
    timer = undefined;
    const batch = queue;
    queue = [];
    if (!batch.length) return writing;
    writing = writing.catch(() => {}).then(async () => {
      const { log } = await chrome.storage.local.get({ log: [] });
      await chrome.storage.local.set({ log: log.concat(batch).slice(-MAX_ENTRIES) });
    });
    return writing;
  }

  WAAS.bridge = {
    log(entry) {
      queue.push(entry);
      timer ??= setTimeout(() => { flush().catch(console.warn); }, 400);
    },
    async getLog() {
      await flush();
      return (await chrome.storage.local.get({ log: [] })).log;
    },
    openLog() {
      return chrome.runtime.sendMessage({ waas: "openLog" });
    },
  };

  let openOnMount = false;
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.waas !== "togglePanel" && message?.waas !== "openPanel") return;
    if (WAAS.togglePanel) {
      if (message.waas === "openPanel") WAAS.openPanel();
      else WAAS.togglePanel();
    } else {
      openOnMount = message.waas === "openPanel" || !openOnMount;
    }
    return Promise.resolve({ accepted: true });
  });

  WAAS.bridge.panelMounted = function () {
    chrome.runtime.sendMessage({ waas: "panelMounted" }).catch(console.warn);
    if (openOnMount) {
      openOnMount = false;
      WAAS.openPanel();
    }
  };

  window.addEventListener("pagehide", () => { flush().catch(console.warn); });
})();
