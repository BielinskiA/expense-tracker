import { Router } from 'express';
import * as budgets from '../controllers/budget.controller.js';

const router = Router();

router.get('/', budgets.list);
router.put('/:category', budgets.upsert);
router.delete('/:category', budgets.remove);

export default router;
