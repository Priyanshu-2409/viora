import { useMemo, useState } from "react";
import { FileDown, FileText, Search, ChevronDown, CheckSquare, Gavel, HelpCircle, User, CalendarClock } from "lucide-react";
import { api } from "../api.js";
import { toItems, isEmptyCategory, parseAction, summaryBlocks } from "../parse.js";
import Chat from "./Chat.jsx";

export default function Results({ job }) {
  const r = job.result;
  const s = job.stats || {};
  const actions = useMemo(() => toItems(r.action_items), [r.action_items]);
  const decisions = useMemo(() => toItems(r.key_decisions), [r.key_decisions]);
  const questions = useMemo(() => toItems(r.open_questions), [r.open_questions]);
  const minutes = Math.max(1, Math.round((s.words || 0) / 150));

  return (
    <section className="results">
      <header className="res-head">
        <div className="res-title-wrap">
          <p className="res-source" title={job.source}>{job.source}</p>
          <h1 className="res-title">{r.title?.replace(/^["']|["']$/g, "") || "Meeting report"}</h1>
          <div className="stats">
            <Stat value={job.language === "hinglish" ? "Hinglish" : "English"} label="spoken language" />
            <Stat value={(s.words || 0).toLocaleString()} label="words transcribed" />
            <Stat value={`~${minutes} min`} label="of speech" />
            <Stat value={s.chunks ?? "–"} label={s.chunks === 1 ? "audio chunk" : "audio chunks"} />
            <Stat value={`${s.seconds ?? "–"}s`} label="to analyse" />
          </div>
        </div>
        <div className="exports">
          <a className="btn" href={api.exportUrl(job.id, "pdf")}><FileDown size={16} /> Download PDF</a>
          <a className="btn quiet" href={api.exportUrl(job.id, "txt")}><FileText size={16} /> Download TXT</a>
        </div>
      </header>

      <div className="res-grid">
        <div className="res-main">
          <article className="card summary">
            <h2>Summary</h2>
            <div className="summary-body">
              {summaryBlocks(r.summary).map((b, i) =>
                b.type === "heading" ? <h3 key={i}>{b.text}</h3> : b.type === "bullet" ? <p key={i} className="bullet">{b.text}</p> : <p key={i}>{b.text}</p>
              )}
            </div>
          </article>

          <div className="insights">
            <article className="card insight actions">
              <h2><CheckSquare size={17} /> Action items <span className="count">{isEmptyCategory(actions) ? 0 : actions.length}</span></h2>
              {isEmptyCategory(actions) ? <p className="empty">No action items were assigned in this meeting.</p> : (
                <ul>
                  {actions.map((a, i) => {
                    const p = parseAction(a);
                    return (
                      <li key={i}>
                        <p className="task">{p.task}</p>
                        <div className="tags">
                          <span className={`tag ${!p.owner || /not specified/i.test(p.owner) ? "unknown" : ""}`}><User size={12} /> {p.owner || "Not specified"}</span>
                          <span className={`tag ${!p.deadline || /not specified/i.test(p.deadline) ? "unknown" : ""}`}><CalendarClock size={12} /> {p.deadline || "Not specified"}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
            <ListCard className="decisions" icon={Gavel} title="Key decisions" items={decisions} empty="No decisions were recorded." />
            <ListCard className="questions" icon={HelpCircle} title="Open questions" items={questions} empty="Nothing was left open." />
          </div>

          <Transcript text={r.transcript} />
        </div>

        <Chat job={job} />
      </div>
    </section>
  );
}

function Stat({ value, label }) {
  return <div className="stat"><strong>{value}</strong><span>{label}</span></div>;
}

function ListCard({ className, icon: Icon, title, items, empty }) {
  const none = isEmptyCategory(items);
  return (
    <article className={`card insight ${className}`}>
      <h2><Icon size={17} /> {title} <span className="count">{none ? 0 : items.length}</span></h2>
      {none ? <p className="empty">{empty}</p> : <ul>{items.map((t, i) => <li key={i}><p>{t}</p></li>)}</ul>}
    </article>
  );
}

function Transcript({ text }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const parts = useMemo(() => {
    if (!q.trim()) return [text];
    const esc = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.split(new RegExp(`(${esc})`, "gi"));
  }, [text, q]);
  const hits = q.trim() ? parts.filter((_, i) => i % 2 === 1).length : 0;

  return (
    <article className={`card transcript ${open ? "open" : ""}`}>
      <button className="transcript-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <h2>Full transcript</h2>
        <span className="muted">{text.split(/\s+/).length.toLocaleString()} words</span>
        <ChevronDown size={18} className="chev" />
      </button>
      {open && (
        <>
          <label className="search">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find in transcript" />
            {q.trim() && <span className="muted">{hits} {hits === 1 ? "match" : "matches"}</span>}
          </label>
          <div className="transcript-body">
            {parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}
          </div>
        </>
      )}
    </article>
  );
}
