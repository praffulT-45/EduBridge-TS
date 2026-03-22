import dotenv from 'dotenv';
dotenv.config();

export const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
export const DB_NAME = process.env.DB_NAME || 'test_database';
export const JWT_SECRET = process.env.JWT_SECRET || 'edubridge-secret-key-2026';
export const JWT_EXPIRY_DAYS = 7;
export const PORT = 8001;

export const LLM_PROVIDER = process.env.LLM_PROVIDER || 'openai';
export const LLM_API_KEY = process.env.LLM_API_KEY || '';
export const LLM_MODEL = process.env.LLM_MODEL || '';
