import { NextRequest, NextResponse } from "next/server";

/**
 * POST multipart/form-data: { audio: Blob(16kHz mono WAV), dictionary: string[] }
 *
 * Speech-to-text with automatic fallback:
 *   1. Wispr Flow (preferred — dictionary_context boosts dish-name accuracy)
 *   2. Groq whisper-large-v3 (backup; uses the menu names as a transcription prompt)
 */
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const audio = form.get("audio") as Blob | null;
    const dictionaryRaw = (form.get("dictionary") as string | null) ?? "[]";
    let dictionary: string[] = [];
    try {
      dictionary = JSON.parse(dictionaryRaw);
    } catch {
      dictionary = [];
    }

    if (!audio) return NextResponse.json({ error: "No audio" }, { status: 400 });

    const buf = Buffer.from(await audio.arrayBuffer());
    if (buf.length > 25 * 1024 * 1024) {
      return NextResponse.json({ error: "Audio too long (max 6 min)" }, { status: 413 });
    }

    const errors: string[] = [];

    // --- 1. Wispr Flow ---
    const wisprKey = process.env.WISPRFLOW_API_KEY;
    if (wisprKey) {
      try {
        const endpoint =
          process.env.WISPRFLOW_API_URL || "https://platform-api.wisprflow.ai/api/v1/dash/api";
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${wisprKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            // base64 encoded, 16kHz wav audio
            audio: buf.toString("base64"),
            language: ["en", "hi", "kn", "ta", "mr", "te", "bn", "gu"],
            context: {
              app: { type: "other" },
              dictionary_context: dictionary,
            },
            // legacy schema kept for compatibility
            properties: {
              app_type: "other",
              dictionary: dictionary,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({
            text: data.text ?? "",
            detected_language: data.detected_language,
            provider: "wisprflow",
          });
        }
        errors.push(`Wispr Flow ${res.status}: ${(await res.text()).slice(0, 200)}`);
      } catch (e) {
        errors.push(`Wispr Flow: ${e instanceof Error ? e.message : "request failed"}`);
      }
    }

    // --- 2. Groq whisper-large-v3 fallback ---
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      const baseUrl = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
      const model = process.env.GROQ_STT_MODEL || "whisper-large-v3";
      const fd = new FormData();
      fd.append("file", new Blob([new Uint8Array(buf)], { type: "audio/wav" }), "audio.wav");
      fd.append("model", model);
      fd.append("response_format", "json");
      // menu names as a prompt boost for dish-name accuracy
      if (dictionary.length > 0) {
        fd.append("prompt", `Menu items: ${dictionary.join(", ")}`);
      }
      const res = await fetch(`${baseUrl}/audio/transcriptions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${groqKey}` },
        body: fd,
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({ text: data.text ?? "", provider: "groq-whisper" });
      }
      errors.push(`Groq whisper ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }

    if (errors.length === 0) {
      return NextResponse.json(
        { error: "Voice is not configured. Set WISPRFLOW_API_KEY or GROQ_API_KEY in .env.local." },
        { status: 501 }
      );
    }
    return NextResponse.json(
      { error: `Transcription failed. ${errors.join(" | ")}` },
      { status: 502 }
    );
  } catch {
    return NextResponse.json({ error: "Transcription failed" }, { status: 500 });
  }
}
