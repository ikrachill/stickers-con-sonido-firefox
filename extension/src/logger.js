// Registro de eventos y errores del panel.
// Cada entrada se guarda en memoria y se envía a bridge.js, que la persiste en chrome.storage.
(() => {
  const WAAS = (window.WAAS = window.WAAS || {});
  if (WAAS.log) return;

  WAAS.VERSION = "0.8.1";
  WAAS.sessionId = Math.random().toString(36).slice(2, 10);
  WAAS.entries = [];
  WAAS.activeRun = null; // id de la operación en curso (crear/enviar)
  const MAX_MEM = 3000;
  const listeners = new Set();

  function maskIds(s) {
    // Oculta números largos (teléfonos, ids de grupo) dejando los 3 últimos dígitos.
    return s.replace(/\d{7,}/g, (m) => "…" + m.slice(-3));
  }

  function sanitize(value, depth = 0) {
    if (value == null) return value;
    if (depth > 4) return "[profundidad máxima]";
    if (typeof value === "object" && "stack" in value && "message" in value) {
      return { name: value.name, message: maskIds(String(value.message)), stack: maskIds(String(value.stack || "")).slice(0, 4000) };
    }
    if (typeof value === "object") {
      const tag = Object.prototype.toString.call(value);
      if (tag === "[object Blob]" || tag === "[object File]") return { blob: true, size: value.size, type: value.type };
      if (tag === "[object ArrayBuffer]") return { arrayBuffer: value.byteLength };
    }
    if (ArrayBuffer.isView(value)) return { bytes: value.byteLength };
    if (typeof value === "string") return maskIds(value.length > 3000 ? value.slice(0, 3000) + "…" : value);
    if (typeof value === "number" || typeof value === "boolean") return value;
    if (typeof value === "bigint") return String(value);
    if (typeof value === "function") return "[función " + (value.name || "anónima") + "]";
    if (Array.isArray(value)) return value.slice(0, 50).map((v) => sanitize(v, depth + 1));
    if (typeof value === "object") {
      const out = {};
      let n = 0;
      for (const k of Object.keys(value)) {
        if (n++ > 60) { out["…"] = "más claves omitidas"; break; }
        try { out[k] = sanitize(value[k], depth + 1); } catch (e) { out[k] = "[no legible]"; }
      }
      return out;
    }
    return String(value);
  }

  function log(level, event, data) {
    let safeData;
    try { safeData = sanitize(data); } catch { safeData = "[no legible]"; }
    const entry = {
      ts: new Date().toISOString(),
      level,
      event,
      run: WAAS.activeRun,
      session: WAAS.sessionId,
      data: safeData,
    };
    WAAS.entries.push(entry);
    if (WAAS.entries.length > MAX_MEM) WAAS.entries.splice(0, WAAS.entries.length - MAX_MEM);
    WAAS.bridge.log(entry);
    // Solo console.debug: console.warn/error harían aparecer el evento en la página de errores de
    // chrome://extensions como si fuera un fallo de la extensión. El nivel queda en el registro.
    console.debug("[WAAS]", level, event, entry.data ?? "");
    for (const l of listeners) { try { l(entry); } catch (e) { /* ignorar */ } }
    return entry;
  }

  WAAS.log = log;
  WAAS.info = (event, data) => log("info", event, data);
  WAAS.warn = (event, data) => log("warn", event, data);
  WAAS.error = (event, data) => log("error", event, data);
  WAAS.onLog = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  WAAS.maskIds = maskIds;

  // Ejecuta fn dentro de una "operación" con id propio; registra inicio, fin, duración y error.
  WAAS.run = async function (name, fn) {
    const prev = WAAS.activeRun;
    const id = name + "-" + Date.now().toString(36);
    WAAS.activeRun = id;
    const t0 = performance.now();
    log("info", name + ":inicio", null);
    try {
      const r = await fn();
      log("info", name + ":fin", { ms: Math.round(performance.now() - t0) });
      return r;
    } catch (err) {
      log("error", name + ":error", { ms: Math.round(performance.now() - t0), error: err });
      throw err;
    } finally {
      WAAS.activeRun = prev;
    }
  };

  // Errores globales: se registran si vienen de la extensión o si hay una operación en curso.
  const EXT_MARK = "moz-extension://";
  window.addEventListener("error", (ev) => {
    const stack = (ev.error && ev.error.stack) || "";
    const fromExt = (ev.filename || "").startsWith(EXT_MARK) || stack.includes(EXT_MARK);
    if (!fromExt && !WAAS.activeRun) return;
    log("error", fromExt ? "error-global-extension" : "error-global-pagina", {
      message: ev.message, file: ev.filename, line: ev.lineno, col: ev.colno, error: ev.error,
    });
  }, true);
  window.addEventListener("unhandledrejection", (ev) => {
    const r = ev.reason;
    const stack = (r && r.stack) || "";
    const fromExt = stack.includes(EXT_MARK);
    if (!fromExt && !WAAS.activeRun) return;
    log("error", fromExt ? "promesa-rechazada-extension" : "promesa-rechazada-pagina", { reason: r });
  });

  WAAS.getStoredLog = () => WAAS.bridge.getLog().catch(() => null);

  log("info", "logger:listo", { version: WAAS.VERSION, url: location.href, ua: navigator.userAgent });
})();
