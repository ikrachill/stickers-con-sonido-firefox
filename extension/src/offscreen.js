import { encodeM4a } from "./encode-m4a.bundle.mjs";

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.target !== "codec" || sender.tab || sender.id !== chrome.runtime.id) return;
  const encode = message.waas === "encodeM4a"
    ? encodeM4a(message.pcm, message.bitrate)
    : window.WAAS.encodeOpus(message.chans, message.bitrate, true);
  encode.then(value => reply({ value }), error => reply({ error: String(error.message || error) }));
  return true;
});
