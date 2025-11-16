import mongoose, { Schema, Model } from 'mongoose';
import { Article } from '../types/article';

const ArticleSchema = new Schema<Article>(
  {
    url: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      required: true,
      index: true,
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    publishedAt: {
      type: Date,
      index: true,
    },
    author: {
      type: String,
      default: '',
    },
    topics: {
      type: [String],
      default: [],
      index: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      default: 'General',
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'articles',
  }
);

// Indexes for efficient querying
ArticleSchema.index({ fetchedAt: -1 });
ArticleSchema.index({ source: 1, fetchedAt: -1 });
ArticleSchema.index({ topics: 1 });
ArticleSchema.index({ title: 'text', content: 'text' });

// Model
const ArticleModel: Model<Article> =
  mongoose.models.Article || mongoose.model<Article>('Article', ArticleSchema);

export default ArticleModel;
