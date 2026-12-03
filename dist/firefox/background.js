// Botón de la extensión: abre/cierra el panel dentro de WhatsApp Web.
const WA_URL = "https://web.whatsapp.com/";

async function logToStorage(level, event, data) {
  const entry = { ts: new Date().toISOString(), level, event, run: null, session: "fondo", data };
  const { log = [] } = await chrome.storage.local.get({ log: [] });
  log.push(entry);
  await chrome.storage.local.set({ log: log.slice(-5000) });
}

async function openWhenReady(tabId) {
  pendingOpen.add(tabId);
  try {
    const reply = await chrome.tabs.sendMessage(tabId, { waas: "openPanel" }, { frameId: 0 });
    if (reply?.accepted) pendingOpen.delete(tabId);
  } catch {
    // El documento nuevo todavia no tiene el content script.
  }
}

async function togglePanelIn(tabId) {
  try {
    const reply = await chrome.tabs.sendMessage(tabId, { waas: "togglePanel" }, { frameId: 0 });
    if (!reply?.accepted) throw new Error("El panel no confirmo el clic");
  } catch (e) {
    // La pestaña se abrió antes de instalar/recargar la extensión: no tiene los scripts.
    await logToStorage("warn", "fondo:pestana-sin-scripts", { error: String(e && e.message || e) });
    pendingOpen.add(tabId);
    try { await chrome.tabs.reload(tabId); } catch (error) {
      pendingOpen.delete(tabId);
      throw error;
    }
  }
}

const pendingOpen = new Set();

async function onActionClicked(tab) {
  try {
    if (tab && tab.url && tab.url.startsWith(WA_URL)) return await togglePanelIn(tab.id);
    const [waTab] = await chrome.tabs.query({ url: WA_URL + "*" });
    if (waTab) {
      await chrome.tabs.update(waTab.id, { active: true });
      await chrome.windows.update(waTab.windowId, { focused: true });
      return await togglePanelIn(waTab.id);
    }
    const created = await chrome.tabs.create({ url: WA_URL });
    await openWhenReady(created.id);
  } catch (e) {
    await logToStorage("error", "fondo:error-boton", { error: String(e && e.stack || e) });
  }
}

chrome.action.onClicked.addListener(onActionClicked);
chrome.tabs.onRemoved.addListener((tabId) => pendingOpen.delete(tabId));
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === "complete" && pendingOpen.has(tabId)) return openWhenReady(tabId);
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.waas === "encodeM4a" && sender.frameId === 0) {
    const moduleUrl = chrome.runtime.getURL("src/encode-m4a.bundle.mjs");
    return import(moduleUrl).catch((error) => {
      throw new Error("AAC: ejecuta npm run build:firefox y carga dist/firefox/manifest.json.", { cause: error });
    }).then(({ encodeM4a }) => encodeM4a(msg.pcm, msg.bitrate));
  }
  if (msg?.waas === "openLog") return chrome.runtime.openOptionsPage();
  if (msg?.waas === "panelMounted" && sender.frameId === 0 && pendingOpen.has(sender.tab?.id)) {
    return openWhenReady(sender.tab.id);
  }
});
