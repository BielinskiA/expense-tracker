import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

const PORT = process.env.PORT || 3000;

await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB');

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
