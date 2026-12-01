const cron = require('node-cron');
const Product = require('../models/Product');

async function runAutoArchive() {
  try {
    const testMode = process.env.CRON_TEST_MODE !== 'false';
    const archiveAfterMs = testMode ? 2 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - archiveAfterMs);

    const result = await Product.updateMany(
      {
        status: 'active',
        quantity: 0,
        updatedAt: { $lt: cutoff },
      },
      { $set: { status: 'archived' } }
    );

    console.log(`[CRON] Running auto-archive at ${new Date().toISOString()}`);
    console.log(`[CRON] Auto-archive: ${result.modifiedCount} product(s) archived`);
  } catch (error) {
    console.error('[CRON] Auto-archive failed:', error.message);
  }
}

function startAutoArchiveJob() {
  const schedule = process.env.AUTO_ARCHIVE_CRON || '* * * * *';
  if (!cron.validate(schedule)) {
    throw new Error(`Invalid AUTO_ARCHIVE_CRON: ${schedule}`);
  }

  cron.schedule(schedule, runAutoArchive);
  console.log(`[CRON] Auto-archive registered with schedule '${schedule}'`);
}

module.exports = {
  startAutoArchiveJob,
  runAutoArchive,
};
