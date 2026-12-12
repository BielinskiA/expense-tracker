import { Router } from 'express';
import * as expenses from '../controllers/expense.controller.js';

const router = Router();

router.get('/', expenses.list);
router.get('/stats', expenses.stats);
router.get('/:id', expenses.getOne);
router.post('/', expenses.create);
router.patch('/:id', expenses.update);
router.patch('/:id/status', expenses.updateStatus);
router.patch('/:id/notes', expenses.addNote);
router.delete('/:id', expenses.remove);

export default router;
