import Budget from '../models/Budget.js';
import { isValidCategory } from '../models/Category.js';

export async function list(req, res) {
  const budgets = await Budget.find({ user: req.userId }).sort('category');
  res.json(budgets);
}

export async function upsert(req, res) {
  if (!(await isValidCategory(req.userId, req.params.category))) {
    return res.status(400).json({ error: 'Unknown category' });
  }
  const budget = await Budget.findOneAndUpdate(
    { user: req.userId, category: req.params.category },
    { limit: req.body.limit },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );
  res.json(budget);
}

export async function remove(req, res) {
  const budget = await Budget.findOneAndDelete({ user: req.userId, category: req.params.category });
  if (!budget) return res.status(404).json({ error: 'Budget not found' });
  res.status(204).end();
}
