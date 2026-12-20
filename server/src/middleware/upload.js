import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.csv')) return cb(null, true);
    cb(new AppError('Only .csv files are allowed', 400));
  },
}).single('file');

//multer middleware for file uploads