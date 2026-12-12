const cron = require('node-cron');
const { processDueReminders, retryFailedDeliveries } = require('../services/notificationService');

let running = false;

const runJob = async () => {
  if (running) return; // never let two runs overlap
  running = true;
  try {
    const created = await processDueReminders();
    const retried = await retryFailedDeliveries();
    console.log(
      `[scheduler] ${new Date().toISOString()} - new: ${created}, retried: ${retried}`
    );
  } catch (error) {
    console.error('[scheduler] job failed:', error.message);
  } finally {
    running = false;
  }
};

const startScheduler = () => {
  const schedule = process.env.CRON_SCHEDULE || '0 * * * *'; // every hour, on the hour
  cron.schedule(schedule, runJob);
  console.log(`Scheduler started (${schedule})`);

  // Also check shortly after startup, in case the server was off earlier
  setTimeout(runJob, 5000);
};

module.exports = { startScheduler, runJob };