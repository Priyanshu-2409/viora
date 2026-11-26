import { ArrowUpRight, Mic, MessageCircle, Layers, Languages, ShieldCheck, Sparkles, Check } from "lucide-react";
import Clouds from "./Clouds.jsx";

const Logo = () => (
  <svg viewBox="0 0 64 64" className="logo-mark" aria-hidden="true">
    <g fill="currentColor">
      <rect x="6" y="26" width="7" height="12" rx="3.5" /><rect x="18" y="16" width="7" height="32" rx="3.5" />
      <rect x="30" y="8" width="7" height="48" rx="3.5" /><rect x="42" y="18" width="7" height="28" rx="3.5" />
      <rect x="54" y="27" width="7" height="10" rx="3.5" />
    </g>
  </svg>
);

export function Hero({ onStart }) {
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <header className="hero">
      <Clouds />
      <nav className="nav">
        <a className="brand" href="#top"><Logo /> Viora</a>
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#workspace">Workspace</a>
        </div>
        <button className="pill lime" onClick={onStart}>Analyse a meeting</button>
      </nav>

      <div className="hero-copy">
        <h1>
          Every meeting, turned into
          <span>decisions and actions</span>
        </h1>
        <p>Upload a recording in English or Hinglish. Viora transcribes it, pulls out who is doing what, and lets you ask it anything.</p>
        <div className="hero-ctas">
          <button className="pill glass" onClick={() => go("how")}>See how it works</button>
          <button className="pill lime with-icon" onClick={onStart}>Get started <span className="pill-icon"><ArrowUpRight size={16} /></span></button>
        </div>
      </div>

      <div className="arc" aria-hidden="true">
        <div className="fc c1"><div className="fc-k">Transcript</div><div className="lines"><i /><i /><i /><i style={{ width: "60%" }} /></div><div className="fc-tag blue">Hinglish → English</div></div>
        <div className="fc c2"><div className="fc-k">Pipeline</div><div className="mini-bars">{[38, 52, 30, 64, 48, 72].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div><div className="fc-s">6 of 6 stages done</div></div>
        <div className="fc c3"><div className="fc-k">Action item</div><div className="fc-t">Draft the search API spec</div><div className="fc-tags"><span className="fc-tag lime">Priya</span><span className="fc-tag lime">Friday</span></div></div>
        <div className="fc c4"><div className="fc-k">Summary</div><ul><li>Onboarding flow shipped</li><li>Search rewrite prioritised</li><li>Export bug fixed next week</li></ul></div>
        <div className="fc c5 dark"><div className="fc-t big">Decision <span className="dot-lime" /> ship the search rewrite behind a <em>feature flag</em></div></div>
        <div className="fc c6 glassy"><span className="plus">+</span><div className="fc-t">Ask the meeting</div><div className="fc-s">Grounded in the transcript</div></div>
        <div className="fc c7"><div className="fc-k">Words transcribed</div><div className="fc-num">996</div><div className="fc-s">~7 min of speech</div></div>
        <div className="fc c8"><div className="bubble me">Who owns the export fix?</div><div className="bubble bot">Aman, next week.</div></div>
        <div className="fc c9"><div className="fc-k">Open</div><div className="fc-t">Index migration?</div></div>
      </div>
      <p className="hero-foot">Built on Whisper, Sarvam AI, Mistral and ChromaDB</p>
    </header>
  );
}

const STACK = ["Whisper", "Sarvam AI", "Mistral", "LangChain", "ChromaDB", "Sentence-Transformers", "FastAPI", "React"];

export function Stack() {
  return (
    <div className="stack" aria-label="Technologies used">
      <div className="stack-track">
        {[...STACK, ...STACK].map((s, i) => (
          <span key={i}><Sparkles size={15} /> {s}</span>
        ))}
      </div>
    </div>
  );
}

export function About() {
  return (
    <section className="about" id="how">
      <p className="eyebrow">How it works</p>
      <h2 className="about-title">
        One place to hear <span className="ico blue"><Mic size={22} /></span> every meeting,
        <span className="soft"> then question <span className="ico lime"><MessageCircle size={22} /></span> it later</span>
      </h2>

      <div className="bento" id="features">
        <article className="b b-sky">
          <Clouds dense={0.8} />
          <div className="b-top"><span className="b-chip"><Layers size={15} /> Orchestrated pipeline</span></div>
          <div className="b-panel">
            <div className="b-num">6</div>
            <p>Stages run in order, from raw audio to a chat index. If one fails, the finished stages are kept.</p>
          </div>
        </article>

        <article className="b b-grey">
          <p className="b-label">Grounded answers</p>
          <div className="b-num">k = 4</div>
          <div className="b-chat">
            <div className="bubble me">What is the budget?</div>
            <div className="bubble bot">I could not find this information in the meeting transcript.</div>
          </div>
          <p className="b-quote">Each answer is built from the four most relevant passages. If the meeting didn't cover it, Viora says so.</p>
        </article>

        <div className="b-col">
          <article className="b b-lime">
            <p className="b-label"><Languages size={15} /> Languages</p>
            <div className="b-num">2</div>
            <p>English transcribed on your machine with Whisper. Hinglish translated to English by Sarvam AI.</p>
          </article>
          <article className="b b-dark">
            <p className="b-label"><ShieldCheck size={15} /> Automated tests passing</p>
            <div className="b-num">11<span>/11</span></div>
          </article>
        </div>
      </div>

      <ul className="features">
        {[
          "Action items with owner and deadline",
          "Key decisions and open questions",
          "Map-reduce summary for long meetings",
          "Searchable full transcript",
          "One chat index per meeting",
          "PDF and TXT export",
        ].map((f) => <li key={f}><Check size={16} /> {f}</li>)}
      </ul>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <span className="brand dark"><Logo /> Viora</span>
      <span>Minor project, B.Tech CSE · Dr. Akhilesh Das Gupta Institute of Professional Studies</span>
    </footer>
  );
}
