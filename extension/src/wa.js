// Integración con WhatsApp Web: usa sus propios módulos internos (page.require) para
// subir el audio, enviar el sticker con stickerAudio y abrir el diálogo nativo de "Reenviar".
(() => {
  const WAAS = (window.WAAS = window.WAAS || {});
  const log = (lvl, ev, data) => WAAS.log(lvl, ev, data);
  const T = (k, vars) => (WAAS.t ? WAAS.t(k, vars) : k);
  const W = (WAAS.wa = {});
  const page = (typeof exportFunction === "function" && window.wrappedJSObject) || window;
  const inPage = (value) => page === window ? value : cloneInto(value, window, { wrapReflectors: true });
  const pageFunction = (fn) => page === window ? fn : exportFunction(fn, window);

  const SOUND_PROPS = ["sound_stickers_consumption_enabled", "sound_stickers_creation_enabled", "sound_stickers_audio_playing_enabled"];
  const NEEDED = [
    "WAWebChatCollection", "WAWebMsgCollection", "WAWebMediaPrep", "WAWebMediaOpaqueData",
    "WAWebUploadManagerMainThread", "WAWebUploadManager", "WAWebCreateMediaUploadMetrics", "WAWebMmsMediaTypes",
    "WAWebMediaGetUploadOriginForChat", "WAWebSoundStickerGating", "WAWebSoundStickerUtils", "WAWebABProps",
    "WAWebModalManager", "WAWebForwardMessageFlowLoadable", "WAWebStateUtils", "WAWebUserPrefsMeUser",
    "WAWebFindChatAction", "WAWebSendMsgResultAction", "WAWebAck", "WALogger", "react",
  ];

  // ------------------------------------------------------------ acceso a módulos
  function hasLoader() { return typeof page.require === "function" && typeof page.__d === "function"; }

  function ns(name) {
    if (typeof page.importNamespace === "function") {
      try { const m = page.importNamespace(name); if (m) return m; } catch (e) { /* probar require */ }
    }
    return page.require(name);
  }
  function def(name) {
    const m = ns(name);
    return m && m.default !== undefined ? m.default : m;
  }
  async function load(name, timeoutMs = 15000) {
    try { return ns(name); } catch (e) { /* puede ser un módulo diferido */ }
    if (typeof page.requireLazy !== "function") throw new Error(T("wa.modUnavailable", { name }));
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`Tiempo agotado cargando el módulo ${name}`)), timeoutMs);
      page.requireLazy(inPage([name]), pageFunction(() => { clearTimeout(t); resolve(); }));
    });
    return ns(name);
  }
  W.ns = ns; W.def = def; W.load = load; W.hasLoader = hasLoader;
  W.isReady = () => {
    try { return hasLoader() && !!ns("WAWebChatCollection")?.ChatCollection; }
    catch { return false; }
  };

  function waVersion() {
    try { return (page.Debug && page.Debug.VERSION) || null; } catch (e) { return null; }
  }

  function abValues() {
    const out = {};
    try {
      const AB = ns("WAWebABProps");
      for (const p of SOUND_PROPS.concat(["sound_stickers_channels_send_enabled"])) {
        try { out[p] = AB.getABPropConfigValue(p); } catch (e) { out[p] = "error: " + e.message; }
      }
    } catch (e) { out.error = e.message; }
    return out;
  }

  // ------------------------------------------------------------ diagnóstico
  W.diagnose = async function () {
    const mods = {};
    for (const n of NEEDED) {
      try { const m = ns(n); mods[n] = m ? "ok" : "vacío"; } catch (e) { mods[n] = "falta: " + e.message.slice(0, 120); }
    }
    let caps = null;
    try { caps = await WAAS.capabilities(); } catch (e) { caps = { error: e.message }; }
    let activeChat = null;
    let stickerAudio = null;
    try {
      const chat = W.getActiveChat();
      if (chat) {
        activeChat = describeChat(chat);
        stickerAudio = recentStickerAudio(chat);
      }
    } catch (e) { activeChat = "error: " + e.message; }
    const d = {
      extension: WAAS.VERSION,
      waVersion: waVersion(),
      loader: { require: typeof page.require, importNamespace: typeof page.importNamespace, requireLazy: typeof page.requireLazy },
      modulos: mods,
      abPropsOriginales: W._abOriginal || abValues(),
      abPropsActuales: abValues(),
      navegador: caps,
      chatAbierto: activeChat,
      stickersConAudio: stickerAudio,
      gatingForzado: !!W._forced,
    };
    log("info", "diagnostico", d);
    return d;
  };

  function describeChat(chat) {
    try {
      const id = chat.id;
      return {
        tipo: id.isGroup && id.isGroup() ? "grupo" : id.server === "lid" ? "lid" : id.isUser && id.isUser() ? "usuario" : String(id.server),
        id: WAAS.maskIds(String(id._serialized || id)),
        nombre: WAAS.maskIds(String(chat.formattedTitle || chat.name || "")).slice(0, 40),
      };
    } catch (e) { return { error: e.message }; }
  }
  W.describeChat = describeChat;

  // ------------------------------------------------------------ activar stickers con sonido (local)
  W.forceSoundStickers = function () {
    if (W._forced) return true;
    W._abOriginal = abValues();
    let method = null;
    try {
      const AB = ns("WAWebABProps");
      const orig = AB.getABPropConfigValue;
      if (!orig.__waas) {
        const patched = function (name) {
          if (SOUND_PROPS.includes(name)) return true;
          return Reflect.apply(orig, this, arguments);
        };
        const callback = pageFunction(patched);
        callback.__waas = true;
        AB.getABPropConfigValue = callback;
      }
      method = "WAWebABProps";
    } catch (e) { log("warn", "gating:abprops-fallo", e); }
    let G;
    try { G = ns("WAWebSoundStickerGating"); } catch (e) { log("error", "gating:modulo-falta", e); }
    const ok = () => { try { return G.isSoundStickerCreationEnabled() === true && G.isSoundStickerConsumptionEnabled() === true; } catch (e) { return false; } };
    if (G && !ok()) {
      try {
        G.isSoundStickerConsumptionEnabled = pageFunction(() => true);
        G.isSoundStickerCreationEnabled = pageFunction(() => true);
        G.isSoundStickerPlaybackEnabled = pageFunction(() => true);
        method = "WAWebSoundStickerGating";
      } catch (e) { log("warn", "gating:modulo-fallo", e); }
    }
    W._forced = !!G && ok();
    log(W._forced ? "info" : "error", "gating:forzar", { metodo: method, original: W._abOriginal, ahora: abValues(), activo: W._forced });
    return W._forced;
  };

  // ------------------------------------------------------------ registrar logs internos de WA durante una operación
  W.hookWALogger = function () {
    if (W._loggerHooked) return;
    try {
      const L = ns("WALogger");
      const RELEVANT = /sticker|media|upload|sound|forward|prep|send|mms|encrypt|kaleidoscope/i;
      for (const lvl of ["LOG", "WARN", "ERROR"]) {
        const orig = L[lvl];
        if (typeof orig !== "function" || orig.__waas) continue;
        const wrapped = function (strings) {
          try {
            if (WAAS.activeRun && strings && strings.raw) {
              const vals = Array.prototype.slice.call(arguments, 1);
              let msg = "";
              for (let i = 0; i < strings.length; i++) msg += strings[i] + (i < vals.length ? String(vals[i]) : "");
              if (lvl !== "LOG" || RELEVANT.test(msg)) log(lvl === "ERROR" ? "error" : lvl === "WARN" ? "warn" : "info", "wa-" + lvl.toLowerCase(), msg);
            }
          } catch (e) { /* nunca romper el logger de WA */ }
          return Reflect.apply(orig, this, arguments);
        };
        const callback = pageFunction(wrapped);
        callback.__waas = true;
        L[lvl] = callback;
      }
      W._loggerHooked = true;
      log("info", "walogger:enganchado", null);
    } catch (e) { log("warn", "walogger:no-enganchado", e); }
  };

  // ------------------------------------------------------------ chats
  W.getActiveChat = function () {
    return ns("WAWebChatCollection").ChatCollection.getActive() || null;
  };

  W.getSelfChat = async function () {
    const Me = ns("WAWebUserPrefsMeUser");
    const CC = ns("WAWebChatCollection").ChatCollection;
    const getters = ["getMaybeMePnUser", "getMeUserOrThrow", "getMaybeMeLidUser"];
    let firstWid = null;
    for (const g of getters) {
      try {
        const wid = Me[g] && Me[g]();
        if (!wid) continue;
        firstWid = firstWid || wid;
        const c = CC.get(wid) || CC.get(String(wid._serialized || wid));
        if (c) { log("info", "chat-propio:encontrado", { via: g, chat: describeChat(c) }); return c; }
      } catch (e) { /* siguiente */ }
    }
    if (!firstWid) throw new Error(T("wa.noSelfWid"));
    const r = await ns("WAWebFindChatAction").findOrCreateLatestChat(firstWid, "forwardSelectedModals");
    const chat = r && (r.chat || r);
    log("info", "chat-propio:creado", { chat: describeChat(chat) });
    return chat;
  };

  // ------------------------------------------------------------ subida del audio
  function toB64(v) {
    if (v == null) return v;
    if (typeof v === "string") return v;
    const bytes = ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v);
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  }
  function b64Len(s) { try { return atob(s).length; } catch (e) { return -1; } }

  function audioFieldBytes(value) {
    if (value == null) return null;
    try { return b64Len(toB64(value)); } catch { return -1; }
  }

  function describeStickerAudio(audio) {
    if (!audio || typeof audio !== "object") return null;
    return {
      formato: typeof audio.mimetype === "string" ? audio.mimetype : null,
      bytes: audio.size ?? audio.fileLength ?? null,
      segundos: audio.duration ?? audio.seconds ?? null,
      tieneRuta: !!audio.directPath,
      tieneUrl: !!(audio.deprecatedMms3Url || audio.url),
      tieneMarcaDeClave: audio.mediaKeyTimestamp != null,
      claveBytes: audioFieldBytes(audio.mediaKey),
      hashBytes: audioFieldBytes(audio.filehash ?? audio.fileSha256),
      hashCifradoBytes: audioFieldBytes(audio.encFilehash ?? audio.fileEncSha256),
      sidecarBytes: audioFieldBytes(audio.streamingSidecar ?? audio.sidecar),
    };
  }

  function messageAudio(message) {
    return message?.stickerAudio ?? message?.attributes?.stickerAudio;
  }

  function recentStickerAudio(chat) {
    const messages = chat.msgs?.getModelsArray?.();
    if (!messages) return null;
    const result = { recibido: null, enviado: null };
    for (let i = messages.length - 1; i >= Math.max(0, messages.length - 80); i--) {
      const message = messages[i];
      const audio = messageAudio(message);
      if (!audio) continue;
      const direction = message.id?.fromMe ? "enviado" : "recibido";
      result[direction] ??= { animado: !!message.isAnimated, audio: describeStickerAudio(audio) };
      if (result.recibido && result.enviado) break;
    }
    return result;
  }


  W.uploadAudio = async function (audioBlob, seconds, chat, expectedHash) {
    if (!["audio/ogg; codecs=opus", "audio/mp4"].includes(audioBlob.type) ||
        !audioBlob.size || audioBlob.size > WAAS.limits.MAX_AUDIO_BYTES) throw new Error(T("wa.invalidAudio", { val: audioBlob.type }));
    const bytes = new Uint8Array(await audioBlob.arrayBuffer());
    const filehash = await WAAS._internals.sha256b64(bytes);
    if (expectedHash && expectedHash !== filehash) throw new Error("El audio y el sticker tienen hashes distintos");
    const MT = ns("WAWebMmsMediaTypes").MEDIA_TYPES;
    let uploadOrigin = 1;
    try { uploadOrigin = def("WAWebMediaGetUploadOriginForChat")(chat); } catch (e) { log("warn", "subida:origen", e); }
    const params = inPage({
      blob: audioBlob, type: MT.AUDIO,
      uploadOrigin, fileOrigin: undefined, userUploadAttemptCount: 0, forwardedFromWeb: false, isViewOnce: false, isHdPhoto: false,
    });
    params.signal = new page.AbortController().signal;
    const noop = pageFunction(() => undefined);
    const proxyHandler = inPage({});
    proxyHandler.get = pageFunction(() => noop);
    params.uploadQpl = new page.Proxy(inPage({}), proxyHandler);
    let res, via;
    try {
      const metrics = def("WAWebCreateMediaUploadMetrics")(params);
      res = await def("WAWebUploadManagerMainThread").encryptAndUpload(params, metrics);
      via = "MainThread";
    } catch (e) {
      log("warn", "subida:mainthread-fallo", e);
      res = await def("WAWebUploadManager").encryptAndUpload(params);
      via = "UploadManager";
    }
    const uploaderHash = toB64(res.filehash ?? res.fileSha256);
    if (uploaderHash && b64Len(uploaderHash) === 32 && uploaderHash !== filehash) {
      throw new Error("WhatsApp devolvió un hash distinto del audio subido");
    }
    const stickerAudio = {
      deprecatedMms3Url: res.url || undefined,
      directPath: res.directPath,
      mediaKey: toB64(res.mediaKey),
      mediaKeyTimestamp: res.mediaKeyTimestamp,
      filehash,
      encFilehash: toB64(res.encFilehash ?? res.fileEncSha256),
      size: bytes.length,
      mimetype: audioBlob.type,
      duration: seconds,
    };
    const sidecar = res.streamingSidecar ?? res.sidecar;
    const sidecarBytes = audioFieldBytes(sidecar);
    if (sidecarBytes > 0 && sidecarBytes % 10 === 0) stickerAudio.streamingSidecar = toB64(sidecar);
    let complete = null;
    try { complete = ns("WAWebSoundStickerUtils").isCompleteStickerAudio(inPage(stickerAudio)); } catch (e) { complete = "error: " + e.message; }
    log(complete === true ? "info" : "error", "subida:audio", {
      via,
      camposRespuesta: Object.keys(res),
      sidecarRespuestaBytes: sidecarBytes,
      audio: describeStickerAudio(stickerAudio),
      isCompleteStickerAudio: complete,
    });
    if (complete !== true) throw new Error(T("wa.invalidAudio", { val: complete }));
    return inPage(stickerAudio);
  };

  // ------------------------------------------------------------ envío del sticker
  W.sendSticker = async function (chat, webpBlob, info, stickerAudio) {
    const Opaque = def("WAWebMediaOpaqueData");
    const MediaPrep = def("WAWebMediaPrep");
    const opaque = await Opaque.createFromData(inPage(webpBlob), "image/webp");
    const data = inPage({
      type: "sticker", mimetype: "image/webp", size: webpBlob.size,
      fullWidth: info.lado || 512, fullHeight: info.lado || 512, isAnimated: !!info.isAnimated, emojis: ["🔊"],
    });
    data.mediaBlob = opaque;
    const prep = new MediaPrep("sticker", page.Promise.resolve(data));
    log("info", "envio:preparado", { chat: describeChat(chat), webpBytes: webpBlob.size, conAudio: !!stickerAudio });
    const payload = inPage({ options: {} });
    payload.chat = chat;
    if (stickerAudio) payload.options.stickerAudio = stickerAudio;
    const res = await prep.sendToChat(payload);
    const OK = ns("WAWebSendMsgResultAction").SendMsgResult.OK;
    const msg = res && res.msg;
    const resumen = {
      resultado: res && res.messageSendResult,
      ok: res && res.messageSendResult === OK,
      msgId: msg && msg.id ? WAAS.maskIds(String(msg.id._serialized || msg.id)) : null,
      msgTieneStickerAudio: msg ? !!messageAudio(msg) : null,
      audio: describeStickerAudio(messageAudio(msg)),
      ack: msg ? msg.ack : null,
    };
    log(resumen.ok ? "info" : "error", "envio:resultado", resumen);
    if (!resumen.ok) throw new Error(T("wa.sendFailed", { res: resumen.resultado }));
    return msg;
  };

  W.waitForAck = async function (msg, timeoutMs = 30000) {
    const ACK = ns("WAWebAck").ACK;
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const a = msg.ack;
      if (a >= ACK.SENT) { log("info", "envio:ack", { ack: a, ms: Date.now() - t0 }); return a; }
      if (a < 0) throw new Error(T("wa.msgError", { ack: a }));
      await new Promise((r) => setTimeout(r, 300));
    }
    log("warn", "envio:ack-tiempo-agotado", { ack: msg.ack });
    return msg.ack;
  };

  W.openForward = async function (msg) {
    const React = ns("react");
    const MM = ns("WAWebModalManager");
    const FL = await load("WAWebForwardMessageFlowLoadable");
    const SU = ns("WAWebStateUtils");
    let model = msg;
    try {
      const MC = ns("WAWebMsgCollection").MsgCollection;
      model = MC.get(msg.id) || msg;
    } catch (e) { /* usar msg */ }
    const props = inPage({ msgs: [] });
    props.msgs.push(SU.unproxy(model));
    props.onClose = MM.closeModalManager || pageFunction(() => MM.ModalManager.close());
    props.onForward = pageFunction((msgs) => log("info", "reenvio:hecho", { mensajes: msgs ? msgs.length : null }));
    MM.ModalManager.open(React.createElement(FL.ForwardMessageFlowLoadable, props), inPage({ transition: "modal-flow" }));
    log("info", "reenvio:dialogo-abierto", null);
  };

  // Flujo completo: subir audio, enviar al chat de destino y (opcional) abrir Reenviar.
  W.publish = async function ({ webp, audio, info }, { destino = "propio", abrirReenviar = true, onProgress } = {}) {
    const prog = onProgress || (() => {});
    W.hookWALogger();
    if (!W.forceSoundStickers()) log("warn", "publicar:gating", "No se pudo activar la opción de stickers con sonido; el audio podría descartarse");
    prog(T("wa.findingChat"));
    const chat = destino === "abierto" ? W.getActiveChat() : await W.getSelfChat();
    if (!chat) throw new Error(T(destino === "abierto" ? "wa.noOpenChat" : "wa.noSelfChat"));
    prog(T("wa.uploadingAudio"));
    const stickerAudio = await W.uploadAudio(audio, info.segundosAudio, chat, info.soundSha256);
    prog(T("wa.sendingSticker"));
    const msg = await W.sendSticker(chat, webp, info, stickerAudio);
    if (abrirReenviar) {
      prog(T("wa.waitingAck"));
      await W.waitForAck(msg);
      prog(T("wa.openingForward"));
      await W.openForward(msg);
    }
    return { chat, msg };
  };
})();
