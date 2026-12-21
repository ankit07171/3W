import './config/env.js';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;

if (!MONGODB_URI) throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
if (!JWT_SECRET || JWT_SECRET.length < 16) throw new Error('JWT_SECRET is missing or too short (use 16+ random characters).');

(async () => {
  await connectDB(MONGODB_URI);
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));

  const server = app.listen(PORT, () => console.log(`Pulse API listening on port ${PORT}`));

  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
})().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
