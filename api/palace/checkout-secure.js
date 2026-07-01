import { addLog } from '../../server/logger.js';
import { getPalaceTicketModel } from '../../server/db.js';
import { encryptTicket } from '../../server/crypto.js';

/**
 * Handles order checkout, ticket encryption, and database logging.
 * Compatible with Express router and Vercel serverless handlers.
 */
export default async function checkoutSecureHandler(req, res) {
  if (req.method !== 'POST') {
    return res.status(451).json({ error: 'Method Not Allowed' });
  }

  const { 
    studentNumber, 
    computerNumber, 
    nationalIdNumber, 
    phoneNumber, 
    productNumber, 
    timestamp 
  } = req.body;

  // Validate all inbound properties are structurally intact
  if (!studentNumber || !computerNumber || !nationalIdNumber || !phoneNumber || !productNumber || !timestamp) {
    addLog('WARN', 'checkout', 'Checkout aborted: Missing required secure metadata properties.');
    return res.status(400).json({ error: 'Missing required order metadata properties' });
  }

  try {
    // Aggregate inputs into optimized transaction payload
    const payload = {
      studentNumber,
      computerNumber,
      nationalIdNumber,
      phoneNumber,
      productNumber,
      timestamp
    };

    // Generate cryptographic ticket token (AES-256-CBC)
    const encryptedKey = encryptTicket(payload);

    // Save transaction signature row into MongoDB cluster database
    const PalaceTicket = getPalaceTicketModel();
    await PalaceTicket.create({ encryptedKey });

    addLog('INFO', 'checkout', '[SUCCESS] Secure Palace ticket written to cluster storage. String signature key verification unique index established.');

    return res.json({ 
      success: true, 
      key: encryptedKey 
    });
  } catch (err) {
    if (err.code === 11000) {
      addLog('ERROR', 'checkout', 'Unique index constraint violation: Ticket signature key collision detected.', err.message);
      return res.status(409).json({ error: 'Unique transaction key violation' });
    }
    
    addLog('ERROR', 'checkout', 'Transactional write auditing failed. Secure checkout pipeline exception.', err.message);
    return res.status(500).json({ error: 'Secure transaction generation exception' });
  }
}
