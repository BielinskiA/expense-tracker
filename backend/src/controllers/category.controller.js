import Category from '../models/Category.js';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';

export async function list(req, res) {
  const categories = await Category.find({ user: req.userId }).sort('_id').select('name');
  res.json(categories);
}

export async function create(req, res) {
  const name = String(req.body.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'name is required' });

  const category = await Category.create({ user: req.userId, name });
  res.status(201).json({ _id: category._id, name: category.name });
}

export async function remove(req, res) {
  const name = req.params.name;

  const used = await Expense.countDocuments({ user: req.userId, category: name });
  if (used > 0) {
    return res.status(409).json({ error: `Category is used by ${used} expense(s)` });
  }

  const category = await Category.findOneAndDelete({ user: req.userId, name });
  if (!category) return res.status(404).json({ error: 'Category not found' });
  await Budget.deleteOne({ user: req.userId, category: name });
  res.status(204).end();
}
