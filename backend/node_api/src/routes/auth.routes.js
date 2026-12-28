import { Router } from 'express';
import { register, login } from '../controllers/auth.controller.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/register', validate({ body: registerSchema }), asyncHandler(register));
router.post('/login', validate({ body: loginSchema }), asyncHandler(login));

export default router;
