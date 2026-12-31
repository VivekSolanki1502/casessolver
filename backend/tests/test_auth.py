def test_login_success(client):
    response = client.post("/api/auth/login", json={
        "email": "judge.sharma@delhicourt.gov.in",
        "password": "Password123!"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "judge"

def test_login_invalid_password(client):
    response = client.post("/api/auth/login", json={
        "email": "judge.sharma@delhicourt.gov.in",
        "password": "WrongPassword!"
    })
    assert response.status_code == 401

def test_demo_login(client):
    response = client.post("/api/auth/demo-login/court_staff")
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["role"] == "court_staff"
