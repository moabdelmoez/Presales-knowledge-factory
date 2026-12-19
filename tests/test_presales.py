"""First-run checks for Presales Knowledge Factory."""

import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from openkb.api import create_app

BUNDLE = Path(__file__).resolve().parents[1] / "openkb" / "web" / "index.html"


@pytest.mark.skipif(not BUNDLE.exists(), reason="Run npm run setup to build the frontend")
def test_presales_bundle():
    with TestClient(create_app()) as client:
        page = client.get("/")
        assert page.status_code == 200
        assert "<title>Presales Knowledge Factory</title>" in page.text
        paths = re.findall(r'(?:src|href)="(/assets/[^"]+)"', page.text)
        assert any("presales-logo" in path for path in paths)
        assert any(path.endswith(".js") for path in paths)
        assert any(path.endswith(".css") for path in paths)
        for path in paths:
            assert client.get(path).status_code == 200


def test_new_kb_inherits_settings(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr("openkb.config.GLOBAL_CONFIG_DIR", tmp_path)
    monkeypatch.setattr("openkb.config.GLOBAL_CONFIG_PATH", tmp_path / "global.yaml")
    monkeypatch.setenv("OPENKB_KB_ROOT", str(tmp_path / "kbs"))
    monkeypatch.setenv("OPENKB_API_TOKEN", "test-token")
    with TestClient(create_app()) as client:
        client.headers["Authorization"] = "Bearer test-token"
        settings = {"model": "provider/test-model", "language": "fr", "pageindex_threshold": 9}
        assert client.patch("/api/v1/config", json={"config": settings}).status_code == 200
        assert client.post("/api/v1/init", json={"kb": "demo"}).json()["created"]
        assert [kb["name"] for kb in client.get("/api/v1/kbs").json()["knowledge_bases"]] == [
            "demo"
        ]
        config = client.get("/api/v1/kb/config", params={"kb": "demo"}).json()
        for key, value in settings.items():
            assert config[key] == value
            assert config["sources"][key] == "global"


def test_sample_upload(monkeypatch, kb_dir):
    sample = Path(__file__).resolve().parents[1] / "examples" / "pilot-rfp.md"
    monkeypatch.setenv("OPENKB_API_TOKEN", "test-token")
    monkeypatch.setattr("openkb.api_helpers.resolve_kb_alias", lambda name: kb_dir)
    summary = "The pilot requires a deployment diagram and a test plan."

    def respond(model, messages, step_name, **kwargs):
        if step_name == "summary":
            assert "hosting region is undecided" in str(messages)
            return json.dumps({"description": "Pilot requirements", "content": summary})
        if step_name == "concepts-plan":
            return json.dumps({"create": [], "update": [], "related": []})
        assert step_name == "summary-rewrite"
        return summary

    monkeypatch.setattr("openkb.agent.compiler._llm_call", respond)
    with TestClient(create_app()) as client:
        response = client.post(
            "/api/v1/add",
            headers={"Authorization": "Bearer test-token"},
            data={"kb": "demo", "stream": "false"},
            files={"files": (sample.name, sample.read_bytes(), "text/markdown")},
        )
        assert response.status_code == 200
        assert response.json()["added_count"] == 1
        assert summary in (kb_dir / "wiki" / "summaries" / sample.name).read_text()
