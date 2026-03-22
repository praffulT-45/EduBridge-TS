import mongoose from 'mongoose';
import { MONGO_URL, DB_NAME } from './config';

export async function connectDB() {
  await mongoose.connect(`${MONGO_URL}/${DB_NAME}`);
  console.log(`Connected to MongoDB: ${DB_NAME}`);
}

export const col = (name: string) => mongoose.connection.collection(name);

export async function ensureIndexes() {
  await col('users').createIndex({ user_id: 1 }, { unique: true });
  await col('users').createIndex({ email: 1 }, { unique: true });
  await col('users').createIndex({ school_id: 1, role: 1 });
  await col('schools').createIndex({ school_id: 1 }, { unique: true });
  await col('grades').createIndex({ school_id: 1, student_id: 1 });
  await col('attendance').createIndex({ school_id: 1, student_id: 1, date: 1 });
  await col('goals').createIndex({ school_id: 1, student_id: 1 });
  await col('schedule_slots').createIndex({ school_id: 1, teacher_id: 1 });
  await col('bookings').createIndex({ school_id: 1, parent_id: 1 });
  await col('announcements').createIndex({ school_id: 1 });
  await col('activities').createIndex({ school_id: 1 });
  await col('mentor_chat_sessions').createIndex({ student_id: 1, school_id: 1 });
  await col('mentor_nudges').createIndex({ student_id: 1, is_read: 1 });
  await col('feed_items').createIndex({ school_id: 1, tags: 1 });
  await col('student_interests').createIndex({ student_id: 1, school_id: 1 }, { unique: true });
  console.log('MongoDB indexes ensured');
}
