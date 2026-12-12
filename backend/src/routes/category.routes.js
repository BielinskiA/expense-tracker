import { Router } from 'express';
import * as categories from '../controllers/category.controller.js';

const router = Router();

router.get('/', categories.list);
router.post('/', categories.create);
router.delete('/:name', categories.remove);

export default router;
