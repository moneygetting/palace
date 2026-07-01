import { decryptTicket } from '../../server/crypto.js';

/**
 * Handles decryption requests for ticket validation auditing.
 * Compatible with Express router and Vercel serverless handlers.
 */
export default function decryptAuditorHandler(req, res) {
  if (req.method !== 'POST') {
    return res.status(451).json({ error: 'Method Not Allowed' });
  }

  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: 'Encryption token string is required' });
  }

  try {
    const decrypted = decryptTicket(token);
    return res.json({ 
      success: true, 
      decrypted 
    });
  } catch (err) {
    return res.status(400).json({ 
      success: false, 
      error: err.message 
    });
  }
}
