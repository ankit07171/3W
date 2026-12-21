import './config/env.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import Post from './models/Post.js';

const DEMO = [
  { username: 'aarav', email: 'aarav@pulse.demo' },
  { username: 'meera', email: 'meera@pulse.demo' },
  { username: 'kabir', email: 'kabir@pulse.demo' },
];

const POSTS = [
  'Shipped my first full-stack app today. MongoDB + Express + React finally clicked. #mern #buildinpublic',
  'Coffee, headphones, and a bug that only appears on Fridays. #devlife',
  'Hot take: good loading skeletons make an app feel twice as fast.',
  'Anyone else using keyset pagination instead of skip/limit? Feed stays stable even when new posts arrive.',
  'Mumbai monsoon + deployment day = very focused afternoon. #render #vercel',
  'Reminder to hydrate and push your code.',
];

(async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(process.env.MONGODB_URI);

  const old = await User.find({ email: /@pulse\.demo$/ }).select('_id');
  await Post.deleteMany({ user: { $in: old.map((u) => u._id) } });
  await User.deleteMany({ _id: { $in: old.map((u) => u._id) } });

  const password = await bcrypt.hash('Password123', 10);
  const users = await User.create(DEMO.map((d) => ({ ...d, password })));

  for (const [i, text] of POSTS.entries()) {
    const author = users[i % users.length];
    const likers = users.filter((u) => !u._id.equals(author._id) && Math.random() > 0.3);
    const commenter = users[(i + 1) % users.length];
    await Post.create({
      user: author._id,
      username: author.username,
      text,
      likes: likers.map((u) => ({ user: u._id, username: u.username })),
      likesCount: likers.length,
      comments: [{ user: commenter._id, username: commenter.username, text: 'Nice one! 🔥' }],
      commentsCount: 1,
      createdAt: new Date(Date.now() - (POSTS.length - i) * 3600 * 1000),
    });
  }
  console.log(`Seeded ${users.length} users and ${POSTS.length} posts. Log in with aarav@pulse.demo / Password123`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
