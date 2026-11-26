from dotenv import load_dotenv

load_dotenv()  # must run before the core/ imports: transcriber reads its keys at import time

import time
from typing import Callable, Optional

from utils.audio_processor import process_input
from core.transcriber import transcribe_all
from core.summarizer import summarize, generate_title
from core.extractor import extract_action_items, extract_key_decisions, extract_questions
from core.rag_engine import build_rag_chain, ask_question

# The six stages of the pipeline, in the order the orchestrator runs them.
STAGES = ["audio", "transcript", "title", "summary", "extract", "rag"]

StageCallback = Callable[[str, str, Optional[float]], None]


def run_pipeline(source: str, language: str = "english",
                 on_stage: Optional[StageCallback] = None,
                 collection_name: Optional[str] = None) -> dict:
    """Orchestrator: runs the stages in a fixed order and reports progress.

    on_stage(stage, state, seconds) is called with state "active" when a stage
    starts and "done" (with its duration) when it finishes. If a stage raises,
    the exception propagates; the caller marks that stage as failed while the
    stages that already finished keep their results.
    """
    def report(stage, state, seconds=None):
        if on_stage:
            on_stage(stage, state, seconds)

    def stage(name, fn):
        report(name, "active")
        t0 = time.perf_counter()
        value = fn()
        report(name, "done", round(time.perf_counter() - t0, 2))
        return value

    print("Starting Viora pipeline")
    chunks = stage("audio", lambda: process_input(source))
    transcript = stage("transcript", lambda: transcribe_all(chunks, language))
    print(f"Raw transcription (first 300 characters): {transcript[:300]}")
    title = stage("title", lambda: generate_title(transcript))
    summary = stage("summary", lambda: summarize(transcript))
    action_items, decisions, questions = stage("extract", lambda: (
        extract_action_items(transcript),
        extract_key_decisions(transcript),
        extract_questions(transcript),
    ))
    rag_chain = stage("rag", lambda: build_rag_chain(transcript, collection_name))

    return {
        "title": title,
        "transcript": transcript,
        "summary": summary,
        "action_items": action_items,
        "key_decisions": decisions,
        "open_questions": questions,
        "rag_chain": rag_chain,
        "chunks": len(chunks),
    }


if __name__ == "__main__":
    # CLI entry point
    source = input("Enter YouTube URL or local file path: ").strip()
    language = input("Language (english/hinglish): ").strip() or "english"
    result = run_pipeline(source, language,
                          on_stage=lambda s, st, sec: print(f"  [{s}] {st}" + (f" ({sec}s)" if sec is not None else "")))

    print("\n" + "=" * 60)
    print(f"Title: {result['title']}")
    print(f"\nSummary:\n{result['summary']}")
    print(f"\nAction Items:\n{result['action_items']}")
    print(f"\nKey Decisions:\n{result['key_decisions']}")
    print(f"\nOpen Questions:\n{result['open_questions']}")
    print("=" * 60)

    print("\nChat with your meeting (type 'exit' to quit)\n")
    rag_chain = result["rag_chain"]
    while True:
        question = input("You: ").strip()
        if question.lower() in ["exit", "quit", "q"]:
            print("Goodbye!")
            break
        if not question:
            continue
        answer = ask_question(rag_chain, question)
        print(f"\nAssistant: {answer}\n")
