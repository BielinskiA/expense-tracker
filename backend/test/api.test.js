import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

process.env.JWT_SECRET = 'test-secret';
let mongo;
let token;
let otherToken;
let expenseId;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const a = await request(app).post('/api/auth/register').send({ email: 'a@test.com', password: 'secret1' });
  const b = await request(app).post('/api/auth/register').send({ email: 'b@test.com', password: 'secret2' });
  token = a.body.token;
  otherToken = b.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

test('register: duplicated email -> 409', async () => {
  const res = await request(app).post('/api/auth/register').send({ email: 'A@test.com', password: 'secret1' });
  assert.equal(res.status, 409);
});

test('login: wrong password -> 401, right password -> token', async () => {
  const wrong = await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'nope' });
  assert.equal(wrong.status, 401);
  const ok = await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'secret1' });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
});

test('expenses without token -> 401', async () => {
  const res = await request(app).get('/api/expenses');
  assert.equal(res.status, 401);
});

test('create expense -> 201 with default status "paid"', async () => {
  const res = await request(app)
    .post('/api/expenses')
    .set(auth())
    .send({ description: 'Pizza', amount: 12.5, category: 'food', date: '2026-12-02' });
  assert.equal(res.status, 201);
  assert.equal(res.body.status, 'paid');
  expenseId = res.body._id;

  await request(app).post('/api/expenses').set(auth())
    .send({ description: 'Rent', amount: 500, category: 'housing', date: '2026-12-01', status: 'pending' });
  await request(app).post('/api/expenses').set(auth())
    .send({ description: 'Metro', amount: 2.4, category: 'transport', date: '2026-11-20' });
});

test('create invalid expense -> 400', async () => {
  const res = await request(app).post('/api/expenses').set(auth()).send({ description: 'X', amount: -1, category: 'cars' });
  assert.equal(res.status, 400);
});

test('list: filters and sorting', async () => {
  const byStatus = await request(app).get('/api/expenses?status=pending').set(auth());
  assert.deepEqual(byStatus.body.map((e) => e.description), ['Rent']);

  const byAmount = await request(app).get('/api/expenses?minAmount=2&maxAmount=20&sort=amount').set(auth());
  assert.deepEqual(byAmount.body.map((e) => e.description), ['Metro', 'Pizza']);

  const byDate = await request(app).get('/api/expenses?from=2026-12-01&sort=date').set(auth());
  assert.deepEqual(byDate.body.map((e) => e.description), ['Rent', 'Pizza']);
});

test('change status -> 200, invalid status -> 400', async () => {
  const ok = await request(app).patch(`/api/expenses/${expenseId}/status`).set(auth()).send({ status: 'cancelled' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'cancelled');
  const bad = await request(app).patch(`/api/expenses/${expenseId}/status`).set(auth()).send({ status: 'lost' });
  assert.equal(bad.status, 400);
  await request(app).patch(`/api/expenses/${expenseId}/status`).set(auth()).send({ status: 'paid' });
});

test('add note -> pushed into the array', async () => {
  const res = await request(app).patch(`/api/expenses/${expenseId}/notes`).set(auth()).send({ note: 'with friends' });
  assert.deepEqual(res.body.notes, ['with friends']);
});

test("another user cannot see or delete my expense -> 404", async () => {
  const other = { Authorization: `Bearer ${otherToken}` };
  assert.equal((await request(app).get(`/api/expenses/${expenseId}`).set(other)).status, 404);
  assert.equal((await request(app).delete(`/api/expenses/${expenseId}`).set(other)).status, 404);
});

test('budget upsert: PUT twice keeps one budget', async () => {
  await request(app).put('/api/budgets/food').set(auth()).send({ limit: 100 });
  const res = await request(app).put('/api/budgets/food').set(auth()).send({ limit: 10 });
  assert.equal(res.body.limit, 10);
  const list = await request(app).get('/api/budgets').set(auth());
  assert.equal(list.body.length, 1);
});

test('stats for a month: totals, statuses, budget warning', async () => {
  const res = await request(app).get('/api/expenses/stats?month=2026-12').set(auth());
  assert.equal(res.status, 200);
  assert.equal(res.body.total, 512.5);
  assert.deepEqual(res.body.byStatus, { pending: 1, paid: 1, cancelled: 0 });
  const food = res.body.byCategory.find((c) => c.category === 'food');
  assert.equal(food.overBudget, true);
  assert.equal(res.body.topExpenses[0].description, 'Rent');
});

test('categories: starter ones on register, create, use, protect, delete any', async () => {
  const starter = await request(app).get('/api/categories').set(auth());
  assert.deepEqual(starter.body.map((c) => c.name), ['food', 'transport', 'housing', 'entertainment', 'health', 'other']);

  const created = await request(app).post('/api/categories').set(auth()).send({ name: '  Gym ' });
  assert.equal(created.status, 201);
  assert.equal(created.body.name, 'gym');
  assert.equal((await request(app).post('/api/categories').set(auth()).send({ name: 'GYM' })).status, 409);

  const other = { Authorization: `Bearer ${otherToken}` };
  const otherExpense = await request(app).post('/api/expenses').set(other)
    .send({ description: 'X', amount: 1, category: 'gym', date: '2026-12-01' });
  assert.equal(otherExpense.status, 400);

  assert.equal((await request(app).delete('/api/categories/food').set(auth())).status, 409);

  assert.equal((await request(app).delete('/api/categories/gym').set(auth())).status, 204);
  assert.equal((await request(app).delete('/api/categories/health').set(auth())).status, 204);
  assert.equal((await request(app).delete('/api/categories/health').set(auth())).status, 404);
  const after = await request(app).post('/api/expenses').set(auth())
    .send({ description: 'Pills', amount: 5, category: 'health', date: '2026-12-01' });
  assert.equal(after.status, 400);
});

test('budget for an unknown category -> 400', async () => {
  const res = await request(app).put('/api/budgets/cars').set(auth()).send({ limit: 10 });
  assert.equal(res.status, 400);
});

test('delete -> 204, then 404', async () => {
  assert.equal((await request(app).delete(`/api/expenses/${expenseId}`).set(auth())).status, 204);
  assert.equal((await request(app).get(`/api/expenses/${expenseId}`).set(auth())).status, 404);
});

test('invalid id -> 400', async () => {
  assert.equal((await request(app).get('/api/expenses/abc').set(auth())).status, 400);
});
