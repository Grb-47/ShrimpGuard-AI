import { Router } from 'express';
import { analyze, getReport, listReports } from '../controllers/risk.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  riskAnalyzeSchema,
  riskReportListQuerySchema,
  riskReportParamsSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.post('/analyze', validate({ body: riskAnalyzeSchema }), asyncHandler(analyze));
router.get('/reports', validate({ query: riskReportListQuerySchema }), asyncHandler(listReports));
router.get(
  '/reports/:reportId',
  validate({ params: riskReportParamsSchema }),
  asyncHandler(getReport),
);

export default router;
