import { Router } from 'express';
import { uploadCsv } from '../middleware/upload.js';
import { uploadTransactions, getTransactions } from '../controllers/transactionController.js';

export const transactionRouter = Router();

transactionRouter.post('/upload', uploadCsv, uploadTransactions);
transactionRouter.get('/', getTransactions);