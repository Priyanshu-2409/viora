import { useEffect, useRef, useState } from "react";
import { SendHorizontal, Quote, Trash2, MessagesSquare } from "lucide-react";
import { api } from "../api.js";

const SUGGESTIONS = [
  "What were the main decisions?",
  "Who is responsible for what?",
  "What is still unresolved?",
  "Summarise this in two lines",
];
const REFUSAL = /could not find this information in the meeting transcript/i;

export default function Chat({ job }) {
  const [log, setLog] = useState(job.chat || []);
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(null);
  const [err, setErr] = useState("");
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [log, pending]);

  const ask = async (question) => {
    const text = (question ?? q).trim();
    if (!text || pending) return;
    setQ("");
    setErr("");
    setPending(text);
    try {
      const entry = await api.chat(job.id, text);
      setLog((l) => [...l, entry]);
    } catch (e) {
      setErr(e.message);
    } finally {
      setPending(null);
    }
  };

  return (
    <aside className="chat">
      <div className="chat-head">
        <h4>Ask this meeting</h4>
        {log.length > 0 && (
          <button className="icon-btn" onClick={() => setLog([])} aria-label="Clear conversation" title="Clear conversation"><Trash2 size={15} /></button>
        )}
      </div>
      <p className="chat-note">Answers are drawn only from the four most relevant passages of the transcript.</p>

      <div className="chat-log" aria-live="polite" ref={box}>
        {log.length === 0 && !pending && (
          <div className="chat-empty">
            <span className="chat-icon"><MessagesSquare size={22} /></span>
            <p>Ask about decisions, owners, deadlines or anything that was said. If the meeting didn't cover it, Viora will tell you.</p>
          </div>
        )}
        {log.length === 0 && !pending && (
          <div className="suggest">
            {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}
          </div>
        )}
        {log.map((m, i) => (
          <div key={i} className="turn">
            <div className="msg me">{m.question}</div>
            <div className={`msg bot ${REFUSAL.test(m.answer) ? "refusal" : ""}`}>
              <p>{m.answer}</p>
              <span className="msg-meta">
                <Quote size={11} />
                {REFUSAL.test(m.answer) ? "Not discussed in this meeting" : "Grounded in the transcript"}
                {m.seconds != null && <> in {m.seconds}s</>}
              </span>
            </div>
          </div>
        ))}
        {pending && (
          <div className="turn">
            <div className="msg me">{pending}</div>
            <div className="msg bot typing"><span /><span /><span /></div>
          </div>
        )}
        {err && <div className="form-error" role="alert">{err}</div>}
      </div>

      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); ask(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about decisions, owners, dates…" disabled={!!pending} />
        <button type="submit" className="send" disabled={!q.trim() || !!pending} aria-label="Send question"><SendHorizontal size={17} /></button>
      </form>
    </aside>
  );
}
