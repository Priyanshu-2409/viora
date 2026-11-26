import { AlertTriangle, RotateCcw } from "lucide-react";
import { STAGES } from "../api.js";
import Waveform from "./Waveform.jsx";

export default function Processing({ job, onRetry }) {
  const failed = job.status === "error";
  const doneCount = STAGES.filter((s) => job.steps[s.key] === "done").length;
  const current = STAGES.find((s) => s.key === (job.active || job.failed_stage)) || STAGES[Math.min(doneCount, STAGES.length - 1)];
  const pct = Math.round((doneCount / STAGES.length) * 100);

  return (
    <section className={`processing ${failed ? "failed" : ""}`}>
      <div className="proc-source">
        <span className="proc-lang">{job.language === "hinglish" ? "Hinglish" : "English"}</span>
        <span className="proc-name" title={job.source}>{job.source}</span>
      </div>

      <div className="signal">
        <Waveform live={!failed} height={110} className="signal-wave" />
        <div className="signal-path">
          {STAGES.map((s) => {
            const state = job.failed_stage === s.key ? "failed" : job.steps[s.key];
            return (
              <div key={s.key} className={`node ${state}`}>
                <span className="node-dot" />
                <span className="node-label">{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {failed ? (
        <div className="proc-error" role="alert">
          <AlertTriangle size={20} />
          <div>
            <h2>Stopped at {current.label.toLowerCase()}</h2>
            <p>{job.error}</p>
            <p className="muted">Finished stages are kept. Check the API keys and the source, then try again.</p>
          </div>
          <button className="go ghost small" onClick={onRetry}><RotateCcw size={15} /> Start over</button>
        </div>
      ) : (
        <div className="proc-now">
          <div className="proc-pct">{pct}<span>%</span></div>
          <div>
            <h2>{current.label}</h2>
            <p>{current.hint}</p>
          </div>
        </div>
      )}
    </section>
  );
}
