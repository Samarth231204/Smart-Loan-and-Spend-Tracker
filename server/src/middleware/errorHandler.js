import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';


export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return res.status(400).json({ error: { message: 'Validation failed', details } });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: { message: err.message, details: err.details } });
  }

  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ error: { message: err.message } });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Malformed JSON body' } });
  }

  console.error(err);
  return res.status(500).json({ error: { message: 'Internal server error' } });
}

// Central error handler. Express recognises it by its 4 arguments. Every error in the app ends up here