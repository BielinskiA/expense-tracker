import mongoose from 'mongoose';

export const STATUSES = ['pending', 'paid', 'cancelled'];

const expenseSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true, lowercase: true },
    status: { type: String, enum: STATUSES, default: 'paid' },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: [String], default: [] },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });

export default mongoose.model('Expense', expenseSchema);
