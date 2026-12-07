import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/farmer.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { farmerUpdateSchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get('/me', asyncHandler(getProfile));
router.put('/me', validate({ body: farmerUpdateSchema }), asyncHandler(updateProfile));

export default router;
