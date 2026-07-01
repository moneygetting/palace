import { getMockStudents } from '../../server/db.js';

/**
 * Handles retrieval of reference student records for UI simulation testing.
 * Compatible with Express router and Vercel serverless handlers.
 */
export default function mockStudentsHandler(req, res) {
  if (req.method !== 'GET') {
    return res.status(451).json({ error: 'Method Not Allowed' });
  }

  return res.json({ 
    students: getMockStudents() 
  });
}
