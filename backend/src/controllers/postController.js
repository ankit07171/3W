import mongoose from 'mongoose';
import Post from '../models/Post.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import * as cloud from '../utils/cloudinary.js';

const MAX_POST = 1000;
const MAX_COMMENT = 300;
const oid = (id) => new mongoose.Types.ObjectId(id);

function feedPipeline({ match = {}, sort, skip = 0, limit, uid }) {
  const stages = [{ $match: match }, { $sort: sort }];
  if (skip) stages.push({ $skip: skip });
  stages.push({ $limit: limit });
  stages.push({
    $addFields: {
      likedByMe: uid ? { $in: [oid(uid), { $ifNull: ['$likes.user', []] }] } : false,
      likers: { $slice: [{ $ifNull: ['$likes.username', []] }, -3] },
      commentsPreview: { $slice: [{ $ifNull: ['$comments', []] }, -2] },
    },
  });
  stages.push({ $project: { likes: 0, comments: 0, 'image.data': 0, 'image.publicId': 0, __v: 0 } });
  return stages;
}

const findOneCard = async (id, uid) => {
  const [card] = await Post.aggregate(feedPipeline({ match: { _id: oid(id) }, sort: { _id: 1 }, limit: 1, uid }));
  return card;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  liked: { likesCount: -1, commentsCount: -1, createdAt: -1, _id: -1 },
  commented: { commentsCount: -1, likesCount: -1, createdAt: -1, _id: -1 },
};

export const listPosts = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30);
  const requested = req.query.sort === 'popular' ? 'liked' : req.query.sort;
  const sortMode = SORTS[requested] ? requested : 'latest';
  const cursor = req.query.cursor;
  const uid = req.user?.id;

  const conditions = [];

  const q = String(req.query.q || '').trim().slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    conditions.push({ $or: [{ text: rx }, { username: rx }] });
  }
  if (req.query.mine === '1') {
    if (!uid) throw new ApiError(401, 'Log in to see your posts.');
    conditions.push({ user: oid(uid) });
  }

  let sort;
  let skip = 0;
  if (sortMode === 'latest') {
    sort = { createdAt: -1, _id: -1 };
    if (cursor) {
      const [ts, id] = String(cursor).split('_');
      const date = new Date(ts);
      if (Number.isNaN(date.getTime()) || !mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid cursor.');
      conditions.push({ $or: [{ createdAt: { $lt: date } }, { createdAt: date, _id: { $lt: oid(id) } }] });
    }
  } else {
    sort = SORTS[sortMode];
    skip = Math.max(parseInt(cursor, 10) || 0, 0);
  }
  const match = conditions.length ? { $and: conditions } : {};

  const docs = await Post.aggregate(feedPipeline({ match, sort, skip, limit: limit + 1, uid }));
  const hasMore = docs.length > limit;
  const posts = docs.slice(0, limit);

  let nextCursor = null;
  if (hasMore) {
    const last = posts[posts.length - 1];
    nextCursor = sortMode === 'latest' ? `${last.createdAt.toISOString()}_${last._id}` : String(skip + limit);
  }
  res.json({ posts, nextCursor, hasMore });
});

export const newCount = asyncHandler(async (req, res) => {
  const since = new Date(String(req.query.since || ''));
  if (Number.isNaN(since.getTime())) throw new ApiError(400, 'Invalid "since" date.');
  const filter = { createdAt: { $gt: since } };
  if (req.user) filter.user = { $ne: req.user.id };
  const count = await Post.countDocuments(filter, { limit: 100 });
  res.json({ count });
});

export const createPost = asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (text.length > MAX_POST) throw new ApiError(400, `Posts can be at most ${MAX_POST} characters.`);
  if (!text && !req.file) throw new ApiError(400, 'Write something or attach an image.');

  const post = new Post({ user: req.user.id, username: req.user.username, text });

  if (req.file) {
    if (cloud.isEnabled()) {
      const result = await cloud.uploadBuffer(req.file.buffer);
      post.image = { url: result.secure_url, publicId: result.public_id, contentType: req.file.mimetype };
    } else {
      post.image = { url: `/api/posts/${post._id}/image`, contentType: req.file.mimetype, data: req.file.buffer };
    }
  }

  await post.save();
  res.status(201).json({ post: await findOneCard(post._id, req.user.id) });
});

export const getImage = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).select('+image.data image.contentType');
  if (!post?.image?.data) throw new ApiError(404, 'Image not found.');
  res.set({
    'Content-Type': post.image.contentType || 'application/octet-stream',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  res.send(post.image.data);
});

export const setLike = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { id: uid, username } = req.user;
  const liked = req.body.liked !== false;

  if (liked) {
    await Post.updateOne(
      { _id: id, 'likes.user': { $ne: uid } },
      { $push: { likes: { user: uid, username } }, $inc: { likesCount: 1 } }
    );
  } else {
    await Post.updateOne({ _id: id, 'likes.user': uid }, { $pull: { likes: { user: uid } }, $inc: { likesCount: -1 } });
  }

  const post = await Post.findById(id).select({ likesCount: 1, likes: { $slice: -3 } }).lean();
  if (!post) throw new ApiError(404, 'Post not found.');
  res.json({ liked, likesCount: post.likesCount, likers: post.likes.map((l) => l.username) });
});

export const getLikes = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).select({ likes: { $slice: -200 } }).lean();
  if (!post) throw new ApiError(404, 'Post not found.');
  res.json({ likes: post.likes.map((l) => ({ username: l.username, createdAt: l.createdAt })).reverse() });
});

export const getComments = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).select({ comments: { $slice: -200 } }).lean();
  if (!post) throw new ApiError(404, 'Post not found.');
  res.json({ comments: post.comments });
});

export const addComment = asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) throw new ApiError(400, 'Write a comment first.');
  if (text.length > MAX_COMMENT) throw new ApiError(400, `Comments can be at most ${MAX_COMMENT} characters.`);

  const comment = { _id: new mongoose.Types.ObjectId(), user: req.user.id, username: req.user.username, text, createdAt: new Date() };
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: comment }, $inc: { commentsCount: 1 } },
    { new: true, projection: { commentsCount: 1 } }
  ).lean();
  if (!post) throw new ApiError(404, 'Post not found.');
  res.status(201).json({ comment, commentsCount: post.commentsCount });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const { id, commentId } = req.params;
  if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, 'Invalid comment id.');
  const post = await Post.findOneAndUpdate(
    { _id: id, comments: { $elemMatch: { _id: commentId, user: req.user.id } } },
    { $pull: { comments: { _id: commentId } }, $inc: { commentsCount: -1 } },
    { new: true, projection: { commentsCount: 1 } }
  ).lean();
  if (!post) throw new ApiError(404, 'Comment not found or not yours to delete.');
  res.json({ commentsCount: post.commentsCount });
});

export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findOneAndDelete({ _id: req.params.id, user: req.user.id }).select('image.publicId').lean();
  if (!post) throw new ApiError(404, 'Post not found or not yours to delete.');
  if (post.image?.publicId && cloud.isEnabled()) cloud.destroy(post.image.publicId).catch(() => {});
  res.json({ ok: true });
});
