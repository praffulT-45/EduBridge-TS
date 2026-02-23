"""
EduBridge Backend API Tests
Tests auth, dashboards, grades, attendance, goals, announcements, activities
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def student_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "alex@riverside.edu", "password": "pass123"})
    assert r.status_code == 200, f"Student login failed: {r.text}"
    return r.json()["access_token"]

@pytest.fixture(scope="module")
def parent_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "robert@riverside.edu", "password": "pass123"})
    assert r.status_code == 200, f"Parent login failed: {r.text}"
    return r.json()["access_token"]

@pytest.fixture(scope="module")
def teacher_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "emily@riverside.edu", "password": "pass123"})
    assert r.status_code == 200, f"Teacher login failed: {r.text}"
    return r.json()["access_token"]

@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "sarah@riverside.edu", "password": "pass123"})
    assert r.status_code == 200, f"Admin login failed: {r.text}"
    return r.json()["access_token"]

# ─── Auth Tests ───────────────────────────────────────────────────────────────

class TestAuth:
    def test_student_login(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "alex@riverside.edu", "password": "pass123"})
        assert r.status_code == 200
        d = r.json()
        assert "access_token" in d
        assert d["user"]["role"] == "student"
        assert "school" in d

    def test_parent_login(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "robert@riverside.edu", "password": "pass123"})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "parent"

    def test_teacher_login(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "emily@riverside.edu", "password": "pass123"})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "teacher"

    def test_admin_login(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "sarah@riverside.edu", "password": "pass123"})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "admin"

    def test_invalid_login(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "bad@bad.com", "password": "wrong"})
        assert r.status_code == 401

    def test_get_me(self, student_token):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        assert "user" in r.json()

# ─── Schools ─────────────────────────────────────────────────────────────────

class TestSchools:
    def test_list_schools(self):
        r = requests.get(f"{BASE_URL}/api/schools")
        assert r.status_code == 200
        schools = r.json()
        assert len(schools) >= 2

    def test_school_branding(self):
        r = requests.get(f"{BASE_URL}/api/schools/school_riverside/branding")
        assert r.status_code == 200
        d = r.json()
        assert "brand_primary" in d
        assert "name" in d

# ─── Dashboards ──────────────────────────────────────────────────────────────

class TestDashboards:
    def test_student_dashboard(self, student_token):
        r = requests.get(f"{BASE_URL}/api/dashboard/student", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        d = r.json()
        assert "stats" in d
        assert "average_grade" in d["stats"]
        assert "attendance_rate" in d["stats"]
        assert "active_goals" in d["stats"]
        assert d["stats"]["average_grade"] > 0

    def test_parent_dashboard(self, parent_token):
        r = requests.get(f"{BASE_URL}/api/dashboard/parent", headers={"Authorization": f"Bearer {parent_token}"})
        assert r.status_code == 200
        d = r.json()
        assert "children" in d
        assert len(d["children"]) > 0

    def test_teacher_dashboard(self, teacher_token):
        r = requests.get(f"{BASE_URL}/api/dashboard/teacher", headers={"Authorization": f"Bearer {teacher_token}"})
        assert r.status_code == 200
        d = r.json()
        assert "stats" in d
        assert "students" in d

    def test_admin_dashboard(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/dashboard/admin", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        d = r.json()
        assert d["stats"]["total_students"] > 0
        assert d["stats"]["total_teachers"] > 0

    def test_student_dashboard_forbidden_for_parent(self, parent_token):
        r = requests.get(f"{BASE_URL}/api/dashboard/student", headers={"Authorization": f"Bearer {parent_token}"})
        assert r.status_code == 403

# ─── Grades ──────────────────────────────────────────────────────────────────

class TestGrades:
    def test_student_grades(self, student_token):
        r = requests.get(f"{BASE_URL}/api/grades", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        grades = r.json()
        assert len(grades) > 0
        assert "subject" in grades[0]
        assert "score" in grades[0]

# ─── Attendance ───────────────────────────────────────────────────────────────

class TestAttendance:
    def test_student_attendance(self, student_token):
        r = requests.get(f"{BASE_URL}/api/attendance", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        att = r.json()
        assert len(att) > 0

    def test_teacher_can_mark_attendance(self, teacher_token, student_token):
        # Get a student ID first
        me = requests.get(f"{BASE_URL}/api/students", headers={"Authorization": f"Bearer {teacher_token}"})
        students = me.json()
        student_id = students[0]["user_id"]
        r = requests.post(f"{BASE_URL}/api/attendance",
            headers={"Authorization": f"Bearer {teacher_token}"},
            json={"student_id": student_id, "date": "2026-01-15", "status": "present"})
        assert r.status_code == 200

# ─── Goals ───────────────────────────────────────────────────────────────────

class TestGoals:
    def test_student_goals(self, student_token):
        r = requests.get(f"{BASE_URL}/api/goals", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        goals = r.json()
        assert len(goals) > 0
        assert "title" in goals[0]
        assert "progress" in goals[0]

# ─── Announcements ────────────────────────────────────────────────────────────

class TestAnnouncements:
    def test_get_announcements(self, student_token):
        r = requests.get(f"{BASE_URL}/api/announcements", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        anns = r.json()
        assert len(anns) > 0

    def test_admin_create_announcement(self, admin_token):
        r = requests.post(f"{BASE_URL}/api/announcements",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"title": "TEST_Announcement", "content": "Test content", "priority": "normal", "category": "general"})
        assert r.status_code == 200
        d = r.json()
        assert d["title"] == "TEST_Announcement"
        # Cleanup
        ann_id = d["ann_id"]
        requests.delete(f"{BASE_URL}/api/announcements/{ann_id}", headers={"Authorization": f"Bearer {admin_token}"})

    def test_student_cannot_create_announcement(self, student_token):
        r = requests.post(f"{BASE_URL}/api/announcements",
            headers={"Authorization": f"Bearer {student_token}"},
            json={"title": "Bad", "content": "Bad", "priority": "normal", "category": "general"})
        assert r.status_code == 403

# ─── Activities ───────────────────────────────────────────────────────────────

class TestActivities:
    def test_get_activities(self, student_token):
        r = requests.get(f"{BASE_URL}/api/activities", headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200
        acts = r.json()
        assert len(acts) > 0

    def test_rsvp_activity(self, student_token):
        acts = requests.get(f"{BASE_URL}/api/activities", headers={"Authorization": f"Bearer {student_token}"}).json()
        activity_id = acts[0]["activity_id"]
        r = requests.post(f"{BASE_URL}/api/activities/{activity_id}/rsvp",
            headers={"Authorization": f"Bearer {student_token}"})
        assert r.status_code == 200

# ─── Schedule ─────────────────────────────────────────────────────────────────

class TestSchedule:
    def test_get_slots_parent(self, parent_token):
        r = requests.get(f"{BASE_URL}/api/schedule/slots", headers={"Authorization": f"Bearer {parent_token}"})
        assert r.status_code == 200

    def test_teacher_create_slot(self, teacher_token):
        r = requests.post(f"{BASE_URL}/api/schedule/slots",
            headers={"Authorization": f"Bearer {teacher_token}"},
            json={"date": "2026-02-15", "start_time": "14:00", "end_time": "15:00", "notes": "TEST_slot"})
        assert r.status_code == 200
        assert "slot_id" in r.json()
