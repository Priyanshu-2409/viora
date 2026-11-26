import { Headphones, AudioLines, Sparkles, MessagesSquare } from "lucide-react";
import Waveform from "./Waveform.jsx";

const FLOW = [
  { icon: Headphones, title: "Listen", text: "Give Viora a YouTube link or a recording. It converts the audio and splits it into ten-minute pieces." },
  { icon: AudioLines, title: "Transcribe", text: "English is transcribed on your machine with Whisper. Hinglish goes to Sarvam AI and comes back in English." },
  { icon: Sparkles, title: "Understand", text: "Separate agents write the summary and pull out action items with owners, decisions and open questions." },
  { icon: MessagesSquare, title: "Answer", text: "Ask anything about the meeting. Answers come only from what was said, or Viora tells you it wasn't discussed." },
];

export default function Welcome() {
  return (
    <section className="welcome">
      <div className="hero">
        <h1>Ask your meeting anything.</h1>
        <p className="lede">
          Viora turns an hour of English or Hinglish conversation into a clear record of what was decided, who is
          doing what, and what is still open, then lets you question it.
        </p>
        <Waveform className="hero-wave" height={150} />
      </div>

      <ol className="flow">
        {FLOW.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <div className="flow-head">
              <span className="flow-n">{i + 1}</span>
              <Icon size={18} />
              <h3>{title}</h3>
            </div>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <p className="welcome-foot">Start on the left: paste a link or upload a file, pick the language, and press Analyse meeting.</p>
    </section>
  );
}
