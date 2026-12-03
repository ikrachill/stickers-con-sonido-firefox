import { registerAacEncoder } from "@mediabunny/aac-encoder";
import { AudioSample, AudioSampleSource, BufferTarget, Mp4OutputFormat, Output } from "mediabunny";

const SAMPLE_RATE = 48000;
const MAX_BYTES = 1_000_000;
let registered = false;

export async function encodeM4a(pcm, bitrate) {
  if (!(ArrayBuffer.isView(pcm) && pcm.BYTES_PER_ELEMENT === 4 && pcm.length) ||
      !Number.isSafeInteger(bitrate) || bitrate < 12000 || bitrate > 64000 ||
      pcm.length * bitrate / (SAMPLE_RATE * 8) > MAX_BYTES) {
    throw new Error("Invalid AAC input");
  }
  if (!registered) {
    globalThis[Symbol.for("@mediabunny/aac-encoder:workerUrl")] = chrome.runtime.getURL("src/aac-worker.js");
    registerAacEncoder();
    registered = true;
  }

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const audio = new AudioSampleSource({ codec: "aac", bitrate });
  output.addAudioTrack(audio);
  try {
    await output.start();
    for (let offset = 0; offset < pcm.length; offset += SAMPLE_RATE) {
      const data = new Float32Array(pcm.buffer, pcm.byteOffset + offset * 4, Math.min(SAMPLE_RATE, pcm.length - offset));
      const sample = new AudioSample({ data, format: "f32-planar", sampleRate: SAMPLE_RATE, numberOfChannels: 1, timestamp: offset / SAMPLE_RATE });
      try {
        await audio.add(sample);
      } finally {
        sample.close();
      }
    }
    await output.finalize();
    if (!target.buffer?.byteLength || target.buffer.byteLength > MAX_BYTES) throw new Error("AAC output exceeds 1 MB or is empty");
    return target.buffer;
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }
}
