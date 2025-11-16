/**
 * Database Cleanup Script
 * Removes duplicate, corrupted, or low-quality articles
 */

import connectDB from '../lib/mongodb';
import ArticleModel from '../models/Article';
import logger from '../lib/logger';
import ArticleValidator from '../utils/validator';

async function cleanupArticles() {
  try {
    logger.info('Starting article cleanup...');
    await connectDB();

    let totalRemoved = 0;
    let duplicatesRemoved = 0;
    let lowQualityRemoved = 0;
    let corruptedRemoved = 0;

    // 1. Remove duplicates (same URL)
    logger.info('Removing duplicates...');
    const duplicates = await ArticleModel.aggregate([
      {
        $group: {
          _id: '$url',
          count: { $sum: 1 },
          ids: { $push: '$_id' },
        },
      },
      {
        $match: {
          count: { $gt: 1 },
        },
      },
    ]);

    for (const dup of duplicates) {
      // Keep the first one, remove others
      const idsToRemove = dup.ids.slice(1);
      await ArticleModel.deleteMany({ _id: { $in: idsToRemove } });
      duplicatesRemoved += idsToRemove.length;
    }

    logger.info(`Removed ${duplicatesRemoved} duplicate articles`);

    // 2. Remove low-quality articles
    logger.info('Checking article quality...');
    const allArticles = await ArticleModel.find({});

    for (const article of allArticles) {
      const quality = ArticleValidator.checkQuality(article);

      if (!quality.acceptable) {
        await ArticleModel.deleteOne({ _id: article._id });
        lowQualityRemoved++;
        logger.debug(`Removed low-quality article: ${article.title}`, {
          score: quality.score,
          issues: quality.issues,
        });
      }
    }

    logger.info(`Removed ${lowQualityRemoved} low-quality articles`);

    // 3. Remove corrupted articles (invalid URLs, missing required fields)
    logger.info('Removing corrupted articles...');
    const corrupted = await ArticleModel.find({
      $or: [
        { url: { $exists: false } },
        { url: '' },
        { title: { $exists: false } },
        { title: '' },
        { source: { $exists: false } },
        { source: '' },
      ],
    });

    for (const article of corrupted) {
      await ArticleModel.deleteOne({ _id: article._id });
      corruptedRemoved++;
    }

    logger.info(`Removed ${corruptedRemoved} corrupted articles`);

    // 4. Remove very old articles (optional - keep last 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const oldArticles = await ArticleModel.deleteMany({
      fetchedAt: { $lt: ninetyDaysAgo },
    });

    logger.info(`Removed ${oldArticles.deletedCount} old articles (>90 days)`);

    totalRemoved = duplicatesRemoved + lowQualityRemoved + corruptedRemoved + oldArticles.deletedCount;

    // Summary
    const summary = {
      totalRemoved,
      duplicatesRemoved,
      lowQualityRemoved,
      corruptedRemoved,
      oldArticlesRemoved: oldArticles.deletedCount,
      timestamp: new Date().toISOString(),
    };

    logger.info('Cleanup completed', summary);
    console.log('\nCleanup Summary:', JSON.stringify(summary, null, 2));

    return summary;
  } catch (error) {
    logger.error('Cleanup failed', { error });
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  cleanupArticles()
    .then(() => {
      console.log('\nCleanup completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nCleanup failed:', error);
      process.exit(1);
    });
}

export default cleanupArticles;
