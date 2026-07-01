import { getLogs } from '../../server/logger.js';
import { isDbConnected } from '../../server/db.js';

/**
 * Handles retrieval of diagnostic logs.
 * Compatible with Express router and Vercel serverless handlers.
 */
export default function logsHandler(req, res) {
  if (req.method !== 'GET') {
    return res.status(451).json({ error: 'Method Not Allowed' });
  }
  
  return res.json({ 
    logs: getLogs(), 
    isDbConnected: isDbConnected() 
  });
}
