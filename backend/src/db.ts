import mongoose from 'mongoose';
import { MONGO_URL, DB_NAME } from './config';

export async function connectDB() {
  await mongoose.connect(`${MONGO_URL}/${DB_NAME}`);
  console.log(`Connected to MongoDB: ${DB_NAME}`);
}

export const col = (name: string) => mongoose.connection.collection(name);
