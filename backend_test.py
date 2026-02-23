#!/usr/bin/env python3
"""
Comprehensive backend API testing for EduBridge application.
Tests all endpoints with different user roles and validates CRUD operations.
"""
import requests
import json
import os
from datetime import datetime, timedelta

# Configuration
BASE_URL = "https://role-based-learning.preview.emergentagent.com/api"
TIMEOUT = 30

# Test credentials from seed data
CREDENTIALS = {
    "student": {"email": "alex@riverside.edu", "password": "pass123"},
    "teacher": {"email": "emily@riverside.edu", "password": "pass123"},  
    "parent": {"email": "robert@riverside.edu", "password": "pass123"},
    "admin": {"email": "sarah@riverside.edu", "password": "pass123"}
}

# Global tokens storage
tokens = {}
user_data = {}

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def log(message, level="INFO"):
    colors = {"SUCCESS": Colors.GREEN, "ERROR": Colors.RED, "WARNING": Colors.YELLOW, "INFO": Colors.BLUE}
    print(f"{colors.get(level, '')}{level}: {message}{Colors.ENDC}")

def test_seed_data():
    """Test seed data endpoint"""
    log("Testing seed data endpoint...")
    try:
        response = requests.post(f"{BASE_URL}/seed", timeout=TIMEOUT)
        if response.status_code == 200:
            data = response.json()
            log("✅ Seed data endpoint working", "SUCCESS")
            log(f"Accounts available: {data.get('accounts', {})}")
            return True
        else:
            log(f"❌ Seed endpoint failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Seed endpoint error: {str(e)}", "ERROR")
        return False

def test_authentication():
    """Test authentication for all user roles"""
    log("Testing authentication...")
    global tokens, user_data
    
    for role, creds in CREDENTIALS.items():
        try:
            response = requests.post(
                f"{BASE_URL}/auth/login",
                json=creds,
                timeout=TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                tokens[role] = data["access_token"]
                user_data[role] = data["user"]
                log(f"✅ {role.capitalize()} login successful", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} login failed: {response.status_code} - {response.text}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} login error: {str(e)}", "ERROR")
            return False
    
    return True

def test_registration():
    """Test user registration"""
    log("Testing user registration...")
    try:
        reg_data = {
            "email": "testuser@riverside.edu",
            "password": "pass123",
            "name": "Test User", 
            "role": "student",
            "school_id": "school_riverside"
        }
        
        response = requests.post(f"{BASE_URL}/auth/register", json=reg_data, timeout=TIMEOUT)
        
        if response.status_code == 200:
            data = response.json()
            log("✅ Registration successful", "SUCCESS")
            log(f"New user ID: {data['user']['user_id']}")
            return True
        elif response.status_code == 400 and "already registered" in response.text:
            log("✅ Registration validation working (email already exists)", "SUCCESS")
            return True
        else:
            log(f"❌ Registration failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Registration error: {str(e)}", "ERROR")
        return False

def make_authenticated_request(method, endpoint, role, **kwargs):
    """Make authenticated request with role token"""
    if role not in tokens:
        raise Exception(f"No token for role: {role}")
    
    headers = {"Authorization": f"Bearer {tokens[role]}"}
    if "headers" in kwargs:
        kwargs["headers"].update(headers)
    else:
        kwargs["headers"] = headers
    
    kwargs["timeout"] = TIMEOUT
    
    if method.upper() == "GET":
        return requests.get(f"{BASE_URL}{endpoint}", **kwargs)
    elif method.upper() == "POST":
        return requests.post(f"{BASE_URL}{endpoint}", **kwargs)
    elif method.upper() == "PUT":
        return requests.put(f"{BASE_URL}{endpoint}", **kwargs)
    elif method.upper() == "DELETE":
        return requests.delete(f"{BASE_URL}{endpoint}", **kwargs)

def test_schools_endpoint():
    """Test schools listing (no auth required)"""
    log("Testing schools endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/schools", timeout=TIMEOUT)
        if response.status_code == 200:
            schools = response.json()
            if isinstance(schools, list) and len(schools) > 0:
                log("✅ Schools endpoint working", "SUCCESS")
                log(f"Found {len(schools)} schools")
                return True
            else:
                log("❌ Schools endpoint returned empty/invalid data", "ERROR")
                return False
        else:
            log(f"❌ Schools endpoint failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Schools endpoint error: {str(e)}", "ERROR")
        return False

def test_dashboard_endpoints():
    """Test all dashboard endpoints"""
    log("Testing dashboard endpoints...")
    results = {}
    
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", f"/dashboard/{role}", role)
            
            if response.status_code == 200:
                data = response.json()
                # Parent dashboard has different structure (children, bookings, announcements)
                if role == "parent":
                    if "children" in data:
                        log(f"✅ {role.capitalize()} dashboard working", "SUCCESS")
                        results[role] = True
                    else:
                        log(f"❌ {role.capitalize()} dashboard missing children data", "ERROR")
                        results[role] = False
                elif "stats" in data:
                    log(f"✅ {role.capitalize()} dashboard working", "SUCCESS")
                    results[role] = True
                else:
                    log(f"❌ {role.capitalize()} dashboard missing stats", "ERROR")
                    results[role] = False
            elif response.status_code == 403:
                log(f"❌ {role.capitalize()} dashboard access denied (role mismatch?)", "ERROR")
                results[role] = False
            else:
                log(f"❌ {role.capitalize()} dashboard failed: {response.status_code} - {response.text}", "ERROR")
                results[role] = False
        except Exception as e:
            log(f"❌ {role.capitalize()} dashboard error: {str(e)}", "ERROR")
            results[role] = False
    
    return all(results.values())

def test_grades_crud():
    """Test grades CRUD operations"""
    log("Testing grades CRUD...")
    
    # Test GET grades for different roles
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", "/grades", role)
            if response.status_code == 200:
                grades = response.json()
                log(f"✅ {role.capitalize()} can view grades ({len(grades)} records)", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} grades GET failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} grades GET error: {str(e)}", "ERROR")
            return False
    
    # Test POST grade (teacher only)
    try:
        # Get a student ID from user_data
        student_id = user_data["student"]["user_id"]
        
        grade_data = {
            "student_id": student_id,
            "subject": "Physics",
            "score": 85,
            "max_score": 100,
            "grade_type": "quiz",
            "term": "Term 1"
        }
        
        response = make_authenticated_request("POST", "/grades", "teacher", json=grade_data)
        
        if response.status_code == 200:
            created_grade = response.json()
            grade_id = created_grade["grade_id"]
            log("✅ Teacher can create grades", "SUCCESS")
            
            # Test UPDATE grade
            update_data = {"score": 90}
            response = make_authenticated_request("PUT", f"/grades/{grade_id}", "teacher", json=update_data)
            if response.status_code == 200:
                log("✅ Teacher can update grades", "SUCCESS")
            else:
                log(f"❌ Grade update failed: {response.status_code}", "ERROR")
                return False
            
            # Test DELETE grade  
            response = make_authenticated_request("DELETE", f"/grades/{grade_id}", "teacher")
            if response.status_code == 200:
                log("✅ Teacher can delete grades", "SUCCESS")
            else:
                log(f"❌ Grade delete failed: {response.status_code}", "ERROR")
                return False
            
        else:
            log(f"❌ Grade creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Grades CRUD error: {str(e)}", "ERROR")
        return False
    
    # Test student cannot create grades
    try:
        response = make_authenticated_request("POST", "/grades", "student", json=grade_data)
        if response.status_code == 403:
            log("✅ Student correctly denied grade creation", "SUCCESS")
        else:
            log(f"❌ Student access control failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Student access control test error: {str(e)}", "ERROR")
        return False
    
    return True

def test_attendance():
    """Test attendance endpoints"""
    log("Testing attendance...")
    
    # Test GET attendance for all roles
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", "/attendance", role)
            if response.status_code == 200:
                attendance = response.json()
                log(f"✅ {role.capitalize()} can view attendance ({len(attendance)} records)", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} attendance GET failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} attendance GET error: {str(e)}", "ERROR")
            return False
    
    # Test POST attendance (teacher/admin only)
    try:
        student_id = user_data["student"]["user_id"]
        today = datetime.now().strftime("%Y-%m-%d")
        
        att_data = {
            "student_id": student_id,
            "date": today,
            "status": "present"
        }
        
        response = make_authenticated_request("POST", "/attendance", "teacher", json=att_data)
        if response.status_code == 200:
            log("✅ Teacher can mark attendance", "SUCCESS")
        else:
            log(f"❌ Attendance marking failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Attendance POST error: {str(e)}", "ERROR")
        return False
    
    # Test student cannot mark attendance
    try:
        response = make_authenticated_request("POST", "/attendance", "student", json=att_data)
        if response.status_code == 403:
            log("✅ Student correctly denied attendance marking", "SUCCESS")
        else:
            log(f"❌ Student attendance access control failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Student attendance access control error: {str(e)}", "ERROR")
        return False
    
    return True

def test_goals_crud():
    """Test goals CRUD operations"""
    log("Testing goals CRUD...")
    
    # Test GET goals for all roles
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", "/goals", role)
            if response.status_code == 200:
                goals = response.json()
                log(f"✅ {role.capitalize()} can view goals ({len(goals)} records)", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} goals GET failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} goals GET error: {str(e)}", "ERROR")
            return False
    
    # Test POST goal (teacher only)
    try:
        student_id = user_data["student"]["user_id"]
        target_date = (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
        
        goal_data = {
            "student_id": student_id,
            "title": "Test Goal - Math Improvement",
            "description": "Improve math grade to 90+ by end of term",
            "target_date": target_date,
            "category": "academic"
        }
        
        response = make_authenticated_request("POST", "/goals", "teacher", json=goal_data)
        
        if response.status_code == 200:
            created_goal = response.json()
            goal_id = created_goal["goal_id"]
            log("✅ Teacher can create goals", "SUCCESS")
            
            # Test progress update
            progress_data = {"progress": 75}
            response = make_authenticated_request("PUT", f"/goals/{goal_id}/progress", "teacher", json=progress_data)
            if response.status_code == 200:
                log("✅ Goal progress update working", "SUCCESS")
            else:
                log(f"❌ Goal progress update failed: {response.status_code}", "ERROR")
                return False
            
            # Test goal update
            update_data = {"title": "Updated Test Goal"}
            response = make_authenticated_request("PUT", f"/goals/{goal_id}", "teacher", json=update_data)
            if response.status_code == 200:
                log("✅ Goal update working", "SUCCESS")
            else:
                log(f"❌ Goal update failed: {response.status_code}", "ERROR")
                return False
            
            # Test goal delete
            response = make_authenticated_request("DELETE", f"/goals/{goal_id}", "teacher")
            if response.status_code == 200:
                log("✅ Goal delete working", "SUCCESS")
            else:
                log(f"❌ Goal delete failed: {response.status_code}", "ERROR")
                return False
            
        else:
            log(f"❌ Goal creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Goals CRUD error: {str(e)}", "ERROR")
        return False
    
    return True

def test_schedule_and_bookings():
    """Test schedule slots and bookings"""
    log("Testing schedule and bookings...")
    
    # Test GET slots
    try:
        response = make_authenticated_request("GET", "/schedule/slots", "teacher")
        if response.status_code == 200:
            slots = response.json()
            log(f"✅ Teacher can view slots ({len(slots)} slots)", "SUCCESS")
        else:
            log(f"❌ Teacher slots GET failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Slots GET error: {str(e)}", "ERROR")
        return False
    
    # Test POST slot (teacher only)
    try:
        slot_date = (datetime.now() + timedelta(days=5)).strftime("%Y-%m-%d")
        
        slot_data = {
            "date": slot_date,
            "start_time": "14:00",
            "end_time": "15:00",
            "notes": "Test meeting slot"
        }
        
        response = make_authenticated_request("POST", "/schedule/slots", "teacher", json=slot_data)
        
        if response.status_code == 200:
            created_slot = response.json()
            slot_id = created_slot["slot_id"]
            log("✅ Teacher can create slots", "SUCCESS")
            
            # Test parent booking
            child_id = user_data["student"]["user_id"]
            teacher_id = user_data["teacher"]["user_id"]
            
            booking_data = {
                "slot_id": slot_id,
                "teacher_id": teacher_id,
                "child_id": child_id,
                "notes": "Discuss progress"
            }
            
            response = make_authenticated_request("POST", "/bookings", "parent", json=booking_data)
            if response.status_code == 200:
                booking = response.json()
                booking_id = booking["booking_id"]
                log("✅ Parent can create bookings", "SUCCESS")
                
                # Test booking cancellation
                response = make_authenticated_request("PUT", f"/bookings/{booking_id}/cancel", "parent")
                if response.status_code == 200:
                    log("✅ Booking cancellation working", "SUCCESS")
                else:
                    log(f"❌ Booking cancellation failed: {response.status_code}", "ERROR")
                    return False
            else:
                log(f"❌ Booking creation failed: {response.status_code} - {response.text}", "ERROR")
                return False
            
            # Clean up - delete slot
            response = make_authenticated_request("DELETE", f"/schedule/slots/{slot_id}", "teacher")
            if response.status_code != 200:
                log(f"⚠️ Slot cleanup failed: {response.status_code}", "WARNING")
            
        else:
            log(f"❌ Slot creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Schedule/bookings error: {str(e)}", "ERROR")
        return False
    
    return True

def test_announcements():
    """Test announcements CRUD"""
    log("Testing announcements...")
    
    # Test GET announcements (all roles)
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", "/announcements", role)
            if response.status_code == 200:
                announcements = response.json()
                log(f"✅ {role.capitalize()} can view announcements ({len(announcements)} items)", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} announcements GET failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} announcements error: {str(e)}", "ERROR")
            return False
    
    # Test POST announcement (admin only)
    try:
        ann_data = {
            "title": "Test Announcement",
            "content": "This is a test announcement for backend validation",
            "priority": "normal",
            "category": "general"
        }
        
        response = make_authenticated_request("POST", "/announcements", "admin", json=ann_data)
        
        if response.status_code == 200:
            created_ann = response.json()
            ann_id = created_ann["ann_id"]
            log("✅ Admin can create announcements", "SUCCESS")
            
            # Test announcement update
            update_data = {"title": "Updated Test Announcement"}
            response = make_authenticated_request("PUT", f"/announcements/{ann_id}", "admin", json=update_data)
            if response.status_code == 200:
                log("✅ Announcement update working", "SUCCESS")
            else:
                log(f"❌ Announcement update failed: {response.status_code}", "ERROR")
                return False
            
            # Test announcement delete
            response = make_authenticated_request("DELETE", f"/announcements/{ann_id}", "admin")
            if response.status_code == 200:
                log("✅ Announcement delete working", "SUCCESS")
            else:
                log(f"❌ Announcement delete failed: {response.status_code}", "ERROR")
                return False
            
        else:
            log(f"❌ Announcement creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Announcements CRUD error: {str(e)}", "ERROR")
        return False
    
    # Test non-admin cannot create announcements
    try:
        response = make_authenticated_request("POST", "/announcements", "student", json=ann_data)
        if response.status_code == 403:
            log("✅ Student correctly denied announcement creation", "SUCCESS")
        else:
            log(f"❌ Student announcement access control failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Student announcement access control error: {str(e)}", "ERROR")
        return False
    
    return True

def test_activities():
    """Test activities CRUD"""
    log("Testing activities...")
    
    # Test GET activities (all roles)
    for role in ["student", "teacher", "parent", "admin"]:
        try:
            response = make_authenticated_request("GET", "/activities", role)
            if response.status_code == 200:
                activities = response.json()
                log(f"✅ {role.capitalize()} can view activities ({len(activities)} items)", "SUCCESS")
            else:
                log(f"❌ {role.capitalize()} activities GET failed: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ {role.capitalize()} activities error: {str(e)}", "ERROR")
            return False
    
    # Test POST activity (admin only)
    try:
        activity_date = (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d")
        
        activity_data = {
            "title": "Test Activity - Backend Validation",
            "description": "This is a test activity for backend testing",
            "date": activity_date,
            "location": "Test Hall",
            "category": "general"
        }
        
        response = make_authenticated_request("POST", "/activities", "admin", json=activity_data)
        
        if response.status_code == 200:
            created_activity = response.json()
            activity_id = created_activity["activity_id"]
            log("✅ Admin can create activities", "SUCCESS")
            
            # Test RSVP
            response = make_authenticated_request("POST", f"/activities/{activity_id}/rsvp", "student")
            if response.status_code == 200:
                rsvp_resp = response.json()
                log(f"✅ RSVP working: {rsvp_resp['message']}", "SUCCESS")
                
                # Test RSVP again (should show already RSVPd message)
                response = make_authenticated_request("POST", f"/activities/{activity_id}/rsvp", "student")
                if response.status_code == 400 and "Already RSVPd" in response.text:
                    log("✅ RSVP duplicate protection working", "SUCCESS")
                else:
                    log(f"❌ RSVP duplicate protection failed: {response.status_code}", "ERROR")
                    return False
            else:
                log(f"❌ RSVP failed: {response.status_code}", "ERROR")
                return False
            
            # Test activity update
            update_data = {"title": "Updated Test Activity"}
            response = make_authenticated_request("PUT", f"/activities/{activity_id}", "admin", json=update_data)
            if response.status_code == 200:
                log("✅ Activity update working", "SUCCESS")
            else:
                log(f"❌ Activity update failed: {response.status_code}", "ERROR")
                return False
            
            # Test activity delete
            response = make_authenticated_request("DELETE", f"/activities/{activity_id}", "admin")
            if response.status_code == 200:
                log("✅ Activity delete working", "SUCCESS")
            else:
                log(f"❌ Activity delete failed: {response.status_code}", "ERROR")
                return False
            
        else:
            log(f"❌ Activity creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Activities CRUD error: {str(e)}", "ERROR")
        return False
    
    return True

def test_admin_user_management():
    """Test admin user management"""
    log("Testing admin user management...")
    
    # Test GET users (admin only)
    try:
        response = make_authenticated_request("GET", "/users", "admin")
        if response.status_code == 200:
            users = response.json()
            log(f"✅ Admin can list users ({len(users)} users)", "SUCCESS")
        else:
            log(f"❌ Admin users GET failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Admin users GET error: {str(e)}", "ERROR")
        return False
    
    # Test non-admin cannot list users
    try:
        response = make_authenticated_request("GET", "/users", "student")
        if response.status_code == 403:
            log("✅ Student correctly denied user listing", "SUCCESS")
        else:
            log(f"❌ Student user access control failed: {response.status_code}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ Student user access control error: {str(e)}", "ERROR")
        return False
    
    # Test POST user (admin only)
    try:
        user_data = {
            "email": "testadmin@riverside.edu",
            "password": "pass123",
            "name": "Test Admin User",
            "role": "student",
            "school_id": "school_riverside"
        }
        
        response = make_authenticated_request("POST", "/users", "admin", json=user_data)
        
        if response.status_code == 200:
            created_user = response.json()
            user_id = created_user["user_id"]
            log("✅ Admin can create users", "SUCCESS")
            
            # Test user update
            update_data = {"name": "Updated Test User"}
            response = make_authenticated_request("PUT", f"/users/{user_id}", "admin", json=update_data)
            if response.status_code == 200:
                log("✅ Admin can update users", "SUCCESS")
            else:
                log(f"❌ User update failed: {response.status_code}", "ERROR")
                return False
            
            # Test user delete
            response = make_authenticated_request("DELETE", f"/users/{user_id}", "admin")
            if response.status_code == 200:
                log("✅ Admin can delete users", "SUCCESS")
            else:
                log(f"❌ User delete failed: {response.status_code}", "ERROR")
                return False
            
        elif response.status_code == 400 and "already registered" in response.text:
            log("✅ User creation validation working (duplicate email)", "SUCCESS")
        else:
            log(f"❌ User creation failed: {response.status_code} - {response.text}", "ERROR")
            return False
    except Exception as e:
        log(f"❌ User management error: {str(e)}", "ERROR")
        return False
    
    return True

def test_role_based_access():
    """Test role-based access control"""
    log("Testing role-based access control...")
    
    # Test student access restrictions
    restricted_endpoints = [
        ("POST", "/grades", {"student_id": "test", "subject": "Math", "score": 85}),
        ("POST", "/announcements", {"title": "Test", "content": "Test"}),
        ("POST", "/activities", {"title": "Test", "description": "Test", "date": "2026-03-01", "location": "Test"}),
        ("POST", "/users", {"email": "test@test.com", "password": "pass", "name": "Test", "role": "student", "school_id": "test"})
    ]
    
    for method, endpoint, data in restricted_endpoints:
        try:
            response = make_authenticated_request(method, endpoint, "student", json=data)
            if response.status_code == 403:
                log(f"✅ Student correctly denied {method} {endpoint}", "SUCCESS")
            else:
                log(f"❌ Student access control failed for {method} {endpoint}: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ Student access control error for {endpoint}: {str(e)}", "ERROR")
            return False
    
    # Test parent access restrictions
    parent_restricted = [
        ("POST", "/grades", {"student_id": "test", "subject": "Math", "score": 85}),
        ("POST", "/announcements", {"title": "Test", "content": "Test"}),
        ("POST", "/schedule/slots", {"date": "2026-03-01", "start_time": "10:00", "end_time": "11:00"})
    ]
    
    for method, endpoint, data in parent_restricted:
        try:
            response = make_authenticated_request(method, endpoint, "parent", json=data)
            if response.status_code == 403:
                log(f"✅ Parent correctly denied {method} {endpoint}", "SUCCESS")
            else:
                log(f"❌ Parent access control failed for {method} {endpoint}: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            log(f"❌ Parent access control error for {endpoint}: {str(e)}", "ERROR")
            return False
    
    return True

def run_all_tests():
    """Run all backend tests"""
    log("🚀 Starting EduBridge Backend API Tests", "INFO")
    log(f"Base URL: {BASE_URL}")
    
    tests = [
        ("Seed Data", test_seed_data),
        ("Authentication", test_authentication), 
        ("Registration", test_registration),
        ("Schools Endpoint", test_schools_endpoint),
        ("Dashboard Endpoints", test_dashboard_endpoints),
        ("Grades CRUD", test_grades_crud),
        ("Attendance", test_attendance),
        ("Goals CRUD", test_goals_crud),
        ("Schedule & Bookings", test_schedule_and_bookings),
        ("Announcements", test_announcements),
        ("Activities", test_activities),
        ("Admin User Management", test_admin_user_management),
        ("Role-Based Access", test_role_based_access)
    ]
    
    passed = 0
    failed = 0
    
    for test_name, test_func in tests:
        log(f"\n{'='*50}")
        log(f"Running: {test_name}")
        log(f"{'='*50}")
        
        try:
            if test_func():
                passed += 1
                log(f"✅ {test_name} - PASSED", "SUCCESS")
            else:
                failed += 1
                log(f"❌ {test_name} - FAILED", "ERROR")
        except Exception as e:
            failed += 1
            log(f"❌ {test_name} - FAILED with exception: {str(e)}", "ERROR")
    
    # Summary
    log(f"\n{'='*50}")
    log("TEST SUMMARY")
    log(f"{'='*50}")
    log(f"Total Tests: {passed + failed}")
    log(f"Passed: {passed}", "SUCCESS" if passed > 0 else "INFO")
    log(f"Failed: {failed}", "ERROR" if failed > 0 else "INFO")
    
    if failed == 0:
        log("🎉 ALL TESTS PASSED!", "SUCCESS")
        return True
    else:
        log(f"💥 {failed} TESTS FAILED", "ERROR")
        return False

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)