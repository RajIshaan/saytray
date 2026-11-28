"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Press-to-talk recorder that produces 16kHz mono WAV, as the Wispr Flow API expects.
 * Records via MediaStreamAudioSourceNode -> AudioWorklet, resamples to 16kHz, encodes WAV.
 */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nodeRef = useRef<AudioWorkletNode | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const workletUrlRef = useRef<string | null>(null);

  const stop = useCallback(async (): Promise<Blob | null> => {
    nodeRef.current?.disconnect();
    nodeRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const ctx = ctxRef.current;
    ctxRef.current = null;
    setRecording(false);
    setLevel(0);
    if (!ctx) return null;

    const chunks = chunksRef.current;
    chunksRef.current = [];
    const total = chunks.reduce((s, c) => s + c.length, 0);
    if (total < 1600) return null; // <0.1s: ignore taps

    // downmix + concat (already 16kHz mono)
    const pcm = new Float32Array(total);
    let off = 0;
    for (const c of chunks) {
      pcm.set(c, off);
      off += c.length;
    }
    return encodeWav(pcm, 16000);
  }, []);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    streamRef.current = stream;

    const ctx = new AudioContext({ sampleRate: 16000 });
    ctxRef.current = ctx;

    // load worklet once
    if (!workletUrlRef.current) {
      const code = `
        class R extends AudioWorkletProcessor {
          process(inputs) {
            const ch = inputs[0][0];
            if (ch) this.port.postMessage(ch.slice(0));
            return true;
          }
        }
        registerProcessor('pcm-tap', R);
      `;
      workletUrlRef.current = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    }
    await ctx.audioWorklet.addModule(workletUrlRef.current);

    const node = new AudioWorkletNode(ctx, "pcm-tap");
    nodeRef.current = node;
    chunksRef.current = [];
    node.port.onmessage = (e) => {
      const data = e.data as Float32Array;
      chunksRef.current.push(data);
      // rough level meter
      let peak = 0;
      for (let i = 0; i < data.length; i += 16) peak = Math.max(peak, Math.abs(data[i]));
      setLevel(peak);
    };
    ctx.createMediaStreamSource(stream).connect(node);
    setRecording(true);
  }, []);

  return { recording, level, start, stop };
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
