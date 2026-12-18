import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { emiSchema } from '../schemas/emiSchema.js';
import { calculateEmi } from '../controllers/emiController.js';

export const emiRouter = Router();

emiRouter.post('/', validate(emiSchema), calculateEmi);