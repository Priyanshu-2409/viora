# Viora — AI Meeting Assistant

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/UI-Streamlit-FF4B4B?logo=streamlit&logoColor=white)
![LangChain](https://img.shields.io/badge/LLM-LangChain%20%2B%20Mistral-1C3C3C)
![License](https://img.shields.io/badge/License-MIT-green.svg)

Turn any meeting video or recording into structured, searchable intelligence. Viora ingests a
YouTube link or a local audio/video file, transcribes it, then produces a title, a summary,
action items, key decisions, and open questions — and lets you **chat with the transcript**
through a Retrieval-Augmented Generation (RAG) pipeline.

---

## Demo

<!-- Replace with your own GIF or a link to a short screen recording -->
> A 60–90s walkthrough lives here: **[add your demo link / GIF]**

---

## Features

- **Flexible input** — paste a YouTube URL or point to a local audio/video file.
- **Dual transcription engines** — local **Whisper** for English, **Sarvam AI** speech-to-text-translate for Hindi/Hinglish (returns English).
- **Automatic meeting notes** — title, professional bullet-point summary, action items (task / owner / deadline), key decisions, and open questions.
- **Chat with your meeting** — ask questions and get answers grounded *only* in the transcript, with a guardrail for out-of-context queries.
- **Polished dark UI** — Streamlit interface with a live pipeline-status panel.
- **CLI mode** — run the whole pipeline from the terminal without the UI.

---

## Architecture

```mermaid
flowchart TD
    A[YouTube URL or local file] --> B[audio_processor<br/>download / convert to 16kHz mono WAV]
    B --> C[Chunk into 10-min segments]
    C --> D{Language?}
    D -->|english| E[Whisper local model]
    D -->|hinglish| F[Sarvam STT-Translate API<br/>25s pieces]
    E --> G[Full transcript]
    F --> G
    G --> H[Summarizer<br/>map-reduce · Mistral]
    G --> I[Extractor<br/>action items · decisions · questions]
    G --> J[Title generation]
    G --> K[Vector store<br/>Chroma + MiniLM embeddings]
    K --> L[RAG chain<br/>retriever k=4 · Mistral]
    H & I & J & L --> M[Streamlit UI / CLI]
```

---

## Tech Stack

| Layer              | Technology                                             |
| ------------------ | ------------------------------------------------------ |
| UI                 | Streamlit                                              |
| Audio ingestion    | yt-dlp · pydub · FFmpeg                                 |
| Transcription      | OpenAI Whisper (local) · Sarvam AI STT-Translate       |
| LLM orchestration  | LangChain (LCEL)                                        |
| LLM                | Mistral (`mistral-small-latest`)                       |
| Embeddings         | HuggingFace `all-MiniLM-L6-v2` (sentence-transformers) |
| Vector store       | ChromaDB                                                |
| Language           | Python 3.10+                                            |

---

## Project Structure

```
viora/
├── core/
│   ├── transcriber.py      # Whisper + Sarvam transcription, language routing
│   ├── summarizer.py       # Map-reduce summary + title generation
│   ├── extractor.py        # Action items, key decisions, open questions
│   ├── rag_engine.py       # LCEL RAG chain over the transcript
│   └── vector_store.py     # Chroma vector store + MiniLM embeddings
├── utils/
│   └── audio_processor.py  # Download, convert, and chunk audio
├── app.py                  # Streamlit UI
├── main.py                 # CLI entry point
├── test.py                 # End-to-end smoke test
├── tests/
│   └── test_units.py       # Unit tests (no API keys needed)
├── Requirements.txt
├── .env.example
└── .gitignore
```

---

## Prerequisites

- **Python 3.10+**
- **FFmpeg** installed and on your `PATH` (required by yt-dlp and pydub)
  - macOS: `brew install ffmpeg`
  - Ubuntu/Debian: `sudo apt install ffmpeg`
  - Windows: download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH
- A **Mistral API key** (required)
- A **Sarvam AI API key** (only if you use Hinglish transcription)

---

## Installation

```bash
# 1. Clone
git clone https://github.com/Priyanshu-2409/viora.git
cd viora

# 2. Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r Requirements.txt

# 4. Configure secrets
cp .env.example .env             # then edit .env and paste your keys
```

---

## Environment Variables

| Variable            | Required            | Default          | Purpose                                        |
| ------------------- | ------------------- | ---------------- | ---------------------------------------------- |
| `MISTRAL_API_KEY`   | Yes                 | —                | Summaries, extraction, and RAG chat            |
| `SARVAM_API_KEY`    | Only for Hinglish   | —                | Hindi/Hinglish speech-to-text-translate        |
| `WHISPER_MODEL`     | No                  | `small`          | Whisper size: tiny/base/small/medium/large     |
| `SARVAM_STT_MODEL`  | No                  | `saaras:v2.5`    | Sarvam STT model                               |

---

## Usage

**Streamlit UI (recommended)**
```bash
streamlit run app.py
```
Paste a URL or file path in the sidebar, pick the language, and hit **Analyse**.

**Command line**
```bash
python main.py
```
Prompts for a source and language, prints the notes, then drops into an interactive chat.

**Smoke test (end-to-end, needs API keys)**
```bash
python test.py
```

---

## How It Works

1. **Ingest** — `audio_processor` downloads YouTube audio (yt-dlp) or converts a local file, normalises it to 16 kHz mono WAV, and splits it into 10-minute chunks.
2. **Transcribe** — each chunk is routed to Whisper (English) or Sarvam (Hinglish, sliced into 25s pieces to respect the 30s API limit) and stitched into one transcript.
3. **Summarise** — a map-reduce chain summarises each 3000-char slice, then merges the partial summaries into one bullet-point summary; a separate chain generates the title.
4. **Extract** — three LCEL chains pull action items (task/owner/deadline), key decisions, and open questions.
5. **Index & chat** — the transcript is chunked (500/50), embedded with MiniLM, stored in Chroma, and served through a RAG chain (retriever `k=4` + Mistral) that answers only from retrieved context.

---

## Roadmap

- Reset the Chroma collection per meeting so transcripts don't mix across runs.
- Persist and reload past meetings (unique collection per session).
- Speaker diarisation for multi-speaker attribution.
- Export notes to PDF/TXT (dependencies already included).
- Batch processing of multiple recordings.

---

## Known Limitations

- Whisper runs locally on CPU; large models are slow on long videos (use `WHISPER_MODEL=base` for speed).
- The Chroma store currently persists across runs — different meetings can share a collection until the reset above lands.
- Sarvam transcription requires network access and a valid key.

---

## License

Released under the MIT License. See [`LICENSE`](LICENSE).

## Author

**Priyanshu Mullick** · [github.com/Priyanshu-2409](https://github.com/Priyanshu-2409)
