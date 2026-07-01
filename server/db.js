/**
 * MongoDB Schema & Database Integration Manager
 */

import mongoose from 'mongoose';
import { addLog } from './logger.js';

// Define the Shared Portal Student Schema
const studentSchema = new mongoose.Schema({
  studentNumber: { type: String, required: true, unique: true },
  computerNumber: { type: String, required: true, unique: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  nationalIdNumber: { type: String, required: true, unique: true }
});

// Palace Single-Attribute Ticket Schema
const palaceTicketSchema = new mongoose.Schema({
  encryptedKey: { 
    type: String, 
    required: true, 
    unique: true 
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    expires: 31536000 // 365 days in seconds
  }
});

// Seed data for local standalone testing and mock mode fallback
const SEED_STUDENTS = [
  {
    studentNumber: "STU12345",
    computerNumber: "COMP9876",
    firstName: "Sarah",
    lastName: "Khaled",
    email: "sarah.khaled@university.edu",
    phone: "+26876024103",
    nationalIdNumber: "NATID001122"
  },
  {
    studentNumber: "STU88301",
    computerNumber: "COMP5542",
    firstName: "Thabo",
    lastName: "Dlamini",
    email: "thabo.dlamini@university.edu",
    phone: "+26878194482",
    nationalIdNumber: "NATID883011"
  },
  {
    studentNumber: "STU45678",
    computerNumber: "COMP1234",
    firstName: "Liam",
    lastName: "Chen",
    email: "liam.chen@university.edu",
    phone: "+26876938591",
    nationalIdNumber: "NATID456789"
  }
];

// In-memory collections to act as fallback when MongoDB is not connected
const MOCK_DB = {
  students: [...SEED_STUDENTS],
  palacetickets: []
};

let isConnected = false;
let StudentModel;
let PalaceTicketModel;

/**
 * Initializes connections and models. Handles failures gracefully to support instant local runs.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    addLog('WARN', 'database', 'No MONGO_URI provided. Initializing Standalone Mock Mode Fallback.');
    setupMockModels();
    return false;
  }

  try {
    addLog('INFO', 'database', 'Attempting connection to MongoDB Cluster...');
    // Set shorter timeout for local developer speed if cluster is unreachable
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    
    isConnected = true;
    StudentModel = mongoose.models.Student || mongoose.model('Student', studentSchema);
    PalaceTicketModel = mongoose.models.PalaceTicket || mongoose.model('PalaceTicket', palaceTicketSchema);
    
    addLog('INFO', 'database', 'MongoDB Cluster connected successfully. Models initialized.');
    
    // Seed MongoDB in development if it is empty
    const count = await StudentModel.countDocuments();
    if (count === 0) {
      addLog('INFO', 'database', 'Database empty. Pre-populating reference student models for testing.');
      await StudentModel.insertMany(SEED_STUDENTS);
      addLog('INFO', 'database', 'Reference student models populated successfully.');
    }
    
    return true;
  } catch (err) {
    addLog('ERROR', 'database', 'MongoDB Connection failure! Gracefully reverting to Standalone Mock Mode.', err.message);
    setupMockModels();
    return false;
  }
}

function setupMockModels() {
  isConnected = false;
  // Stub database interaction functions on mock models
  StudentModel = {
    findOne: async (query) => {
      addLog('INFO', 'mock-db', 'Querying mock student profile store.', query);
      const student = MOCK_DB.students.find(s => {
        if (query.nationalIdNumber) return s.nationalIdNumber === query.nationalIdNumber;
        if (query.studentNumber) return s.studentNumber === query.studentNumber;
        return false;
      });
      return student || null;
    }
  };

  PalaceTicketModel = {
    create: async (data) => {
      addLog('INFO', 'mock-db', 'Writing key row entry to mock palace ticket database.');
      // Enforce unique index check
      const exists = MOCK_DB.palacetickets.some(t => t.encryptedKey === data.encryptedKey);
      if (exists) {
        const dupError = new Error('Duplicate key collision in tickets schema');
        dupError.code = 11000;
        throw dupError;
      }
      MOCK_DB.palacetickets.push(data);
      return data;
    },
    countDocuments: async () => MOCK_DB.palacetickets.length
  };
}

export function getStudentModel() {
  if (!StudentModel) setupMockModels();
  return StudentModel;
}

export function getPalaceTicketModel() {
  if (!PalaceTicketModel) setupMockModels();
  return PalaceTicketModel;
}

export function isDbConnected() {
  return isConnected;
}

export function getMockStudents() {
  return MOCK_DB.students;
}

export function getMockTickets() {
  return MOCK_DB.palacetickets;
}
