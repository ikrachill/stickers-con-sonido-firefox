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

  const separateWorld = typeof exportFunction !== "function";
  const sendToPanel = (action, data) => window.postMessage({ waasBridge: true, action, data }, location.origin);
  let mounted = false;
  let openOnMount = false;
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.waas !== "togglePanel" && message?.waas !== "openPanel") return;
    if (separateWorld && mounted) {
      sendToPanel(message.waas);
    } else if (WAAS.togglePanel) {
      if (message.waas === "openPanel") WAAS.openPanel();
      else WAAS.togglePanel();
    } else {
      openOnMount = message.waas === "openPanel" || !openOnMount;
    }
    reply({ accepted: true });
  });

  WAAS.bridge.panelMounted = function () {
    mounted = true;
    chrome.runtime.sendMessage({ waas: "panelMounted" }).catch(console.warn);
    if (openOnMount) {
      openOnMount = false;
      if (separateWorld) sendToPanel("openPanel");
      else WAAS.openPanel();
    }
  };

  WAAS.bridge.encodeM4a = (pcm, bitrate) => encode("encodeM4a", { pcm, bitrate });

  async function encode(action, data) {
    const response = await chrome.runtime.sendMessage({ ...data, waas: action });
    if (!response || response.error) throw new Error(response?.error || "Codificador no disponible");
    return response.value;
  }

  if (separateWorld) {
    const languages = ["es", "en", "pt"];
    let encoding = false;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && languages.includes(changes.lang?.newValue)) sendToPanel("language", changes.lang.newValue);
    });
    window.addEventListener("message", async (event) => {
      if (event.source !== window || event.origin !== location.origin) return;
      const message = event.data;
      if (message?.waasPanel !== true) return;
      const { action, data } = message;
      try {
        switch (action) {
          case "log":
            if (typeof data?.event === "string" && JSON.stringify(data).length < 16000) WAAS.bridge.log(data);
            break;
          case "panelMounted": WAAS.bridge.panelMounted(); break;
          case "openLog": await WAAS.bridge.openLog(); break;
          case "getLanguage": sendToPanel("language", (await chrome.storage.local.get("lang")).lang); break;
          case "setLanguage":
            if (languages.includes(data)) await chrome.storage.local.set({ lang: data });
            break;
          case "encodeM4a":
          case "encodeOpus": {
            if (typeof data?.id !== "string" || data.id.length !== 36) break;
            const id = data.id;
            let response;
            try {
              if (encoding) throw new Error("Ya se está codificando audio");
              encoding = true;
              try { response = { data: await encode(action, data.value) }; }
              finally { encoding = false; }
            } catch (error) {
              response = { error: String(error.message || error) };
            }
            window.postMessage({ waasBridge: true, action: "response", id, ...response }, location.origin);
            break;
          }
        }
      } catch (error) { console.warn(error); }
    });
  }

  window.addEventListener("pagehide", () => { flush().catch(console.warn); });
})();
