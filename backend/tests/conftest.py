import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import backend.app.database as database
import backend.app.main as main_module
from backend.app.config import settings


@pytest.fixture
def test_database(tmp_path, monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    monkeypatch.setattr(main_module, "engine", engine)
    monkeypatch.setattr(main_module, "SessionLocal", session_factory)
    monkeypatch.setattr(database, "SessionLocal", session_factory)
    monkeypatch.setattr(settings, "DEMO_MODE", True)
    monkeypatch.setattr(settings, "ENVIRONMENT", "test")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path / "uploads"))
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "test_mode")
    yield engine, session_factory
    engine.dispose()


@pytest.fixture
def db_session(test_database):
    _, session_factory = test_database
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(test_database):
    with TestClient(main_module.app) as test_client:
        yield test_client
