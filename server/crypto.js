/**
 * Cryptographic Security Engine - Symmetrical AES-256-CBC Encrypter
 */

import crypto from 'crypto';
import { addLog } from './logger.js';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

/**
 * Retrieves and validates the 32-byte encryption key from the environment.
 * Gracefully falls back or pads the key to prevent runtime app crashes.
 */
function getSecretKey() {
  let key = process.env.PALACE_SECRET_KEY;
  if (!key) {
    addLog('WARN', 'crypto', 'PALACE_SECRET_KEY is missing from environment. Using safety fallback key.');
    key = 'fallback_secret_key_must_be_32_bytes_long!'; // Exactly 42 chars, truncated below
  }
  
  // Format to exactly 32 bytes to ensure AES-256 compliance
  if (key.length < 32) {
    key = key.padEnd(32, '0');
  } else if (key.length > 32) {
    key = key.substring(0, 32);
  }
  
  return Buffer.from(key);
}

/**
 * Encrypts a structural ticket payload (JSON) into an IV + ciphertext Base64 string
 */
export function encryptTicket(payload) {
  try {
    addLog('INFO', 'crypto', 'Initializing cipher initialization vector (IV) generation.');
    const textToEncrypt = JSON.stringify(payload);
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = getSecretKey();
    
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    let encrypted = cipher.update(textToEncrypt);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    const token = iv.toString('base64') + ':' + encrypted.toString('base64');
    addLog('INFO', 'crypto', 'Successfully encrypted transaction payload to secure token.', {
      payloadKeys: Object.keys(payload),
      tokenLength: token.length
    });
    return token;
  } catch (error) {
    addLog('ERROR', 'crypto', 'Encryption routine exception encountered!', error.stack);
    throw error;
  }
}

/**
 * Decrypts an IV + ciphertext Base64 token back into the original structural JSON payload
 */
export function decryptTicket(encryptedString) {
  try {
    addLog('INFO', 'crypto', 'Parsing incoming encrypted token string structure.');
    if (!encryptedString || !encryptedString.includes(':')) {
      throw new Error('Invalid encrypted token format. Missing colon delimiter.');
    }
    
    const textParts = encryptedString.split(':');
    const iv = Buffer.from(textParts.shift(), 'base64');
    const encryptedText = Buffer.from(textParts.join(':'), 'base64');
    const key = getSecretKey();
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    const payload = JSON.parse(decrypted.toString());
    addLog('INFO', 'crypto', 'Successfully decrypted token back to original structural payload.', {
      studentNumber: payload.studentNumber,
      timestamp: payload.timestamp
    });
    return payload;
  } catch (error) {
    addLog('ERROR', 'crypto', 'Decryption routine exception encountered!', error.stack);
    throw error;
  }
}
