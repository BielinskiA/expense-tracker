import mongoose from 'mongoose';
import Expense, { STATUSES } from '../models/Expense.js';
import Budget from '../models/Budget.js';
import { isValidCategory } from '../models/Category.js';

function pickFields(body) {
  const { description, amount, category, status, date } = body;
  return { description, amount, category, status, date };
}

export async function list(req, res) {
  const { category, status, minAmount, maxAmount, from, to, sort = '-date' } = req.query;

  const filter = { user: req.userId };
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (minAmount || maxAmount) {
    filter.amount = {};
    if (minAmount) filter.amount.$gte = Number(minAmount);
    if (maxAmount) filter.amount.$lte = Number(maxAmount);
  }
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const allowedSorts = ['date', '-date', 'amount', '-amount', 'createdAt', '-createdAt'];
  const sortBy = allowedSorts.includes(sort) ? sort : '-date';

  const expenses = await Expense.find(filter).sort(sortBy);
  res.json(expenses);
}

export async function stats(req, res) {
  const match = { user: new mongoose.Types.ObjectId(req.userId) };
  if (req.query.month) {
    const start = new Date(`${req.query.month}-01`);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    match.date = { $gte: start, $lt: end };
  }
  const notCancelled = { ...match, status: { $ne: 'cancelled' } };

  const [byCategory, byStatusRaw, topExpenses, recentlyPaid, budgets] = await Promise.all([
    Expense.aggregate([
      { $match: notCancelled },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Expense.find(notCancelled).sort('-amount').limit(5),
    Expense.find({ ...match, status: 'paid' }).sort('-updatedAt').limit(5),
    Budget.find({ user: req.userId }),
  ]);

  const categories = byCategory.map((c) => {
    const budget = budgets.find((b) => b.category === c._id);
    return {
      category: c._id,
      total: c.total,
      count: c.count,
      budget: budget ? budget.limit : null,
      overBudget: budget ? c.total > budget.limit : false,
    };
  });

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const s of byStatusRaw) byStatus[s._id] = s.count;

  res.json({
    total: categories.reduce((sum, c) => sum + c.total, 0),
    count: categories.reduce((sum, c) => sum + c.count, 0),
    byCategory: categories,
    byStatus,
    topExpenses,
    recentlyPaid,
  });
}

export async function getOne(req, res) {
  const expense = await Expense.findOne({ _id: req.params.id, user: req.userId });
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  res.json(expense);
}

export async function create(req, res) {
  if (req.body.category && !(await isValidCategory(req.userId, req.body.category))) {
    return res.status(400).json({ error: 'Unknown category' });
  }
  const expense = await Expense.create({ ...pickFields(req.body), user: req.userId });
  res.status(201).json(expense);
}

export async function update(req, res) {
  if (req.body.category && !(await isValidCategory(req.userId, req.body.category))) {
    return res.status(400).json({ error: 'Unknown category' });
  }
  const changes = Object.fromEntries(
    Object.entries(pickFields(req.body)).filter(([, value]) => value !== undefined)
  );
  const expense = await Expense.findOneAndUpdate({ _id: req.params.id, user: req.userId }, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  res.json(expense);
}

export async function updateStatus(req, res) {
  if (!STATUSES.includes(req.body.status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { status: req.body.status },
    { returnDocument: 'after' }
  );
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  res.json(expense);
}

export async function addNote(req, res) {
  if (!req.body.note) return res.status(400).json({ error: 'note is required' });
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $push: { notes: req.body.note } },
    { returnDocument: 'after' }
  );
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  res.json(expense);
}

export async function remove(req, res) {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  res.status(204).end();
}
