"""Viora web backend: serves the React UI and exposes the pipeline as a small REST API.

Run:  python server.py            (then open http://localhost:8000)
"""
from dotenv import load_dotenv

load_dotenv()  # before importing the pipeline (transcriber reads keys at import time)

import os
import re
import shutil
import threading
import time
import uuid
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import main as pipeline
from core.exporter import to_pdf, to_txt

ROOT = Path(__file__).parent
UPLOAD_DIR = ROOT / "uploads"
DIST_DIR = ROOT / "frontend" / "dist"
ALLOWED_EXT = {".mp3", ".wav", ".m4a", ".mp4", ".mkv", ".webm", ".mov", ".ogg", ".flac", ".aac"}

app = FastAPI(title="Viora API", version="1.0")

JOBS: dict = {}
LOCK = threading.Lock()


class AnalyzeRequest(BaseModel):
    source: str
    language: str = "english"
    display_name: Optional[str] = None


class ChatRequest(BaseModel):
    question: str


def _public(job: dict) -> dict:
    """Job state without the non-serialisable RAG chain."""
    out = {k: v for k, v in job.items() if k not in ("rag_chain", "_source_path")}
    if job.get("result"):
        out["result"] = {k: v for k, v in job["result"].items() if k != "rag_chain"}
    return out


def _run_job(job_id: str, source: str, language: str):
    job = JOBS[job_id]

    def on_stage(stage, state, seconds):
        with LOCK:
            job["steps"][stage] = state
            job["active"] = stage if state == "active" else None
            if seconds is not None:
                job["timings"][stage] = seconds

    t0 = time.perf_counter()
    try:
        result = pipeline.run_pipeline(source, language, on_stage=on_stage,
                                       collection_name=f"meeting_{job_id}")
        transcript = result.get("transcript", "")
        with LOCK:
            job["rag_chain"] = result.pop("rag_chain")
            job["result"] = result
            job["stats"] = {
                "words": len(transcript.split()),
                "characters": len(transcript),
                "chunks": result.get("chunks", 0),
                "seconds": round(time.perf_counter() - t0, 1),
            }
            job["status"] = "done"
    except Exception as e:  # error isolation: keep finished stages, report the failing one
        with LOCK:
            failed = job.get("active")
            if failed:
                job["steps"][failed] = "pending"
                job["failed_stage"] = failed
            job["active"] = None
            job["status"] = "error"
            job["error"] = f"{type(e).__name__}: {e}"


@app.get("/api/health")
def health():
    return {
        "ok": True,
        "mistral_key": bool(os.getenv("MISTRAL_API_KEY")),
        "sarvam_key": bool(os.getenv("SARVAM_API_KEY")),
        "whisper_model": os.getenv("WHISPER_MODEL", "small"),
        "llm_model": os.getenv("MISTRAL_MODEL", "mistral-small-latest"),
        "ffmpeg": shutil.which("ffmpeg") is not None,
    }


@app.post("/api/upload")
async def upload(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, f"Unsupported file type '{ext}'. Use audio or video files.")
    UPLOAD_DIR.mkdir(exist_ok=True)
    safe = re.sub(r"[^A-Za-z0-9._-]", "_", Path(file.filename).stem)[:60] or "meeting"
    dest = UPLOAD_DIR / f"{uuid.uuid4().hex[:8]}_{safe}{ext}"
    with dest.open("wb") as fh:
        shutil.copyfileobj(file.file, fh)
    return {"path": str(dest), "name": file.filename, "size": dest.stat().st_size}


@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    source = req.source.strip()
    language = req.language.lower().strip()
    if not source:
        raise HTTPException(400, "Please enter a YouTube URL or file path.")
    if language not in ("english", "hinglish"):
        raise HTTPException(400, "Language must be 'english' or 'hinglish'.")
    job_id = uuid.uuid4().hex[:12]
    with LOCK:
        JOBS[job_id] = {
            "id": job_id, "status": "running", "language": language,
            "source": req.display_name or source, "created": time.time(),
            "steps": {s: "pending" for s in pipeline.STAGES}, "timings": {},
            "active": None, "failed_stage": None, "error": None,
            "result": None, "stats": None, "chat": [],
        }
    threading.Thread(target=_run_job, args=(job_id, source, language), daemon=True).start()
    return {"job_id": job_id}


def _get(job_id: str) -> dict:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(404, "Unknown analysis id.")
    return job


@app.get("/api/jobs/{job_id}")
def job_status(job_id: str):
    with LOCK:
        return _public(_get(job_id))


@app.post("/api/jobs/{job_id}/chat")
def chat(job_id: str, req: ChatRequest):
    job = _get(job_id)
    q = req.question.strip()
    if not q:
        raise HTTPException(400, "Please type a question.")
    if job["status"] != "done" or not job.get("rag_chain"):
        raise HTTPException(409, "The meeting is still being analysed.")
    t0 = time.perf_counter()
    answer = pipeline.ask_question(job["rag_chain"], q)
    entry = {"question": q, "answer": answer, "seconds": round(time.perf_counter() - t0, 2)}
    with LOCK:
        job["chat"].append(entry)
    return entry


@app.get("/api/jobs/{job_id}/export")
def export(job_id: str, fmt: str = "pdf"):
    job = _get(job_id)
    if job["status"] != "done":
        raise HTTPException(409, "The report is not ready yet.")
    base = re.sub(r"[^A-Za-z0-9]+", "_", job["result"].get("title", "meeting")).strip("_")[:50] or "meeting"
    if fmt == "txt":
        return Response(to_txt(job["result"]), media_type="text/plain; charset=utf-8",
                        headers={"Content-Disposition": f'attachment; filename="Viora_{base}.txt"'})
    if fmt == "pdf":
        return Response(to_pdf(job["result"]), media_type="application/pdf",
                        headers={"Content-Disposition": f'attachment; filename="Viora_{base}.pdf"'})
    raise HTTPException(400, "fmt must be 'pdf' or 'txt'.")


# ── React frontend (built with `npm run build` in frontend/) ─────────────────
if DIST_DIR.exists():
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        target = DIST_DIR / path
        if path and target.is_file():
            return FileResponse(target)
        return FileResponse(DIST_DIR / "index.html")
else:
    @app.get("/", include_in_schema=False)
    def no_ui():
        return JSONResponse({"message": "Viora API is running. Build the UI: cd frontend && npm install && npm run build"})


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    print(f"\n  Viora is running at  http://localhost:{port}\n")
    uvicorn.run(app, host="0.0.0.0", port=port)
