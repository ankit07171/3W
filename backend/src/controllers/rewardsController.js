import mongoose from 'mongoose';
import Post from '../models/Post.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const POST_POINTS = 100;
const ENGAGE_POINTS = 5;
const ENGAGE_GOAL = 15;
const MAX_POINTS = POST_POINTS + ENGAGE_POINTS * ENGAGE_GOAL;

export const getRewards = asyncHandler(async (req, res) => {
  const since = new Date(String(req.query.since || ''));
  if (Number.isNaN(since.getTime())) throw new ApiError(400, 'Invalid "since" date.');
  const uid = new mongoose.Types.ObjectId(req.user.id);
  const today = { user: uid, createdAt: { $gte: since } };

  const [posted, engaged] = await Promise.all([
    Post.exists(today),
    Post.countDocuments(
      { user: { $ne: uid }, likes: { $elemMatch: today }, comments: { $elemMatch: today } },
      { limit: ENGAGE_GOAL }
    ),
  ]);

  const postedToday = Boolean(posted);
  const points = (postedToday ? POST_POINTS : 0) + engaged * ENGAGE_POINTS;
  res.json({ postedToday, engaged, goal: ENGAGE_GOAL, points, maxPoints: MAX_POINTS });
});
