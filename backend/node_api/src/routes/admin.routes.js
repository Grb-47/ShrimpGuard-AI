import { Router } from 'express';
import {
  getMonitoringSummary,
  monitorDevices,
  monitorFarms,
  monitorNotifications,
  monitorPonds,
  monitorReadings,
  monitorRiskReports,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminDevicesQuerySchema,
  adminFarmsQuerySchema,
  adminNotificationsQuerySchema,
  adminPondsQuerySchema,
  adminReadingsQuerySchema,
  adminRiskReportsQuerySchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/monitoring/summary', asyncHandler(getMonitoringSummary));
router.get(
  '/monitoring/farms',
  validate({ query: adminFarmsQuerySchema }),
  asyncHandler(monitorFarms),
);
router.get(
  '/monitoring/ponds',
  validate({ query: adminPondsQuerySchema }),
  asyncHandler(monitorPonds),
);
router.get(
  '/monitoring/devices',
  validate({ query: adminDevicesQuerySchema }),
  asyncHandler(monitorDevices),
);
router.get(
  '/monitoring/readings',
  validate({ query: adminReadingsQuerySchema }),
  asyncHandler(monitorReadings),
);
router.get(
  '/monitoring/risk-reports',
  validate({ query: adminRiskReportsQuerySchema }),
  asyncHandler(monitorRiskReports),
);
router.get(
  '/monitoring/notifications',
  validate({ query: adminNotificationsQuerySchema }),
  asyncHandler(monitorNotifications),
);

export default router;
