from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_email_notifications_and_settings():
    admin_login = client.post("/api/auth/demo-login/admin")
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Inspect settings
    settings_resp = client.get("/api/notifications/settings", headers=headers)
    assert settings_resp.status_code == 200
    assert "status" in settings_resp.json()

    # Send test email
    test_resp = client.post("/api/notifications/send-test", json={
        "recipient_email": "test.recipient@delhicourt.gov.in",
        "subject": "Automated Test Notice"
    }, headers=headers)
    assert test_resp.status_code == 200
    assert test_resp.json()["delivery_status"] in ["sent", "delivered"]
