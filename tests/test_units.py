"""
Unit tests for Viora's deterministic helpers.

These run WITHOUT any API keys, network calls, or model downloads —
they only touch the pure text-processing functions. This keeps CI fast
and lets a reviewer verify core logic instantly.

Place this file at:  tests/test_units.py
Run:                 pytest -q
"""

import os
import sys

# Make the project root importable when running `pytest` from anywhere.
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from core.summarizer import split_transcript
from core.rag_engine import format_docs


class _FakeDoc:
    """Minimal stand-in for a LangChain Document (only .page_content is used)."""
    def __init__(self, content: str):
        self.page_content = content


# ── split_transcript ──────────────────────────────────────────────────────────

def test_split_transcript_splits_long_text():
    text = "word " * 2000  # ~10,000 chars, well above the 3000 chunk size
    chunks = split_transcript(text)
    assert isinstance(chunks, list)
    assert len(chunks) > 1
    assert all(isinstance(c, str) and c.strip() for c in chunks)


def test_split_transcript_keeps_short_text_whole():
    chunks = split_transcript("a short transcript")
    assert len(chunks) == 1


# ── format_docs ───────────────────────────────────────────────────────────────

def test_format_docs_joins_with_blank_lines():
    docs = [_FakeDoc("alpha"), _FakeDoc("beta"), _FakeDoc("gamma")]
    assert format_docs(docs) == "alpha\n\nbeta\n\ngamma"


def test_format_docs_handles_empty_list():
    assert format_docs([]) == ""
