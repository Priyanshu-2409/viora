import { useRef, useState } from "react";
import { Link2, Upload, FileAudio, X, Loader2, Check, Circle, AlertTriangle, RotateCcw } from "lucide-react";
import { STAGES } from "../api.js";

export default function Sidebar({ health, job, busy, error, onStart, onReset }) {
  const [mode, setMode] = useState("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState("english");
  const [drag, setDrag] = useState(false);
  const input = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    onStart({ mode, url, file, language });
  };

  const pickFile = (f) => {
    if (f) setFile(f);
  };

  return (
    <aside className="side">
      <div className="brand">
        <svg viewBox="0 0 64 64" className="brand-mark" aria-hidden="true">
          <defs>
            <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#c4b5fd" /><stop offset=".55" stopColor="#8b5cf6" /><stop offset="1" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <g fill="url(#bm)">
            <rect x="8" y="26" width="6" height="12" rx="3" /><rect x="19" y="17" width="6" height="30" rx="3" />
            <rect x="30" y="9" width="6" height="46" rx="3" /><rect x="41" y="19" width="6" height="26" rx="3" />
            <rect x="52" y="27" width="6" height="10" rx="3" />
          </g>
        </svg>
        <div>
          <div className="brand-name">Viora</div>
          <div className="brand-sub">Meeting intelligence</div>
        </div>
      </div>

      <form className="panel" onSubmit={submit}>
        <h2 className="panel-title">New analysis</h2>
        <div className="seg" role="tablist" aria-label="Source type">
          <button type="button" role="tab" aria-selected={mode === "url"} className={mode === "url" ? "on" : ""} onClick={() => setMode("url")} disabled={busy}>
            <Link2 size={15} /> Link
          </button>
          <button type="button" role="tab" aria-selected={mode === "file"} className={mode === "file" ? "on" : ""} onClick={() => setMode("file")} disabled={busy}>
            <Upload size={15} /> Upload
          </button>
        </div>

        {mode === "url" ? (
          <label className="field">
            <span>YouTube URL or file path</span>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=…"
              disabled={busy}
              autoComplete="off"
            />
          </label>
        ) : (
          <div
            className={`drop ${drag ? "drag" : ""} ${file ? "has" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files?.[0]); }}
            onClick={() => !busy && input.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          >
            <input ref={input} type="file" accept="audio/*,video/*" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
            {file ? (
              <div className="file-chip">
                <FileAudio size={18} />
                <span className="file-name">{file.name}</span>
                <span className="file-size">{(file.size / 1048576).toFixed(1)} MB</span>
                {!busy && (
                  <button type="button" className="icon-btn" aria-label="Remove file" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ) : (
              <>
                <Upload size={22} />
                <span>Drop a recording here, or click to browse</span>
                <small>MP3, WAV, M4A, MP4, MKV, WEBM</small>
              </>
            )}
          </div>
        )}

        <div className="field">
          <span>Spoken language</span>
          <div className="seg two">
            <button type="button" className={language === "english" ? "on" : ""} onClick={() => setLanguage("english")} disabled={busy}>English</button>
            <button type="button" className={language === "hinglish" ? "on" : ""} onClick={() => setLanguage("hinglish")} disabled={busy}>Hinglish</button>
          </div>
          <small className="hint">
            {language === "english" ? "Transcribed on this machine with Whisper." : "Sent to Sarvam AI and translated to English."}
          </small>
        </div>

        {error && <div className="form-error" role="alert"><AlertTriangle size={15} /> {error}</div>}

        {job && !busy ? (
          <button type="button" className="go ghost" onClick={onReset}><RotateCcw size={16} /> Analyse another meeting</button>
        ) : (
          <button type="submit" className="go" disabled={busy}>
            {busy ? <><Loader2 size={17} className="spin" /> Analysing…</> : "Analyse meeting"}
          </button>
        )}
      </form>

      <div className="panel">
        <h2 className="panel-title">Pipeline</h2>
        <ol className="steps">
          {STAGES.map((s) => {
            const state = job?.failed_stage === s.key ? "failed" : job?.steps?.[s.key] || "pending";
            const t = job?.timings?.[s.key];
            return (
              <li key={s.key} className={`step ${state}`}>
                <span className="dot">
                  {state === "done" ? <Check size={12} strokeWidth={3} /> : state === "active" ? <Loader2 size={12} className="spin" /> : state === "failed" ? <X size={12} strokeWidth={3} /> : <Circle size={7} />}
                </span>
                <span className="step-label">{s.label}</span>
                <span className="step-time">{t != null ? `${t < 10 ? t.toFixed(1) : Math.round(t)}s` : ""}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="sys">
        <SysRow ok={health?.mistral_key} label="Mistral key" />
        <SysRow ok={health?.sarvam_key} label="Sarvam key" optional />
        <SysRow ok={health?.ffmpeg} label="FFmpeg" />
        {health?.whisper_model && <div className="sys-meta">Models: Whisper {health.whisper_model}, {health.llm_model}</div>}
      </div>
    </aside>
  );
}

function SysRow({ ok, label, optional }) {
  const state = ok ? "ok" : optional ? "opt" : "bad";
  return (
    <div className={`sys-row ${state}`}>
      <span className="sys-dot" />
      {label}
      <span className="sys-state">{ok ? "ready" : optional ? "Hinglish only" : "missing"}</span>
    </div>
  );
}
