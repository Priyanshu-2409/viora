async function req(path, options = {}) {
  const res = await fetch(path, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch (_) { /* not JSON */ }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  health: () => req("/api/health"),
  upload: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return req("/api/upload", { method: "POST", body: fd });
  },
  analyze: (source, language, displayName) =>
    req("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, language, display_name: displayName }),
    }),
  job: (id) => req(`/api/jobs/${id}`),
  chat: (id, question) =>
    req(`/api/jobs/${id}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    }),
  exportUrl: (id, fmt) => `/api/jobs/${id}/export?fmt=${fmt}`,
};

export const STAGES = [
  { key: "audio", label: "Audio processing", hint: "Downloading or converting to 16 kHz mono and splitting into 10-minute chunks" },
  { key: "transcript", label: "Transcription", hint: "Whisper for English, Sarvam AI for Hinglish" },
  { key: "title", label: "Title", hint: "Naming the meeting" },
  { key: "summary", label: "Summary", hint: "Map-reduce summary over 3000-character slices" },
  { key: "extract", label: "Extraction", hint: "Action items, decisions and open questions" },
  { key: "rag", label: "Chat index", hint: "Embedding the transcript into ChromaDB for grounded answers" },
];
