import mongoose from 'mongoose';

const { Schema } = mongoose;

const likeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const commentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  text: { type: String, required: true, trim: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    username: { type: String, required: true },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    image: {
      url: String,
      publicId: String,
      contentType: String,
      data: { type: Buffer, select: false },
    },
    likes: { type: [likeSchema], default: [] },
    likesCount: { type: Number, default: 0 },
    comments: { type: [commentSchema], default: [] },
    commentsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ likesCount: -1, commentsCount: -1, createdAt: -1 });
postSchema.index({ commentsCount: -1, likesCount: -1, createdAt: -1 });

export default mongoose.model('Post', postSchema);
