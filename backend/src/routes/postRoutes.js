import { Router } from 'express';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import upload from '../middleware/upload.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import * as c from '../controllers/postController.js';
import { getRewards } from '../controllers/rewardsController.js';

const router = Router();

router.param('id', (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(new ApiError(400, 'Invalid post id.'))
);

router.get('/', optionalAuth, c.listPosts);
router.get('/new-count', optionalAuth, c.newCount);
router.get('/rewards', requireAuth, getRewards);
router.post('/', requireAuth, upload.single('image'), c.createPost);

router.get('/:id/image', c.getImage);
router.put('/:id/like', requireAuth, c.setLike);
router.get('/:id/likes', c.getLikes);
router.get('/:id/comments', c.getComments);
router.post('/:id/comments', requireAuth, c.addComment);
router.delete('/:id/comments/:commentId', requireAuth, c.deleteComment);
router.delete('/:id', requireAuth, c.deletePost);

export default router;
