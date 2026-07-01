/**
 * High-granularity Logging & Execution Tracing Utility
 */

const logsBuffer = [];
const MAX_LOGS = 100;

export function addLog(level, category, message, details = null) {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level: level.toUpperCase(),
    category: category.toUpperCase(),
    message,
    details: details ? (typeof details === 'object' ? JSON.stringify(details) : String(details)) : null
  };

  // Push to buffer
  logsBuffer.unshift(logEntry);
  if (logsBuffer.length > MAX_LOGS) {
    logsBuffer.pop();
  }

  // Format terminal output
  const levelColor = logEntry.level === 'ERROR' ? '\x1b[31m' : logEntry.level === 'WARN' ? '\x1b[33m' : '\x1b[32m';
  const resetColor = '\x1b[0m';
  const categoryColor = '\x1b[36m';

  console.log(
    `[${timestamp}] ${levelColor}[${logEntry.level}]${resetColor} ${categoryColor}(${logEntry.category})${resetColor} ${message}`
  );
  if (details) {
    console.log(`  └─ Details:`, details);
  }
}

export function getLogs() {
  return logsBuffer;
}

export function clearLogs() {
  logsBuffer.length = 0;
}
