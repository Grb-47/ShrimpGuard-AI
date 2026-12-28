import { Router } from 'express';
import { listManualReadings } from '../controllers/manualReading.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { manualReadingListQuerySchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get(
  '/',
  validate({ query: manualReadingListQuerySchema }),
  asyncHandler(listManualReadings),
);

export default router;
