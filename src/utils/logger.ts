/**
 * Logger utility for MCP Code Executor
 * 
 * Provides structured logging with different log levels
 * for debugging and monitoring agent operations.
 */

import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom format for console output
const consoleFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level}]: ${message}${metaStr}`;
});

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  transports: [
    // Console transport with colors
    new winston.transports.Console({
      format: combine(
        colorize(),
        consoleFormat
      ),
    }),
    // File transport for persistent logs
    new winston.transports.File({
      filename: 'workspace/logs/error.log',
      level: 'error',
      format: combine(
        winston.format.json()
      ),
    }),
    new winston.transports.File({
      filename: 'workspace/logs/combined.log',
      format: combine(
        winston.format.json()
      ),
    }),
  ],
});

// Log MCP-specific events
export function logToolCall(
  server: string,
  tool: string,
  input: unknown,
  result: unknown,
  duration: number
): void {
  logger.info('MCP Tool Call', {
    server,
    tool,
    inputSize: JSON.stringify(input).length,
    resultSize: JSON.stringify(result).length,
    durationMs: duration,
  });
}

export function logSkillExecution(
  skillName: string,
  success: boolean,
  duration: number,
  error?: string
): void {
  if (success) {
    logger.info('Skill Executed', { skillName, durationMs: duration });
  } else {
    logger.error('Skill Failed', { skillName, durationMs: duration, error });
  }
}

