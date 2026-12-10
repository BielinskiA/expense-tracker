import mongoose from 'mongoose';

export const DEFAULT_CATEGORIES = ['food', 'transport', 'housing', 'entertainment', 'health', 'other'];

const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, lowercase: true, maxlength: 30 },
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, name: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

export async function addDefaultCategories(userId) {
  await Category.bulkWrite(
    DEFAULT_CATEGORIES.map((name) => ({
      updateOne: { filter: { user: userId, name }, update: { $setOnInsert: { user: userId, name } }, upsert: true },
    }))
  );
}

export async function isValidCategory(userId, rawName) {
  const name = String(rawName).trim().toLowerCase();
  return (await Category.exists({ user: userId, name })) !== null;
}

export default Category;
