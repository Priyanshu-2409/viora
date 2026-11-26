import { AlertTriangle, RotateCcw } from "lucide-react";
import { STAGES } from "../api.js";
import Waveform from "./Waveform.jsx";

export default function Processing({ job, onRetry }) {
  const failed = job.status === "error";
  const doneCount = STAGES.filter((s) => job.steps[s.key] === "done").length;
  const current = STAGES.find((s) => s.key === (job.active || job.failed_stage)) || STAGES[Math.min(doneCount, STAGES.length - 1)];
  const pct = Math.round((doneCount / STAGES.length) * 100);

  if (failed) {
    return (
      <div className="proc-error" role="alert">
        <span className="err-icon"><AlertTriangle size={20} /></span>
        <div>
          <h3>Stopped at {current.label.toLowerCase()}</h3>
          <p className="err-msg">{job.error}</p>
          <p className="muted">Finished stages are kept. Check the API keys and the source, then try again.</p>
        </div>
        <button className="pill dark-btn" onClick={onRetry}><RotateCcw size={15} /> Start over</button>
      </div>
    );
  }

  return (
    <div className="processing">
      <div className="proc-top">
        <span className="proc-lang">{job.language === "hinglish" ? "Hinglish" : "English"}</span>
        <span className="proc-name" title={job.source}>{job.source}</span>
      </div>
      <Waveform height={120} className="proc-wave" />
      <div className="proc-now">
        <div className="proc-pct">{pct}<span>%</span></div>
        <div>
          <h3>{current.label}</h3>
          <p>{current.hint}</p>
        </div>
      </div>
    </div>
  );
}
