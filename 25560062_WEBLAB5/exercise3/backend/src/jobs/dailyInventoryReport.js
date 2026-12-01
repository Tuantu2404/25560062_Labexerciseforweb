const cron = require('node-cron');
const Product = require('../models/Product');

async function runInventoryReport() {
  try {
    console.log(`[CRON] Running inventory report at ${new Date().toISOString()}`);

    const report = await Product.aggregate([
      {
        $group: {
          _id: '$categoryId',
          totalProducts: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          stockValue: {
            $sum: { $multiply: ['$quantity', '$price'] },
          },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      {
        $unwind: '$category',
      },
      {
        $project: {
          _id: 0,
          category: '$category.name',
          totalProducts: 1,
          totalQuantity: 1,
          stockValue: 1,
        },
      },
      { $sort: { category: 1 } },
    ]);

    console.table(
      report.map((row, index) => ({
        index,
        totalProducts: row.totalProducts,
        totalQuantity: row.totalQuantity,
        stockValue: row.stockValue,
        category: row.category,
      }))
    );
  } catch (error) {
    console.error('[CRON] Inventory report failed:', error.message);
  }
}

function startDailyInventoryReportJob() {
  const schedule = process.env.INVENTORY_REPORT_CRON || '* * * * *';
  if (!cron.validate(schedule)) {
    throw new Error(`Invalid INVENTORY_REPORT_CRON: ${schedule}`);
  }

  cron.schedule(schedule, runInventoryReport);
  console.log(`[CRON] Inventory report registered with schedule '${schedule}'`);
}

module.exports = {
  startDailyInventoryReportJob,
  runInventoryReport,
};
