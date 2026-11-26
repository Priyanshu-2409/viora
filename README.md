# Viora — AI Meeting Assistant

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/UI-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LLM-LangChain%20%2B%20Mistral-1C3C3C)
![License](https://img.shields.io/badge/License-MIT-green.svg)

Turn any meeting video or recording into structured, searchable intelligence. Viora ingests a
YouTube link or a local audio/video file in **English or Hinglish**, transcribes it, then produces a
title, a summary, action items (with owner and deadline), key decisions and open questions — and lets
you **chat with the meeting** through a Retrieval-Augmented Generation (RAG) pipeline that answers
only from what was said.

![Viora results view](docs/screenshots/results.png)

---

## Features

- **Flexible input** — paste a YouTube URL or a file path, or drag and drop an audio/video file.
- **Dual transcription engines** — local **Whisper** for English, **Sarvam AI** speech-to-text-translate for Hindi/Hinglish (returns English).
- **Orchestrated agents** — six stages run in a fixed order with live status; a failing stage is reported without losing finished work.
- **Automatic meeting notes** — title, bullet-point summary (map-reduce), action items, key decisions and open questions.
- **Chat with your meeting** — grounded answers from the four most relevant transcript passages; says so when something wasn't discussed.
- **Per-meeting memory** — every analysis gets its own vector collection, so meetings never mix.
- **Export** — download the report as PDF or TXT.
- **React web UI + CLI** — the same pipeline from the browser or the terminal.

| Start | Processing | Error isolation |
| --- | --- | --- |
| ![](docs/screenshots/welcome.png) | ![](docs/screenshots/processing.png) | ![](docs/screenshots/error.png) |

---

## Architecture

```mermaid
flowchart TD
    UI[React web UI] -->|REST /api| S[FastAPI server.py]
    CLI[CLI main.py] --> O
    S --> O[Orchestrator run_pipeline<br/>stage status · error isolation]
    O --> B[audio_processor<br/>download / convert to 16 kHz mono WAV<br/>10-min chunks]
    B --> D{Language?}
    D -->|english| E[Whisper local model]
    D -->|hinglish| F[Sarvam STT-Translate API<br/>25 s pieces]
    E --> G[Full transcript]
    F --> G
    G --> J[Title agent]
    G --> H[Summary agent<br/>map-reduce · Mistral]
    G --> I[Extraction agents<br/>actions · decisions · questions]
    G --> K[Vector store<br/>Chroma + MiniLM · one collection per meeting]
    K --> L[RAG chain<br/>retriever k=4 · Mistral]
    J & H & I --> R[Report · PDF / TXT export]
    L --> C[Chat]
```

---

## Tech Stack

| Layer              | Technology                                              |
| ------------------ | ------------------------------------------------------- |
| UI                 | React 18 + Vite, lucide icons                           |
| API                | FastAPI + Uvicorn                                       |
| Audio ingestion    | yt-dlp · pydub · FFmpeg                                 |
| Transcription      | OpenAI Whisper (local) · Sarvam AI STT-Translate        |
| LLM                | Mistral (`mistral-small-latest`, configurable)          |
| Orchestration      | LangChain (LCEL)                                        |
| Embeddings         | `sentence-transformers/all-MiniLM-L6-v2`                |
| Vector store       | ChromaDB                                                |
| Export             | fpdf2 (PDF) · plain text                                |
| Tests              | pytest (unit + system tests, no API keys needed)        |

---

## Project Structure

```
viora/
├── core/
│   ├── transcriber.py      # Whisper + Sarvam transcription, language routing
│   ├── summarizer.py       # map-reduce summary + title generation
│   ├── extractor.py        # action items, key decisions, open questions
│   ├── rag_engine.py       # LCEL RAG chain over the transcript
│   ├── vector_store.py     # Chroma vector store (one collection per meeting)
│   └── exporter.py         # PDF / TXT report export
├── utils/
│   └── audio_processor.py  # download, convert and chunk audio
├── frontend/               # React UI (Vite); `npm run build` -> frontend/dist
├── tests/
│   ├── test_units.py       # unit tests
│   └── test_system.py      # orchestrator, export and API tests
├── server.py               # FastAPI backend + serves the built UI
├── main.py                 # orchestrator + CLI entry point
├── test.py                 # end-to-end smoke test (needs API keys)
├── Requirements.txt
└── .env.example
```

---

## Getting Started

### Prerequisites

- Python **3.10+** and **Node.js 18+**
- **FFmpeg** on your PATH (`ffmpeg -version` should work)
- A **Mistral API key**; a **Sarvam API key** for Hinglish

### Setup

```bash
git clone https://github.com/Priyanshu-2409/viora.git
cd viora

python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install -r Requirements.txt

cp .env.example .env          # then paste your API keys into .env

cd frontend
npm install
npm run build                 # builds the React UI into frontend/dist
cd ..
```

### Run

```bash
python server.py
```

Open **http://localhost:8000**. Paste a YouTube link or upload a recording, pick English or Hinglish,
and press **Analyse meeting**.

For UI development with hot reload, run `python server.py` in one terminal and `npm run dev` inside
`frontend/` in another, then open http://localhost:5173.

### CLI

```bash
python main.py
```

### Tests

```bash
pytest -q          # 11 tests, no API keys or network needed
python test.py     # full end-to-end smoke test (uses your API keys)
```

---

## Configuration

| Variable           | Required        | Default                | Purpose                               |
| ------------------ | --------------- | ---------------------- | ------------------------------------- |
| `MISTRAL_API_KEY`  | Yes             | —                      | Summaries, extraction and chat        |
| `SARVAM_API_KEY`   | Hinglish only   | —                      | Hinglish speech-to-text-translate     |
| `WHISPER_MODEL`    | No              | `small`                | `tiny` / `base` / `small` / `medium` / `large` |
| `SARVAM_STT_MODEL` | No              | `saaras:v2.5`          | Sarvam speech model                   |
| `MISTRAL_MODEL`    | No              | `mistral-small-latest` | Pin a specific Mistral model          |
| `PORT`             | No              | `8000`                 | Web server port                       |

---

## API

| Method | Endpoint                          | Purpose                                  |
| ------ | --------------------------------- | ---------------------------------------- |
| GET    | `/api/health`                     | Keys, FFmpeg and model configuration     |
| POST   | `/api/upload`                     | Upload an audio/video file               |
| POST   | `/api/analyze`                    | Start an analysis `{source, language}`   |
| GET    | `/api/jobs/{id}`                  | Stage status, timings, result            |
| POST   | `/api/jobs/{id}/chat`             | Ask a question `{question}`              |
| GET    | `/api/jobs/{id}/export?fmt=pdf`   | Download the report (`pdf` or `txt`)     |

---

## License

MIT
