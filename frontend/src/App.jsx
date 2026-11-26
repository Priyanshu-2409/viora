import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { Hero, Stack, About, Footer } from "./components/Landing.jsx";
import Workspace from "./components/Workspace.jsx";

export default function App() {
  const [health, setHealth] = useState(null);
  const [job, setJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const poller = useRef(null);
  const sourceInput = useRef(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ ok: false }));
    return () => clearInterval(poller.current);
  }, []);

  const goToWorkspace = () => {
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => sourceInput.current?.focus({ preventScroll: true }), 500);
  };

  const poll = (id) => {
    clearInterval(poller.current);
    poller.current = setInterval(async () => {
      try {
        const j = await api.job(id);
        setJob(j);
        if (j.status !== "running") clearInterval(poller.current);
      } catch (e) {
        clearInterval(poller.current);
        setFormError(e.message);
      }
    }, 700);
  };

  const start = async ({ mode, url, file, language }) => {
    setFormError("");
    setSubmitting(true);
    try {
      let source = url.trim();
      let displayName = source;
      if (mode === "file") {
        if (!file) throw new Error("Choose an audio or video file to analyse.");
        const up = await api.upload(file);
        source = up.path;
        displayName = file.name;
      } else if (!source) {
        throw new Error("Please enter a YouTube URL or file path.");
      }
      const { job_id } = await api.analyze(source, language, displayName);
      setJob(await api.job(job_id));
      poll(job_id);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    clearInterval(poller.current);
    setJob(null);
    setFormError("");
  };

  return (
    <div className="page" id="top">
      <Hero onStart={goToWorkspace} />
      <Stack />
      <About />
      <Workspace
        ref={sourceInput}
        health={health}
        job={job}
        busy={submitting || job?.status === "running"}
        error={formError}
        onStart={start}
        onReset={reset}
      />
      <Footer />
    </div>
  );
}
