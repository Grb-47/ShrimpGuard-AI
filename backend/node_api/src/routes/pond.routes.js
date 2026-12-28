import { Router } from 'express';
import {
  createPond,
  deletePond,
  getPond,
  listPonds,
  updatePond,
} from '../controllers/pond.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  idParamsSchema,
  pondCreateSchema,
  pondListQuerySchema,
  pondUpdateSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth, requireRole('farmer'));

router.get('/', validate({ query: pondListQuerySchema }), asyncHandler(listPonds));
router.post('/', validate({ body: pondCreateSchema }), asyncHandler(createPond));
router.get('/:id', validate({ params: idParamsSchema }), asyncHandler(getPond));
router.put(
  '/:id',
  validate({ params: idParamsSchema, body: pondUpdateSchema }),
  asyncHandler(updatePond),
);
router.delete('/:id', validate({ params: idParamsSchema }), asyncHandler(deletePond));

export default router;
