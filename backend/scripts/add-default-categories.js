import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { addDefaultCategories } from '../src/models/Category.js';

await mongoose.connect(process.env.MONGO_URI);
const users = await User.find().select('_id');
for (const user of users) await addDefaultCategories(user._id);
console.log(`Starter categories checked for ${users.length} user(s)`);
await mongoose.disconnect();
