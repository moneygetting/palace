import { addLog } from '../../server/logger.js';
import { getStudentModel } from '../../server/db.js';

/**
 * Handles the Palace verification handshake.
 * Compatible with Express router and Vercel serverless handlers.
 */
export default async function handshakeHandler(req, res) {
  if (req.method !== 'POST') {
    return res.status(451).json({ error: 'Method Not Allowed' });
  }

  const { nationalIdNumber, cacheData } = req.body;

  if (!nationalIdNumber) {
    addLog('WARN', 'handshake', 'Handshake aborted: nationalIdNumber is required');
    return res.status(400).json({ error: 'nationalIdNumber is required' });
  }

  // 1. Primary Route: Evaluate cache authenticity
  const isCacheValid = cacheData && 
                       cacheData.nationalIdNumber === nationalIdNumber && 
                       cacheData.studentNumber && 
                       cacheData.computerNumber &&
                       cacheData.firstName;

  if (isCacheValid) {
    addLog('INFO', 'handshake', 'Cache evaluation evaluates to TRUE. Skipping DB fallback.', {
      studentNumber: cacheData.studentNumber,
      computerNumber: cacheData.computerNumber
    });
    return res.json({
      studentNumber: cacheData.studentNumber,
      computerNumber: cacheData.computerNumber,
      firstName: cacheData.firstName,
      lastName: cacheData.lastName,
      email: cacheData.email,
      phone: cacheData.phone || cacheData.phoneNumber,
      nationalIdNumber: cacheData.nationalIdNumber,
      source: 'cache'
    });
  }

  // 2. Fallback Route: Query the MongoDB Database Cluster
  addLog('WARN', 'handshake', `[FALLBACK ALERT] Cache structural mismatch or miss for National ID: ${nationalIdNumber}. Initiating primary DB fetch cluster pipeline...`);
  
  try {
    const Student = getStudentModel();
    const student = await Student.findOne({ nationalIdNumber });

    if (!student) {
      addLog('ERROR', 'handshake', `Handshake lookup failed. National ID ${nationalIdNumber} not registered in portal students model.`);
      return res.status(404).json({ error: 'Student profile not found' });
    }

    addLog('INFO', 'handshake', `Successfully completed database fallback lookup. Found student: ${student.studentNumber}`);
    return res.json({
      studentNumber: student.studentNumber,
      computerNumber: student.computerNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      phone: student.phone,
      nationalIdNumber: student.nationalIdNumber,
      source: 'database'
    });
  } catch (err) {
    addLog('ERROR', 'handshake', 'Database pipeline query error encountered during fallback execution.', err.message);
    return res.status(500).json({ error: 'Internal system fallback query failure' });
  }
}
