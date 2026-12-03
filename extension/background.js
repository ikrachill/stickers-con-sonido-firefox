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

let creatingOffscreen;
async function ensureOffscreen() {
  const url = chrome.runtime.getURL("offscreen.html");
  creatingOffscreen ??= (async () => {
    const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
    if (!contexts.length) {
      await chrome.offscreen.createDocument({
        url: "offscreen.html", reasons: ["WORKERS"], justification: "Codificar audio localmente en WASM",
      });
    }
  })().finally(() => { creatingOffscreen = undefined; });
  await creatingOffscreen;
}

async function encodeAudio(message) {
  const { waas, pcm, chans, bitrate } = message;
  const validPcm = (data) => data instanceof Float32Array && data.length > 0 && data.length <= 32_000_000;
  if (!Number.isInteger(bitrate) || bitrate < 8000 || bitrate > 64000 ||
      (waas === "encodeM4a" ? !validPcm(pcm) :
        !Array.isArray(chans) || ![1, 2].includes(chans.length) || !chans.every(channel => validPcm(channel) && channel.length === chans[0].length))) {
    throw new Error("Datos de audio inválidos");
  }
  if (chrome.offscreen) {
    await ensureOffscreen();
    return chrome.runtime.sendMessage({ target: "codec", waas, pcm, chans, bitrate });
  }
  const moduleUrl = chrome.runtime.getURL("src/encode-m4a.bundle.mjs");
  const { encodeM4a } = await import(moduleUrl);
  return { value: await encodeM4a(pcm, bitrate) };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.target === "codec") return;
  if (msg?.waas === "openLog") {
    chrome.runtime.openOptionsPage().catch(console.warn);
    return;
  }
  if (sender.frameId !== 0) return;
  if (msg?.waas === "encodeM4a" || (msg?.waas === "encodeOpus" && chrome.offscreen)) {
    encodeAudio(msg).then(reply, error => reply({ error: String(error.message || error) }));
    return true;
  }
  if (msg?.waas === "panelMounted" && pendingOpen.has(sender.tab?.id)) {
    openWhenReady(sender.tab.id).catch(console.warn);
  }
});
