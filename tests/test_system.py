"""System tests: run the real orchestrator, exporter and web API with the external
services (Whisper weights, Sarvam, Mistral) replaced by stubs. No API keys needed.

    pytest -q
"""
import sys
import time
import types

import pytest

# Whisper is heavy and downloads weights; the tests never call it.
if "whisper" not in sys.modules:
    fake = types.ModuleType("whisper")
    fake.load_model = lambda name: None
    sys.modules["whisper"] = fake

import main  # noqa: E402
from core.exporter import to_pdf, to_txt  # noqa: E402

TRANSCRIPT = ("Priya will draft the API spec by Friday. We decided to use PostgreSQL. "
              "Hosting is still open. ") * 10


class FakeChain:
    def invoke(self, question):
        if "budget" in question.lower():
            return "I could not find this information in the meeting transcript."
        return "Priya is drafting the API spec by Friday."


@pytest.fixture
def stub_pipeline(monkeypatch):
    calls = []

    def rec(name, value):
        def f(*args, **kwargs):
            calls.append(name)
            return value
        return f

    monkeypatch.setattr(main, "process_input", rec("audio", ["c0.wav", "c1.wav"]))
    monkeypatch.setattr(main, "transcribe_all", rec("transcript", TRANSCRIPT))
    monkeypatch.setattr(main, "generate_title", rec("title", "Sprint Planning"))
    monkeypatch.setattr(main, "summarize", rec("summary", "- Chose PostgreSQL"))
    monkeypatch.setattr(main, "extract_action_items", rec("actions", "1. Draft API spec - Owner: Priya - Deadline: Friday"))
    monkeypatch.setattr(main, "extract_key_decisions", rec("decisions", "1. Use PostgreSQL"))
    monkeypatch.setattr(main, "extract_questions", rec("questions", "1. Which hosting?"))
    monkeypatch.setattr(main, "build_rag_chain", lambda t, c=None: (calls.append("rag"), FakeChain())[1])
    monkeypatch.setattr(main, "ask_question", lambda chain, q: chain.invoke(q))
    return calls


def test_orchestrator_runs_stages_in_order_and_reports_status(stub_pipeline):
    events = []
    result = main.run_pipeline("x.mp4", "english", on_stage=lambda s, st, sec: events.append((s, st)))
    assert stub_pipeline == ["audio", "transcript", "title", "summary", "actions", "decisions", "questions", "rag"]
    assert [s for s, st in events if st == "done"] == main.STAGES
    assert set(result) >= {"title", "transcript", "summary", "action_items", "key_decisions", "open_questions", "rag_chain"}
    assert result["chunks"] == 2


def test_failing_stage_stops_pipeline(stub_pipeline, monkeypatch):
    monkeypatch.setattr(main, "summarize", lambda t: (_ for _ in ()).throw(RuntimeError("boom")))
    events = []
    with pytest.raises(RuntimeError):
        main.run_pipeline("x.mp4", on_stage=lambda s, st, sec: events.append((s, st)))
    assert ("title", "done") in events and ("summary", "active") in events
    assert ("summary", "done") not in events


def test_exports_contain_every_section():
    result = {"title": "Sprint – Planning", "summary": "• Chose PostgreSQL", "action_items": "1. Spec",
              "key_decisions": "1. Use PostgreSQL", "open_questions": "1. Hosting?", "transcript": TRANSCRIPT}
    txt = to_txt(result)
    for heading in ("SUMMARY", "ACTION ITEMS", "KEY DECISIONS", "OPEN QUESTIONS", "FULL TRANSCRIPT"):
        assert heading in txt
    pdf = to_pdf(result)
    assert pdf.startswith(b"%PDF") and len(pdf) > 1000


def _wait(client, job_id):
    for _ in range(200):
        job = client.get(f"/api/jobs/{job_id}").json()
        if job["status"] != "running":
            return job
        time.sleep(0.02)
    raise AssertionError("job did not finish")


def test_api_full_flow(stub_pipeline):
    from fastapi.testclient import TestClient
    import server

    client = TestClient(server.app)
    assert client.get("/api/health").json()["ok"] is True
    assert client.post("/api/analyze", json={"source": " ", "language": "english"}).status_code == 400
    assert client.post("/api/analyze", json={"source": "x", "language": "french"}).status_code == 400

    job_id = client.post("/api/analyze", json={"source": "x.mp4", "language": "hinglish"}).json()["job_id"]
    job = _wait(client, job_id)
    assert job["status"] == "done"
    assert all(v == "done" for v in job["steps"].values())
    assert job["stats"]["words"] == len(TRANSCRIPT.split())
    assert "rag_chain" not in job["result"]

    answer = client.post(f"/api/jobs/{job_id}/chat", json={"question": "Who drafts the spec?"}).json()
    assert "Priya" in answer["answer"]
    refusal = client.post(f"/api/jobs/{job_id}/chat", json={"question": "What is the budget?"}).json()
    assert "could not find" in refusal["answer"]

    pdf = client.get(f"/api/jobs/{job_id}/export?fmt=pdf")
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
    assert client.get(f"/api/jobs/{job_id}/export?fmt=txt").text.startswith("VIORA")


def test_api_reports_failed_stage(stub_pipeline, monkeypatch):
    from fastapi.testclient import TestClient
    import server

    monkeypatch.setattr(main, "generate_title", lambda t: (_ for _ in ()).throw(RuntimeError("Mistral 401")))
    client = TestClient(server.app)
    job_id = client.post("/api/analyze", json={"source": "x.mp4"}).json()["job_id"]
    job = _wait(client, job_id)
    assert job["status"] == "error" and job["failed_stage"] == "title"
    assert job["steps"]["audio"] == "done" and job["steps"]["transcript"] == "done"
    assert "Mistral 401" in job["error"]
    assert client.post(f"/api/jobs/{job_id}/chat", json={"question": "hi"}).status_code == 409


def test_upload_rejects_non_media():
    from fastapi.testclient import TestClient
    import server

    client = TestClient(server.app)
    r = client.post("/api/upload", files={"file": ("notes.txt", b"hello", "text/plain")})
    assert r.status_code == 400


def test_each_meeting_gets_its_own_collection():
    from core.vector_store import new_collection_name
    names = {new_collection_name() for _ in range(50)}
    assert len(names) == 50 and all(n.startswith("meeting_") for n in names)
