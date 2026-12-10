import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.controller.js';

const router = Router();

router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));

router.post('/register', auth.register);
router.post('/login', auth.login);

export default router;
