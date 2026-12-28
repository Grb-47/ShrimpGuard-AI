import { Router } from 'express';
import {
  listNotifications,
  markNotificationRead,
} from '../controllers/notification.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  notificationListQuerySchema,
  notificationParamsSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get('/', validate({ query: notificationListQuerySchema }), asyncHandler(listNotifications));
router.patch(
  '/:notificationId/read',
  validate({ params: notificationParamsSchema }),
  asyncHandler(markNotificationRead),
);

export default router;
