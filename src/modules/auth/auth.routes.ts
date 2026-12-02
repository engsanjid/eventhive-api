import { Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { loginController, signupController } from './auth.controller';
import { loginSchema, signupSchema } from './auth.schema';

const router = Router();

router.post('/signup', validateRequest({ body: signupSchema }), signupController);
router.post('/login', validateRequest({ body: loginSchema }), loginController);

export default router;
