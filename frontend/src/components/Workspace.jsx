import { forwardRef, useRef, useState } from "react";
import { Link2, Upload, FileAudio, X, Loader2, Check, AlertTriangle, RotateCcw, ArrowUpRight } from "lucide-react";
import { STAGES } from "../api.js";
import Processing from "./Processing.jsx";
import Results from "./Results.jsx";

const Workspace = forwardRef(function Workspace({ health, job, busy, error, onStart, onReset }, ref) {
  const [mode, setMode] = useState("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState("english");
  const [drag, setDrag] = useState(false);
  const picker = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    onStart({ mode, url, file, language });
  };

  return (
    <section className="workspace" id="workspace">
      <div className="ws-head">
        <div>
          <p className="eyebrow left">Workspace</p>
          <h2>Analyse a meeting</h2>
        </div>
        <div className="sys">
          <Sys ok={health?.mistral_key} label="Mistral key" />
          <Sys ok={health?.sarvam_key} label="Sarvam key" optional />
          <Sys ok={health?.ffmpeg} label="FFmpeg" />
          {health?.whisper_model && <span className="sys-meta">Whisper {health.whisper_model}</span>}
        </div>
      </div>

      <form className="ws-input" onSubmit={submit}>
        <div className="seg">
          <button type="button" className={mode === "url" ? "on" : ""} onClick={() => setMode("url")} disabled={busy}><Link2 size={15} /> Link</button>
          <button type="button" className={mode === "file" ? "on" : ""} onClick={() => setMode("file")} disabled={busy}><Upload size={15} /> Upload</button>
        </div>

        {mode === "url" ? (
          <input
            ref={ref}
            className="src"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a YouTube link or a file path"
            aria-label="YouTube URL or file path"
            disabled={busy}
            autoComplete="off"
          />
        ) : (
          <div
            className={`drop ${drag ? "drag" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); e.dataTransfer.files?.[0] && setFile(e.dataTransfer.files[0]); }}
            onClick={() => !busy && picker.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && picker.current?.click()}
          >
            <input ref={picker} type="file" accept="audio/*,video/*" hidden onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
            {file ? (
              <span className="file-chip">
                <FileAudio size={17} /> <span className="file-name">{file.name}</span>
                <span className="file-size">{(file.size / 1048576).toFixed(1)} MB</span>
                {!busy && <button type="button" className="x" aria-label="Remove file" onClick={(e) => { e.stopPropagation(); setFile(null); }}><X size={14} /></button>}
              </span>
            ) : (
              <span className="drop-text"><Upload size={16} /> Drop a recording here or click to browse</span>
            )}
          </div>
        )}

        <div className="seg">
          <button type="button" className={language === "english" ? "on" : ""} onClick={() => setLanguage("english")} disabled={busy}>English</button>
          <button type="button" className={language === "hinglish" ? "on" : ""} onClick={() => setLanguage("hinglish")} disabled={busy}>Hinglish</button>
        </div>

        {job && !busy ? (
          <button type="button" className="pill dark-btn" onClick={onReset}><RotateCcw size={15} /> New analysis</button>
        ) : (
          <button type="submit" className="pill lime with-icon" disabled={busy}>
            {busy ? <><Loader2 size={16} className="spin" /> Analysing</> : <>Analyse meeting <span className="pill-icon"><ArrowUpRight size={16} /></span></>}
          </button>
        )}
      </form>
      <p className="ws-hint">
        {language === "english" ? "English is transcribed on this machine with Whisper." : "Hinglish audio is sent to Sarvam AI in 25-second pieces and comes back in English."}
      </p>
      {error && <div className="form-error" role="alert"><AlertTriangle size={15} /> {error}</div>}

      <ol className="track">
        {STAGES.map((s, i) => {
          const state = job?.failed_stage === s.key ? "failed" : job?.steps?.[s.key] || "pending";
          const t = job?.timings?.[s.key];
          return (
            <li key={s.key} className={`tstep ${state}`}>
              <span className="tdot">
                {state === "done" ? <Check size={13} strokeWidth={3} /> : state === "active" ? <Loader2 size={13} className="spin" /> : state === "failed" ? <X size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span className="tlabel">{s.label}</span>
              <span className="ttime">{t != null ? `${t < 10 ? t.toFixed(1) : Math.round(t)}s` : state === "active" ? "running" : ""}</span>
            </li>
          );
        })}
      </ol>

      <div className="ws-body">
        {!job && (
          <div className="ws-empty">
            <p>Results appear here: a title and summary, action items with owners and deadlines, decisions, open questions, the full transcript, and a chat that answers from the meeting.</p>
          </div>
        )}
        {job && job.status !== "done" && <Processing job={job} onRetry={onReset} />}
        {job && job.status === "done" && <Results job={job} />}
      </div>
    </section>
  );
});

function Sys({ ok, label, optional }) {
  const state = ok ? "ok" : optional ? "opt" : "bad";
  return <span className={`sys-chip ${state}`} title={ok ? "Ready" : optional ? "Needed for Hinglish only" : "Missing"}><i /> {label}</span>;
}

export default Workspace;
