from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from enum import Enum
import uuid
import bcrypt
from jose import jwt, JWTError
import os
from dotenv import load_dotenv
from pathlib import Path
import logging
import requests as http_requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
db_name = os.environ.get('DB_NAME', 'test_database')
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "edubridge-secret-key-2026-change-in-prod")
ALGORITHM = "HS256"
TOKEN_EXPIRE_DAYS = 7

app = FastAPI()
api_router = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ─── Models ────────────────────────────────────────────────────────────────────

class Role(str, Enum):
    student = "student"
    parent = "parent"
    teacher = "teacher"
    admin = "admin"

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: Role
    school_id: str

class GoogleCallbackRequest(BaseModel):
    session_id: str
    role: Optional[str] = None
    school_id: Optional[str] = None

class AttendanceMarkRequest(BaseModel):
    student_id: str
    date: str
    status: str  # 'present', 'absent', 'late'

class GoalCreateRequest(BaseModel):
    student_id: str
    title: str
    description: str
    target_date: str
    category: str  # 'academic', 'behavioral', 'social'

class GoalProgressRequest(BaseModel):
    progress: int  # 0-100

class SlotCreateRequest(BaseModel):
    date: str
    start_time: str
    end_time: str
    notes: Optional[str] = None

class BookingCreateRequest(BaseModel):
    slot_id: str
    teacher_id: str
    child_id: str
    notes: Optional[str] = None

class AnnouncementCreateRequest(BaseModel):
    title: str
    content: str
    priority: str = "normal"
    category: str = "general"

class ActivityCreateRequest(BaseModel):
    title: str
    description: str
    date: str
    location: str
    category: str = "general"

class GradeCreateRequest(BaseModel):
    student_id: str
    subject: str
    score: int
    max_score: int = 100
    grade_type: str = "assessment"
    term: str = "Term 1"

class GradeUpdateRequest(BaseModel):
    subject: Optional[str] = None
    score: Optional[int] = None
    max_score: Optional[int] = None
    grade_type: Optional[str] = None
    term: Optional[str] = None

class UserCreateRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str
    school_id: str
    subject: Optional[str] = None
    parent_id: Optional[str] = None

class UserUpdateRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    subject: Optional[str] = None
    parent_id: Optional[str] = None

class GoalUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    target_date: Optional[str] = None
    category: Optional[str] = None
    status: Optional[str] = None
    progress: Optional[int] = None

class AnnouncementUpdateRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None

class ActivityUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None
    location: Optional[str] = None
    category: Optional[str] = None

class SlotUpdateRequest(BaseModel):
    date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    notes: Optional[str] = None

# ─── Auth Utilities ─────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=TOKEN_EXPIRE_DAYS)
    return jwt.encode({"sub": user_id, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(authorization: Optional[str] = Header(None)) -> Dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_school_info(school_id: str) -> Dict:
    school = await db.schools.find_one({"school_id": school_id}, {"_id": 0})
    if not school:
        return {"school_id": school_id, "name": "EduBridge", "brand_primary": "#4F46E5", "brand_secondary": "#818CF8"}
    return school

# ─── Auth Routes ────────────────────────────────────────────────────────────────

@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["user_id"])
    school = await get_school_info(user["school_id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {k: v for k, v in user.items() if k != "password_hash"},
        "school": school,
    }

@api_router.post("/auth/register")
async def register(req: RegisterRequest):
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    school = await db.schools.find_one({"school_id": req.school_id})
    if not school:
        raise HTTPException(status_code=400, detail="School not found")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": req.email.lower(),
        "name": req.name,
        "role": req.role,
        "school_id": req.school_id,
        "password_hash": hash_password(req.password),
        "picture": None,
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_id)
    school_info = {k: v for k, v in school.items() if k != "_id"}
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {k: v for k, v in user_doc.items() if k not in ["_id", "password_hash"]},
        "school": school_info,
    }

@api_router.post("/auth/google/callback")
async def google_callback(req: GoogleCallbackRequest):
    try:
        resp = http_requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id},
            timeout=10,
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Could not reach auth server")
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google session")
    session_data = resp.json()
    email = session_data["email"].lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        if not req.role or not req.school_id:
            raise HTTPException(status_code=400, detail="New Google users must provide role and school")
        school = await db.schools.find_one({"school_id": req.school_id})
        if not school:
            raise HTTPException(status_code=400, detail="School not found")
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": session_data["name"],
            "role": req.role,
            "school_id": req.school_id,
            "password_hash": None,
            "picture": session_data.get("picture"),
            "created_at": datetime.now(timezone.utc),
        }
        await db.users.insert_one(user_doc)
        user = {k: v for k, v in user_doc.items() if k not in ["_id", "password_hash"]}
    else:
        if session_data.get("picture"):
            await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"picture": session_data["picture"]}})
            user["picture"] = session_data["picture"]
    token = create_access_token(user["user_id"])
    school_info = await get_school_info(user["school_id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {k: v for k, v in user.items() if k != "password_hash"},
        "school": school_info,
    }

@api_router.get("/auth/me")
async def get_me(current_user: Dict = Depends(get_current_user)):
    school = await get_school_info(current_user["school_id"])
    return {
        "user": {k: v for k, v in current_user.items() if k != "password_hash"},
        "school": school,
    }

@api_router.post("/auth/logout")
async def logout(current_user: Dict = Depends(get_current_user)):
    return {"message": "Logged out successfully"}

# ─── School Routes ───────────────────────────────────────────────────────────────

@api_router.get("/schools")
async def list_schools():
    schools = await db.schools.find({}, {"_id": 0}).to_list(100)
    return schools

@api_router.get("/schools/{school_id}/branding")
async def get_branding(school_id: str):
    school = await db.schools.find_one({"school_id": school_id}, {"_id": 0})
    if not school:
        raise HTTPException(status_code=404, detail="School not found")
    return school

# ─── Dashboard Routes ───────────────────────────────────────────────────────────

@api_router.get("/dashboard/student")
async def student_dashboard(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "student":
        raise HTTPException(status_code=403, detail="Access denied")
    school_id = current_user["school_id"]
    student_id = current_user["user_id"]
    grades = await db.grades.find({"student_id": student_id, "school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(20)
    avg_grade = round(sum(g["score"] for g in grades) / len(grades), 1) if grades else 0
    att_records = await db.attendance.find({"student_id": student_id, "school_id": school_id}, {"_id": 0}).to_list(100)
    present = sum(1 for a in att_records if a["status"] == "present")
    att_rate = round((present / len(att_records)) * 100, 1) if att_records else 0
    goals = await db.goals.find({"student_id": student_id, "school_id": school_id, "status": "active"}, {"_id": 0}).to_list(10)
    announcements = await db.announcements.find({"school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(5)
    schedule = await db.schedule_entries.find({"student_id": student_id, "school_id": school_id}, {"_id": 0}).to_list(10)
    activities = await db.activities.find({"school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(5)
    return {
        "stats": {"average_grade": avg_grade, "attendance_rate": att_rate, "active_goals": len(goals), "upcoming_activities": len(activities)},
        "recent_grades": grades[:5],
        "today_schedule": schedule,
        "active_goals": goals[:3],
        "recent_announcements": announcements[:3],
    }

@api_router.get("/dashboard/parent")
async def parent_dashboard(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Access denied")
    school_id = current_user["school_id"]
    parent_id = current_user["user_id"]
    children = await db.users.find({"parent_id": parent_id, "school_id": school_id, "role": "student"}, {"_id": 0, "password_hash": 0}).to_list(10)
    children_data = []
    for child in children:
        grades = await db.grades.find({"student_id": child["user_id"], "school_id": school_id}, {"_id": 0}).to_list(20)
        avg = round(sum(g["score"] for g in grades) / len(grades), 1) if grades else 0
        att = await db.attendance.find({"student_id": child["user_id"], "school_id": school_id}, {"_id": 0}).to_list(100)
        present = sum(1 for a in att if a["status"] == "present")
        att_rate = round((present / len(att)) * 100, 1) if att else 0
        goals = await db.goals.find({"student_id": child["user_id"], "school_id": school_id, "status": "active"}, {"_id": 0}).to_list(10)
        children_data.append({**child, "avg_grade": avg, "attendance_rate": att_rate, "active_goals": len(goals)})
    announcements = await db.announcements.find({"school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(5)
    bookings = await db.bookings.find({"parent_id": parent_id, "school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(5)
    return {"children": children_data, "recent_announcements": announcements[:3], "upcoming_bookings": bookings}

@api_router.get("/dashboard/teacher")
async def teacher_dashboard(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Access denied")
    school_id = current_user["school_id"]
    teacher_id = current_user["user_id"]
    students = await db.users.find({"school_id": school_id, "role": "student"}, {"_id": 0, "password_hash": 0}).to_list(100)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_att = await db.attendance.find({"teacher_id": teacher_id, "date": today, "school_id": school_id}, {"_id": 0}).to_list(100)
    goals = await db.goals.find({"teacher_id": teacher_id, "school_id": school_id, "status": "active"}, {"_id": 0}).to_list(20)
    bookings = await db.bookings.find({"teacher_id": teacher_id, "school_id": school_id, "status": "confirmed"}, {"_id": 0}).sort("date", 1).to_list(5)
    announcements = await db.announcements.find({"school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(3)
    return {
        "stats": {"total_students": len(students), "today_attendance_count": len(today_att), "active_goals": len(goals), "upcoming_meetings": len(bookings)},
        "students": students[:8],
        "recent_goals": goals[:5],
        "upcoming_bookings": bookings[:3],
        "recent_announcements": announcements,
    }

@api_router.get("/dashboard/admin")
async def admin_dashboard(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Access denied")
    school_id = current_user["school_id"]
    students_count = await db.users.count_documents({"school_id": school_id, "role": "student"})
    teachers_count = await db.users.count_documents({"school_id": school_id, "role": "teacher"})
    parents_count = await db.users.count_documents({"school_id": school_id, "role": "parent"})
    announcements = await db.announcements.find({"school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(10)
    activities = await db.activities.find({"school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(10)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    att_count = await db.attendance.count_documents({"school_id": school_id, "date": today})
    return {
        "stats": {"total_students": students_count, "total_teachers": teachers_count, "total_parents": parents_count, "today_attendance": att_count},
        "recent_announcements": announcements[:5],
        "upcoming_activities": activities[:5],
    }

# ─── Grades ─────────────────────────────────────────────────────────────────────

@api_router.get("/grades")
async def get_grades(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    role = current_user["role"]
    if role == "student":
        return await db.grades.find({"student_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    elif role == "parent":
        children = await db.users.find({"parent_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).to_list(10)
        child_ids = [c["user_id"] for c in children]
        return await db.grades.find({"student_id": {"$in": child_ids}, "school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    elif role == "teacher":
        return await db.grades.find({"teacher_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return await db.grades.find({"school_id": school_id}, {"_id": 0}).sort("created_at", -1).to_list(200)

# ─── Attendance ─────────────────────────────────────────────────────────────────

@api_router.get("/attendance")
async def get_attendance(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    role = current_user["role"]
    if role == "student":
        return await db.attendance.find({"student_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("date", -1).to_list(60)
    elif role == "parent":
        children = await db.users.find({"parent_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).to_list(10)
        child_ids = [c["user_id"] for c in children]
        return await db.attendance.find({"student_id": {"$in": child_ids}, "school_id": school_id}, {"_id": 0}).sort("date", -1).to_list(100)
    elif role == "teacher":
        return await db.attendance.find({"teacher_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("date", -1).to_list(200)
    return await db.attendance.find({"school_id": school_id}, {"_id": 0}).sort("date", -1).to_list(500)

@api_router.post("/attendance")
async def mark_attendance(req: AttendanceMarkRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    school_id = current_user["school_id"]
    existing = await db.attendance.find_one({"student_id": req.student_id, "date": req.date, "school_id": school_id})
    if existing:
        await db.attendance.update_one({"student_id": req.student_id, "date": req.date, "school_id": school_id}, {"$set": {"status": req.status}})
        return {"message": "Attendance updated"}
    att_doc = {"att_id": f"att_{uuid.uuid4().hex[:12]}", "student_id": req.student_id, "teacher_id": current_user["user_id"], "school_id": school_id, "date": req.date, "status": req.status, "created_at": datetime.now(timezone.utc)}
    await db.attendance.insert_one(att_doc)
    return {k: v for k, v in att_doc.items() if k != "_id"}

# ─── Goals ──────────────────────────────────────────────────────────────────────

@api_router.get("/goals")
async def get_goals(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    role = current_user["role"]
    if role == "student":
        return await db.goals.find({"student_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).to_list(20)
    elif role == "parent":
        children = await db.users.find({"parent_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).to_list(10)
        child_ids = [c["user_id"] for c in children]
        return await db.goals.find({"student_id": {"$in": child_ids}, "school_id": school_id}, {"_id": 0}).to_list(50)
    elif role == "teacher":
        return await db.goals.find({"teacher_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).to_list(50)
    return await db.goals.find({"school_id": school_id}, {"_id": 0}).to_list(200)

@api_router.post("/goals")
async def create_goal(req: GoalCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Only teachers can create goals")
    goal_doc = {
        "goal_id": f"goal_{uuid.uuid4().hex[:12]}",
        "student_id": req.student_id,
        "teacher_id": current_user["user_id"],
        "teacher_name": current_user["name"],
        "school_id": current_user["school_id"],
        "title": req.title,
        "description": req.description,
        "target_date": req.target_date,
        "category": req.category,
        "progress": 0,
        "status": "active",
        "created_at": datetime.now(timezone.utc),
    }
    await db.goals.insert_one(goal_doc)
    return {k: v for k, v in goal_doc.items() if k != "_id"}

@api_router.put("/goals/{goal_id}/progress")
async def update_goal_progress(goal_id: str, req: GoalProgressRequest, current_user: Dict = Depends(get_current_user)):
    goal = await db.goals.find_one({"goal_id": goal_id, "school_id": current_user["school_id"]})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    status = "completed" if req.progress >= 100 else "active"
    await db.goals.update_one({"goal_id": goal_id}, {"$set": {"progress": req.progress, "status": status}})
    return {"message": "Updated", "progress": req.progress, "status": status}

# ─── Schedule & Bookings ─────────────────────────────────────────────────────────

@api_router.get("/schedule/slots")
async def get_slots(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    if current_user["role"] == "teacher":
        return await db.schedule_slots.find({"teacher_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(50)
    return await db.schedule_slots.find({"school_id": school_id, "is_booked": False}, {"_id": 0}).sort("date", 1).to_list(50)

@api_router.get("/schedule/all-slots")
async def get_all_slots(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    return await db.schedule_slots.find({"school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(100)

@api_router.post("/schedule/slots")
async def create_slot(req: SlotCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can create slots")
    slot_doc = {
        "slot_id": f"slot_{uuid.uuid4().hex[:12]}",
        "teacher_id": current_user["user_id"],
        "teacher_name": current_user["name"],
        "school_id": current_user["school_id"],
        "date": req.date,
        "start_time": req.start_time,
        "end_time": req.end_time,
        "notes": req.notes,
        "is_booked": False,
        "created_at": datetime.now(timezone.utc),
    }
    await db.schedule_slots.insert_one(slot_doc)
    return {k: v for k, v in slot_doc.items() if k != "_id"}

@api_router.get("/bookings")
async def get_bookings(current_user: Dict = Depends(get_current_user)):
    school_id = current_user["school_id"]
    role = current_user["role"]
    if role == "parent":
        return await db.bookings.find({"parent_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(20)
    elif role == "teacher":
        return await db.bookings.find({"teacher_id": current_user["user_id"], "school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(20)
    return await db.bookings.find({"school_id": school_id}, {"_id": 0}).sort("date", 1).to_list(100)

@api_router.post("/bookings")
async def create_booking(req: BookingCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Only parents can book meetings")
    slot = await db.schedule_slots.find_one({"slot_id": req.slot_id, "school_id": current_user["school_id"]})
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found")
    if slot["is_booked"]:
        raise HTTPException(status_code=400, detail="Slot already booked")
    teacher = await db.users.find_one({"user_id": req.teacher_id}, {"_id": 0, "password_hash": 0})
    booking_doc = {
        "booking_id": f"booking_{uuid.uuid4().hex[:12]}",
        "slot_id": req.slot_id,
        "parent_id": current_user["user_id"],
        "parent_name": current_user["name"],
        "teacher_id": req.teacher_id,
        "teacher_name": teacher["name"] if teacher else "Unknown",
        "child_id": req.child_id,
        "school_id": current_user["school_id"],
        "date": slot["date"],
        "start_time": slot["start_time"],
        "end_time": slot["end_time"],
        "notes": req.notes,
        "status": "confirmed",
        "created_at": datetime.now(timezone.utc),
    }
    await db.bookings.insert_one(booking_doc)
    await db.schedule_slots.update_one({"slot_id": req.slot_id}, {"$set": {"is_booked": True}})
    return {k: v for k, v in booking_doc.items() if k != "_id"}

@api_router.put("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, current_user: Dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"booking_id": booking_id, "school_id": current_user["school_id"]})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    await db.bookings.update_one({"booking_id": booking_id}, {"$set": {"status": "cancelled"}})
    await db.schedule_slots.update_one({"slot_id": booking["slot_id"]}, {"$set": {"is_booked": False}})
    return {"message": "Booking cancelled"}

# ─── Announcements ──────────────────────────────────────────────────────────────

@api_router.get("/announcements")
async def get_announcements(current_user: Dict = Depends(get_current_user)):
    return await db.announcements.find({"school_id": current_user["school_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)

@api_router.post("/announcements")
async def create_announcement(req: AnnouncementCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create announcements")
    ann_doc = {
        "ann_id": f"ann_{uuid.uuid4().hex[:12]}",
        "school_id": current_user["school_id"],
        "author_id": current_user["user_id"],
        "author_name": current_user["name"],
        "title": req.title,
        "content": req.content,
        "priority": req.priority,
        "category": req.category,
        "created_at": datetime.now(timezone.utc),
    }
    await db.announcements.insert_one(ann_doc)
    return {k: v for k, v in ann_doc.items() if k != "_id"}

@api_router.delete("/announcements/{ann_id}")
async def delete_announcement(ann_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Access denied")
    await db.announcements.delete_one({"ann_id": ann_id, "school_id": current_user["school_id"]})
    return {"message": "Deleted"}

# ─── Activities ─────────────────────────────────────────────────────────────────

@api_router.get("/activities")
async def get_activities(current_user: Dict = Depends(get_current_user)):
    activities = await db.activities.find({"school_id": current_user["school_id"]}, {"_id": 0}).sort("date", 1).to_list(50)
    for act in activities:
        rsvp = await db.activity_rsvps.find_one({"activity_id": act["activity_id"], "user_id": current_user["user_id"]})
        act["has_rsvped"] = rsvp is not None
        act["rsvp_count"] = await db.activity_rsvps.count_documents({"activity_id": act["activity_id"]})
    return activities

@api_router.post("/activities")
async def create_activity(req: ActivityCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create activities")
    act_doc = {
        "activity_id": f"act_{uuid.uuid4().hex[:12]}",
        "school_id": current_user["school_id"],
        "author_id": current_user["user_id"],
        "title": req.title,
        "description": req.description,
        "date": req.date,
        "location": req.location,
        "category": req.category,
        "created_at": datetime.now(timezone.utc),
    }
    await db.activities.insert_one(act_doc)
    return {k: v for k, v in act_doc.items() if k != "_id"}

@api_router.post("/activities/{activity_id}/rsvp")
async def rsvp_activity(activity_id: str, current_user: Dict = Depends(get_current_user)):
    activity = await db.activities.find_one({"activity_id": activity_id, "school_id": current_user["school_id"]})
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    existing = await db.activity_rsvps.find_one({"activity_id": activity_id, "user_id": current_user["user_id"]})
    if existing:
        await db.activity_rsvps.delete_one({"activity_id": activity_id, "user_id": current_user["user_id"]})
        return {"message": "RSVP removed", "rsvped": False}
    await db.activity_rsvps.insert_one({"activity_id": activity_id, "user_id": current_user["user_id"], "user_name": current_user["name"], "created_at": datetime.now(timezone.utc)})
    return {"message": "RSVP confirmed", "rsvped": True}

# ─── Grades CRUD ─────────────────────────────────────────────────────────────────

@api_router.post("/grades")
async def create_grade(req: GradeCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Only teachers/admins can create grades")
    student = await db.users.find_one({"user_id": req.student_id, "school_id": current_user["school_id"]})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    grade_doc = {
        "grade_id": f"grade_{uuid.uuid4().hex[:12]}",
        "student_id": req.student_id,
        "student_name": student["name"],
        "teacher_id": current_user["user_id"],
        "school_id": current_user["school_id"],
        "subject": req.subject,
        "score": req.score,
        "max_score": req.max_score,
        "grade_type": req.grade_type,
        "term": req.term,
        "created_at": datetime.now(timezone.utc),
    }
    await db.grades.insert_one(grade_doc)
    return {k: v for k, v in grade_doc.items() if k != "_id"}

@api_router.put("/grades/{grade_id}")
async def update_grade(grade_id: str, req: GradeUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.grades.update_one({"grade_id": grade_id, "school_id": current_user["school_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Grade not found")
    return {"message": "Grade updated"}

@api_router.delete("/grades/{grade_id}")
async def delete_grade(grade_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    result = await db.grades.delete_one({"grade_id": grade_id, "school_id": current_user["school_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Grade not found")
    return {"message": "Grade deleted"}

# ─── Goals Update/Delete ────────────────────────────────────────────────────────

@api_router.put("/goals/{goal_id}")
async def update_goal(goal_id: str, req: GoalUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin", "student"]:
        raise HTTPException(status_code=403, detail="Access denied")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.goals.update_one({"goal_id": goal_id, "school_id": current_user["school_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found")
    return {"message": "Goal updated"}

@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    result = await db.goals.delete_one({"goal_id": goal_id, "school_id": current_user["school_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found")
    return {"message": "Goal deleted"}

# ─── Schedule Slots Update/Delete ────────────────────────────────────────────────

@api_router.put("/schedule/slots/{slot_id}")
async def update_slot(slot_id: str, req: SlotUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can update slots")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.schedule_slots.update_one({"slot_id": slot_id, "teacher_id": current_user["user_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Slot not found")
    return {"message": "Slot updated"}

@api_router.delete("/schedule/slots/{slot_id}")
async def delete_slot(slot_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can delete slots")
    slot = await db.schedule_slots.find_one({"slot_id": slot_id, "teacher_id": current_user["user_id"]})
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found")
    if slot.get("is_booked"):
        raise HTTPException(status_code=400, detail="Cannot delete a booked slot")
    await db.schedule_slots.delete_one({"slot_id": slot_id})
    return {"message": "Slot deleted"}

# ─── Announcements Update ────────────────────────────────────────────────────────

@api_router.put("/announcements/{ann_id}")
async def update_announcement(ann_id: str, req: AnnouncementUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update announcements")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.announcements.update_one({"ann_id": ann_id, "school_id": current_user["school_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Announcement not found")
    return {"message": "Announcement updated"}

# ─── Activities Update/Delete ────────────────────────────────────────────────────

@api_router.put("/activities/{activity_id}")
async def update_activity(activity_id: str, req: ActivityUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update activities")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.activities.update_one({"activity_id": activity_id, "school_id": current_user["school_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Activity not found")
    return {"message": "Activity updated"}

@api_router.delete("/activities/{activity_id}")
async def delete_activity(activity_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete activities")
    result = await db.activities.delete_one({"activity_id": activity_id, "school_id": current_user["school_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Activity not found")
    await db.activity_rsvps.delete_many({"activity_id": activity_id})
    return {"message": "Activity deleted"}

# ─── People Lists ────────────────────────────────────────────────────────────────

@api_router.get("/students")
async def get_students(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    return await db.users.find({"school_id": current_user["school_id"], "role": "student"}, {"_id": 0, "password_hash": 0}).to_list(100)

@api_router.get("/teachers")
async def get_teachers(current_user: Dict = Depends(get_current_user)):
    return await db.users.find({"school_id": current_user["school_id"], "role": "teacher"}, {"_id": 0, "password_hash": 0}).to_list(50)

# ─── Admin User Management ───────────────────────────────────────────────────────

@api_router.get("/users")
async def list_users(current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can manage users")
    users = await db.users.find({"school_id": current_user["school_id"]}, {"_id": 0, "password_hash": 0}).to_list(500)
    return users

@api_router.post("/users")
async def create_user(req: UserCreateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create users")
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": req.email.lower(),
        "name": req.name,
        "role": req.role,
        "school_id": current_user["school_id"],
        "subject": req.subject,
        "parent_id": req.parent_id,
        "password_hash": hash_password(req.password),
        "picture": None,
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user_doc)
    return {k: v for k, v in user_doc.items() if k not in ["_id", "password_hash"]}

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, req: UserUpdateRequest, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update users")
    update = {k: v for k, v in req.dict().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.users.update_one({"user_id": user_id, "school_id": current_user["school_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User updated"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: Dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete users")
    if user_id == current_user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    result = await db.users.delete_one({"user_id": user_id, "school_id": current_user["school_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

# ─── Seed Data ───────────────────────────────────────────────────────────────────

@api_router.post("/seed")
async def seed_data():
    existing = await db.schools.find_one({"school_id": "school_riverside"})
    if existing:
        return {"message": "Data already seeded", "accounts": {
            "riverside_student": "alex@riverside.edu / pass123",
            "riverside_parent": "robert@riverside.edu / pass123",
            "riverside_teacher": "emily@riverside.edu / pass123",
            "riverside_admin": "sarah@riverside.edu / pass123",
            "greenwood_student": "lucas@greenwood.edu / pass123",
            "greenwood_teacher": "laura@greenwood.edu / pass123",
            "greenwood_admin": "daniel@greenwood.edu / pass123",
        }}

    schools = [
        {"school_id": "school_riverside", "name": "Riverside Academy", "short_name": "RA", "brand_primary": "#4F46E5", "brand_secondary": "#818CF8", "logo_url": None, "address": "123 River Road, Riverside, CA", "created_at": datetime.now(timezone.utc)},
        {"school_id": "school_greenwood", "name": "Greenwood High", "short_name": "GH", "brand_primary": "#059669", "brand_secondary": "#34D399", "logo_url": None, "address": "456 Oak Street, Greenwood, NY", "created_at": datetime.now(timezone.utc)},
    ]
    await db.schools.insert_many(schools)

    users_raw = [
        ("alex@riverside.edu", "Alex Johnson", "student", "school_riverside", "Mathematics"),
        ("maya@riverside.edu", "Maya Patel", "student", "school_riverside", None),
        ("robert@riverside.edu", "Robert Johnson", "parent", "school_riverside", None),
        ("emily@riverside.edu", "Dr. Emily Chen", "teacher", "school_riverside", "Mathematics"),
        ("james@riverside.edu", "Mr. James Wilson", "teacher", "school_riverside", "Science"),
        ("sarah@riverside.edu", "Sarah Anderson", "admin", "school_riverside", None),
        ("lucas@greenwood.edu", "Lucas Smith", "student", "school_greenwood", None),
        ("laura@greenwood.edu", "Ms. Laura Davis", "teacher", "school_greenwood", "English"),
        ("daniel@greenwood.edu", "Daniel Brown", "admin", "school_greenwood", None),
    ]
    ph = hash_password("pass123")
    uid = {}
    for email, name, role, school_id, subject in users_raw:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        uid[email] = user_id
        doc = {"user_id": user_id, "email": email, "name": name, "role": role, "school_id": school_id, "subject": subject, "password_hash": ph, "picture": None, "created_at": datetime.now(timezone.utc)}
        await db.users.insert_one(doc)

    alex_id = uid["alex@riverside.edu"]
    maya_id = uid["maya@riverside.edu"]
    robert_id = uid["robert@riverside.edu"]
    emily_id = uid["emily@riverside.edu"]
    james_id = uid["james@riverside.edu"]
    sarah_id = uid["sarah@riverside.edu"]
    lucas_id = uid["lucas@greenwood.edu"]
    laura_id = uid["laura@greenwood.edu"]
    daniel_id = uid["daniel@greenwood.edu"]

    await db.users.update_one({"user_id": alex_id}, {"$set": {"parent_id": robert_id}})
    await db.users.update_one({"user_id": maya_id}, {"$set": {"parent_id": robert_id}})

    subjects = ["Mathematics", "Science", "English", "History", "Art"]
    alex_scores = [87, 79, 92, 85, 95]
    maya_scores = [91, 88, 76, 83, 78]
    grade_docs = []
    for i, (s, sc) in enumerate(zip(subjects, alex_scores)):
        grade_docs.append({"grade_id": f"grade_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "student_name": "Alex Johnson", "teacher_id": emily_id if s == "Mathematics" else james_id, "school_id": "school_riverside", "subject": s, "score": sc, "max_score": 100, "grade_type": "semester", "term": "Term 1", "created_at": datetime.now(timezone.utc) - timedelta(days=30 - i * 5)})
    for i, (s, sc) in enumerate(zip(subjects, maya_scores)):
        grade_docs.append({"grade_id": f"grade_{uuid.uuid4().hex[:12]}", "student_id": maya_id, "student_name": "Maya Patel", "teacher_id": emily_id if s == "Mathematics" else james_id, "school_id": "school_riverside", "subject": s, "score": sc, "max_score": 100, "grade_type": "semester", "term": "Term 1", "created_at": datetime.now(timezone.utc) - timedelta(days=30 - i * 5)})
    for i, (s, sc) in enumerate(zip(["English", "Mathematics", "History"], [88, 74, 82])):
        grade_docs.append({"grade_id": f"grade_{uuid.uuid4().hex[:12]}", "student_id": lucas_id, "student_name": "Lucas Smith", "teacher_id": laura_id, "school_id": "school_greenwood", "subject": s, "score": sc, "max_score": 100, "grade_type": "semester", "term": "Term 1", "created_at": datetime.now(timezone.utc) - timedelta(days=20 - i * 5)})
    await db.grades.insert_many(grade_docs)

    att_docs = []
    for i in range(30):
        d = (datetime.now(timezone.utc) - timedelta(days=i))
        if d.weekday() < 5:
            date_str = d.strftime("%Y-%m-%d")
            att_docs.append({"att_id": f"att_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "student_name": "Alex Johnson", "teacher_id": emily_id, "school_id": "school_riverside", "date": date_str, "status": "absent" if i in [5, 18] else "present", "created_at": d})
            att_docs.append({"att_id": f"att_{uuid.uuid4().hex[:12]}", "student_id": maya_id, "student_name": "Maya Patel", "teacher_id": emily_id, "school_id": "school_riverside", "date": date_str, "status": "absent" if i in [12] else "present", "created_at": d})
    await db.attendance.insert_many(att_docs)

    goal_docs = [
        {"goal_id": f"goal_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "student_name": "Alex Johnson", "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "title": "Improve Math Grade to A", "description": "Work on calculus problems daily. Target 90+ by end of term.", "target_date": (datetime.now(timezone.utc) + timedelta(days=30)).strftime("%Y-%m-%d"), "category": "academic", "progress": 65, "status": "active", "created_at": datetime.now(timezone.utc) - timedelta(days=20)},
        {"goal_id": f"goal_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "student_name": "Alex Johnson", "teacher_id": james_id, "teacher_name": "Mr. James Wilson", "school_id": "school_riverside", "title": "Complete Science Project", "description": "Finish environmental impact project with research and presentation slides.", "target_date": (datetime.now(timezone.utc) + timedelta(days=15)).strftime("%Y-%m-%d"), "category": "academic", "progress": 40, "status": "active", "created_at": datetime.now(timezone.utc) - timedelta(days=10)},
        {"goal_id": f"goal_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "student_name": "Alex Johnson", "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "title": "Perfect Attendance This Month", "description": "Be present for all classes and submit all assignments on time.", "target_date": (datetime.now(timezone.utc) + timedelta(days=10)).strftime("%Y-%m-%d"), "category": "behavioral", "progress": 80, "status": "active", "created_at": datetime.now(timezone.utc) - timedelta(days=5)},
        {"goal_id": f"goal_{uuid.uuid4().hex[:12]}", "student_id": maya_id, "student_name": "Maya Patel", "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "title": "Lead a Study Group", "description": "Organize and lead a peer study group for the upcoming exams.", "target_date": (datetime.now(timezone.utc) + timedelta(days=20)).strftime("%Y-%m-%d"), "category": "social", "progress": 25, "status": "active", "created_at": datetime.now(timezone.utc) - timedelta(days=3)},
    ]
    await db.goals.insert_many(goal_docs)

    schedule_entries = [
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "Mathematics", "teacher_name": "Dr. Emily Chen", "room": "Room 101", "day_of_week": "Monday", "start_time": "08:00", "end_time": "09:00"},
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "Science", "teacher_name": "Mr. James Wilson", "room": "Lab 203", "day_of_week": "Monday", "start_time": "09:15", "end_time": "10:15"},
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "English", "teacher_name": "Ms. Sarah Brown", "room": "Room 105", "day_of_week": "Monday", "start_time": "10:30", "end_time": "11:30"},
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "Lunch Break", "teacher_name": "", "room": "Cafeteria", "day_of_week": "Monday", "start_time": "12:00", "end_time": "13:00"},
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "History", "teacher_name": "Mr. Thomas Grant", "room": "Room 208", "day_of_week": "Monday", "start_time": "13:00", "end_time": "14:00"},
        {"entry_id": f"sch_{uuid.uuid4().hex[:12]}", "student_id": alex_id, "school_id": "school_riverside", "subject": "Art", "teacher_name": "Ms. Kim Park", "room": "Art Studio", "day_of_week": "Monday", "start_time": "14:15", "end_time": "15:15"},
    ]
    await db.schedule_entries.insert_many(schedule_entries)

    slot_id_booked = f"slot_{uuid.uuid4().hex[:12]}"
    slot_id_free1 = f"slot_{uuid.uuid4().hex[:12]}"
    slot_id_free2 = f"slot_{uuid.uuid4().hex[:12]}"
    slot_id_james = f"slot_{uuid.uuid4().hex[:12]}"
    slots = [
        {"slot_id": slot_id_booked, "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "date": (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d"), "start_time": "14:00", "end_time": "15:00", "notes": "Parent meetings", "is_booked": True, "created_at": datetime.now(timezone.utc)},
        {"slot_id": slot_id_free1, "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "date": (datetime.now(timezone.utc) + timedelta(days=5)).strftime("%Y-%m-%d"), "start_time": "14:00", "end_time": "15:00", "notes": "Open for meetings", "is_booked": False, "created_at": datetime.now(timezone.utc)},
        {"slot_id": slot_id_free2, "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "school_id": "school_riverside", "date": (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%Y-%m-%d"), "start_time": "10:00", "end_time": "11:00", "notes": "Math discussion", "is_booked": False, "created_at": datetime.now(timezone.utc)},
        {"slot_id": slot_id_james, "teacher_id": james_id, "teacher_name": "Mr. James Wilson", "school_id": "school_riverside", "date": (datetime.now(timezone.utc) + timedelta(days=4)).strftime("%Y-%m-%d"), "start_time": "15:00", "end_time": "16:00", "notes": "Science project", "is_booked": False, "created_at": datetime.now(timezone.utc)},
    ]
    await db.schedule_slots.insert_many(slots)

    booking_docs = [
        {"booking_id": f"booking_{uuid.uuid4().hex[:12]}", "slot_id": slot_id_booked, "parent_id": robert_id, "parent_name": "Robert Johnson", "teacher_id": emily_id, "teacher_name": "Dr. Emily Chen", "child_id": alex_id, "school_id": "school_riverside", "date": (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d"), "start_time": "14:00", "end_time": "15:00", "notes": "Discuss Alex's math progress", "status": "confirmed", "created_at": datetime.now(timezone.utc) - timedelta(days=1)},
    ]
    await db.bookings.insert_many(booking_docs)

    ann_docs = [
        {"ann_id": f"ann_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "author_name": "Sarah Anderson", "title": "Final Exam Schedule Released", "content": "The final examination schedule for Term 1 has been released. Please check the school portal. Exams begin March 15th.", "priority": "high", "category": "academic", "created_at": datetime.now(timezone.utc) - timedelta(hours=2)},
        {"ann_id": f"ann_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "author_name": "Sarah Anderson", "title": "Annual Sports Day - Register Now!", "content": "Sports Day on March 22nd. Register for track & field, team sports and more. Deadline: March 10th.", "priority": "normal", "category": "event", "created_at": datetime.now(timezone.utc) - timedelta(days=1)},
        {"ann_id": f"ann_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "author_name": "Sarah Anderson", "title": "February Fee Payment Reminder", "content": "February school fees due by Feb 28th. Timely payment avoids late charges. Contact accounts office for queries.", "priority": "urgent", "category": "fee", "created_at": datetime.now(timezone.utc) - timedelta(days=2)},
        {"ann_id": f"ann_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "author_name": "Sarah Anderson", "title": "New Bus Route Update", "content": "Route 7B modified effective Monday — bus now stops at Oak Lane before Main Street. Update your travel plans.", "priority": "normal", "category": "transport", "created_at": datetime.now(timezone.utc) - timedelta(days=3)},
        {"ann_id": f"ann_{uuid.uuid4().hex[:12]}", "school_id": "school_greenwood", "author_id": daniel_id, "author_name": "Daniel Brown", "title": "Welcome Back — Spring Term 2026", "content": "Welcome back to Greenwood High for Spring Term! Exciting new programs, clubs, and activities await. Great semester ahead!", "priority": "high", "category": "general", "created_at": datetime.now(timezone.utc) - timedelta(days=1)},
    ]
    await db.announcements.insert_many(ann_docs)

    act_docs = [
        {"activity_id": f"act_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "title": "Annual Science Fair", "description": "Showcase scientific projects. Open to all grade levels. Prizes for best projects!", "date": (datetime.now(timezone.utc) + timedelta(days=10)).strftime("%Y-%m-%d"), "location": "Main Hall", "category": "academic", "created_at": datetime.now(timezone.utc) - timedelta(days=5)},
        {"activity_id": f"act_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "title": "Art & Culture Exhibition", "description": "Annual exhibition celebrating student artwork and cultural projects. Parents invited!", "date": (datetime.now(timezone.utc) + timedelta(days=15)).strftime("%Y-%m-%d"), "location": "Art Gallery", "category": "arts", "created_at": datetime.now(timezone.utc) - timedelta(days=4)},
        {"activity_id": f"act_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "title": "Sports Day 2026", "description": "Annual sports competition featuring track & field, team sports, fun activities for all.", "date": (datetime.now(timezone.utc) + timedelta(days=22)).strftime("%Y-%m-%d"), "location": "Sports Ground", "category": "sports", "created_at": datetime.now(timezone.utc) - timedelta(days=3)},
        {"activity_id": f"act_{uuid.uuid4().hex[:12]}", "school_id": "school_riverside", "author_id": sarah_id, "title": "City Museum Trip", "description": "Day trip to the City Museum of Natural History. Buses depart 8 AM sharp. Permission slips required.", "date": (datetime.now(timezone.utc) + timedelta(days=30)).strftime("%Y-%m-%d"), "location": "City Museum", "category": "trip", "created_at": datetime.now(timezone.utc) - timedelta(days=2)},
    ]
    await db.activities.insert_many(act_docs)

    return {
        "message": "Demo data seeded successfully!",
        "accounts": {
            "riverside_student": "alex@riverside.edu / pass123",
            "riverside_parent": "robert@riverside.edu / pass123",
            "riverside_teacher": "emily@riverside.edu / pass123",
            "riverside_admin": "sarah@riverside.edu / pass123",
            "greenwood_student": "lucas@greenwood.edu / pass123",
            "greenwood_teacher": "laura@greenwood.edu / pass123",
            "greenwood_admin": "daniel@greenwood.edu / pass123",
        },
    }

@api_router.post("/seed/reset")
async def reset_seed():
    collections = ["schools", "users", "grades", "attendance", "goals", "schedule_entries", "schedule_slots", "bookings", "announcements", "activities", "activity_rsvps"]
    for col in collections:
        await db[col].delete_many({})
    return {"message": "All data cleared"}

app.include_router(api_router)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
