require('dotenv').config();
const mongoose = require('mongoose');
const { processDueReminders, retryFailedDeliveries } = require('./src/services/notificationService');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const created = await processDueReminders({ ignoreSendHour: true });
  console.log('New notifications created:', created);
  const retried = await retryFailedDeliveries();
  console.log('Failed deliveries retried:', retried);
  await mongoose.disconnect();
})();