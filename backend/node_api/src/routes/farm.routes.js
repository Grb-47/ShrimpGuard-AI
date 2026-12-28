import { Router } from 'express';
import {
  createFarm,
  deleteFarm,
  getFarm,
  listFarms,
  updateFarm,
} from '../controllers/farm.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  farmCreateSchema,
  farmListQuerySchema,
  farmUpdateSchema,
  idParamsSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get('/', validate({ query: farmListQuerySchema }), asyncHandler(listFarms));
router.post('/', validate({ body: farmCreateSchema }), asyncHandler(createFarm));
router.get('/:id', validate({ params: idParamsSchema }), asyncHandler(getFarm));
router.put(
  '/:id',
  validate({ params: idParamsSchema, body: farmUpdateSchema }),
  asyncHandler(updateFarm),
);
router.delete('/:id', validate({ params: idParamsSchema }), asyncHandler(deleteFarm));

export default router;
