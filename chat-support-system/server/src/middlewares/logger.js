import morgan from 'morgan';
import { logger } from '../utils/logger.js';

// Morgan to console; also pipe to winston
export const httpLogger = morgan((tokens, req, res) => {
  const line = [
    tokens.method(req, res),
    tokens.url(req, res),
    tokens.status(req, res),
    tokens['response-time'](req, res) + ' ms',
    new Date().toISOString()
  ].join(' | ');
  logger.info(`HTTP ${line}`);
  return null; // prevent default console.log by morgan
});
