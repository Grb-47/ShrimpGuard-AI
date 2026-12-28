import { Router } from 'express';
import {
  createManualReading,
  getReadingHistory,
  ingestSensorReadings,
} from '../controllers/reading.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  manualReadingCreateSchema,
  readingHistoryQuerySchema,
  sensorReadingBatchSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.post('/', validate({ body: sensorReadingBatchSchema }), asyncHandler(ingestSensorReadings));
router.post(
  '/manual',
  validate({ body: manualReadingCreateSchema }),
  asyncHandler(createManualReading),
);
router.get(
  '/history',
  validate({ query: readingHistoryQuerySchema }),
  asyncHandler(getReadingHistory),
);

export default router;
