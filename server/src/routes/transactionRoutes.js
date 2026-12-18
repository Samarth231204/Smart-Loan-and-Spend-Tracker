import { Router } from 'express';
import { uploadCsv } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { listQuerySchema, summaryQuerySchema } from '../schemas/transactionSchema.js';
import { uploadTransactions, getTransactions, getSummary } from '../controllers/transactionController.js';

export const transactionRouter = Router();

transactionRouter.post('/upload', uploadCsv, uploadTransactions);
transactionRouter.get('/', validate(listQuerySchema, 'query'), getTransactions);
transactionRouter.get('/summary', validate(summaryQuerySchema, 'query'), getSummary);