require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const { initSocket } = require('./socket');
const { startDailyInventoryReportJob } = require('./src/jobs/dailyInventoryReport');
const { startAutoArchiveJob } = require('./src/jobs/autoArchive');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    startDailyInventoryReportJob();
    startAutoArchiveJob();
    const httpServer = http.createServer(app);
    initSocket(httpServer);
    httpServer.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
