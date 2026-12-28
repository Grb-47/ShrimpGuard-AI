import { Router } from 'express';
import {
  getDevice,
  listDevices,
  registerDevice,
} from '../controllers/device.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  deviceCreateSchema,
  deviceListQuerySchema,
  idParamsSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get('/', validate({ query: deviceListQuerySchema }), asyncHandler(listDevices));
router.post('/', validate({ body: deviceCreateSchema }), asyncHandler(registerDevice));
router.get('/:id', validate({ params: idParamsSchema }), asyncHandler(getDevice));

export default router;
